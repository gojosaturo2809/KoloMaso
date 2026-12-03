<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <main class="quotes-page">
        <header class="page-header">
          <button aria-label="Retour à l’accueil" @click="router.push('/tabs/home')">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <span>Mes demandes de devis</span>
          <span class="header-spacer" />
        </header>

        <section>
          <h1>Suivi de mes demandes</h1>
          <p class="intro">Retrouvez ici les réponses des opticiens contactés.</p>

          <div v-if="loading" class="loading-state">
            <ion-spinner />
            <p>Chargement de vos demandes…</p>
          </div>

          <div v-else-if="error" class="error-message" role="alert">
            {{ error }}
          </div>

          <div v-else-if="!quotes.length" class="empty-state">
            <h2>Aucune demande pour le moment</h2>
            <p>Choisissez une monture et demandez un devis à nos opticiens partenaires.</p>
            <ion-button class="catalogue-button" @click="router.push('/tabs/catalogue')">
              Découvrir les montures
            </ion-button>
          </div>

          <div v-else class="quote-list">
            <article
              v-for="quote in quotes"
              :key="quote.id"
              class="quote-card"
              @click="openFrame(quote.frameId)"
            >
              <img :src="quote.frameImage" :alt="quote.frameName">
              <div class="quote-copy">
                <div class="quote-title">
                  <strong>{{ quote.frameName }}</strong>
                  <span class="status-badge" :class="`status-${quote.status.toLowerCase()}`">
                    {{ statusLabels[quote.status] }}
                  </span>
                </div>
                <small>{{ dateLabel(quote.createdAt) }}</small>
                <small>{{ quote.opticianIds.length }} opticien(s) contacté(s)</small>
                <small
                  v-if="quote.ordonnanceBase64 || quote.ordonnanceUrl"
                  class="attachment-label"
                >
                  Ordonnance jointe
                </small>
              </div>
              <ion-icon class="card-arrow" :icon="chevronForwardOutline" />
            </article>
          </div>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  IonButton,
  IonContent,
  IonIcon,
  IonPage,
  IonSpinner,
} from '@ionic/vue'
import { arrowBackOutline, chevronForwardOutline } from 'ionicons/icons'
import { auth } from '@/services/firebase'
import { listenClientQuotes } from '@/services/quotes'
import type { QuoteRequest, QuoteRequestStatus } from '@/types/quote'
import { formatDate } from '@/utils/format'

const router = useRouter()
const quotes = ref<QuoteRequest[]>([])
const loading = ref(true)
const error = ref('')
let unsubscribe: (() => void) | undefined

const statusLabels: Record<QuoteRequestStatus, string> = {
  PENDING: 'En attente',
  REPLIED: 'Réponse reçue',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
}

function isTimestamp(value: unknown): value is { toDate: () => Date } {
  return typeof value === 'object'
    && value !== null
    && 'toDate' in value
    && typeof value.toDate === 'function'
}

function dateLabel(value: unknown): string {
  if (value instanceof Date || typeof value === 'string') {
    return formatDate(value)
  }

  if (isTimestamp(value)) {
    return formatDate(value.toDate())
  }

  return 'Date indisponible'
}

function openFrame(id: string) {
  return router.push({ name: 'frame-detail', params: { id } })
}

onMounted(() => {
  const clientId = auth.currentUser?.uid
  if (!clientId) {
    error.value = 'Vous devez être connecté pour consulter vos demandes.'
    loading.value = false
    return
  }

  unsubscribe = listenClientQuotes(
    clientId,
    clientQuotes => {
      quotes.value = clientQuotes
      loading.value = false
    },
    listenerError => {
      console.error('Erreur lors du chargement des demandes de devis :', listenerError)
      error.value = 'Impossible de charger vos demandes pour le moment.'
      loading.value = false
    }
  )
})

onUnmounted(() => unsubscribe?.())
</script>

<style scoped>
ion-content {
  --background: #f6f3ec;
}

.quotes-page {
  min-height: 100%;
  padding: 10px 20px 110px;
  background: #f6f3ec;
}

.page-header {
  display: grid;
  grid-template-columns: 40px 1fr 40px;
  align-items: center;
  min-height: 46px;
  margin-bottom: 20px;
  color: #2b221b;
  font-size: 13px;
  font-weight: 700;
  text-align: center;
}

.page-header button {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #ffffff;
  color: #2b221b;
  font-size: 18px;
}

h1 {
  margin: 0 0 7px;
  color: #2b221b;
  font-size: 24px;
  font-weight: 750;
}

.intro,
.empty-state p,
.loading-state p {
  color: #81796f;
  font-size: 12px;
  line-height: 1.6;
}

.intro {
  margin: 0 0 20px;
}

.loading-state {
  padding: 36px 0;
  text-align: center;
}

.loading-state ion-spinner {
  color: #6f7e25;
}

.empty-state {
  padding: 24px 18px;
  border: 1px solid #ebe5da;
  border-radius: 18px;
  background: #ffffff;
  text-align: center;
}

.empty-state h2 {
  margin: 0;
  color: #2b221b;
  font-size: 15px;
}

.catalogue-button {
  margin-top: 12px;
  --background: #2b221b;
  --border-radius: 999px;
  height: 44px;
  font-size: 12px;
  font-weight: 700;
  text-transform: none;
}

.quote-list {
  display: grid;
  gap: 12px;
}

.quote-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid #ebe5da;
  border-radius: 16px;
  background: #ffffff;
  cursor: pointer;
}

.quote-card > img {
  width: 72px;
  height: 68px;
  flex: 0 0 auto;
  border-radius: 12px;
  background: #f6f3ec;
  object-fit: contain;
}

.quote-copy {
  display: grid;
  flex: 1;
  gap: 5px;
  min-width: 0;
}

.quote-title {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.quote-title strong {
  overflow: hidden;
  color: #2b221b;
  font-size: 12px;
  text-overflow: ellipsis;
}

.quote-copy small {
  color: #81796f;
  font-size: 10px;
}

.status-badge {
  flex: 0 0 auto;
  padding: 4px 7px;
  border-radius: 999px;
  background: #f1eee8;
  color: #6e6255;
  font-size: 9px;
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

.attachment-label {
  color: #6f7e25 !important;
}

.card-arrow {
  color: #a59c8f;
  font-size: 16px;
}

.error-message {
  padding: 14px;
  border-radius: 12px;
  background: #f8e9e5;
  color: #9c4439;
  font-size: 12px;
}
</style>
