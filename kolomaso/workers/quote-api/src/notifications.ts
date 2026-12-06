import {
  commitWrites,
  createDocumentWrite,
  deleteDocumentWrite,
  getDocument,
  queryCollection,
  updateDocumentWrite,
  type FirestoreDocument,
  type FirestoreWrite,
} from './firestore'

interface Env {
  FIREBASE_PROJECT_ID: string
}

interface DeviceDocument extends FirestoreDocument {
  token?: string
  enabled?: boolean
}

interface OutboxDocument extends FirestoreDocument {
  type?: string
  quoteId?: string
  title?: string
  body?: string
  userIds?: string[]
  opticianIds?: string[]
  status?: string
  attempts?: number
  leaseUntil?: string
  nextAttemptAt?: string
  deliveredDeviceIds?: string[]
}

export interface NotificationEvent {
  type: string
  quoteId: string
  title: string
  body: string
  userIds?: string[]
  opticianIds?: string[]
}

export function createNotificationWrite(
  env: Env,
  event: NotificationEvent
): FirestoreWrite {
  const eventId = crypto.randomUUID()
  return createDocumentWrite(env, `notificationOutbox/${eventId}`, {
    type: event.type,
    quoteId: event.quoteId,
    title: event.title,
    body: event.body,
    userIds: event.userIds ?? [],
    opticianIds: event.opticianIds ?? [],
    status: 'PENDING',
    attempts: 0,
    deliveredDeviceIds: [],
    createdAt: new Date(),
    nextAttemptAt: new Date(),
  })
}

async function findDevices(
  env: Env,
  accessToken: string,
  event: OutboxDocument
): Promise<DeviceDocument[]> {
  const queries: Promise<DeviceDocument[]>[] = []

  if (event.userIds?.length) {
    queries.push(queryCollection(
      env,
      accessToken,
      'notificationDevices',
      [
        { field: 'userId', op: 'IN', value: event.userIds },
      ],
      100
    ))
  }

  if (event.opticianIds?.length) {
    queries.push(queryCollection(
      env,
      accessToken,
      'notificationDevices',
      [
        { field: 'opticianId', op: 'IN', value: event.opticianIds },
      ],
      100
    ))
  }

  const results = await Promise.all(queries)
  const devices = new Map<string, DeviceDocument>()
  for (const device of results.flat()) {
    if (device.enabled && device.token) {
      devices.set(device.id, device)
    }
  }
  return [...devices.values()]
}

async function sendToDevice(
  env: Env,
  accessToken: string,
  device: DeviceDocument,
  event: OutboxDocument
): Promise<'sent' | 'invalid' | 'retry'> {
  if (!device.token || !event.type || !event.quoteId || !event.title || !event.body) {
    return 'invalid'
  }

  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/messages:send`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          token: device.token,
          notification: {
            title: event.title,
            body: event.body,
          },
          data: {
            type: event.type,
            quoteId: event.quoteId,
          },
          android: {
            notification: { channelId: 'quote_updates' },
          },
        },
      }),
    }
  )

  if (response.ok) {
    return 'sent'
  }

  const errorBody = await response.text()
  if (
    response.status === 404
    || errorBody.includes('UNREGISTERED')
    || errorBody.includes('INVALID_ARGUMENT')
  ) {
    return 'invalid'
  }

  console.error('FCM delivery failed:', response.status, errorBody)
  return 'retry'
}

async function claimEvent(
  env: Env,
  accessToken: string,
  event: OutboxDocument
): Promise<OutboxDocument | null> {
  const leaseUntil = new Date(Date.now() + 60_000)
  try {
    await commitWrites(env, accessToken, [
      updateDocumentWrite(
        env,
        `notificationOutbox/${event.id}`,
        {
          status: 'PROCESSING',
          leaseUntil,
          attempts: (event.attempts ?? 0) + 1,
        },
        event.updateTime
      ),
    ])
  } catch (error) {
    if (isPreconditionFailure(error)) {
      return null
    }
    throw error
  }

  return await getDocument(
    env,
    accessToken,
    `notificationOutbox/${event.id}`
  ) as OutboxDocument | null
}

function isPreconditionFailure(error: unknown): boolean {
  return typeof error === 'object'
    && error !== null
    && (
      ('status' in error && error.status === 409)
      || ('code' in error && ['ABORTED', 'FAILED_PRECONDITION'].includes(String(error.code)))
    )
}

async function queryOutbox(
  env: Env,
  accessToken: string,
  status: string,
  timeField: string,
  now: Date
): Promise<OutboxDocument[]> {
  return queryCollection(
    env,
    accessToken,
    'notificationOutbox',
    [
      { field: 'status', op: 'EQUAL', value: status },
      { field: timeField, op: 'LESS_THAN_OR_EQUAL', value: now },
    ],
    20,
    timeField
  )
}

export async function drainNotificationOutbox(
  env: Env,
  accessToken: string
): Promise<void> {
  const now = new Date()
  const [pendingEvents, expiredLeases] = await Promise.all([
    queryOutbox(env, accessToken, 'PENDING', 'nextAttemptAt', now),
    queryOutbox(env, accessToken, 'PROCESSING', 'leaseUntil', now),
  ])

  for (const candidate of [...pendingEvents, ...expiredLeases]) {
    try {
      const event = await claimEvent(env, accessToken, candidate)
      if (!event) continue

      const devices = await findDevices(env, accessToken, event)
      const delivered = new Set(event.deliveredDeviceIds ?? [])
      let shouldRetry = false

      for (const device of devices) {
        if (delivered.has(device.id)) continue
        const result = await sendToDevice(env, accessToken, device, event)
        if (result === 'retry') {
          shouldRetry = true
        } else {
          delivered.add(device.id)
          if (result === 'invalid') {
            await commitWrites(env, accessToken, [
              deleteDocumentWrite(
                env,
                `notificationDevices/${device.id}`,
                device.updateTime
              ),
            ]).catch(deleteError => {
              console.error('Unable to remove invalid FCM token:', deleteError)
            })
          }
        }
      }

      const attempts = event.attempts ?? 1
      const delayMinutes = Math.min(60, 2 ** Math.min(attempts, 6))
      const finalStatus = shouldRetry
        ? 'PENDING'
        : devices.length
          ? 'SENT'
          : 'NO_DEVICES'
      const latestEvent = await getDocument(
        env,
        accessToken,
        `notificationOutbox/${event.id}`
      )
      if (!latestEvent) continue

      await commitWrites(env, accessToken, [
        updateDocumentWrite(
          env,
          `notificationOutbox/${event.id}`,
          {
            status: finalStatus,
            deliveredDeviceIds: [...delivered],
            nextAttemptAt: new Date(Date.now() + delayMinutes * 60_000),
            ...(shouldRetry ? {} : { completedAt: new Date() }),
          },
          latestEvent.updateTime
        ),
      ])
    } catch (error) {
      console.error('Unable to process notification event:', error)
    }
  }
}
