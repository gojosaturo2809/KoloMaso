import {
  doc,
  getDoc,
} from 'firebase/firestore'

import { db } from './firebase'
import { callQuoteApi } from './quoteApi'
import type { QuoteInvoice } from '@/types/quote'

export async function issuePickupInvoice(
  quoteId: string,
  reservationCode: string
): Promise<QuoteInvoice & { id: string }> {
  return callQuoteApi<QuoteInvoice & { id: string }>(
    `/v1/quote-requests/${encodeURIComponent(quoteId)}/pickup`,
    { reservationCode }
  )
}

export async function getInvoiceById(
  invoiceId: string
): Promise<(QuoteInvoice & { id: string }) | null> {
  const snapshot = await getDoc(doc(db, 'invoices', invoiceId))
  if (!snapshot.exists()) {
    return null
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as QuoteInvoice & { id: string }
}
