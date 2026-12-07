import quoteWorker from '../../workers/quote-api/src/index'

const env = {
  FIREBASE_PROJECT_ID: 'kolomaso',
  FIREBASE_STORAGE_BUCKET: 'kolomaso.firebasestorage.app',
  FIREBASE_SERVICE_ACCOUNT_JSON: '',
  ALLOWED_ORIGINS: 'http://localhost:5173',
}

function context() {
  return { waitUntil: vi.fn() }
}

describe('quote API worker', () => {
  it('serves the health check', async () => {
    const response = await quoteWorker.fetch(
      new Request('https://quotes.example/healthz'),
      env,
      context()
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ ok: true })
  })

  it('rejects requests from origins that are not configured', async () => {
    const response = await quoteWorker.fetch(
      new Request('https://quotes.example/v1/quote-requests', {
        method: 'POST',
        headers: {
          Origin: 'https://untrusted.example',
          'Content-Type': 'application/json',
        },
        body: '{}',
      }),
      env,
      context()
    )

    expect(response.status).toBe(403)
  })

  it('requires Firebase authentication for quote mutations', async () => {
    const response = await quoteWorker.fetch(
      new Request('https://quotes.example/v1/quote-requests', {
        method: 'POST',
        headers: {
          Origin: 'http://localhost:5173',
          'Content-Type': 'application/json',
        },
        body: '{}',
      }),
      env,
      context()
    )

    expect(response.status).toBe(401)
  })
})
