import type { FaceShape } from '@/types/user'
import type { FrameShape } from '@/types/frame'
import type { FormeScore } from '@/utils/faceShape'

const recommandations: Record<FaceShape, FrameShape[]> = {
  ovale: ['rectangulaire', 'carree', 'aviateur'],
  rond: ['rectangulaire', 'carree', 'aviateur'],
  carre: ['ronde', 'aviateur', 'papillon'],
  coeur: ['ronde', 'papillon', 'aviateur'],
}

const formesMontures: FrameShape[] = [
  'ronde',
  'carree',
  'aviateur',
  'papillon',
  'rectangulaire',
]

const formesVisage: FaceShape[] = ['ovale', 'rond', 'carre', 'coeur']
export const SEUIL_RECOMMANDATION_FORTE = 70

function estFormeVisage(value: unknown): value is FaceShape {
  return (
    typeof value === 'string' &&
    formesVisage.some(forme => forme === value)
  )
}

export function obtenirFormesMonturesRecommandees(
  formeVisage: FaceShape
): FrameShape[] {
  return recommandations[formeVisage]
}

export function estMontureRecommandee(
  formeVisage: FaceShape,
  formeMonture: FrameShape
): boolean {
  return recommandations[formeVisage].includes(formeMonture)
}

export function estFormeMonture(value: unknown): value is FrameShape {
  return (
    typeof value === 'string' &&
    formesMontures.some(forme => forme === value)
  )
}

export function lireScoresVisage(values: unknown): FormeScore[] {
  const entries = Array.isArray(values) ? values : values ? [values] : []

  return entries.flatMap(value => {
    if (typeof value !== 'string') return []

    const [shape, rawPercentage] = value.split(':')
    const pourcentage = Number(rawPercentage)

    if (
      !estFormeVisage(shape) ||
      rawPercentage?.trim() === '' ||
      !Number.isFinite(pourcentage) ||
      pourcentage < 0 ||
      pourcentage > 100
    ) {
      return []
    }

    return [{ shape, pourcentage }]
  })
}

export function estFortementRecommandee(
  formesRecommandees: FaceShape[],
  scoresVisage: FormeScore[]
): boolean {
  return scoresVisage.some(
    ({ shape, pourcentage }) =>
      pourcentage >= SEUIL_RECOMMANDATION_FORTE &&
      formesRecommandees.includes(shape)
  )
}

export function recommanderMontures(
  formes: { shape: FaceShape; pourcentage: number }[]
): FrameShape[] {
  const points = new Map<FrameShape, number>()

  for (const { shape, pourcentage } of formes) {
    const liste = obtenirFormesMonturesRecommandees(shape)

    liste.forEach((monture, rang) => {
      // Premier de la liste = plus de poids
      const poids = pourcentage * (liste.length - rang)
      points.set(monture, (points.get(monture) ?? 0) + poids)
    })
  }

  return [...points.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([monture]) => monture)
}