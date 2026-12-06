<template>
  <article
    class="frame-card"
    role="link"
    tabindex="0"
    :aria-label="`Voir les détails de ${frame.name}`"
    @click="openDetails"
    @keydown.enter="openDetails"
    @keydown.space.prevent="openDetails"
  >

    <div class="image-container">
      <img
        :src="frame.imageUrl"
        :alt="frame.name"
        class="frame-image"
        loading="lazy"
      />

      <span class="category-badge">
        {{ categoryLabel }}
      </span>
      <span v-if="stronglyRecommended" class="recommendation-badge">
        Fortement recommandée
      </span>
    </div>

    <div class="frame-content">

      <div class="frame-header">
        <div>
          <p class="brand">{{ frame.brand }}</p>
          <h3>{{ frame.name }}</h3>
        </div>

        <span class="price">
          {{ formatAriary(frame.priceMga) }}
        </span>
      </div>

      <div class="shape-badges">
        <span
          v-for="shape in frame.recommendedFor"
          :key="shape"
          class="shape-badge"
        >
          {{ shapeLabel(shape) }}
        </span>
      </div>

      <div class="frame-meta">
        <span>{{ frame.material }}</span>
        <span>{{ frame.color }}</span>
      </div>

    </div>

  </article>
</template>

<script setup lang="ts">
import type { Frame } from '@/types/frame'
import { formatAriary } from '@/utils/format'
import { useRoute, useRouter } from 'vue-router'

const props = defineProps<{
  frame: Frame
  stronglyRecommended?: boolean
}>()
const route = useRoute()
const router = useRouter()

function openDetails() {
  return router.push({
    name: 'frame-detail',
    params: { id: props.frame.id },
    query: route.query,
  })
}

const categoryLabels: Record<string, string> = {
  vue: 'Vue',
  soleil: 'Solaire',
  sport: 'Sport',
  enfant: 'Enfant',
}

const categoryLabel = categoryLabels[props.frame.category]

function shapeLabel(shape: string): string {
  const labels: Record<string, string> = {
    ovale: 'Ovale',
    rond: 'Ronde',
    carre: 'Carrée',
    coeur: 'Cœur',
  }

  return labels[shape] ?? shape
}
</script>

<style scoped>
.frame-card {
  overflow: hidden;
  cursor: pointer;
  padding: 10px;
  border: 1px solid rgb(28 27 24 / 4%);
  border-radius: 22px;
  background: var(--studio-card, #ffffff);
  box-shadow: var(--studio-shadow-soft, 0 4px 20px -2px rgb(28 27 24 / 5%));
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.frame-card:focus-visible {
  outline: 2px solid #0f4c3a;
  outline-offset: 3px;
}

.frame-card:active {
  transform: scale(0.98);
  box-shadow: 0 2px 10px rgb(28 27 24 / 8%);
}

.image-container {
  position: relative;
  height: 112px;
  margin-bottom: 10px;
  padding: 12px;
  border-radius: 16px;
  background: var(--studio-sand, #efece4);
  overflow: hidden;
}

.frame-image {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
  transition: transform 0.3s ease;
}

.frame-card:hover .frame-image {
  transform: scale(1.05);
}

.category-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--studio-espresso, #1c1b18);
  color: var(--studio-lime, #d9f24f);
  font-size: 10px;
  font-weight: 600;
}

.recommendation-badge {
  position: absolute;
  right: 7px;
  bottom: 7px;
  padding: 4px 7px;
  border-radius: 999px;
  background: var(--studio-emerald, #0f4c3a);
  color: white;
  font-size: 9px;
  font-weight: 700;
}

.frame-content {
  padding: 0 2px;
}

.frame-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;

  gap: 8px;
}

.brand {
  margin: 0 0 2px;
  color: var(--studio-taupe, #6e695f);
  font-size: 10px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.8px;
}

.frame-header h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.3;
}

.price {
  color: var(--studio-espresso, #1c1b18);
  font-family: var(--kolomaso-font-mono);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.shape-badges {
  display: flex;
  flex-wrap: wrap;

  gap: 5px;

  margin-top: 10px;
}

.shape-badge {
  padding: 4px 7px;
  border-radius: 999px;
  background: var(--studio-emerald-light, #e6f0ec);
  color: var(--studio-emerald, #0f4c3a);
  font-size: 9px;
  font-weight: 600;
}

.frame-meta {
  display: flex;
  gap: 8px;

  margin-top: 10px;
  color: var(--studio-taupe, #6e695f);
  font-size: 10px;
}

.frame-meta span + span::before {
  content: '•';

  margin-right: 8px;
}
</style>