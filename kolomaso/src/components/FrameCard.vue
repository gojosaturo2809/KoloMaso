<template>
  <article class="frame-card">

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

const props = defineProps<{
  frame: Frame
}>()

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

  background: var(--kolomaso-surface);

  border: 1px solid var(--kolomaso-border);
  border-radius: var(--kolomaso-radius-lg);

  box-shadow: var(--kolomaso-shadow-sm);

  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.frame-card:active {
  transform: scale(0.98);
}

.image-container {
  position: relative;

  aspect-ratio: 1 / 1;

  background: var(--kolomaso-background);

  overflow: hidden;
}

.frame-image {
  width: 100%;
  height: 100%;

  display: block;

  object-fit: cover;
}

.category-badge {
  position: absolute;

  top: 10px;
  left: 10px;

  padding: 5px 8px;

  background: rgba(255, 255, 255, 0.92);

  border-radius: 999px;

  color: var(--kolomaso-text-secondary);

  font-size: 10px;
  font-weight: 600;
}

.frame-content {
  padding: 13px;
}

.frame-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;

  gap: 8px;
}

.brand {
  margin: 0 0 3px;

  color: var(--kolomaso-text-muted);

  font-size: 10px;
  font-weight: 600;

  text-transform: uppercase;
  letter-spacing: 0.4px;
}

.frame-header h3 {
  margin: 0;

  color: var(--kolomaso-text);

  font-size: 14px;
  font-weight: 600;
}

.price {
  color: var(--kolomaso-primary);

  font-size: 13px;
  font-weight: 700;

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

  background: var(--kolomaso-primary-light);

  color: var(--kolomaso-primary);

  font-size: 9px;
  font-weight: 600;
}

.frame-meta {
  display: flex;
  gap: 8px;

  margin-top: 10px;

  color: var(--kolomaso-text-muted);

  font-size: 10px;
}

.frame-meta span + span::before {
  content: '•';

  margin-right: 8px;
}
</style>