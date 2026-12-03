import type { FaceShape } from '@/types/user'
import type { FaceGeometry } from './geometry'

export interface FormeScore {
  shape: FaceShape
  pourcentage: number
}

export interface FaceShapeResult {
  shape: FaceShape
  confidence: number
  scores: Record<string, number>
  top2: FormeScore[]
}

// Proximité d'une valeur par rapport à une cible : 1 = parfait, 0 = loin
function proche(valeur: number, cible: number, tolerance: number): number {
  return Math.max(0, 1 - Math.abs(valeur - cible) / tolerance)
}

export function classerFormeVisage(g: FaceGeometry): FaceShapeResult {
  // Valeurs cibles INDICATIVES : à calibrer avec tes propres photos
  const scores: Record<string, number> = {
    ovale:
      proche(g.allongement, 1.40, 0.25) * 0.5 +
      proche(g.front, 0.85, 0.2) * 0.25 +
      proche(g.machoire, 0.70, 0.2) * 0.25,

    rond:
      proche(g.allongement, 1.15, 0.2) * 0.5 +
      proche(g.machoire, 0.85, 0.2) * 0.3 +
      proche(g.front, 0.85, 0.2) * 0.2,

    carre:
      proche(g.allongement, 1.20, 0.2) * 0.4 +
      proche(g.machoire, 0.95, 0.15) * 0.4 +
      proche(g.front, 0.90, 0.2) * 0.2,

    coeur:
      proche(g.front - g.machoire, 0.25, 0.2) * 0.5 +
      proche(g.menton, 0.45, 0.2) * 0.3 +
      proche(g.allongement, 1.35, 0.25) * 0.2,
  }

const tries = Object.entries(scores).sort((a, b) => b[1] - a[1])

const top2: FormeScore[] = tries.slice(0, 2).map(([shape, score]) => ({
  shape: shape as FaceShape,
  pourcentage: Math.round(score * 100),
}))

return {
  shape: tries[0][0] as FaceShape,
  confidence: tries[0][1],
  scores,
  top2,
}
}