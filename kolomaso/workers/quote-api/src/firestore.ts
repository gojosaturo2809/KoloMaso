export type JsonRecord = Record<string, unknown>

export interface FirestoreDocument extends JsonRecord {
  id: string
  updateTime: string
}

export interface FirestoreWrite {
  update?: {
    name: string
    fields: Record<string, unknown>
  }
  updateMask?: { fieldPaths: string[] }
  currentDocument?: { exists?: boolean; updateTime?: string }
  delete?: string
}

interface Env {
  FIREBASE_PROJECT_ID: string
}

function documentName(env: Env, path: string): string {
  const segments = path.split('/').map(segment => {
    if (!segment || segment === '.' || segment === '..') {
      throw new Error('Invalid Firestore document path.')
    }
    return segment
  })

  if (segments.length % 2 !== 0) {
    throw new Error('Firestore paths must point to a document.')
  }

  return `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${segments.join('/')}`
}

function documentUrl(env: Env, path: string): string {
  const encodedPath = path
    .split('/')
    .map(segment => encodeURIComponent(segment))
    .join('/')
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/${encodedPath}`
}

function encodeValue(value: unknown): Record<string, unknown> {
  if (value === null) {
    return { nullValue: 'NULL_VALUE' }
  }
  if (value instanceof Date) {
    return { timestampValue: value.toISOString() }
  }
  if (typeof value === 'string') {
    return { stringValue: value }
  }
  if (typeof value === 'boolean') {
    return { booleanValue: value }
  }
  if (typeof value === 'number') {
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value }
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeValue) } }
  }
  if (typeof value === 'object') {
    return { mapValue: { fields: encodeFields(value as JsonRecord) } }
  }

  throw new Error('Unsupported Firestore field value.')
}

export function encodeFields(fields: JsonRecord): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, encodeValue(value)])
  )
}

function decodeValue(value: Record<string, unknown>): unknown {
  if ('nullValue' in value) return null
  if ('stringValue' in value) return value.stringValue
  if ('booleanValue' in value) return value.booleanValue
  if ('integerValue' in value) return Number(value.integerValue)
  if ('doubleValue' in value) return value.doubleValue
  if ('timestampValue' in value) return value.timestampValue
  if ('referenceValue' in value) return value.referenceValue
  if ('bytesValue' in value) return value.bytesValue

  if ('arrayValue' in value) {
    const arrayValue = value.arrayValue as { values?: Record<string, unknown>[] }
    return (arrayValue.values ?? []).map(decodeValue)
  }

  if ('mapValue' in value) {
    const mapValue = value.mapValue as { fields?: Record<string, Record<string, unknown>> }
    return decodeFields(mapValue.fields ?? {})
  }

  return undefined
}

function decodeFields(fields: Record<string, Record<string, unknown>>): JsonRecord {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, decodeValue(value)])
  )
}

function decodeDocument(document: {
  name: string
  fields?: Record<string, Record<string, unknown>>
  updateTime: string
}): FirestoreDocument {
  const id = document.name.split('/').pop()
  if (!id) {
    throw new Error('Firestore returned a document without an ID.')
  }

  return {
    ...decodeFields(document.fields ?? {}),
    id,
    updateTime: document.updateTime,
  }
}

async function readError(response: Response): Promise<Error> {
  const payload = await response.json().catch(() => null) as {
    error?: { message?: string; status?: string }
  } | null
  const message = payload?.error?.message || `Firestore request failed (${response.status}).`
  return Object.assign(new Error(message), {
    status: response.status,
    code: payload?.error?.status,
  })
}

export async function getDocument(
  env: Env,
  accessToken: string,
  path: string
): Promise<FirestoreDocument | null> {
  const response = await fetch(documentUrl(env, path), {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (response.status === 404) {
    return null
  }
  if (!response.ok) {
    throw await readError(response)
  }

  return decodeDocument(await response.json() as Parameters<typeof decodeDocument>[0])
}

export function createDocumentWrite(
  env: Env,
  path: string,
  fields: JsonRecord
): FirestoreWrite {
  return {
    update: {
      name: documentName(env, path),
      fields: encodeFields(fields),
    },
    currentDocument: { exists: false },
  }
}

export function updateDocumentWrite(
  env: Env,
  path: string,
  fields: JsonRecord,
  updateTime: string
): FirestoreWrite {
  return {
    update: {
      name: documentName(env, path),
      fields: encodeFields(fields),
    },
    updateMask: { fieldPaths: Object.keys(fields) },
    currentDocument: { updateTime },
  }
}

export function deleteDocumentWrite(
  env: Env,
  path: string,
  updateTime: string
): FirestoreWrite {
  return {
    delete: documentName(env, path),
    currentDocument: { updateTime },
  }
}

export async function commitWrites(
  env: Env,
  accessToken: string,
  writes: FirestoreWrite[]
): Promise<void> {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents:commit`
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ writes }),
  })

  if (!response.ok) {
    throw await readError(response)
  }
}

export interface QueryFilter {
  field: string
  op: 'EQUAL' | 'IN' | 'LESS_THAN_OR_EQUAL'
  value: unknown
}

export async function queryCollection(
  env: Env,
  accessToken: string,
  collectionId: string,
  filters: QueryFilter[],
  limit = 100,
  orderByField?: string
): Promise<FirestoreDocument[]> {
  const fieldFilters = filters.map(filter => ({
    fieldFilter: {
      field: { fieldPath: filter.field },
      op: filter.op,
      value: encodeValue(filter.value),
    },
  }))
  const where = fieldFilters.length === 1
    ? fieldFilters[0]
    : {
        compositeFilter: {
          op: 'AND',
          filters: fieldFilters,
        },
      }

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents:runQuery`
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where,
        limit,
        ...(orderByField
          ? {
              orderBy: [{
                field: { fieldPath: orderByField },
                direction: 'ASCENDING',
              }],
            }
          : {}),
      },
    }),
  })

  if (!response.ok) {
    throw await readError(response)
  }

  const rows = await response.json() as {
    document?: Parameters<typeof decodeDocument>[0]
  }[]
  return rows.flatMap(row => row.document ? [decodeDocument(row.document)] : [])
}
