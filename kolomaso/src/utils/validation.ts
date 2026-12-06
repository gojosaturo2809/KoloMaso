export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function normalizeMalagasyPhone(value: string): string {
  return value.trim().replace(/[\s().-]/g, '')
}

export function isValidMalagasyPhone(value: string): boolean {
  return /^(?:\+261|0)\d{9}$/.test(normalizeMalagasyPhone(value))
}
