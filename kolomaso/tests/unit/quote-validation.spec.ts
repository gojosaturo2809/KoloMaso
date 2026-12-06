import { describe, expect, test } from 'vitest';

import {
  isValidEmail,
  isValidMalagasyPhone,
  normalizeMalagasyPhone,
} from '@/utils/validation';
import {
  createQuotePickupQrPayload,
  parseQuotePickupQrPayload,
} from '@/utils/quotePickup';

describe('quote form validation', () => {
  test('normalizes and validates Malagasy phone numbers', () => {
    expect(normalizeMalagasyPhone('034 12 345 67')).toBe('0341234567');
    expect(isValidMalagasyPhone('034 12 345 67')).toBe(true);
    expect(isValidMalagasyPhone('+261 34 12 345 67')).toBe(true);
    expect(isValidMalagasyPhone('12345')).toBe(false);
  });

  test('validates email format before authentication', () => {
    expect(isValidEmail('client@example.mg')).toBe(true);
    expect(isValidEmail('client@')).toBe(false);
  });

  test('encodes and rejects malformed pickup QR payloads', () => {
    const qrValue = createQuotePickupQrPayload('quote_123', 'ABCD2345');
    expect(parseQuotePickupQrPayload(qrValue)).toEqual({
      quoteId: 'quote_123',
      reservationCode: 'ABCD2345',
    });
    expect(parseQuotePickupQrPayload(`${qrValue}|extra`)).toBeNull();
    expect(parseQuotePickupQrPayload('https://example.com')).toBeNull();
  });
});
