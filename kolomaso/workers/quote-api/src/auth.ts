interface Env {
  FIREBASE_PROJECT_ID: string
  FIREBASE_SERVICE_ACCOUNT_JSON: string
}

interface FirebaseClaims {
  sub: string
}

interface ServiceAccount {
  client_email: string
  private_key: string
}

interface JwtKey extends JsonWebKey {
  kid: string
  kty: string
  alg?: string
  use?: string
  n: string
  e: string
}

let firebaseKeys: { expiresAt: number; keys: JwtKey[] } | undefined
let googleToken: { expiresAt: number; value: string } | undefined

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const decoded = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
  return Uint8Array.from(decoded, character => character.charCodeAt(0))
}

function encodeBase64Url(value: Uint8Array | string): string {
  const bytes = typeof value === 'string'
    ? new TextEncoder().encode(value)
    : value
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
}

function parseJsonSegment<T>(value: string): T {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value))) as T
}

function pemToBytes(pem: string): Uint8Array {
  const base64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s/g, '')
  return Uint8Array.from(atob(base64), character => character.charCodeAt(0))
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)
  return buffer
}

async function loadFirebaseKeys(): Promise<JwtKey[]> {
  if (firebaseKeys && firebaseKeys.expiresAt > Date.now()) {
    return firebaseKeys.keys
  }

  const response = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
  if (!response.ok) {
    throw new Error('Unable to load Firebase authentication keys.')
  }

  const payload = await response.json() as { keys: JwtKey[] }
  const cacheControl = response.headers.get('cache-control') ?? ''
  const maxAge = Number(cacheControl.match(/max-age=(\d+)/)?.[1] ?? 3600)
  firebaseKeys = {
    expiresAt: Date.now() + maxAge * 1000,
    keys: payload.keys,
  }
  return payload.keys
}

export async function verifyFirebaseIdToken(
  token: string,
  projectId: string
): Promise<FirebaseClaims> {
  const parts = token.split('.')
  if (parts.length !== 3) {
    throw new Error('Invalid Firebase ID token.')
  }

  const header = parseJsonSegment<{ alg?: string; kid?: string }>(parts[0])
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid Firebase ID token header.')
  }

  const key = (await loadFirebaseKeys()).find(candidate => candidate.kid === header.kid)
  if (!key) {
    firebaseKeys = undefined
    throw new Error('Firebase ID token signing key was not found.')
  }

  const publicKey = await crypto.subtle.importKey(
    'jwk',
    key,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  )
  const validSignature = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    publicKey,
    toArrayBuffer(decodeBase64Url(parts[2])),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  )
  if (!validSignature) {
    throw new Error('Invalid Firebase ID token signature.')
  }

  const claims = parseJsonSegment<{
    aud?: string
    auth_time?: number
    exp?: number
    iat?: number
    iss?: string
    sub?: string
  }>(parts[1])
  const now = Math.floor(Date.now() / 1000)
  if (
    claims.aud !== projectId
    || claims.iss !== `https://securetoken.google.com/${projectId}`
    || !claims.sub
    || claims.sub.length > 128
    || !claims.exp
    || claims.exp <= now
    || !claims.iat
    || claims.iat > now + 60
    || !claims.auth_time
    || claims.auth_time > now + 60
  ) {
    throw new Error('Firebase ID token claims are invalid.')
  }

  return { sub: claims.sub }
}

export async function getGoogleAccessToken(env: Env): Promise<string> {
  if (googleToken && googleToken.expiresAt > Date.now() + 60_000) {
    return googleToken.value
  }

  let account: ServiceAccount
  try {
    account = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON) as ServiceAccount
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.')
  }

  if (!account.client_email || !account.private_key) {
    throw new Error('Firebase service account credentials are incomplete.')
  }

  const now = Math.floor(Date.now() / 1000)
  const header = encodeBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claims = encodeBase64Url(JSON.stringify({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/cloud-platform',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }))
  const unsignedAssertion = `${header}.${claims}`
  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    toArrayBuffer(pemToBytes(account.private_key)),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    new TextEncoder().encode(unsignedAssertion)
  )
  const assertion = `${unsignedAssertion}.${encodeBase64Url(new Uint8Array(signature))}`
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })

  if (!response.ok) {
    throw new Error('Unable to authenticate with the Firebase service account.')
  }

  const result = await response.json() as {
    access_token: string
    expires_in: number
  }
  googleToken = {
    value: result.access_token,
    expiresAt: Date.now() + result.expires_in * 1000,
  }
  return result.access_token
}
