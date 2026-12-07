import { describe, expect, it } from 'vitest'

import { computeAlphaBounds } from '@/utils/frameBounds'

function imageWithOpaquePixels(
  width: number,
  height: number,
  opaquePixels: { x: number; y: number }[],
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4)

  for (const { x, y } of opaquePixels) {
    data[(y * width + x) * 4 + 3] = 255
  }

  return data
}

describe('computeAlphaBounds', () => {
  it('retourne null pour une image vide', () => {
    const data = imageWithOpaquePixels(4, 3, [])

    expect(computeAlphaBounds(data, 4, 3)).toBeNull()
  })

  it('retourne la boîte d’un rectangle au milieu de l’image', () => {
    const pixels = [
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 1, y: 2 },
      { x: 2, y: 2 },
    ]

    expect(computeAlphaBounds(imageWithOpaquePixels(5, 4, pixels), 5, 4)).toEqual({
      x: 1,
      y: 1,
      w: 2,
      h: 2,
    })
  })

  it('inclut les pixels collés au bord', () => {
    const pixels = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ]

    expect(computeAlphaBounds(imageWithOpaquePixels(4, 3, pixels), 4, 3)).toEqual({
      x: 0,
      y: 0,
      w: 2,
      h: 2,
    })
  })
})
