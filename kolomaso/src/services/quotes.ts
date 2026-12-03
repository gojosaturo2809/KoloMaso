import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type QuerySnapshot,
  type Unsubscribe,
} from 'firebase/firestore'

import { db } from './firebase'

import type {
  QuoteRequest,
  QuoteResponse,
} from '@/types/quote'

// =====================================================
// COLLECTIONS
// =====================================================

const quoteRequestsCollection = collection(db, 'quoteRequests')

function responsesCollection(quoteId: string) {
  return collection(
    db,
    'quoteRequests',
    quoteId,
    'responses'
  )
}

// =====================================================
// 1. CRÉER UNE DEMANDE
// =====================================================

export async function createQuoteRequest(
  data: Omit<QuoteRequest, 'id' | 'createdAt' | 'status'>
) {
  const document = {
    ...data,
    status: 'PENDING',
    createdAt: new Date(),
  }

  const reference = await addDoc(
    quoteRequestsCollection,
    document
  )

  return reference.id
}

// =====================================================
// 2. ÉCOUTER LES DEMANDES DU CLIENT
// =====================================================

export function listenClientQuotes(
  clientId: string,
  callback: (quotes: QuoteRequest[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const q = query(
    quoteRequestsCollection,
    where('clientId', '==', clientId)
  )

  const handleSnapshot = (snapshot: QuerySnapshot) => {
    const quotes: QuoteRequest[] = snapshot.docs.map(
      (document) => ({
        id: document.id,
        ...document.data(),
      }) as QuoteRequest
    )

    callback(quotes)
  }

  return onError
    ? onSnapshot(q, handleSnapshot, onError)
    : onSnapshot(q, handleSnapshot)
}

// =====================================================
// 3. ÉCOUTER LES DEMANDES D'UN OPTICIEN
// =====================================================

export function listenOpticianQuotes(
  opticianId: string,
  callback: (quotes: QuoteRequest[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const q = query(
    quoteRequestsCollection,
    where('opticianIds', 'array-contains', opticianId)
  )

  const handleSnapshot = (snapshot: QuerySnapshot) => {
    const quotes: QuoteRequest[] = snapshot.docs.map(
      (document) => ({
        id: document.id,
        ...document.data(),
      }) as QuoteRequest
    )

    callback(quotes)
  }

  return onError
    ? onSnapshot(q, handleSnapshot, onError)
    : onSnapshot(q, handleSnapshot)
}

// =====================================================
// 4. ÉCOUTER LES RÉPONSES D'UNE DEMANDE
// =====================================================

export function listenQuoteResponses(
  quoteId: string,
  callback: (responses: QuoteResponse[]) => void
): Unsubscribe {
  return onSnapshot(
    responsesCollection(quoteId),
    (snapshot) => {
      const responses: QuoteResponse[] =
        snapshot.docs.map(
          (document) => ({
            id: document.id,
            ...document.data(),
          }) as QuoteResponse
        )

      callback(responses)
    }
  )
}

// =====================================================
// 5. RÉPONDRE À UNE DEMANDE
// =====================================================

export async function addQuoteResponse(
  quoteId: string,
  response: Omit<
    QuoteResponse,
    'id' | 'createdAt' | 'status'
  >
) {
  const responseReference = doc(
    responsesCollection(quoteId),
    response.opticianId
  )

  await setDoc(responseReference, {
    ...response,
    status: 'PENDING',
    createdAt: new Date(),
  })
}
// =====================================================
// 6. ACCEPTER UNE OFFRE
// =====================================================

export async function acceptQuote(
  quoteId: string,
  opticianId: string
) {
  const quoteRequestReference = doc(
    db,
    'quoteRequests',
    quoteId
  )

  await updateDoc(quoteRequestReference, {
    status: 'ACCEPTED',
    acceptedOpticianId: opticianId,
    acceptedAt: new Date(),
  })

  const responseReference = doc(
    responsesCollection(quoteId),
    opticianId
  )

  await updateDoc(responseReference, {
    status: 'ACCEPTED',
  })
}