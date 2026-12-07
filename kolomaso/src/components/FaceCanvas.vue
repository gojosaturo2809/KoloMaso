<template>
  <div class="face-canvas" :style="canvasRatioStyle">
    <canvas
      ref="canvasElement"
      :width="photoWidth"
      :height="photoHeight"
      aria-label="Photo avec monture essayée virtuellement"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerEnd"
      @pointercancel="handlePointerEnd"
      @lostpointercapture="handlePointerEnd"
    />

    <ion-skeleton-text
      v-if="isLoading"
      class="loading-skeleton"
      animated
      aria-label="Chargement de l’essayage"
    />

    <ion-text v-if="errorMessage" class="error-message" color="danger">
      {{ errorMessage }}
    </ion-text>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { IonSkeletonText, IonText } from '@ionic/vue'

import { loadFrameImage } from '@/utils/frameBounds'
import type { LoadedFrame } from '@/utils/frameBounds'
import { PERCENT_DIVISOR } from '@/utils/constants'
import { computeTransform } from '@/utils/tryOnGeometry'
import type { Placement, TryOnAdjust } from '@/utils/tryOnGeometry'

const props = defineProps<{
  photoUrl: string
  photoWidth: number
  photoHeight: number
  frameUrl: string
  placement: Placement
  adjust: TryOnAdjust
}>()

const emit = defineEmits<{
  'update:adjust': [adjust: TryOnAdjust]
  ready: []
  error: [error: Error]
}>()

const canvasElement = ref<HTMLCanvasElement | null>(null)
const photoImage = shallowRef<HTMLImageElement | null>(null)
const loadedFrame = shallowRef<LoadedFrame | null>(null)
const isLoading = ref(true)
const errorMessage = ref<string | null>(null)
const canvasRatioStyle = computed(() => ({
  aspectRatio: `${props.photoWidth} / ${props.photoHeight}`,
}))

let pendingFrame: number | null = null
let loadGeneration = 0
let readyEmitted = false
let activePointerId: number | null = null
let previousPointerX = 0
let previousPointerY = 0

function loadPhotoImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Impossible de charger la photo du visage.'))
    image.src = url
  })
}

function reportError(error: unknown): void {
  const normalizedError = error instanceof Error ? error : new Error('Impossible de dessiner l’essayage.')
  errorMessage.value = normalizedError.message
  isLoading.value = false
  emit('error', normalizedError)
}

function draw(): void {
  const canvas = canvasElement.value
  const photo = photoImage.value
  const frame = loadedFrame.value
  if (!canvas || !photo || !frame || errorMessage.value) return

  const context = canvas.getContext('2d')
  if (!context) {
    reportError(new Error('Impossible de créer le canvas de l’essayage.'))
    return
  }

  try {
    context.clearRect(0, 0, props.photoWidth, props.photoHeight)
    context.drawImage(photo, 0, 0, props.photoWidth, props.photoHeight)

    const transform = computeTransform(props.placement, props.adjust, frame.bounds)
    context.save()
    try {
      context.translate(transform.cx, transform.cy)
      context.rotate(transform.rotationRad)
      context.drawImage(
        frame.img,
        -frame.centerX * transform.scale,
        -frame.centerY * transform.scale,
        frame.img.width * transform.scale,
        frame.img.height * transform.scale,
      )
    } finally {
      context.restore()
    }

    if (!readyEmitted) {
      readyEmitted = true
      emit('ready')
    }
  } catch (error) {
    reportError(error)
  }
}

function scheduleDraw(): void {
  if (pendingFrame !== null) return

  pendingFrame = requestAnimationFrame(() => {
    pendingFrame = null
    draw()
  })
}

async function loadImages(): Promise<void> {
  const generation = ++loadGeneration
  isLoading.value = true
  errorMessage.value = null
  readyEmitted = false
  photoImage.value = null
  loadedFrame.value = null

  try {
    const [photo, frame] = await Promise.all([
      loadPhotoImage(props.photoUrl),
      loadFrameImage(props.frameUrl),
    ])

    if (generation !== loadGeneration) return

    photoImage.value = photo
    loadedFrame.value = frame
    isLoading.value = false
    scheduleDraw()
  } catch (error) {
    if (generation === loadGeneration) reportError(error)
  }
}

function handlePointerDown(event: PointerEvent): void {
  if (!loadedFrame.value || errorMessage.value) return

  activePointerId = event.pointerId
  previousPointerX = event.clientX
  previousPointerY = event.clientY
  canvasElement.value?.setPointerCapture(event.pointerId)
  event.preventDefault()
}

function handlePointerMove(event: PointerEvent): void {
  if (activePointerId !== event.pointerId) return

  const canvas = canvasElement.value
  const bounds = canvas?.getBoundingClientRect()
  if (!canvas || !bounds || bounds.width <= 0 || props.placement.eyeDistance <= 0) return

  const deltaX = event.clientX - previousPointerX
  const deltaY = event.clientY - previousPointerY
  previousPointerX = event.clientX
  previousPointerY = event.clientY

  const scaleX = props.photoWidth / bounds.width
  const scaleY = props.photoHeight / bounds.height
  const offsetXPct = props.adjust.offsetXPct +
    (deltaX * scaleX * PERCENT_DIVISOR) / props.placement.eyeDistance
  const offsetYPct = props.adjust.offsetYPct +
    (deltaY * scaleY * PERCENT_DIVISOR) / props.placement.eyeDistance

  emit('update:adjust', { ...props.adjust, offsetXPct, offsetYPct })
  event.preventDefault()
}

function handlePointerEnd(event: PointerEvent): void {
  if (activePointerId !== event.pointerId) return
  activePointerId = null
}

function capture(): Promise<Blob> {
  const canvas = canvasElement.value
  if (!canvas) return Promise.reject(new Error('Le canvas de l’essayage n’est pas disponible.'))

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('Impossible de capturer l’essayage.'))
        }
      },
      'image/jpeg',
      0.9,
    )
  })
}

watch(
  () => [props.photoUrl, props.photoWidth, props.photoHeight, props.frameUrl] as const,
  loadImages,
  { immediate: true },
)

watch(
  () => [props.placement, props.adjust] as const,
  scheduleDraw,
  { deep: true },
)

onBeforeUnmount(() => {
  loadGeneration += 1
  if (pendingFrame !== null) cancelAnimationFrame(pendingFrame)
})

defineExpose({ capture })
</script>

<style scoped>
.face-canvas {
  position: relative;
  width: 100%;
  overflow: hidden;
  touch-action: none;
}

canvas {
  display: block;
  width: 100%;
  height: auto;
  touch-action: none;
}

.loading-skeleton {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
}

.error-message {
  display: block;
  padding: 12px;
}
</style>
