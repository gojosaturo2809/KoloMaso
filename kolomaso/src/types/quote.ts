export type QuoteStatus =
  | 'pending'
  | 'quoted'
  | 'accepted'

export interface Quote {
  id: string
  clientId: string
  clientName: string
  clientPhone: string
  frameId: string
  frameName: string
  frameImageUrl: string
  prescriptionUrl: string
  tryOnPhotoUrl?: string
  targetOpticianIds: string[]
  notes?: string
  status: QuoteStatus
  acceptedResponseId?: string
  reservationCode?: string
  createdAt: string
}

export interface QuoteResponse {
  id: string
  quoteId: string
  opticianId: string
  opticianName: string
  framePriceMga: number
  lensesPriceMga: number
  totalPriceMga: number
  deliveryDays: number
  opticianComment?: string
  createdAt: string
}