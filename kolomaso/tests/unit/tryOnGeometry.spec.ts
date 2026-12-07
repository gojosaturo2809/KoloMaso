import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { describe, expect, it } from 'vitest'

import {
  LANDMARK_EYE_A,
  LANDMARK_EYE_B,
} from '@/utils/constants'
import {
  computeFallbackPlacement,
  computePlacement,
  computeTransform,
} from '@/utils/tryOnGeometry'
import type { TryOnAdjust } from '@/utils/tryOnGeometry'

const neutralAdjust: TryOnAdjust = {
  scalePct: 100,
  offsetXPct: 0,
  offsetYPct: 0,
  tiltDeg: 0,
}

function landmarksAtEyes(
  xA: number,
  yA: number,
  xB: number,
  yB: number,
): NormalizedLandmark[] {
  const landmarks = Array.from({ length: LANDMARK_EYE_B + 1 }, () => ({
    x: 0,
    y: 0,
    z: 0,
    visibility: 1,
  }))

  landmarks[LANDMARK_EYE_A] = { x: xA, y: yA, z: 0, visibility: 1 }
  landmarks[LANDMARK_EYE_B] = { x: xB, y: yB, z: 0, visibility: 1 }
  return landmarks
}

describe('computePlacement', () => {
  it('calcule un angle nul quand les yeux sont alignés', () => {
    const placement = computePlacement(landmarksAtEyes(0.25, 0.4, 0.75, 0.4), 800, 600)

    expect(placement.angleRad).toBe(0)
    expect(placement.centerX).toBe(400)
    expect(placement.centerY).toBe(240)
  })

  it('calcule un angle positif lorsque le landmark B est plus bas', () => {
    const placement = computePlacement(landmarksAtEyes(0.25, 0.4, 0.75, 0.5), 800, 600)

    expect(placement.angleRad).toBeGreaterThan(0)
  })
})

describe('computeTransform', () => {
  const bounds = { w: 200, h: 80 }
  const placement = {
    centerX: 300,
    centerY: 200,
    eyeDistance: 100,
    angleRad: 0,
  }

  it('double la largeur dessinée lorsque la distance interoculaire double', () => {
    const regular = computeTransform(placement, neutralAdjust, bounds)
    const wider = computeTransform({ ...placement, eyeDistance: 200 }, neutralAdjust, bounds)

    expect(wider.scale).toBe(regular.scale * 2)
  })

  it('augmente la largeur dessinée de 10 % avec scalePct à 110', () => {
    const regular = computeTransform(placement, neutralAdjust, bounds)
    const enlarged = computeTransform(
      placement,
      { ...neutralAdjust, scalePct: 110 },
      bounds,
    )

    expect(enlarged.scale).toBeCloseTo(regular.scale * 1.1)
  })

  it('décale verticalement de 10 % de la distance interoculaire', () => {
    const transform = computeTransform(
      placement,
      { ...neutralAdjust, offsetYPct: 10 },
      bounds,
    )

    expect(transform.cy - placement.centerY).toBeCloseTo(placement.eyeDistance * 0.1)
  })
})

describe('computeFallbackPlacement', () => {
  it('centre le placement sur le visage estimé', () => {
    const placement = computeFallbackPlacement(800, 600)

    expect(placement.centerX).toBe(400)
    expect(placement.centerY).toBe(252)
    expect(placement.eyeDistance).toBeCloseTo(224)
    expect(placement.angleRad).toBe(0)
  })
})
