<template>
  <span class="status-badge" :class="`status-${status.toLowerCase()}`">
    {{ labels[status] }}
  </span>
</template>

<script setup lang="ts">
import type { QuoteRequestStatus } from '@/types/quote'

defineProps<{ status: QuoteRequestStatus }>()

const labels: Record<QuoteRequestStatus, string> = {
  PENDING: 'En attente',
  REPLIED: 'Réponse reçue',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
  PICKED_UP: 'Retirée',
}
</script>

<style scoped>
.status-badge {
  flex: 0 0 auto;
  padding: 4px 8px;
  border-radius: 999px;
  background: #f1eee8;
  color: #6e6255;
  font-size: 10px;
  font-weight: 700;
}

.status-replied,
.status-accepted {
  background: #eef4d9;
  color: #53611e;
}

.status-rejected {
  background: #f8e9e5;
  color: #9c4439;
}
</style>
