export type QuoteRequestStatus =
  | 'PENDING'
  | 'REPLIED'
  | 'ACCEPTED'
  | 'REJECTED'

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