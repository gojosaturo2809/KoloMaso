<template>
  <section class="comparison">
    <h2>Comparatif des offres</h2>

    <div class="offers-grid">
      <article
        v-for="response in responses"
        :key="response.id"
        class="offer-card"
        :class="{ 'offer-card-accepted': response.status === 'ACCEPTED' }"
      >
        <header class="offer-header">
          <h3>{{ response.opticianName }}</h3>
          <span
            v-if="response.status !== 'PENDING'"
            class="offer-status"
            :class="{ 'offer-status-rejected': response.status === 'REJECTED' }"
          >
            {{ response.status === 'ACCEPTED' ? 'Offre acceptée' : 'Offre refusée' }}
          </span>
        </header>

        <dl class="offer-details">
          <div>
            <dt>Monture</dt>
            <dd>{{ formatAriary(response.prixMonture) }}</dd>
          </div>
          <div>
            <dt>Verres</dt>
            <dd>{{ formatAriary(response.prixVerres) }}</dd>
          </div>
          <div class="delivery">
            <dt>Délai estimé</dt>
            <dd>{{ response.delaiJours }} jour(s)</dd>
          </div>
        </dl>

        <p v-if="response.commentaire" class="comment">
          {{ response.commentaire }}
        </p>

        <div
          v-if="status !== 'ACCEPTED' && status !== 'PICKED_UP' && response.status === 'PENDING'"
          class="offer-actions"
        >
          <ion-button
            expand="block"
            class="accept-button"
            :disabled="!isOnline || isProcessing(response.id)"
            @click="$emit('accept', response)"
          >
            {{ acceptingResponseId === response.id ? 'Validation…' : 'Accepter cette offre' }}
          </ion-button>
          <ion-button
            expand="block"
            fill="outline"
            class="reject-button"
            :disabled="!isOnline || isProcessing(response.id)"
            @click="$emit('reject', response)"
          >
            {{ rejectingResponseId === response.id ? 'Refus…' : 'Refuser cette offre' }}
          </ion-button>
        </div>
        <p v-else-if="status === 'ACCEPTED' || status === 'PICKED_UP'" class="closed-label">
          Demande clôturée
        </p>
      </article>
    </div>

    <p v-if="acceptError || rejectError" class="error-message" role="alert">
      {{ acceptError || rejectError }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue'
import type { QuoteRequestStatus, QuoteResponse } from '@/types/quote'
import { formatAriary } from '@/utils/format'

const props = defineProps<{
  status: QuoteRequestStatus
  responses: QuoteResponse[]
  acceptingResponseId: string
  rejectingResponseId: string
  isOnline: boolean
  acceptError?: string
  rejectError?: string
}>()

defineEmits<{
  accept: [response: QuoteResponse]
  reject: [response: QuoteResponse]
}>()

function isProcessing(responseId?: string) {
  return responseId === props.acceptingResponseId
    || responseId === props.rejectingResponseId
}
</script>

<style scoped>
.comparison {
  margin-top: 18px;
}

.comparison h2 {
  margin: 0 0 12px;
  color: #2b221b;
  font-size: 15px;
}

.offers-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
  gap: 12px;
}

.offer-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  padding: 14px;
  border: 1px solid #ebe5da;
  border-radius: 15px;
  background: #fcfbf8;
}

.offer-card-accepted {
  border-color: #b6c843;
  background: #f7fae9;
}

.offer-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.offer-header h3 {
  overflow-wrap: anywhere;
  margin: 0;
  color: #2b221b;
  font-size: 13px;
}

.offer-status {
  flex: 0 0 auto;
  padding: 4px 7px;
  border-radius: 999px;
  background: #e8efc9;
  color: #53611e;
  font-size: 9px;
  font-weight: 700;
}

.offer-status-rejected {
  background: #f8e9e5;
  color: #9c4439;
}

.offer-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
  margin: 0;
}

.offer-details > div {
  min-width: 0;
  padding: 9px;
  border-radius: 10px;
  background: #ffffff;
}

.offer-details .delivery {
  grid-column: 1 / -1;
}

.offer-details dt {
  margin-bottom: 4px;
  color: #81796f;
  font-size: 10px;
}

.offer-details dd {
  overflow-wrap: anywhere;
  margin: 0;
  color: #2b221b;
  font-size: 12px;
  font-weight: 700;
}

.comment {
  overflow-wrap: anywhere;
  margin: 0;
  color: #625a50;
  font-size: 11px;
  line-height: 1.5;
}

.accept-button {
  --background: #2b221b;
  --border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  text-transform: none;
}

.offer-actions {
  display: grid;
  gap: 7px;
  margin-top: auto;
}

.reject-button {
  --border-color: #b45b50;
  --color: #9c4439;
  --border-radius: 999px;
  font-size: 11px;
  text-transform: none;
}

.closed-label,
.error-message {
  margin: 0;
  font-size: 11px;
}

.closed-label {
  color: #81796f;
}

.error-message {
  margin-top: 12px;
  color: #a13d31;
}

@media (max-width: 480px) {
  .offer-card {
    padding: 12px;
  }
}
</style>
