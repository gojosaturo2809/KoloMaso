import { shallowRef } from 'vue'

import type { Frame } from '@/types/frame'

const frame = shallowRef<Frame | null>(null)
const tryOnBlob = shallowRef<Blob | null>(null)
const tryOnPreviewUrl = shallowRef<string | null>(null)
const prescriptionBlob = shallowRef<Blob | null>(null)

function setFrame(nextFrame: Frame | null): void {
  frame.value = nextFrame
}

function setTryOn(blob: Blob | null): void {
  if (tryOnPreviewUrl.value) URL.revokeObjectURL(tryOnPreviewUrl.value)

  tryOnBlob.value = blob
  tryOnPreviewUrl.value = blob ? URL.createObjectURL(blob) : null
}

function setPrescription(blob: Blob | null): void {
  prescriptionBlob.value = blob
}

function clear(): void {
  if (tryOnPreviewUrl.value) URL.revokeObjectURL(tryOnPreviewUrl.value)
  frame.value = null
  tryOnBlob.value = null
  tryOnPreviewUrl.value = null
  prescriptionBlob.value = null
}

interface QuoteDraft {
  frame: typeof frame
  tryOnBlob: typeof tryOnBlob
  tryOnPreviewUrl: typeof tryOnPreviewUrl
  prescriptionBlob: typeof prescriptionBlob
  setFrame: typeof setFrame
  setTryOn: typeof setTryOn
  setPrescription: typeof setPrescription
  clear: typeof clear
}

export function useQuoteDraft(): QuoteDraft {
  return { frame, tryOnBlob, tryOnPreviewUrl, prescriptionBlob, setFrame, setTryOn, setPrescription, clear }
}
