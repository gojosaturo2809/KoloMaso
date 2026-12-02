<template>
  <ion-page>

    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-title>Catalogue</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>

      <div class="catalogue-page">

        <!-- Introduction -->
        <section class="intro">
          <p class="eyebrow">KOLomaso</p>

          <h1>
            Trouvez votre monture
          </h1>

          <p class="description">
            Découvrez des montures sélectionnées pour
            différents styles et morphologies.
          </p>
        </section>
            
        <!-- Filtres -->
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
            Aucune monture ne correspond à ce filtre.
          </p>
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
} from 'vue'

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonSkeletonText,
} from '@ionic/vue'

import FrameCard from '@/components/FrameCard.vue'
import type { Frame } from '@/types/frame'
import { seedDatabase } from '@/utils/seed'

import {
  getFrames,
} from '@/services/frames'

const frames = ref<Frame[]>([])
const loading = ref(true)

const selectedCategory = ref('all')

const categories = [
  {
    value: 'all',
    label: 'Toutes',
  },
  {
    value: 'vue',
    label: 'Vue',
  },
  {
    value: 'soleil',
    label: 'Solaire',
  },
  {
    value: 'sport',
    label: 'Sport',
  },
]

const filteredFrames = computed(() => {
  if (selectedCategory.value === 'all') {
    return frames.value
  }

  return frames.value.filter(
    frame => frame.category === selectedCategory.value
  )
})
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
.catalogue-page {
  padding: 22px 16px 32px;
}

/* Introduction */

.intro {
  margin-bottom: 20px;
}

.eyebrow {
  margin: 0 0 6px;

  color: var(--kolomaso-primary);

  font-size: 10px;
  font-weight: 700;

  letter-spacing: 1px;
  text-transform: uppercase;
}

.intro h1 {
  margin: 0;

  color: var(--kolomaso-text);

  font-size: 27px;
  font-weight: 700;

  letter-spacing: -0.5px;
}

.description {
  max-width: 380px;

  margin: 8px 0 0;

  color: var(--kolomaso-text-secondary);

  font-size: 14px;
  line-height: 1.5;
}

/* Filters */

.filters {
  display: flex;

  gap: 8px;

  margin-bottom: 22px;

  overflow-x: auto;

  scrollbar-width: none;
}

.filters::-webkit-scrollbar {
  display: none;
}

.filter-button {
  flex-shrink: 0;

  padding: 9px 14px;

  border: 1px solid var(--kolomaso-border);

  border-radius: 999px;

  background: var(--kolomaso-surface);

  color: var(--kolomaso-text-secondary);

  font-size: 12px;
  font-weight: 600;

  cursor: pointer;
}

.filter-button.active {
  border-color: var(--kolomaso-primary);

  background: var(--kolomaso-primary);

  color: white;
}

/* Grid */

.frames-grid {
  display: grid;

  grid-template-columns: repeat(2, minmax(0, 1fr));

  gap: 12px;
}

/* Skeleton */

.skeleton-card {
  overflow: hidden;

  background: var(--kolomaso-surface);

  border: 1px solid var(--kolomaso-border);

  border-radius: var(--kolomaso-radius-lg);
}

.skeleton-image {
  display: block;

  width: 100%;
  height: auto;

  aspect-ratio: 1 / 1;

  margin: 0;
}

.skeleton-content {
  padding: 14px;
}

.skeleton-content ion-skeleton-text {
  height: 12px;

  margin-bottom: 8px;

  border-radius: 4px;
}

/* Empty */

.empty-state {
  padding: 60px 20px;

  text-align: center;
}

.empty-icon {
  margin-bottom: 12px;

  font-size: 40px;
}

.empty-state h2 {
  margin: 0 0 6px;

  color: var(--kolomaso-text);

  font-size: 18px;
}

.empty-state p {
  margin: 0;

  color: var(--kolomaso-text-secondary);

  font-size: 13px;
}
</style>