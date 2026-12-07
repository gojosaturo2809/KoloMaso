export type QuoteRequestStatus =
  | 'PENDING'
  | 'REPLIED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'PICKED_UP'

export type QuoteResponseStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'

export interface QuoteRequest {
  id?: string

  clientId: string
  clientPhone: string

  frameId: string
  frameName: string
  frameImage: string

  opticianIds: string[]

  photoEssayageUrl?: string
  ordonnanceUrl?: string
  ordonnanceBase64?: string
  ordonnanceContentType?: string
  ordonnanceFileName?: string
  reservationCode?: string
  acceptedOpticianId?: string
  invoiceId?: string
  pickedUpAt?: unknown

  status: QuoteRequestStatus

  createdAt?: unknown
}

export interface QuoteResponse {
  id?: string

  opticianId: string
  opticianName: string

  prixMonture: number
  prixVerres: number
  delaiJours: number

  commentaire?: string

  status: QuoteResponseStatus

  createdAt?: unknown
}

export interface QuoteInvoice {
  id?: string
  quoteId: string
  sequenceNumber: number
  clientId: string
  clientPhone: string
  opticianId: string
  opticianName: string
  pickupCode: string
  frameId: string
  frameName: string
  prixMonture: number
  prixVerres: number
  total: number
  issuedAt: unknown
}