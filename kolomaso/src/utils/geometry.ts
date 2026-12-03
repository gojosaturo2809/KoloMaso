import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

export interface FaceGeometry {
  allongement: number // hauteur / pommettes
  front: number       // front / pommettes
  machoire: number    // mâchoire / pommettes
  menton: number      // largeur au menton / pommettes
}

function distance(
  a: NormalizedLandmark,
  b: NormalizedLandmark,
  width: number,
  height: number
): number {
  const dx = (a.x - b.x) * width
  const dy = (a.y - b.y) * height
  return Math.hypot(dx, dy)
}

export function calculerGeometrieVisage(
  p: NormalizedLandmark[],
  width: number,
  height: number
): FaceGeometry {
  const d = (i: number, j: number) => distance(p[i], p[j], width, height)

  const pommettes = d(234, 454)
  const front = d(103, 332)
  const machoire = d(172, 397)
  const menton = d(149, 378)
  const hauteur = d(10, 152)

  return {
    allongement: hauteur / pommettes,
    front: front / pommettes,
    machoire: machoire / pommettes,
    menton: menton / pommettes,
  }
}