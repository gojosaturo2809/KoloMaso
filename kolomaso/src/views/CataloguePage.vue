<template>
  <ion-page>
    <ion-content>

      <div class="catalogue-page">

        <section class="intro">
          <div class="catalogue-heading">
            <div>
              <h1>Catalogue Optique</h1>
              <p class="frame-count">
                {{ filteredFrames.length }} monture(s) disponible(s) à Tana
              </p>
            </div>
            <button class="shape-link" @click="router.push('/tabs/scan')">
              {{ scannedFaceScores.length
                ? faceShapeLabels[scannedFaceScores[0].shape]
                : 'Analyser mon visage' }}
            </button>
          </div>
        </section>

        <label class="search-field">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input
            v-model="searchTerm"
            type="search"
            placeholder="Modèle, matière (acétate, titane)..."
            aria-label="Rechercher une monture"
          />
        </label>

        <div class="filters">

          <button
            v-for="category in categories"
            :key="category.value"
            class="filter-button"
            :class="{
              active: selectedCategory === category.value
            }"
            @click="selectedCategory = category.value"
          >
            {{ category.label }}
          </button>

        </div>

        <div v-if="recommendedShapes.length" class="recommendation-filter">
          <p>
            Montures recommandées selon votre scan :
            {{ recommendedShapes.map(shape => frameShapeLabels[shape]).join(', ') }}
          </p>
          <ion-button fill="clear" size="small" @click="clearRecommendationFilter">
            Afficher tout le catalogue
          </ion-button>
        </div>

        <section class="compatibility-panel">
          <div class="compatibility-row">
            <span>Compatible avec mon visage</span>
            <button
              class="toggle"
              :class="{ enabled: onlyCompatible }"
              :aria-pressed="onlyCompatible"
              aria-label="Filtrer les montures compatibles avec mon visage"
              @click="toggleCompatibilityFilter"
            >
              <span />
            </button>
          </div>

          <label class="budget-control">
            <span class="budget-label">
              <span>Budget monture max</span>
              <strong>{{ formatAriary(maxPrice) }}</strong>
            </span>
            <input
              v-model.number="maxPrice"
              type="range"
              min="80000"
              max="500000"
              step="10000"
              aria-label="Budget maximum en ariary"
            />
          </label>
        </section>

        <!-- Chargement -->
        <div
          v-if="loading"
          class="frames-grid"
        >
          <div
            v-for="index in 6"
            :key="index"
            class="skeleton-card"
          >
            <ion-skeleton-text
              :animated="true"
              class="skeleton-image"
            />

            <div class="skeleton-content">
              <ion-skeleton-text
                :animated="true"
                style="width: 35%"
              />

              <ion-skeleton-text
                :animated="true"
                style="width: 70%"
              />

              <ion-skeleton-text
                :animated="true"
                style="width: 45%"
              />
            </div>
          </div>
        </div>

        <!-- Catalogue -->
        <div
          v-else-if="filteredFrames.length > 0"
          class="frames-grid"
        >
          <FrameCard
            v-for="frame in filteredFrames"
            :key="frame.id"
            :frame="frame"
            :strongly-recommended="isStronglyRecommended(frame)"
          />
        </div>

        <!-- Aucun résultat -->
        <div
          v-else
          class="empty-state"
        >
          <div class="empty-icon">
            👓
          </div>

          <h2>Aucune monture</h2>

          <p>
            Essayez d'élargir votre budget ou de réinitialiser les filtres.
          </p>
          <button class="reset-button" @click="resetFilters">
            Réinitialiser les filtres
          </button>
        </div>

      </div>

    </ion-content>

  </ion-page>
</template>

<script setup lang="ts">
import {
  computed,
  onMounted,
  ref,
  watch,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'

import {
  IonPage,
  IonContent,
  IonButton,
  IonSkeletonText,
} from '@ionic/vue'

import FrameCard from '@/components/FrameCard.vue'
import type { FaceShape } from '@/types/user'
import type { Frame, FrameCategory, FrameShape } from '@/types/frame'
import { seedDatabase } from '@/utils/seed'
import { formatAriary } from '@/utils/format'
import {
  estFormeMonture,
  estFortementRecommandee,
  lireScoresVisage,
} from '@/utils/recommendations'

import {
  getFrames,
} from '@/services/frames'

const frames = ref<Frame[]>([])
const loading = ref(true)
const route = useRoute()
const router = useRouter()

const categories: { value: 'all' | FrameCategory; label: string }[] = [
  { value: 'all', label: 'Toutes' },
  { value: 'vue', label: 'Vue' },
  { value: 'soleil', label: 'Soleil' },
  { value: 'sport', label: 'Sport' },
  { value: 'enfant', label: 'Enfant' },
]
const isFrameCategory = (value: unknown): value is FrameCategory =>
  categories.some(category => category.value === value && category.value !== 'all')
const categoryFromRoute = route.query.category
const selectedCategory = ref(
  isFrameCategory(categoryFromRoute) ? categoryFromRoute : 'all'
)
const searchTerm = ref('')
const maxPrice = ref(500000)
const onlyCompatible = ref(Boolean(route.query.visages))
const faceShapeLabels: Record<FaceShape, string> = {
  ovale: 'Ovale',
  rond: 'Ronde',
  carre: 'Carrée',
  coeur: 'Cœur',
}
const frameShapeLabels: Record<FrameShape, string> = {
  ronde: 'Ronde',
  carree: 'Carrée',
  aviateur: 'Aviateur',
  papillon: 'Papillon',
  rectangulaire: 'Rectangulaire',
}
const recommendedShapes = computed(() => {
  const query = route.query.montures
  const values = Array.isArray(query) ? query : query ? [query] : []

  return [...new Set(values.filter(estFormeMonture))]
})
const scannedFaceScores = computed(() => lireScoresVisage(route.query.visages))

watch(() => route.query.category, category => {
  selectedCategory.value = isFrameCategory(category) ? category : 'all'
})
watch(() => route.query.visages, visages => {
  onlyCompatible.value = Boolean(visages)
})

function isStronglyRecommended(frame: Frame): boolean {
  return estFortementRecommandee(frame.recommendedFor, scannedFaceScores.value)
}

function toggleCompatibilityFilter() {
  if (!scannedFaceScores.value.length) {
    return router.push('/tabs/scan')
  }

  onlyCompatible.value = !onlyCompatible.value
}

const filteredFrames = computed(() => {
  return frames.value.filter(frame => {
    const matchesCategory =
      selectedCategory.value === 'all' ||
      frame.category === selectedCategory.value
    const matchesRecommendation =
      recommendedShapes.value.length === 0 ||
      recommendedShapes.value.includes(frame.shape)
    const matchesCompatibility =
      !onlyCompatible.value ||
      scannedFaceScores.value.length === 0 ||
      frame.recommendedFor.some(shape =>
        scannedFaceScores.value.some(score => score.shape === shape)
      )
    const matchesBudget = frame.priceMga <= maxPrice.value
    const query = searchTerm.value.trim().toLocaleLowerCase()
    const matchesSearch =
      query === '' ||
      [frame.name, frame.brand, frame.material]
        .some(value => value.toLocaleLowerCase().includes(query))

    return (
      matchesCategory &&
      matchesRecommendation &&
      matchesCompatibility &&
      matchesBudget &&
      matchesSearch
    )
  })
})

function clearRecommendationFilter() {
  onlyCompatible.value = false
  return router.replace({
    path: route.path,
    query: { ...route.query, montures: undefined, visages: undefined },
  })
}

function resetFilters() {
  selectedCategory.value = 'all'
  searchTerm.value = ''
  maxPrice.value = 500000
  onlyCompatible.value = false
  return router.replace({ path: route.path, query: {} })
}
async function runSeed() {
  try {
    await seedDatabase()
    console.log('Seed terminé avec succès')
  } catch (error) {
    console.error('Erreur pendant le seed :', error)
  }
}
async function loadFrames() {
  loading.value = true

  try {
    frames.value = await getFrames()
  } catch (error) {
    console.error(
      'Erreur lors du chargement des montures :',
      error
    )
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadFrames()
})
</script>

<style scoped>
ion-content {
  --background: #f6f3ec;
}

.catalogue-page {
  --studio-cream: #f6f3ec;
  --studio-sand: #efece4;
  --studio-card: #ffffff;
  --studio-espresso: #1c1b18;
  --studio-taupe: #6e695f;
  --studio-emerald: #0f4c3a;
  --studio-emerald-light: #e6f0ec;
  --studio-lime: #d9f24f;
  --studio-shadow-soft: 0 4px 20px -2px rgb(28 27 24 / 5%);

  padding: 8px 20px 110px;
  color: var(--studio-espresso);
}

.intro {
  margin-bottom: 12px;
}

.catalogue-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.intro h1 {
  margin: 0;
  color: var(--studio-espresso);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.4px;
}

.frame-count {
  margin: 3px 0 0;
  color: var(--studio-taupe);
  font-size: 11.5px;
}

.shape-link {
  max-width: 136px;
  padding: 6px 11px;
  overflow: hidden;
  border: 0;
  border-radius: 999px;
  background: var(--studio-emerald-light);
  color: var(--studio-emerald);
  font-size: 10px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.search-field {
  position: relative;
  display: flex;
  align-items: center;
  margin: 12px 0;
}

.search-icon {
  position: absolute;
  left: 13px;
  z-index: 1;
  color: var(--studio-taupe);
  font-size: 24px;
  line-height: 1;
}

.search-field input {
  width: 100%;
  min-height: 42px;
  padding: 10px 14px 10px 38px;
  border: 1px solid rgb(28 27 24 / 10%);
  border-radius: 16px;
  outline: none;
  background: var(--studio-card);
  color: var(--studio-espresso);
  font-size: 11px;
}

.search-field input::placeholder {
  color: var(--studio-taupe);
}

.search-field input:focus {
  border-color: var(--studio-espresso);
}

/* Filters */

.filters {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  overflow-x: auto;
  scrollbar-width: none;
}

.filters::-webkit-scrollbar {
  display: none;
}

.recommendation-filter {
  margin: 0 0 16px;
  padding: 14px;
  border: 1px solid rgb(28 27 24 / 5%);
  border-radius: 16px;
  background: var(--studio-card);
  box-shadow: var(--studio-shadow-soft);
  color: var(--studio-espresso);
  font-size: 12px;
}

.recommendation-filter p {
  margin: 0 0 4px;
  font-weight: 500;
}

.recommendation-filter ion-button {
  --color: var(--studio-emerald);
  margin: 0;
  font-size: 11px;
}

.compatibility-panel {
  display: grid;
  gap: 12px;
  margin-bottom: 16px;
  padding: 14px;
  border: 1px solid rgb(28 27 24 / 5%);
  border-radius: 16px;
  background: var(--studio-card);
  box-shadow: var(--studio-shadow-soft);
}

.compatibility-row,
.budget-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.compatibility-row {
  color: var(--studio-espresso);
  font-size: 11px;
  font-weight: 500;
}

.toggle {
  display: flex;
  width: 44px;
  height: 24px;
  align-items: center;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  background: rgb(28 27 24 / 18%);
  transition: background-color 0.18s ease;
}

.toggle span {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 1px 3px rgb(28 27 24 / 18%);
  transition: transform 0.18s ease;
}

.toggle.enabled {
  background: var(--studio-emerald);
}

.toggle.enabled span {
  transform: translateX(20px);
}

.budget-control {
  display: block;
  padding-top: 10px;
  border-top: 1px solid rgb(28 27 24 / 6%);
}

.budget-label {
  margin-bottom: 8px;
  color: var(--studio-taupe);
  font-size: 11px;
}

.budget-label strong {
  color: var(--studio-espresso);
  font-family: var(--kolomaso-font-mono);
  font-size: 11px;
}

.budget-control input[type='range'] {
  width: 100%;
  height: 5px;
  margin: 7px 0;
  border-radius: 999px;
  outline: none;
  appearance: none;
  background: #e2ddd2;
  cursor: pointer;
}

.budget-control input[type='range']::-webkit-slider-thumb {
  width: 18px;
  height: 18px;
  border: 3px solid #d9f24f;
  border-radius: 50%;
  appearance: none;
  background: #1c1b18;
  box-shadow: 0 2px 6px rgb(0 0 0 / 20%);
}

.budget-control input[type='range']::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border: 3px solid #d9f24f;
  border-radius: 50%;
  background: #1c1b18;
  box-shadow: 0 2px 6px rgb(0 0 0 / 20%);
}

.filter-button {
  flex-shrink: 0;
  padding: 6px 14px;
  border: 1px solid rgb(28 27 24 / 10%);
  border-radius: 999px;
  background: var(--studio-card);
  color: var(--studio-espresso);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.18s ease, color 0.18s ease;
}

.filter-button.active {
  border-color: var(--studio-espresso);
  background: var(--studio-espresso);
  color: white;
}

/* Grid */

.frames-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

/* Skeleton */

.skeleton-card {
  overflow: hidden;
  padding: 10px;
  border: 1px solid rgb(28 27 24 / 4%);
  border-radius: 22px;
  background: var(--studio-card);
  box-shadow: var(--studio-shadow-soft);
}

.skeleton-image {
  display: block;
  width: 100%;
  height: 112px;
  margin: 0 0 10px;
  border-radius: 16px;
  --background: var(--studio-sand);
}

.skeleton-content {
  padding: 0 2px;
}

.skeleton-content ion-skeleton-text {
  height: 12px;
  margin-bottom: 8px;
  border-radius: 4px;
}

/* Empty */

.empty-state {
  padding: 32px 20px;
  border: 1px solid rgb(28 27 24 / 5%);
  border-radius: 24px;
  background: var(--studio-card);
  text-align: center;
}

.empty-icon {
  margin-bottom: 12px;
  font-size: 40px;
}

.empty-state h2 {
  margin: 0 0 6px;
  color: var(--studio-espresso);
  font-size: 14px;
}

.empty-state p {
  margin: 0;
  color: var(--studio-taupe);
  font-size: 12px;
}

.reset-button {
  margin-top: 16px;
  padding: 8px 14px;
  border: 0;
  border-radius: 999px;
  background: var(--studio-espresso);
  color: white;
  font-size: 11px;
  font-weight: 600;
}
</style>