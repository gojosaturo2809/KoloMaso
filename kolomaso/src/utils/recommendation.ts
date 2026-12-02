import type { FaceShape } from '@/types/user'
import type { FrameShape } from '@/types/frame'

const recommandations: Record<FaceShape, FrameShape[]> = {
  ovale: ['rectangulaire', 'carree', 'aviateur'],
  rond: ['rectangulaire', 'carree', 'aviateur'],
  carre: ['ronde', 'aviateur', 'papillon'],
  coeur: ['ronde', 'papillon', 'aviateur'],
}

export function obtenirFormesMonturesRecommandees(
  formeVisage: FaceShape
): FrameShape[] {
  return recommandations[formeVisage] ?? []
}

export function estMontureRecommandee(
  formeVisage: FaceShape,
  formeMonture: FrameShape
): boolean {
  return recommandations[formeVisage]?.includes(formeMonture) ?? false
}