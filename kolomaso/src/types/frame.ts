import type { FaceShape } from './user'

export type FrameCategory =
  | 'vue'
  | 'soleil'
  | 'sport'
  | 'enfant'

export type FrameShape =
  | 'ronde'
  | 'carree'
  | 'aviateur'
  | 'papillon'
  | 'rectangulaire'

export type FrameMaterial =
  | 'metal'
  | 'acetate'
  | 'titane'

export interface FrameDimensions {
  lensWidth: number
  bridge: number
  temple: number
}

export interface Frame {
  id: string
  name: string
  brand: string
  category: FrameCategory
  shape: FrameShape
  material: FrameMaterial
  color: string
  priceMga: number
  imageUrl: string
  recommendedFor: FaceShape[]
  availableOpticianIds: string[]
  dimensions: FrameDimensions
}