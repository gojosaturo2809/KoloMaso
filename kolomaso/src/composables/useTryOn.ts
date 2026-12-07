import { computed, reactive } from 'vue'
import type { ComputedRef, UnwrapNestedRefs } from 'vue'

import { useFaceSession } from '@/composables/useFaceSession'
import {
  DEFAULT_OFFSET_X_PCT,
  DEFAULT_OFFSET_Y_PCT,
  DEFAULT_SCALE_PCT,
  DEFAULT_TILT_DEG,
  LANDMARK_EYE_B,
} from '@/utils/constants'
import { computeFallbackPlacement, computePlacement } from '@/utils/tryOnGeometry'
import type { Placement, TryOnAdjust } from '@/utils/tryOnGeometry'

const adjustDefaults: TryOnAdjust = {
  scalePct: DEFAULT_SCALE_PCT,
  offsetXPct: DEFAULT_OFFSET_X_PCT,
  offsetYPct: DEFAULT_OFFSET_Y_PCT,
  tiltDeg: DEFAULT_TILT_DEG,
}

interface TryOnState {
  adjust: UnwrapNestedRefs<TryOnAdjust>
  reset: () => void
  placement: ComputedRef<Placement | null>
  isFallback: ComputedRef<boolean>
}

export function useTryOn(): TryOnState {
  const faceSession = useFaceSession()
  const adjust = reactive<TryOnAdjust>({ ...adjustDefaults })

  const isFallback = computed(() => {
    const landmarks = faceSession.landmarks.value
    return !landmarks || landmarks.length <= LANDMARK_EYE_B
  })

  const placement = computed<Placement | null>(() => {
    const photo = faceSession.photo.value
    if (!photo) return null

    const landmarks = faceSession.landmarks.value
    if (landmarks && landmarks.length > LANDMARK_EYE_B) {
      return computePlacement(landmarks, photo.width, photo.height)
    }

    return computeFallbackPlacement(photo.width, photo.height)
  })

  function reset(): void {
    Object.assign(adjust, adjustDefaults)
  }

  return { adjust, reset, placement, isFallback }
}
