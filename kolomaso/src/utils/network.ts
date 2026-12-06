export function isNetworkError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return false
  }

  return ['unavailable', 'network-request-failed', 'deadline-exceeded']
    .includes(String(error.code))
}
