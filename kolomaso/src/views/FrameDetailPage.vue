<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <div class="detail-page">
        <div v-if="loading" class="loading-state">
          <ion-spinner />
          <p>Chargement de la monture…</p>
        </div>

        <div v-else-if="frame" class="detail-content">
          <section class="visual-panel">
            <div class="visual-header">
              <button aria-label="Retour" @click="goBack">
                <ion-icon :icon="arrowBackOutline" />
              </button>
              <span>Détail de la monture</span>
              <span class="header-spacer" />
            </div>

            <div class="frame-visual">
              <img :src="frame.imageUrl" :alt="frame.name" />
            </div>

            <div class="visual-badges">
              <span>{{ categoryLabels[frame.category] }}</span>
              <span>{{ materialLabels[frame.material] }}</span>
            </div>
          </section>

          <div class="detail-body">
            <p class="brand">{{ frame.brand }}</p>
            <div class="title-price">
              <h1>{{ frame.name }}</h1>
              <strong>{{ formatAriary(frame.priceMga) }}</strong>
            </div>

            <p class="color-description">Coloris : <strong>{{ frame.color }}</strong></p>

            <section class="detail-section">
              <h2>Conseillée pour</h2>
              <div class="shape-list">
                <span v-for="shape in frame.recommendedFor" :key="shape">
                  {{ faceShapeLabels[shape] }}
                </span>
              </div>
            </section>

            <section class="detail-section">
              <h2>Dimensions de la monture</h2>
              <div class="dimension-grid">
                <div>
                  <span>Verre</span>
                  <strong>{{ frame.dimensions.lensWidth }} mm</strong>
                </div>
                <div>
                  <span>Pont</span>
                  <strong>{{ frame.dimensions.bridge }} mm</strong>
                </div>
                <div>
                  <span>Branches</span>
                  <strong>{{ frame.dimensions.temple }} mm</strong>
                </div>
              </div>
            </section>

            <section class="optician-section">
              <div class="optician-heading">
                <h2>Opticiens partenaires</h2>
                <span>{{ availableOpticians.length }}</span>
              </div>

              <p v-if="opticianError" class="inline-error">{{ opticianError }}</p>
              <p v-else-if="!availableOpticians.length" class="empty-opticians">
                Aucun opticien partenaire n’est associé à cette monture.
              </p>

              <article
                v-for="optician in availableOpticians"
                :key="optician.id"
                class="optician-card"
              >
                <div class="optician-icon">
                  <ion-icon :icon="locationOutline" />
                </div>
                <div class="optician-info">
                  <strong>{{ optician.name }}</strong>
                  <span>{{ optician.district }}</span>
                  <small>{{ optician.address }}</small>
                </div>
                <a :href="`tel:${optician.phone}`" :aria-label="`Appeler ${optician.name}`">
                  <ion-icon :icon="callOutline" />
                </a>
              </article>
            </section>

            <ion-button expand="block" class="quote-button" @click="requestQuote">
              Demander un devis
            </ion-button>
            <ion-button expand="block" fill="clear" class="catalogue-button" @click="showSimilarFrames">
              Voir les montures similaires
            </ion-button>
            <ion-button expand="block" class="try-on-button" @click="tryOnFrame">
              Essayer en virtuel
            </ion-button>
          </div>
        </div>

        <div v-else class="error-state">
          <h1>Monture introuvable</h1>
          <p>{{ frameError }}</p>
          <ion-button class="catalogue-button" @click="router.push('/tabs/home')">
            Retour à l’accueil
          </ion-button>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  IonButton,
  IonContent,
  IonIcon,
  IonPage,
  IonSpinner,
} from '@ionic/vue'
import {
  arrowBackOutline,
  callOutline,
  locationOutline,
} from 'ionicons/icons'
import { getFrameById } from '@/services/frames'
import { getOpticians } from '@/services/opticians'
import type { Frame } from '@/types/frame'
import type { FaceShape } from '@/types/user'
import type { Optician } from '@/types/optician'
import { formatAriary } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const frameId = computed(() =>
  typeof route.params.id === 'string' ? route.params.id : ''
)
const frame = ref<Frame | null>(null)
const opticians = ref<Optician[]>([])
const loading = ref(true)
const frameError = ref('')
const opticianError = ref('')

const availableOpticians = computed(() =>
  opticians.value.filter(optician =>
    frame.value?.availableOpticianIds.includes(optician.id)
  )
)

const categoryLabels: Record<Frame['category'], string> = {
  vue: 'Vue',
  soleil: 'Solaire',
  sport: 'Sport',
  enfant: 'Enfant',
}
const materialLabels: Record<Frame['material'], string> = {
  metal: 'Métal',
  acetate: 'Acétate',
  titane: 'Titane',
}
const faceShapeLabels: Record<FaceShape, string> = {
  ovale: 'Ovale',
  rond: 'Ronde',
  carre: 'Carrée',
  coeur: 'Cœur',
}

async function loadDetails(id: string) {
  loading.value = true
  frame.value = null
  frameError.value = ''
  opticianError.value = ''

  const [frameResult, opticianResult] = await Promise.allSettled([
    getFrameById(id),
    getOpticians(),
  ])

  if (frameResult.status === 'fulfilled') {
    frame.value = frameResult.value
    if (!frameResult.value) {
      frameError.value = 'Cette monture n’existe pas ou n’est plus disponible.'
    }
  } else {
    console.error('Erreur lors du chargement de la monture :', frameResult.reason)
    frameError.value = 'Impossible de charger cette monture pour le moment.'
  }

  if (opticianResult.status === 'fulfilled') {
    opticians.value = opticianResult.value
  } else {
    console.error('Erreur lors du chargement des opticiens :', opticianResult.reason)
    opticianError.value = 'Les disponibilités des opticiens sont indisponibles.'
  }

  loading.value = false
}

function goBack() {
  if (window.history.state?.back) {
    router.back()
    return
  }

  return router.push('/tabs/home')
}

function showSimilarFrames() {
  if (!frame.value) return

  return router.push({
    path: '/tabs/catalogue',
    query: { category: frame.value.category },
  })
}

<<<<<<< HEAD
function tryOnFrame() {
  if (!frame.value) return
  return router.push({ name: 'try-on', params: { frameId: frame.value.id } })
=======
function requestQuote() {
  if (!frame.value) return

  return router.push(`/tabs/quote-request/${frame.value.id}`)
>>>>>>> dev
}

watch(frameId, id => {
  if (id) {
    void loadDetails(id)
  } else {
    frameError.value = 'Identifiant de monture invalide.'
    loading.value = false
  }
}, { immediate: true })
</script>

<style scoped>
ion-content {
  --background: #f6f3ec;
}

.detail-page {
  min-height: 100%;
  padding-bottom: 110px;
  background: #f6f3ec;
}

.visual-panel {
  padding: 10px 20px 18px;
  border-radius: 0 0 32px 32px;
  background: #f6f3ec;
}

.visual-header {
  display: grid;
  grid-template-columns: 40px 1fr 40px;
  align-items: center;
  margin-bottom: 12px;
  color: #1c1b18;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
}

.visual-header button {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: white;
  color: #1c1b18;
  box-shadow: 0 2px 8px rgb(28 27 24 / 8%);
  font-size: 18px;
}

.frame-visual {
  display: grid;
  height: 250px;
  place-items: center;
  overflow: hidden;
  padding: 22px;
  border-radius: 24px;
  background: #efece4;
}

.frame-visual img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.visual-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.visual-badges span,
.shape-list span {
  padding: 6px 10px;
  border-radius: 999px;
  background: white;
  color: #1c1b18;
  font-size: 10px;
  font-weight: 600;
}

.detail-body {
  max-width: 520px;
  margin: 0 auto;
  padding: 20px 20px 24px;
}

.brand {
  margin: 0 0 5px;
  color: #6e695f;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.title-price {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.title-price h1 {
  margin: 0;
  color: #1c1b18;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: -0.5px;
  line-height: 1.2;
}

.title-price strong {
  flex-shrink: 0;
  color: #1c1b18;
  font-family: var(--kolomaso-font-mono);
  font-size: 14px;
}

.color-description {
  margin: 9px 0 0;
  color: #6e695f;
  font-size: 12px;
}

.color-description strong {
  color: #1c1b18;
}

.detail-section,
.optician-section {
  margin-top: 22px;
}

.detail-section h2,
.optician-heading h2 {
  margin: 0 0 10px;
  color: #1c1b18;
  font-size: 13px;
  font-weight: 700;
}

.shape-list {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.shape-list span {
  background: #e6f0ec;
  color: #0f4c3a;
}

.dimension-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.dimension-grid > div {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 11px 8px;
  border-radius: 14px;
  background: white;
  text-align: center;
}

.dimension-grid span {
  color: #6e695f;
  font-size: 10px;
}

.dimension-grid strong {
  color: #1c1b18;
  font-family: var(--kolomaso-font-mono);
  font-size: 11px;
}

.optician-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.optician-heading h2 {
  margin-bottom: 8px;
}

.optician-heading > span {
  display: grid;
  min-width: 22px;
  height: 22px;
  place-items: center;
  border-radius: 50%;
  background: #e6f0ec;
  color: #0f4c3a;
  font-size: 10px;
  font-weight: 700;
}

.optician-card {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
  padding: 12px;
  border: 1px solid rgb(28 27 24 / 5%);
  border-radius: 16px;
  background: white;
}

.optician-icon,
.optician-card a {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  place-items: center;
  border-radius: 50%;
  background: #f6f3ec;
  color: #0f4c3a;
}

.optician-info {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}

.optician-info strong {
  overflow: hidden;
  color: #1c1b18;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.optician-info span,
.optician-info small {
  overflow: hidden;
  color: #6e695f;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.optician-card a {
  text-decoration: none;
}

.empty-opticians,
.inline-error {
  margin: 8px 0;
  color: #6e695f;
  font-size: 11px;
}

.inline-error {
  color: #b42318;
}

.catalogue-button {
  margin-top: 18px;
  --color: #6e695f;
  --border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  text-transform: none;
}

.quote-button {
  margin-top: 18px;
  --background: #1c1b18;
  --background-hover: #2b2520;
  --border-radius: 999px;
  height: 46px;
  font-size: 12px;
  font-weight: 600;
  text-transform: none;
}

.try-on-button {
  margin-top: 10px;
  --background: #d9f24f;
  --background-hover: #cbe638;
  --color: #1c1b18;
  --border-radius: 999px;
  height: 46px;
  font-size: 12px;
  font-weight: 700;
  text-transform: none;
}

.loading-state,
.error-state {
  display: flex;
  min-height: 70vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  text-align: center;
}

.loading-state ion-spinner {
  color: #0f4c3a;
}

.loading-state p,
.error-state p {
  color: #6e695f;
  font-size: 12px;
}

.error-state h1 {
  color: #1c1b18;
  font-size: 20px;
}
</style>
