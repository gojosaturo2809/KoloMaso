import type { FaceShape } from '@/types/user'
import type { FaceGeometry } from './geometry'

export interface FaceShapeResult {
  shape: FaceShape
  confidence: number
}

export function classerFormeVisage(
  geometrie: FaceGeometry
): FaceShapeResult {
  const {
    ratioFront,
    ratioPommettes,
    ratioMachoire,
    ratioAllongement,
  } = geometrie

  if (
    ratioAllongement >= 1.45 &&
    ratioPommettes >= ratioFront &&
    ratioPommettes >= ratioMachoire
  ) {
    return {
      shape: 'ovale',
      confidence: 0.85,
    }
  }

  if (
    ratioAllongement < 1.35 &&
    Math.abs(ratioPommettes - ratioMachoire) < 0.08
  ) {
    return {
      shape: 'rond',
      confidence: 0.80,
    }
  }

  if (
    ratioMachoire >= 0.48 &&
    ratioPommettes >= 0.48 &&
    ratioAllongement < 1.45
  ) {
    return {
      shape: 'carre',
      confidence: 0.80,
    }
  }

  if (ratioFront > ratioMachoire + 0.08) {
    return {
      shape: 'coeur',
      confidence: 0.78,
    }
  }

  if (ratioAllongement >= 1.40) {
    return {
      shape: 'ovale',
      confidence: 0.65,
    }
  }

  return {
    shape: 'rond',
    confidence: 0.60,
  }
}