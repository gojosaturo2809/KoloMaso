import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

import {
  DEGREES_TO_RADIANS,
  FALLBACK_CENTER_Y_RATIO,
  FALLBACK_EYE_DISTANCE_RATIO,
  FRAME_WIDTH_TO_EYE_DISTANCE,
  LANDMARK_EYE_A,
  LANDMARK_EYE_B,
  MIDPOINT_DIVISOR,
  PERCENT_DIVISOR,
} from '@/utils/constants'

export interface Placement {
  centerX: number
  centerY: number
  eyeDistance: number
  angleRad: number
}

export interface TryOnAdjust {
  scalePct: number
  offsetXPct: number
  offsetYPct: number
  tiltDeg: number
}

export interface FrameTransform {
  cx: number
  cy: number
  scale: number
  rotationRad: number
}

export function computePlacement(
  landmarks: NormalizedLandmark[],
  width: number,
  height: number,
): Placement {
  const landmarkA = landmarks[LANDMARK_EYE_A]
  const landmarkB = landmarks[LANDMARK_EYE_B]
  const xA = landmarkA.x * width
  const yA = landmarkA.y * height
  const xB = landmarkB.x * width
  const yB = landmarkB.y * height
  const deltaX = xB - xA
  const deltaY = yB - yA

  return {
    centerX: (xA + xB) / MIDPOINT_DIVISOR,
    centerY: (yA + yB) / MIDPOINT_DIVISOR,
    eyeDistance: Math.hypot(deltaX, deltaY),
    angleRad: Math.atan2(deltaY, deltaX),
  }
}

export function computeFallbackPlacement(width: number, height: number): Placement {
  return {
    centerX: width / 2,
    centerY: FALLBACK_CENTER_Y_RATIO * height,
    eyeDistance: FALLBACK_EYE_DISTANCE_RATIO * width,
    angleRad: 0,
  }
}

export function computeTransform(
  placement: Placement,
  adjust: TryOnAdjust,
  bounds: { w: number; h: number },
): FrameTransform {
  const drawnWidth =
    placement.eyeDistance *
    FRAME_WIDTH_TO_EYE_DISTANCE *
    (adjust.scalePct / PERCENT_DIVISOR)

  return {
    cx: placement.centerX + placement.eyeDistance * (adjust.offsetXPct / PERCENT_DIVISOR),
    cy: placement.centerY + placement.eyeDistance * (adjust.offsetYPct / PERCENT_DIVISOR),
    scale: drawnWidth / bounds.w,
    rotationRad: placement.angleRad + adjust.tiltDeg * DEGREES_TO_RADIANS,
  }
}
