import {
  collection,
  doc,
  onSnapshot,
  where,
  query,
  type Unsubscribe,
} from 'firebase/firestore'
import {
  deleteObject,
  getDownloadURL,
  ref as storageRef,
  uploadBytes,
  type StorageReference,
} from 'firebase/storage'

import { auth, db, storage } from './firebase'
import { callQuoteApi } from './quoteApi'

import type { QuoteRequest, QuoteResponse } from '@/types/quote'
import { prepareFileForUpload } from '@/utils/fileConverters'

const quoteRequestsCollection = collection(db, 'quoteRequests')
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024

function responsesCollection(quoteId: string) {
  return collection(db, 'quoteRequests', quoteId, 'responses')
}

async function uploadAttachment(
  clientId: string,
  quoteId: string,
  kind: 'essayage' | 'ordonnance',
  file: File,
  uploadedReferences: StorageReference[]
) {
  const content = await prepareFileForUpload(file)
  if (content.size > MAX_ATTACHMENT_SIZE) {
    throw new Error('La pièce jointe dépasse la taille maximale de 10 Mo.')
  }

  const contentType = content.type || file.type || 'application/octet-stream'
  const reference = storageRef(
    storage,
    `quoteRequests/${clientId}/${quoteId}/${kind}`
  )
  await uploadBytes(reference, content, { contentType })
  uploadedReferences.push(reference)

  return {
    url: await getDownloadURL(reference),
    contentType,
  }
}

export async function createQuoteRequest(
  data: Omit<QuoteRequest, 'id' | 'createdAt' | 'status' | 'clientId'>,
  attachments: { photoEssayage?: File | null; ordonnance?: File | null } = {}
): Promise<{ quoteId: string; photoEssayageUploadFailed: boolean }> {
  if (
    data.opticianIds.length < 1
    || data.opticianIds.length > 3
    || new Set(data.opticianIds).size !== data.opticianIds.length
    || data.opticianIds.some(id => !id.trim())
  ) {
    throw new Error('Une demande doit cibler entre 1 et 3 opticiens.')
  }
  if (!/^(?:\+261|0)\d{9}$/.test(data.clientPhone)) {
    throw new Error('Le numéro de téléphone malgache est invalide.')
  }
  const clientId = auth.currentUser?.uid
  if (!clientId) {
    throw new Error('Connectez-vous pour créer une demande de devis.')
  }

  const quoteId = doc(quoteRequestsCollection).id
  const uploadedReferences: StorageReference[] = []
  let photoEssayageUrl: string | undefined
  let ordonnanceUrl: string | undefined
  let ordonnanceContentType: string | undefined
  let ordonnanceFileName: string | undefined
  let photoEssayageUploadFailed = false

  try {
    const attachmentsToUpload = [
      attachments.photoEssayage,
      attachments.ordonnance,
    ].filter((file): file is File => file !== null && file !== undefined)
    if (attachmentsToUpload.some(file => file.size > MAX_ATTACHMENT_SIZE)) {
      throw new Error('Chaque pièce jointe doit faire au maximum 10 Mo avant compression.')
    }

    if (attachments.photoEssayage) {
      const referencesBeforeEssayage = uploadedReferences.length
      try {
        const upload = await uploadAttachment(
          clientId,
          quoteId,
          'essayage',
          attachments.photoEssayage,
          uploadedReferences
        )
        photoEssayageUrl = upload.url
      } catch (error) {
        photoEssayageUploadFailed = true
        const failedReferences = uploadedReferences.splice(referencesBeforeEssayage)
        const cleanupResults = await Promise.allSettled(
          failedReferences.map(reference => deleteObject(reference))
        )
        cleanupResults.forEach(result => {
          if (result.status === 'rejected') {
            console.error('Impossible de supprimer la photo d’essayage temporaire :', result.reason)
          }
        })
        console.warn('La photo d’essayage n’a pas pu être téléversée ; le devis sera envoyé sans elle.', error)
      }
    }

    if (attachments.ordonnance) {
      const upload = await uploadAttachment(
        clientId,
        quoteId,
        'ordonnance',
        attachments.ordonnance,
        uploadedReferences
      )
      ordonnanceUrl = upload.url
      ordonnanceContentType = upload.contentType
      ordonnanceFileName = attachments.ordonnance.name
    }

    const result = await callQuoteApi<{ quoteId: string }>(
      '/v1/quote-requests',
      {
        quoteId,
        clientPhone: data.clientPhone,
        frameId: data.frameId,
        opticianIds: data.opticianIds,
        ...(photoEssayageUrl
          ? { photoEssayageUrl }
          : {}),
        ...(ordonnanceUrl
          ? {
              ordonnanceUrl,
              ordonnanceContentType,
              ordonnanceFileName,
            }
          : {}),
      }
    )
    if (result.quoteId !== quoteId) {
      throw new Error('L’API a renvoyé un identifiant de demande invalide.')
    }
    return { quoteId: result.quoteId, photoEssayageUploadFailed }
  } catch (error) {
    const cleanupResults = await Promise.allSettled(
      uploadedReferences.map(reference => deleteObject(reference))
    )
    cleanupResults.forEach(result => {
      if (result.status === 'rejected') {
        console.error('Impossible de supprimer une pièce jointe temporaire :', result.reason)
      }
    })
    throw error
  }
}

export function listenClientQuotes(
  clientId: string,
  callback: (quotes: QuoteRequest[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const requestsQuery = query(
    quoteRequestsCollection,
    where('clientId', '==', clientId)
  )

  return onSnapshot(
    requestsQuery,
    snapshot => callback(snapshot.docs.map(document => ({
      id: document.id,
      ...document.data(),
    }) as QuoteRequest)),
    onError
  )
}

export function listenOpticianQuotes(
  opticianId: string,
  callback: (quotes: QuoteRequest[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const requestsQuery = query(
    quoteRequestsCollection,
    where('opticianIds', 'array-contains', opticianId)
  )

  return onSnapshot(
    requestsQuery,
    snapshot => callback(snapshot.docs.map(document => ({
      id: document.id,
      ...document.data(),
    }) as QuoteRequest)),
    onError
  )
}

export function listenQuoteResponses(
  quoteId: string,
  callback: (responses: QuoteResponse[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  return onSnapshot(
    responsesCollection(quoteId),
    snapshot => callback(snapshot.docs.map(document => ({
      id: document.id,
      ...document.data(),
    }) as QuoteResponse)),
    onError
  )
}

export async function addQuoteResponse(
  quoteId: string,
  response: Pick<
    QuoteResponse,
    'prixMonture' | 'prixVerres' | 'delaiJours' | 'commentaire'
  >
): Promise<void> {
  if (
    !Number.isSafeInteger(response.prixMonture)
    || response.prixMonture < 0
    || !Number.isSafeInteger(response.prixVerres)
    || response.prixVerres < 0
    || !Number.isInteger(response.delaiJours)
    || response.delaiJours < 1
    || (response.commentaire?.trim().length ?? 0) > 500
  ) {
    throw new Error('Les prix et le délai saisis ne sont pas valides.')
  }

  await callQuoteApi(`/v1/quote-requests/${encodeURIComponent(quoteId)}/responses`, {
    prixMonture: response.prixMonture,
    prixVerres: response.prixVerres,
    delaiJours: response.delaiJours,
    ...(response.commentaire ? { commentaire: response.commentaire } : {}),
  })
}

export async function acceptQuote(
  quoteId: string,
  opticianId: string
): Promise<string> {
  const result = await callQuoteApi<{ reservationCode: string }>(
    `/v1/quote-requests/${encodeURIComponent(quoteId)}/accept`,
    { opticianId }
  )
  return result.reservationCode
}

export async function rejectQuoteResponse(
  quoteId: string,
  opticianId: string
): Promise<void> {
  await callQuoteApi(`/v1/quote-requests/${encodeURIComponent(quoteId)}/reject`, {
    opticianId,
  })
}
