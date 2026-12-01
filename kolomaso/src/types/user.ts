export type UserRole = 'client' | 'optician'

export type FaceShape =
  | 'ovale'
  | 'rond'
  | 'carre'
  | 'coeur'

export interface AppUser {
  uid: string
  email: string
  displayName: string
  phone?: string
  city?: string
  role: UserRole
  opticianId?: string
  savedFaceShape?: FaceShape
  maxBudget?: number
  fcmToken?: string
  createdAt: string
}