import { auth } from '@/services/firebase'

interface ApiErrorResponse {
  error?: string
}

const apiBaseUrl = import.meta.env.VITE_QUOTE_API_URL?.replace(/\/+$/, '')

export async function callQuoteApi<T>(
  path: string,
  payload: Record<string, unknown>
): Promise<T> {
  if (!apiBaseUrl) {
    throw new Error('L’API sécurisée des devis n’est pas configurée.')
  }

  const user = auth.currentUser
  if (!user) {
    throw new Error('Connectez-vous pour effectuer cette action.')
  }

  const idToken = await user.getIdToken()
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const result = await response.json().catch(() => null) as ApiErrorResponse | T | null
  if (!response.ok) {
    const message = result
      && typeof result === 'object'
      && 'error' in result
      && typeof result.error === 'string'
      ? result.error
      : 'Impossible de contacter le service des devis.'
    throw new Error(message)
  }

  if (result === null) {
    throw new Error('Le service des devis a renvoyé une réponse invalide.')
  }
  return result as T
}
