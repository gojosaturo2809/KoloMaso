import { getGoogleAccessToken, verifyFirebaseIdToken } from './auth'
import {
  commitWrites,
  createDocumentWrite,
  deleteDocumentWrite,
  getDocument,
  updateDocumentWrite,
  type FirestoreDocument,
  type JsonRecord,
  type FirestoreWrite,
} from './firestore'
import {
  createNotificationWrite,
  drainNotificationOutbox,
  type NotificationEvent,
} from './notifications'

interface Env {
  FIREBASE_PROJECT_ID: string
  FIREBASE_STORAGE_BUCKET: string
  FIREBASE_SERVICE_ACCOUNT_JSON: string
  ALLOWED_ORIGINS: string
}

interface ExecutionContextLike {
  waitUntil(promise: Promise<unknown>): void
}

interface AppUser extends FirestoreDocument {
  role: string
  opticianId?: string
  displayName?: string
}

interface Quote extends FirestoreDocument {
  clientId: string
  clientPhone: string
  frameId: string
  frameName: string
  frameImage: string
  opticianIds: string[]
  status: string
  reservationCode?: string
  acceptedOpticianId?: string
  invoiceId?: string
  [key: string]: unknown
}

interface ResponseRecord extends FirestoreDocument {
  opticianId: string
  opticianName?: string
  prixMonture?: number
  prixVerres?: number
  delaiJours?: number
  commentaire?: string
  status?: string
}

interface HttpError extends Error {
  status: number
}

function httpError(status: number, message: string): HttpError {
  return Object.assign(new Error(message), { status })
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseBody(value: unknown): JsonRecord {
  if (!isRecord(value)) {
    throw httpError(400, 'Le corps de la requête est invalide.')
  }
  return value
}

async function parseRequestBody(request: Request): Promise<JsonRecord> {
  try {
    return parseBody(await request.json())
  } catch (error) {
    if (
      typeof error === 'object'
      && error !== null
      && 'status' in error
      && error.status === 400
    ) {
      throw error
    }
    throw httpError(400, 'Le corps de la requête doit être un JSON valide.')
  }
}

function safeText(value: unknown, maxLength: number): value is string {
  return typeof value === 'string'
    && value.trim().length > 0
    && value.length <= maxLength
}

function validDocumentId(value: unknown): value is string {
  return safeText(value, 128) && /^[A-Za-z0-9_-]+$/.test(value)
}

function quoteFrom(document: FirestoreDocument | null): Quote {
  if (
    !document
    || typeof document.clientId !== 'string'
    || typeof document.clientPhone !== 'string'
    || typeof document.frameId !== 'string'
    || typeof document.frameName !== 'string'
    || typeof document.frameImage !== 'string'
    || typeof document.status !== 'string'
    || !Array.isArray(document.opticianIds)
    || !document.opticianIds.every(validDocumentId)
  ) {
    throw httpError(404, 'Cette demande de devis est introuvable.')
  }
  return document as Quote
}

function responseFrom(document: FirestoreDocument | null): ResponseRecord {
  if (
    !document
    || typeof document.opticianId !== 'string'
    || typeof document.status !== 'string'
  ) {
    throw httpError(404, 'Cette proposition est introuvable.')
  }
  return document as ResponseRecord
}

function userFrom(document: FirestoreDocument | null): AppUser {
  if (!document || typeof document.role !== 'string') {
    throw httpError(403, 'Le profil utilisateur est introuvable.')
  }
  return document as AppUser
}

function assertRole(user: AppUser, role: 'client' | 'optician'): void {
  if (user.role !== role) {
    throw httpError(403, 'Cette action n’est pas autorisée pour ce compte.')
  }
}

function randomReservationCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const values = new Uint8Array(8)
  crypto.getRandomValues(values)
  return Array.from(values, value => alphabet[value % alphabet.length]).join('')
}

function validateStorageUrl(
  value: unknown,
  bucket: string,
  uid: string,
  quoteId: string,
  attachment: 'essayage' | 'ordonnance'
): value is string {
  if (typeof value !== 'string') return false

  try {
    const url = new URL(value)
    const prefix = `/v0/b/${bucket}/o/`
    if (
      url.protocol !== 'https:'
      || url.hostname !== 'firebasestorage.googleapis.com'
      || !url.pathname.startsWith(prefix)
    ) {
      return false
    }

    const objectPath = decodeURIComponent(url.pathname.slice(prefix.length))
    return objectPath === `quoteRequests/${uid}/${quoteId}/${attachment}`
  } catch {
    return false
  }
}

function notificationWrite(
  env: Env,
  event: NotificationEvent
): FirestoreWrite {
  return createNotificationWrite(env, event)
}

function scheduleOutbox(
  env: Env,
  context: ExecutionContextLike
): void {
  context.waitUntil((async () => {
    try {
      const accessToken = await getGoogleAccessToken(env)
      await drainNotificationOutbox(env, accessToken)
    } catch (error) {
      console.error('Unable to drain notification outbox:', error)
    }
  })())
}

async function createQuoteRequest(
  env: Env,
  accessToken: string,
  uid: string,
  user: AppUser,
  body: JsonRecord,
  context: ExecutionContextLike
): Promise<Response> {
  assertRole(user, 'client')
  const quoteId = body.quoteId
  const clientPhone = body.clientPhone
  const frameId = body.frameId
  const opticianIds = body.opticianIds

  if (
    !validDocumentId(quoteId)
    || !safeText(clientPhone, 40)
    || !/^(?:\+261|0)\d{9}$/.test(clientPhone)
    || !validDocumentId(frameId)
    || !Array.isArray(opticianIds)
    || opticianIds.length < 1
    || opticianIds.length > 3
    || !opticianIds.every(validDocumentId)
    || new Set(opticianIds).size !== opticianIds.length
  ) {
    throw httpError(400, 'Les informations de la demande sont invalides.')
  }

  const frame = await getDocument(env, accessToken, `frames/${frameId}`)
  const availableOpticianIds = frame?.availableOpticianIds
  if (
    !frame
    || !safeText(frame.name, 200)
    || !safeText(frame.imageUrl, 2048)
    || !Array.isArray(availableOpticianIds)
    || !availableOpticianIds.every(validDocumentId)
    || !opticianIds.every(id => availableOpticianIds.includes(id))
  ) {
    throw httpError(400, 'La monture ou les opticiens sélectionnés ne sont pas disponibles.')
  }

  const selectedOpticians = await Promise.all(opticianIds.map(id =>
    getDocument(env, accessToken, `opticians/${id}`)
  ))
  if (selectedOpticians.some(optician => !optician)) {
    throw httpError(400, 'Un opticien sélectionné est introuvable.')
  }

  const photoEssayageUrl = body.photoEssayageUrl
  if (
    photoEssayageUrl !== undefined
    && !validateStorageUrl(
      photoEssayageUrl,
      env.FIREBASE_STORAGE_BUCKET,
      uid,
      quoteId,
      'essayage'
    )
  ) {
    throw httpError(400, 'La photo d’essayage ne correspond pas à cette demande.')
  }

  const ordonnanceUrl = body.ordonnanceUrl
  if (
    ordonnanceUrl !== undefined
    && !validateStorageUrl(
      ordonnanceUrl,
      env.FIREBASE_STORAGE_BUCKET,
      uid,
      quoteId,
      'ordonnance'
    )
  ) {
    throw httpError(400, 'L’ordonnance ne correspond pas à cette demande.')
  }

  const ordonnanceContentType = body.ordonnanceContentType
  const ordonnanceFileName = body.ordonnanceFileName
  if (
    ordonnanceUrl !== undefined
    && (
      typeof ordonnanceContentType !== 'string'
      || !/^(image\/[a-zA-Z0-9.+-]+|application\/pdf)$/.test(ordonnanceContentType)
      || !safeText(ordonnanceFileName, 255)
    )
  ) {
    throw httpError(400, 'Les informations de l’ordonnance sont invalides.')
  }

  const now = new Date()
  const quoteFields: JsonRecord = {
    clientId: uid,
    clientPhone,
    frameId,
    frameName: frame.name,
    frameImage: frame.imageUrl,
    opticianIds,
    status: 'PENDING',
    createdAt: now,
    ...(typeof photoEssayageUrl === 'string' ? { photoEssayageUrl } : {}),
    ...(typeof ordonnanceUrl === 'string'
      ? {
          ordonnanceUrl,
          ordonnanceContentType,
          ordonnanceFileName,
        }
      : {}),
  }
  const eventWrite = await notificationWrite(env, {
    type: 'quote.created',
    quoteId,
    title: 'Nouvelle demande de devis',
    body: 'Une nouvelle demande vous est destinée.',
    opticianIds,
  })

  await commitWrites(env, accessToken, [
    await createDocumentWrite(env, `quoteRequests/${quoteId}`, quoteFields),
    eventWrite,
  ])
  scheduleOutbox(env, context)

  return Response.json({ quoteId }, { status: 201 })
}

async function addQuoteResponse(
  env: Env,
  accessToken: string,
  uid: string,
  user: AppUser,
  quoteId: string,
  body: JsonRecord,
  context: ExecutionContextLike
): Promise<Response> {
  assertRole(user, 'optician')
  if (!validDocumentId(user.opticianId) || !safeText(user.displayName, 120)) {
    throw httpError(403, 'Le profil opticien est incomplet.')
  }

  const prixMonture = body.prixMonture
  const prixVerres = body.prixVerres
  const delaiJours = body.delaiJours
  const commentaire = body.commentaire
  if (
    !Number.isSafeInteger(prixMonture)
    || Number(prixMonture) < 0
    || !Number.isSafeInteger(prixVerres)
    || Number(prixVerres) < 0
    || !Number.isInteger(delaiJours)
    || Number(delaiJours) < 1
    || (
      commentaire !== undefined
      && (
        typeof commentaire !== 'string'
        || commentaire.trim().length > 500
      )
    )
  ) {
    throw httpError(400, 'Les prix, le délai ou le commentaire sont invalides.')
  }

  const quote = quoteFrom(await getDocument(
    env,
    accessToken,
    `quoteRequests/${quoteId}`
  ))
  const opticianId = user.opticianId
  if (
    !quote.opticianIds.includes(opticianId)
    || !['PENDING', 'REPLIED'].includes(quote.status)
  ) {
    throw httpError(409, 'Cette demande ne peut plus recevoir de réponse.')
  }

  const responsePath = `quoteRequests/${quoteId}/responses/${opticianId}`
  if (await getDocument(env, accessToken, responsePath)) {
    throw httpError(409, 'Une réponse a déjà été envoyée pour cette demande.')
  }

  const responseFields: JsonRecord = {
    opticianId,
    opticianName: user.displayName,
    prixMonture,
    prixVerres,
    delaiJours,
    ...(typeof commentaire === 'string' && commentaire.trim()
      ? { commentaire: commentaire.trim() }
      : {}),
    status: 'PENDING',
    createdAt: new Date(),
  }
  const writes: FirestoreWrite[] = [
    await createDocumentWrite(env, responsePath, responseFields),
  ]
  writes.push(updateDocumentWrite(
    env,
    `quoteRequests/${quoteId}`,
    { status: 'REPLIED' },
    quote.updateTime
  ))
  writes.push(notificationWrite(env, {
    type: 'quote.replied',
    quoteId,
    title: 'Nouvelle réponse à votre demande',
    body: 'Un opticien a répondu à votre demande de devis.',
    userIds: [quote.clientId],
  }))

  await commitWrites(env, accessToken, writes)
  scheduleOutbox(env, context)
  return Response.json({ status: 'PENDING' }, { status: 201 })
}

async function acceptQuote(
  env: Env,
  accessToken: string,
  uid: string,
  user: AppUser,
  quoteId: string,
  body: JsonRecord,
  context: ExecutionContextLike
): Promise<Response> {
  assertRole(user, 'client')
  const opticianId = body.opticianId
  if (!validDocumentId(opticianId)) {
    throw httpError(400, 'L’identifiant de l’opticien est invalide.')
  }

  const quote = quoteFrom(await getDocument(
    env,
    accessToken,
    `quoteRequests/${quoteId}`
  ))
  if (quote.clientId !== uid) {
    throw httpError(403, 'Cette demande ne vous appartient pas.')
  }
  if (
    !['PENDING', 'REPLIED'].includes(quote.status)
    || !quote.opticianIds.includes(opticianId)
  ) {
    throw httpError(409, 'Cette demande ne peut plus accepter d’offre.')
  }

  const response = responseFrom(await getDocument(
    env,
    accessToken,
    `quoteRequests/${quoteId}/responses/${opticianId}`
  ))
  if (response.status !== 'PENDING') {
    throw httpError(409, 'Cette proposition a déjà été traitée.')
  }

  const reservationCode = randomReservationCode()
  const eventWrite = notificationWrite(env, {
    type: 'quote.accepted',
    quoteId,
    title: 'Offre acceptée',
    body: 'Le client a accepté une proposition de devis.',
    opticianIds: [opticianId],
  })
  await commitWrites(env, accessToken, [
    updateDocumentWrite(env, `quoteRequests/${quoteId}`, {
      status: 'ACCEPTED',
      acceptedOpticianId: opticianId,
      reservationCode,
      acceptedAt: new Date(),
    }, quote.updateTime),
    updateDocumentWrite(
      env,
      `quoteRequests/${quoteId}/responses/${opticianId}`,
      { status: 'ACCEPTED' },
      response.updateTime
    ),
    eventWrite,
  ])
  scheduleOutbox(env, context)
  return Response.json({ reservationCode })
}

async function rejectQuoteResponse(
  env: Env,
  accessToken: string,
  uid: string,
  user: AppUser,
  quoteId: string,
  body: JsonRecord,
  context: ExecutionContextLike
): Promise<Response> {
  assertRole(user, 'client')
  const opticianId = body.opticianId
  if (!validDocumentId(opticianId)) {
    throw httpError(400, 'L’identifiant de l’opticien est invalide.')
  }

  const quote = quoteFrom(await getDocument(
    env,
    accessToken,
    `quoteRequests/${quoteId}`
  ))
  if (quote.clientId !== uid) {
    throw httpError(403, 'Cette demande ne vous appartient pas.')
  }
  if (
    !['PENDING', 'REPLIED'].includes(quote.status)
    || !quote.opticianIds.includes(opticianId)
  ) {
    throw httpError(409, 'Cette proposition ne peut plus être refusée.')
  }

  const responses = await Promise.all(quote.opticianIds.map(id =>
    getDocument(env, accessToken, `quoteRequests/${quoteId}/responses/${id}`)
  ))
  const currentResponse = responses.find(response => response?.id === opticianId)
  if (!currentResponse || currentResponse.status !== 'PENDING') {
    throw httpError(409, 'Cette proposition a déjà été traitée.')
  }
  const allOffersRejected = responses.every(response =>
    response?.id === opticianId
    || (response !== null && response?.status === 'REJECTED')
  )

  const writes: FirestoreWrite[] = [
    updateDocumentWrite(
      env,
      `quoteRequests/${quoteId}/responses/${opticianId}`,
      { status: 'REJECTED' },
      currentResponse.updateTime
    ),
    updateDocumentWrite(
      env,
      `quoteRequests/${quoteId}`,
      { status: allOffersRejected ? 'REJECTED' : quote.status },
      quote.updateTime
    ),
  ]
  writes.push(notificationWrite(env, {
    type: 'quote.rejected',
    quoteId,
    title: 'Proposition refusée',
    body: 'Le client a refusé votre proposition.',
    opticianIds: [opticianId],
  }))

  await commitWrites(env, accessToken, writes)
  scheduleOutbox(env, context)
  return Response.json({ status: 'REJECTED' })
}

async function issuePickupInvoice(
  env: Env,
  accessToken: string,
  uid: string,
  user: AppUser,
  quoteId: string,
  body: JsonRecord,
  context: ExecutionContextLike
): Promise<Response> {
  assertRole(user, 'optician')
  if (!validDocumentId(user.opticianId) || !safeText(body.reservationCode, 8)) {
    throw httpError(400, 'Le code de retrait est invalide.')
  }

  const quote = quoteFrom(await getDocument(
    env,
    accessToken,
    `quoteRequests/${quoteId}`
  ))
  if (
    quote.acceptedOpticianId !== user.opticianId
    || quote.reservationCode !== body.reservationCode
  ) {
    throw httpError(403, 'Ce QR code ne correspond pas à votre établissement.')
  }

  if (quote.status === 'PICKED_UP' && quote.invoiceId) {
    const existing = await getDocument(env, accessToken, `invoices/${quote.invoiceId}`)
    if (!existing) {
      throw httpError(409, 'Le retrait est enregistré, mais la facture est introuvable.')
    }
    const invoice = Object.fromEntries(
      Object.entries(existing).filter(([field]) => field !== 'updateTime')
    )
    return Response.json(invoice)
  }
  if (quote.status !== 'ACCEPTED') {
    throw httpError(409, 'Cette demande n’est pas en attente de retrait.')
  }

  const response = responseFrom(await getDocument(
    env,
    accessToken,
    `quoteRequests/${quoteId}/responses/${user.opticianId}`
  ))
  if (
    response.status !== 'ACCEPTED'
    || typeof response.prixMonture !== 'number'
    || !Number.isSafeInteger(response.prixMonture)
    || typeof response.prixVerres !== 'number'
    || !Number.isSafeInteger(response.prixVerres)
    || typeof response.opticianName !== 'string'
    || typeof quote.frameId !== 'string'
    || typeof quote.frameName !== 'string'
    || typeof quote.clientPhone !== 'string'
  ) {
    throw httpError(409, 'Les données de la proposition acceptée sont invalides.')
  }

  const counter = await getDocument(env, accessToken, 'invoiceCounters/global')
  const sequenceNumber = counter
    ? Number(counter.lastSequenceNumber) + 1
    : 1
  if (!Number.isSafeInteger(sequenceNumber) || sequenceNumber < 1) {
    throw httpError(500, 'Impossible de générer un numéro de facture.')
  }

  const invoiceId = crypto.randomUUID().replace(/-/g, '')
  const now = new Date()
  const invoiceFields: JsonRecord = {
    quoteId,
    sequenceNumber,
    clientId: quote.clientId,
    clientPhone: quote.clientPhone,
    opticianId: user.opticianId,
    opticianName: response.opticianName,
    pickupCode: body.reservationCode,
    frameId: quote.frameId,
    frameName: quote.frameName,
    prixMonture: response.prixMonture,
    prixVerres: response.prixVerres,
    total: response.prixMonture + response.prixVerres,
    issuedAt: now,
  }
  const counterFields = {
    lastSequenceNumber: sequenceNumber,
    lastInvoiceId: invoiceId,
    updatedAt: now,
  }
  const eventWrite = notificationWrite(env, {
    type: 'quote.picked_up',
    quoteId,
    title: 'Retrait enregistré',
    body: 'Votre reçu est disponible dans KoloMaso.',
    userIds: [quote.clientId],
  })

  const writes: FirestoreWrite[] = [
    await createDocumentWrite(env, `invoices/${invoiceId}`, invoiceFields),
    updateDocumentWrite(env, `quoteRequests/${quoteId}`, {
      status: 'PICKED_UP',
      invoiceId,
      pickedUpAt: now,
    }, quote.updateTime),
    counter
      ? updateDocumentWrite(
          env,
          'invoiceCounters/global',
          counterFields,
          counter.updateTime
        )
      : await createDocumentWrite(env, 'invoiceCounters/global', counterFields),
    eventWrite,
  ]

  await commitWrites(env, accessToken, writes)
  scheduleOutbox(env, context)
  return Response.json({ id: invoiceId, ...invoiceFields }, { status: 201 })
}

async function registerDevice(
  env: Env,
  accessToken: string,
  uid: string,
  user: AppUser,
  body: JsonRecord
): Promise<Response> {
  const token = body.token
  const platform = body.platform
  if (
    !safeText(token, 4096)
    || token.length < 20
    || platform !== 'android'
  ) {
    throw httpError(400, 'Le token de notification ou la plateforme est invalide.')
  }

  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(token)
  )
  const deviceId = Array.from(new Uint8Array(digest), byte =>
    byte.toString(16).padStart(2, '0')
  ).join('')
  const devicePath = `notificationDevices/${deviceId}`
  const existing = await getDocument(env, accessToken, devicePath)
  const fields: JsonRecord = {
    userId: uid,
    role: user.role,
    ...(user.role === 'optician' && user.opticianId
      ? { opticianId: user.opticianId }
      : {}),
    token,
    platform,
    enabled: true,
    updatedAt: new Date(),
  }
  await commitWrites(env, accessToken, [
    existing
      ? updateDocumentWrite(env, devicePath, fields, existing.updateTime)
      : await createDocumentWrite(env, devicePath, fields),
  ])
  return Response.json({ registered: true })
}

async function unregisterDevice(
  env: Env,
  accessToken: string,
  uid: string,
  body: JsonRecord
): Promise<Response> {
  const token = body.token
  if (!safeText(token, 4096)) {
    throw httpError(400, 'Le token de notification est invalide.')
  }
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(token)
  )
  const deviceId = Array.from(new Uint8Array(digest), byte =>
    byte.toString(16).padStart(2, '0')
  ).join('')
  const device = await getDocument(env, accessToken, `notificationDevices/${deviceId}`)
  if (device?.userId === uid) {
    await commitWrites(env, accessToken, [
      deleteDocumentWrite(
        env,
        `notificationDevices/${deviceId}`,
        device.updateTime
      ),
    ])
  }
  return Response.json({ removed: true })
}

function corsHeaders(request: Request, env: Env): Headers {
  const headers = new Headers({
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  })
  const origin = request.headers.get('Origin')
  const allowedOrigins = env.ALLOWED_ORIGINS
    .split(',')
    .map(value => value.trim())
    .filter(Boolean)

  if (origin && allowedOrigins.includes(origin)) {
    headers.set('Access-Control-Allow-Origin', origin)
  }
  return headers
}

function jsonResponse(
  body: unknown,
  status: number,
  headers: Headers
): Response {
  headers.set('Content-Type', 'application/json; charset=utf-8')
  headers.set('Cache-Control', 'no-store')
  return new Response(JSON.stringify(body), { status, headers })
}

async function handleRequest(
  request: Request,
  env: Env,
  context: ExecutionContextLike
): Promise<Response> {
  const headers = corsHeaders(request, env)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }

  const url = new URL(request.url)
  if (request.method === 'GET' && url.pathname === '/healthz') {
    return jsonResponse({ ok: true }, 200, headers)
  }
  if (request.method !== 'POST') {
    throw httpError(405, 'Méthode non autorisée.')
  }
  if (
    request.headers.has('Origin')
    && !headers.has('Access-Control-Allow-Origin')
  ) {
    throw httpError(403, 'Origine non autorisée.')
  }

  const match = url.pathname.match(
    /^\/v1\/quote-requests\/([A-Za-z0-9_-]{1,128})(?:\/(responses|accept|reject|pickup))?$/
  )
  const isQuoteCreate = url.pathname === '/v1/quote-requests'
  const isPushRegistration = url.pathname === '/v1/push/register'
  const isPushUnregistration = url.pathname === '/v1/push/unregister'
  if (!match && !isQuoteCreate && !isPushRegistration && !isPushUnregistration) {
    throw httpError(404, 'Route introuvable.')
  }

  const authorization = request.headers.get('Authorization') ?? ''
  const token = authorization.match(/^Bearer (.+)$/)?.[1]
  if (!token) {
    throw httpError(401, 'Authentification requise.')
  }

  let claims: { sub: string }
  try {
    claims = await verifyFirebaseIdToken(token, env.FIREBASE_PROJECT_ID)
  } catch {
    throw httpError(401, 'Session Firebase invalide ou expirée.')
  }

  const accessToken = await getGoogleAccessToken(env)
  const user = userFrom(await getDocument(env, accessToken, `users/${claims.sub}`))
  let result: Response

  if (isQuoteCreate) {
    result = await createQuoteRequest(
      env,
      accessToken,
      claims.sub,
      user,
      await parseRequestBody(request),
      context
    )
  } else if (isPushRegistration) {
    result = await registerDevice(
      env,
      accessToken,
      claims.sub,
      user,
      await parseRequestBody(request)
    )
  } else if (isPushUnregistration) {
    result = await unregisterDevice(
      env,
      accessToken,
      claims.sub,
      await parseRequestBody(request)
    )
  } else if (match) {
    const quoteId = match[1]
    const action = match[2]
    const body = await parseRequestBody(request)
    if (action === 'responses') {
      result = await addQuoteResponse(
        env,
        accessToken,
        claims.sub,
        user,
        quoteId,
        body,
        context
      )
    } else if (action === 'accept') {
      result = await acceptQuote(
        env,
        accessToken,
        claims.sub,
        user,
        quoteId,
        body,
        context
      )
    } else if (action === 'reject') {
      result = await rejectQuoteResponse(
        env,
        accessToken,
        claims.sub,
        user,
        quoteId,
        body,
        context
      )
    } else if (action === 'pickup') {
      result = await issuePickupInvoice(
        env,
        accessToken,
        claims.sub,
        user,
        quoteId,
        body,
        context
      )
    } else {
      throw httpError(404, 'Route introuvable.')
    }
  } else {
    throw httpError(404, 'Route introuvable.')
  }

  return new Response(result.body, {
    status: result.status,
    headers: new Headers([...result.headers, ...headers]),
  })
}

export default {
  async fetch(
    request: Request,
    env: Env,
    context: ExecutionContextLike
  ): Promise<Response> {
    const headers = corsHeaders(request, env)
    try {
      return await handleRequest(request, env, context)
    } catch (error) {
      const errorCode = typeof error === 'object'
        && error !== null
        && 'code' in error
        ? String(error.code)
        : ''
      const status = typeof error === 'object'
        && error !== null
        && 'status' in error
        && typeof error.status === 'number'
        ? (
            errorCode === 'FAILED_PRECONDITION' || errorCode === 'ABORTED'
              ? 409
              : error.status
          )
        : errorCode === 'FAILED_PRECONDITION' || errorCode === 'ABORTED'
          ? 409
          : 500
      if (status >= 500) {
        console.error('Quote API request failed:', error)
      }
      const message = error instanceof Error
        ? error.message
        : 'Une erreur inattendue est survenue.'
      return jsonResponse({ error: message }, status, headers)
    }
  },
  async scheduled(
    _controller: unknown,
    env: Env,
    context: ExecutionContextLike
  ): Promise<void> {
    context.waitUntil((async () => {
      try {
        const accessToken = await getGoogleAccessToken(env)
        await drainNotificationOutbox(env, accessToken)
      } catch (error) {
        console.error('Scheduled notification delivery failed:', error)
      }
    })())
  },
}
