<template>
  <ion-page>
    <ion-content :fullscreen="true" class="try-on-content">
      <main class="try-on-page">
        <header class="try-on-header">
          <ion-button class="header-button" fill="clear" aria-label="Retour" @click="goBack">
            <ion-icon :icon="arrowBackOutline" />
          </ion-button>

          <div class="header-title">
            <h1>Essayage virtuel</h1>
            <p v-if="activeFrame">{{ activeFrame.name }} · {{ formatAriary(activeFrame.priceMga) }}</p>
          </div>

          <ion-button class="reset-button" fill="clear" @click="reset">
            Réinitialiser
          </ion-button>
        </header>

        <section v-if="!sessionPhoto" class="empty-state">
          <div class="empty-icon">
            <ion-icon :icon="glassesOutline" />
          </div>
          <h2>Votre photo vous attend</h2>
          <p>Faites un scan pour essayer une monture sur votre visage.</p>
          <ion-button class="scan-button" expand="block" @click="router.push('/tabs/scan')">
            Faire un scan
          </ion-button>
        </section>

        <template v-else>
          <section class="preview-panel" aria-label="Aperçu de l’essayage">
            <FaceCanvas
              v-if="activeFrame && placement"
              ref="faceCanvas"
              :photo-url="sessionPhoto.url"
              :photo-width="sessionPhoto.width"
              :photo-height="sessionPhoto.height"
              :frame-url="activeFrame.imageUrl"
              :placement="placement"
              :adjust="adjust"
              @update:adjust="updateAdjust"
              @ready="handleCanvasReady"
              @error="handleCanvasError"
            />
            <p v-else-if="framesError" class="inline-error">{{ framesError }}</p>
            <ion-skeleton-text v-else class="preview-skeleton" animated />
            <p v-if="activeFrame" class="frame-caption">
              {{ activeFrame.name }} <span>·</span> Échelle {{ adjust.scalePct }} %
            </p>
          </section>

          <section class="adjustment-panel" aria-label="Réglage de la monture">
            <div class="range-row">
              <label for="frame-scale">Taille</label>
              <ion-range
                id="frame-scale"
                :min="MIN_SCALE_PCT"
                :max="MAX_SCALE_PCT"
                :value="adjust.scalePct"
                :pin="true"
                @ionInput="updateScale"
              />
              <span class="range-value">{{ adjust.scalePct }} %</span>
            </div>

            <div class="range-row">
              <label for="frame-height">Hauteur</label>
              <ion-range
                id="frame-height"
                :min="MIN_OFFSET_Y_PCT"
                :max="MAX_OFFSET_Y_PCT"
                :value="adjust.offsetYPct"
                :pin="true"
                @ionInput="updateHeight"
              />
              <span class="range-value">{{ adjust.offsetYPct }} %</span>
            </div>

            <div class="range-row">
              <label for="frame-tilt">Inclinaison</label>
              <ion-range
                id="frame-tilt"
                :min="MIN_TILT_DEG"
                :max="MAX_TILT_DEG"
                :value="adjust.tiltDeg"
                :pin="true"
                @ionInput="updateTilt"
              />
              <span class="range-value">{{ adjust.tiltDeg }}°</span>
            </div>
          </section>

          <section class="frame-section" aria-label="Choisir une monture">
            <div class="frame-section-heading">
              <h2>Changer de monture</h2>
              <span v-if="!framesLoading">{{ orderedFrames.length }} modèles</span>
            </div>

            <div v-if="framesLoading" class="frame-carousel">
              <div v-for="placeholder in FRAME_SKELETON_COUNT" :key="placeholder" class="frame-skeleton-card">
                <ion-skeleton-text animated />
                <ion-skeleton-text animated />
              </div>
            </div>

            <p v-else-if="framesError" class="inline-error">{{ framesError }}</p>
            <p v-else-if="!orderedFrames.length" class="frame-empty">
              Aucune monture n’est disponible pour le moment.
            </p>

            <div v-else class="frame-carousel">
              <button
                v-for="frame in orderedFrames"
                :key="frame.id"
                class="frame-choice"
                :class="{ active: frame.id === activeFrame?.id }"
                :aria-pressed="frame.id === activeFrame?.id"
                @click="selectFrame(frame.id)"
              >
                <span v-if="isRecommended(frame)" class="recommendation-badge">
                  Adapté à votre visage
                </span>
                <span class="frame-thumbnail">
                  <img :src="frame.imageUrl" :alt="''" loading="lazy" />
                </span>
                <span class="frame-name">{{ frame.name }}</span>
              </button>
            </div>
          </section>

          <section v-if="activeFrame" class="quote-actions">
            <ion-button
              v-if="!hasCaptureForActiveFrame"
              class="capture-button"
              expand="block"
              :disabled="isSaving || !faceCanvas || !canvasReady"
              @click="saveTryOn"
            >
              {{ isSaving ? 'Enregistrement...' : 'Prendre la photo' }}
            </ion-button>

            <template v-else>
              <ion-button
                class="share-button"
                expand="block"
                :disabled="isSharing"
                @click="shareTryOn"
              >
                {{ isSharing ? 'Préparation du partage...' : 'Partager' }}
              </ion-button>
              <ion-button
                class="quote-button"
                expand="block"
                :disabled="!hasQuoteRequestRoute"
                @click="requestQuote"
              >
                {{ hasQuoteRequestRoute ? 'Demander un devis' : 'Devis bientôt disponible' }}
              </ion-button>
            </template>
          </section>
        </template>

        <ion-toast
          :is-open="showFallbackToast"
          message="Visage non détecté : placez la monture au doigt"
          :duration="3500"
          position="top"
          @didDismiss="showFallbackToast = false"
        />
        <ion-toast
          :is-open="actionToastOpen"
          :message="actionToastMessage"
          :duration="2500"
          position="top"
          @didDismiss="actionToastOpen = false"
        />
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import {
  IonButton,
  IonContent,
  IonIcon,
  IonPage,
  IonRange,
  IonSkeletonText,
  IonToast,
  type RangeCustomEvent,
} from '@ionic/vue'
import { arrowBackOutline, glassesOutline } from 'ionicons/icons'

import FaceCanvas from '@/components/FaceCanvas.vue'
import { useFaceSession } from '@/composables/useFaceSession'
import { compressImage } from '@/composables/useImageCompress'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import { useTryOn } from '@/composables/useTryOn'
import { getFrames } from '@/services/frames'
import type { Frame } from '@/types/frame'
import type { TryOnAdjust } from '@/utils/tryOnGeometry'
import {
  MAX_OFFSET_X_PCT,
  MAX_OFFSET_Y_PCT,
  MAX_SCALE_PCT,
  MAX_TILT_DEG,
  MIN_OFFSET_X_PCT,
  MIN_OFFSET_Y_PCT,
  MIN_SCALE_PCT,
  MIN_TILT_DEG,
} from '@/utils/constants'
import { estMontureRecommandee } from '@/utils/recommendations'
import { formatAriary } from '@/utils/format'

const FRAME_SKELETON_COUNT = 4

const route = useRoute()
const router = useRouter()
const faceSession = useFaceSession()
const quoteDraft = useQuoteDraft()
const sessionPhoto = computed(() => faceSession.photo.value)
const faceShape = computed(() => faceSession.faceShape.value)
const { adjust, reset, placement, isFallback } = useTryOn()
const faceCanvas = ref<{ capture: () => Promise<Blob> } | null>(null)
const canvasReady = ref(false)
const captureIsCurrent = ref(false)

const frames = ref<Frame[]>([])
const selectedFrameId = ref<string | null>(null)
const framesLoading = ref(true)
const framesError = ref('')
const showFallbackToast = ref(false)
const isSaving = ref(false)
const isSharing = ref(false)
const actionToastOpen = ref(false)
const actionToastMessage = ref('')
const requestedFrameId = computed(() =>
  typeof route.params.frameId === 'string' ? route.params.frameId : null,
)

const orderedFrames = computed(() => {
  const shape = faceShape.value
  if (!shape) return frames.value

  return frames.value
    .map((frame, index) => ({ frame, index }))
    .sort((first, second) => {
      const recommendationOrder =
        Number(isRecommended(second.frame)) - Number(isRecommended(first.frame))
      return recommendationOrder || first.index - second.index
    })
    .map(({ frame }) => frame)
})

const activeFrame = computed(() =>
  frames.value.find(frame => frame.id === selectedFrameId.value) ?? frames.value[0] ?? null,
)
const hasCaptureForActiveFrame = computed(() =>
  captureIsCurrent.value &&
  quoteDraft.tryOnBlob.value !== null &&
  quoteDraft.frame.value?.id === activeFrame.value?.id,
)
const hasQuoteRequestRoute = computed(() => router.hasRoute('quote-request'))

function isRecommended(frame: Frame): boolean {
  return faceShape.value ? estMontureRecommandee(faceShape.value, frame.shape) : false
}

function selectFrame(id: string): void {
  selectedFrameId.value = id
  canvasReady.value = false
  captureIsCurrent.value = false
}

function rangeValue(event: RangeCustomEvent): number {
  const value = event.detail.value
  if (typeof value === 'number') return value
  return value?.lower ?? MIN_SCALE_PCT
}

function updateScale(event: RangeCustomEvent): void {
  adjust.scalePct = rangeValue(event)
}

function updateHeight(event: RangeCustomEvent): void {
  adjust.offsetYPct = rangeValue(event)
}

function updateTilt(event: RangeCustomEvent): void {
  adjust.tiltDeg = rangeValue(event)
}

function updateAdjust(nextAdjust: TryOnAdjust): void {
  Object.assign(adjust, {
    ...nextAdjust,
    offsetXPct: Math.max(MIN_OFFSET_X_PCT, Math.min(MAX_OFFSET_X_PCT, nextAdjust.offsetXPct)),
    offsetYPct: Math.max(MIN_OFFSET_Y_PCT, Math.min(MAX_OFFSET_Y_PCT, nextAdjust.offsetYPct)),
  })
}

function handleCanvasReady(): void {
  canvasReady.value = true
}

function handleCanvasError(error: Error): void {
  canvasReady.value = false
  showActionToast(error.message)
}

function showActionToast(message: string): void {
  actionToastMessage.value = message
  actionToastOpen.value = true
}

async function saveTryOn(): Promise<void> {
  if (!faceCanvas.value || !activeFrame.value) return

  isSaving.value = true
  try {
    const capturedImage = await faceCanvas.value.capture()
    const compressedImage = await compressImage(capturedImage)
    quoteDraft.setFrame(activeFrame.value)
    quoteDraft.setTryOn(compressedImage)
    captureIsCurrent.value = true
    showActionToast('Essayage enregistré')
  } catch (error) {
    console.error('Erreur lors de l’enregistrement de l’essayage :', error)
    showActionToast('Impossible d’enregistrer l’essayage.')
  } finally {
    isSaving.value = false
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Impossible de lire la photo à partager.'))
        return
      }

      const separatorIndex = reader.result.indexOf(',')
      resolve(reader.result.slice(separatorIndex + 1))
    }
    reader.onerror = () => reject(new Error('Impossible de lire la photo à partager.'))
    reader.readAsDataURL(blob)
  })
}

function isShareCancellation(error: unknown): boolean {
  if (error instanceof Error) {
    const message = `${error.name} ${error.message}`.toLowerCase()
    return message.includes('cancel') || message.includes('dismiss')
  }

  if (typeof error === 'object' && error !== null) {
    const details = error as { code?: unknown; message?: unknown }
    const message = `${String(details.code ?? '')} ${String(details.message ?? '')}`.toLowerCase()
    return message.includes('cancel') || message.includes('dismiss')
  }

  return false
}

function downloadTryOn(blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'essayage-virtuel.jpg'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

async function shareTryOn(): Promise<void> {
  const blob = quoteDraft.tryOnBlob.value
  if (!blob) return

  if (!Capacitor.isNativePlatform()) {
    downloadTryOn(blob)
    return
  }

  isSharing.value = true
  try {
    const data = await blobToBase64(blob)
    const { uri } = await Filesystem.writeFile({
      path: `essayage-virtuel-${Date.now()}.jpg`,
      data,
      directory: Directory.Cache,
    })

    await Share.share({
      title: 'Mon essayage virtuel',
      files: [uri],
      dialogTitle: 'Partager mon essayage',
    })
  } catch (error) {
    if (isShareCancellation(error)) return
    console.error('Erreur lors du partage de l’essayage :', error)
    showActionToast('Impossible de partager l’essayage.')
  } finally {
    isSharing.value = false
  }
}

function requestQuote(): void {
  if (!hasQuoteRequestRoute.value) return
  void router.push('/quote-request')
}

function goBack(): void {
  if (window.history.state?.back) {
    router.back()
    return
  }

  if (activeFrame.value) {
    void router.push({ name: 'frame-detail', params: { id: activeFrame.value.id } })
    return
  }

  void router.push('/tabs/home')
}

watch(requestedFrameId, id => {
  if (id && frames.value.some(frame => frame.id === id)) {
    selectedFrameId.value = id
    canvasReady.value = false
    captureIsCurrent.value = false
  }
})

watch(adjust, () => {
  captureIsCurrent.value = false
})

watch(
  [isFallback, sessionPhoto], ([fallback, photo]) => {
    showFallbackToast.value = fallback && photo !== null
  },
  { immediate: true },
)

onMounted(async () => {
  framesLoading.value = true
  framesError.value = ''

  try {
    frames.value = await getFrames()
    const requestedId = requestedFrameId.value
    selectedFrameId.value =
      (requestedId && frames.value.some(frame => frame.id === requestedId) ? requestedId : null) ??
      frames.value[0]?.id ??
      null
  } catch (error) {
    console.error('Erreur lors du chargement des montures :', error)
    framesError.value = 'Impossible de charger les montures pour le moment.'
  } finally {
    framesLoading.value = false
  }
})
</script>

<style scoped>
ion-content {
  --background: #1c1b18;
  --color: #f6f3ec;
}

.try-on-page {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  gap: 14px;
  padding: max(10px, env(safe-area-inset-top)) 18px max(22px, env(safe-area-inset-bottom));
  color: #f6f3ec;
}

.try-on-header {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
}

.header-button,
.reset-button {
  margin: 0;
  --color: #f6f3ec;
}

.header-button {
  width: 40px;
  height: 40px;
  --border-radius: 50%;
  --background: rgb(255 255 255 / 10%);
}

.header-button ion-icon {
  font-size: 19px;
}

.header-title {
  min-width: 0;
  text-align: center;
}

.header-title h1 {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
}

.header-title p {
  overflow: hidden;
  margin: 3px 0 0;
  color: rgb(246 243 236 / 62%);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reset-button {
  min-height: 34px;
  font-size: 10px;
  text-transform: none;
  --border-radius: 999px;
  --background: rgb(255 255 255 / 10%);
}

.preview-panel {
  overflow: hidden;
  border: 1px solid rgb(255 255 255 / 11%);
  border-radius: 26px;
  background: #2b2520;
  box-shadow: 0 12px 28px rgb(0 0 0 / 20%);
}

.frame-caption {
  margin: 0;
  padding: 8px 12px 10px;
  color: rgb(246 243 236 / 78%);
  font-size: 10px;
  text-align: center;
}

.frame-caption span {
  color: #d9f24f;
}

.preview-skeleton {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  margin: 0;
}

.adjustment-panel {
  padding: 7px 13px;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 20px;
  background: rgb(255 255 255 / 7%);
}

.range-row {
  display: grid;
  grid-template-columns: 78px minmax(0, 1fr) 42px;
  align-items: center;
  gap: 8px;
  min-height: 42px;
}

.range-row + .range-row {
  border-top: 1px solid rgb(255 255 255 / 8%);
}

.range-row label {
  color: rgb(246 243 236 / 78%);
  font-size: 11px;
}

ion-range {
  padding: 7px 0;
  --bar-background: rgb(246 243 236 / 20%);
  --bar-background-active: #d9f24f;
  --knob-background: #d9f24f;
  --pin-background: #d9f24f;
  --pin-color: #1c1b18;
}

.range-value {
  color: #f6f3ec;
  font-family: monospace;
  font-size: 10px;
  text-align: right;
}

.frame-section {
  min-width: 0;
  margin-top: auto;
}

.frame-section-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin: 0 2px 8px;
}

.frame-section-heading h2 {
  margin: 0;
  font-size: 12px;
  font-weight: 700;
}

.frame-section-heading > span {
  color: rgb(246 243 236 / 55%);
  font-size: 10px;
}

.frame-carousel {
  display: flex;
  gap: 9px;
  overflow-x: auto;
  padding: 4px 2px 8px;
  scrollbar-width: none;
}

.frame-carousel::-webkit-scrollbar {
  display: none;
}

.frame-choice {
  position: relative;
  display: flex;
  width: 92px;
  min-width: 92px;
  flex-direction: column;
  align-items: stretch;
  padding: 8px;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 17px;
  background: rgb(255 255 255 / 9%);
  color: #f6f3ec;
  text-align: left;
}

.frame-choice.active {
  border-color: #d9f24f;
  background: #f6f3ec;
  box-shadow: 0 0 0 2px rgb(217 242 79 / 24%);
  color: #1c1b18;
}

.frame-thumbnail {
  display: grid;
  height: 43px;
  place-items: center;
  margin-bottom: 4px;
}

.frame-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.frame-name {
  overflow: hidden;
  font-size: 10px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recommendation-badge {
  position: absolute;
  z-index: 1;
  top: -6px;
  left: 4px;
  max-width: calc(100% - 8px);
  overflow: hidden;
  padding: 3px 5px;
  border-radius: 999px;
  background: #d9f24f;
  color: #1c1b18;
  font-size: 7px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.frame-skeleton-card {
  display: flex;
  width: 92px;
  min-width: 92px;
  height: 75px;
  flex-direction: column;
  justify-content: space-between;
  padding: 8px;
  border-radius: 17px;
  background: rgb(255 255 255 / 9%);
}

.frame-skeleton-card ion-skeleton-text:first-child {
  height: 43px;
  margin: 0;
}

.frame-skeleton-card ion-skeleton-text:last-child {
  width: 72%;
  height: 10px;
  margin: 0;
}

.empty-state {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 36px 22px;
  text-align: center;
}

.empty-icon {
  display: grid;
  width: 66px;
  height: 66px;
  place-items: center;
  margin-bottom: 18px;
  border-radius: 50%;
  background: rgb(255 255 255 / 9%);
  color: #d9f24f;
  font-size: 28px;
}

.empty-state h2 {
  margin: 0 0 8px;
  font-size: 17px;
}

.empty-state p {
  max-width: 270px;
  margin: 0 0 22px;
  color: rgb(246 243 236 / 66%);
  font-size: 12px;
  line-height: 1.5;
}

.scan-button {
  width: min(100%, 290px);
  font-weight: 700;
  text-transform: none;
  --background: #d9f24f;
  --color: #1c1b18;
  --border-radius: 999px;
}

.quote-actions {
  display: grid;
  gap: 8px;
  margin-top: auto;
}

.capture-button,
.quote-button {
  height: 48px;
  font-size: 12px;
  font-weight: 700;
  text-transform: none;
  --background: #d9f24f;
  --background-hover: #cbe638;
  --color: #1c1b18;
  --border-radius: 999px;
}

.quote-button[disabled] {
  --background: rgb(246 243 236 / 14%);
  --color: rgb(246 243 236 / 58%);
}

.share-button {
  height: 44px;
  font-size: 12px;
  font-weight: 650;
  text-transform: none;
  --border-color: rgb(246 243 236 / 35%);
  --border-radius: 999px;
  --color: #f6f3ec;
}

.inline-error {
  margin: 10px 12px;
  color: #ffb4a8;
  font-size: 11px;
}

.frame-empty {
  color: rgb(246 243 236 / 60%);
  font-size: 11px;
}
</style>
