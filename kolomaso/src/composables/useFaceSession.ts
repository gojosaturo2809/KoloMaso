import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { shallowRef } from 'vue'

import type { FaceShape } from '@/types/user'
import type { FormeScore } from '@/utils/faceShape'

interface FacePhoto {
  url: string
  width: number
  height: number
}

const photo = shallowRef<FacePhoto | null>(null)
const landmarks = shallowRef<NormalizedLandmark[] | null>(null)
const faceShape = shallowRef<FaceShape | null>(null)
const top2 = shallowRef<FormeScore[]>([])

interface FaceSession {
  photo: typeof photo
  landmarks: typeof landmarks
  faceShape: typeof faceShape
  top2: typeof top2
  setPhoto: typeof setPhoto
  setAnalysis: typeof setAnalysis
  clear: typeof clear
}

async function setPhoto(canvas: HTMLCanvasElement): Promise<void> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) {
        resolve(result)
      } else {
        reject(new Error('Impossible de créer la photo JPEG.'))
      }
    }, 'image/jpeg')
  })

  const url = URL.createObjectURL(blob)
  const previousUrl = photo.value?.url
  photo.value = { url, width: canvas.width, height: canvas.height }

  if (previousUrl) URL.revokeObjectURL(previousUrl)
}

function setAnalysis(
  faceLandmarks: NormalizedLandmark[] | null,
  shape: FaceShape | null,
  scores: FormeScore[],
): void {
  landmarks.value = faceLandmarks
  faceShape.value = shape
  top2.value = scores
}

function clear(): void {
  if (photo.value) URL.revokeObjectURL(photo.value.url)
  photo.value = null
  landmarks.value = null
  faceShape.value = null
  top2.value = []
}

export function useFaceSession(): FaceSession {
  return { photo, landmarks, faceShape, top2, setPhoto, setAnalysis, clear }
}
