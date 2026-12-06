const PICKUP_QR_PREFIX = 'KOLOMASO|PICKUP|1'
const RESERVATION_CODE_PATTERN = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/
const QUOTE_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/

export interface QuotePickupQrPayload {
  quoteId: string
  reservationCode: string
}

export function createQuotePickupQrPayload(
  quoteId: string,
  reservationCode: string
): string {
  return `${PICKUP_QR_PREFIX}|${quoteId}|${reservationCode}`
}

export function parseQuotePickupQrPayload(
  value: string
): QuotePickupQrPayload | null {
  const [prefix, purpose, version, quoteId, reservationCode, ...extra] = value.split('|')
  if (
    `${prefix}|${purpose}|${version}` !== PICKUP_QR_PREFIX
    || extra.length
    || !QUOTE_ID_PATTERN.test(quoteId ?? '')
    || !RESERVATION_CODE_PATTERN.test(reservationCode ?? '')
  ) {
    return null
  }

  return { quoteId, reservationCode }
}
