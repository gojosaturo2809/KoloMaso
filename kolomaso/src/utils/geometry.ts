import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

export interface FaceGeometry {
  largeurFront: number
  largeurPommettes: number
  largeurMachoire: number
  hauteurVisage: number

  ratioFront: number
  ratioPommettes: number
  ratioMachoire: number
  ratioAllongement: number
}

function mesurerDistance(
  pointA: NormalizedLandmark,
  pointB: NormalizedLandmark
): number {
  return Math.sqrt(
    Math.pow(pointA.x - pointB.x, 2) +
    Math.pow(pointA.y - pointB.y, 2)
  )
}

function mesurerLargeur(
  points: NormalizedLandmark[],
  indexGauche: number,
  indexDroit: number
): number {
  return mesurerDistance(
    points[indexGauche],
    points[indexDroit]
  )
}

export function calculerGeometrieVisage(
  points: NormalizedLandmark[]
): FaceGeometry {
  const largeurFront = mesurerLargeur(points, 103, 332)
  const largeurPommettes = mesurerLargeur(points, 234, 454)
  const largeurMachoire = mesurerLargeur(points, 172, 397)

  const hauteurVisage = mesurerDistance(
    points[10],
    points[152]
  )

  return {
    largeurFront,
    largeurPommettes,
    largeurMachoire,
    hauteurVisage,

    ratioFront: largeurFront / hauteurVisage,
    ratioPommettes: largeurPommettes / hauteurVisage,
    ratioMachoire: largeurMachoire / hauteurVisage,
    ratioAllongement: hauteurVisage / largeurPommettes,
  }
}