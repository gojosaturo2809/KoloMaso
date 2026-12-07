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
          <p class="intro">Comparez les propositions reçues et choisissez votre opticien.</p>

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
            <article v-for="quote in quotes" :key="quote.id" class="quote-card">
              <div class="quote-heading">
                <img :src="quote.frameImage" :alt="quote.frameName">
                <div class="quote-copy">
                  <div class="quote-title">
                    <strong>{{ quote.frameName }}</strong>
                    <QuoteStatusBadge :status="quote.status" />
                  </div>
                  <small>{{ dateLabel(quote.createdAt) }}</small>
                  <small>{{ quote.opticianIds.length }} opticien(s) contacté(s)</small>
                  <small v-if="quote.ordonnanceUrl" class="attachment-label">
                    Ordonnance jointe
                  </small>
                  <small v-if="quote.photoEssayageUrl" class="attachment-label">
                    Photo d’essayage jointe
                  </small>
                </div>
              </div>

              <QuotePickupCode
                v-if="quote.status === 'ACCEPTED' && quote.id && reservationCode(quote)"
                :quote-id="quote.id"
                :reservation-code="reservationCode(quote)"
              />
              <div v-else-if="quote.status === 'PICKED_UP'" class="pickup-complete" role="status">
                <strong>Retrait confirmé</strong>
                <span>Votre reçu est disponible.</span>
                <ion-button
                  v-if="quote.invoiceId"
                  size="small"
                  class="invoice-link"
                  @click="openInvoice(quote.invoiceId)"
                >
                  Voir le reçu
                </ion-button>
              </div>
              <p v-else-if="quote.status === 'REJECTED'" class="waiting-message">
                Toutes les propositions ont été refusées.
              </p>

              <p v-if="responseErrors[quote.id ?? '']" class="inline-error" role="alert">
                {{ responseErrors[quote.id ?? ''] }}
              </p>
              <p
                v-if="!responsesByQuote[quote.id ?? '']?.length && ['PENDING', 'REPLIED'].includes(quote.status)"
                class="waiting-message"
              >
                En attente des propositions des opticiens.
              </p>

              <QuoteComparison
                v-if="responsesByQuote[quote.id ?? '']?.length"
                :status="quote.status"
                :responses="responsesByQuote[quote.id ?? '']"
                :accepting-response-id="acceptingResponseId"
                :rejecting-response-id="rejectingResponseId"
                :is-online="isOnline"
                :accept-error="acceptErrors[quote.id ?? '']"
                :reject-error="rejectErrors[quote.id ?? '']"
                @accept="acceptOffer(quote, $event)"
                @reject="rejectOffer(quote, $event)"
              />

              <ion-button
                fill="clear"
                size="small"
                class="frame-link"
                @click="openFrame(quote.frameId)"
              >
                Voir la monture
              </ion-button>
            </article>
          </div>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  IonButton,
  IonContent,
  IonIcon,
  IonPage,
  IonSpinner,
} from '@ionic/vue'
import { arrowBackOutline } from 'ionicons/icons'
import QuoteStatusBadge from '@/components/QuoteStatusBadge.vue'
import QuoteComparison from '@/components/QuoteComparison.vue'
import QuotePickupCode from '@/components/QuotePickupCode.vue'
import { auth } from '@/services/firebase'
import { useOnlineStatus } from '@/composables/useOnlineStatus'
import {
  acceptQuote,
  listenClientQuotes,
  listenQuoteResponses,
  rejectQuoteResponse,
} from '@/services/quotes'
import type { QuoteRequest, QuoteResponse } from '@/types/quote'
import { formatDate } from '@/utils/format'
import { isNetworkError } from '@/utils/network'

const router = useRouter()
const { isOnline } = useOnlineStatus()
const quotes = ref<QuoteRequest[]>([])
const responsesByQuote = ref<Record<string, QuoteResponse[]>>({})
const responseErrors = ref<Record<string, string>>({})
const acceptErrors = ref<Record<string, string>>({})
const rejectErrors = ref<Record<string, string>>({})
const reservationCodes = ref<Record<string, string>>({})
const acceptingResponseId = ref('')
const rejectingResponseId = ref('')
const loading = ref(true)
const error = ref('')
let unsubscribeQuotes: (() => void) | undefined
const responseUnsubscribes = new Map<string, () => void>()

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

  return isTimestamp(value) ? formatDate(value.toDate()) : 'Date indisponible'
}

function openFrame(id: string) {
  return router.push({ name: 'frame-detail', params: { id } })
}

function reservationCode(quote: QuoteRequest) {
  const code = quote.reservationCode || reservationCodes.value[quote.id ?? '']
  return code || ''
}

function openInvoice(invoiceId: string) {
  return router.push({ name: 'client-invoice', params: { invoiceId } })
}

async function acceptOffer(quote: QuoteRequest, response: QuoteResponse) {
  const quoteId = quote.id
  if (!quoteId || !response.id) {
    return
  }

  if (!isOnline.value) {
    acceptErrors.value[quoteId] = 'Une connexion Internet est nécessaire pour accepter une offre.'
    return
  }

  acceptingResponseId.value = response.id
  acceptErrors.value[quoteId] = ''
  try {
    reservationCodes.value[quoteId] = await acceptQuote(quoteId, response.opticianId)
  } catch (acceptError) {
    console.error('Erreur lors de l’acceptation du devis :', acceptError)
    acceptErrors.value[quoteId] = !isOnline.value || isNetworkError(acceptError)
      ? 'Connexion perdue. Cette offre n’a pas été acceptée.'
      : 'Impossible d’accepter cette offre. Actualisez la page et réessayez.'
  } finally {
    acceptingResponseId.value = ''
  }
}

async function rejectOffer(quote: QuoteRequest, response: QuoteResponse) {
  const quoteId = quote.id
  if (!quoteId || !response.id || !window.confirm('Refuser cette proposition ?')) {
    return
  }
  if (!isOnline.value) {
    rejectErrors.value[quoteId] = 'Une connexion Internet est nécessaire pour refuser une offre.'
    return
  }

  rejectingResponseId.value = response.id
  rejectErrors.value[quoteId] = ''
  try {
    await rejectQuoteResponse(quoteId, response.opticianId)
  } catch (rejectError) {
    console.error('Erreur lors du refus de la proposition :', rejectError)
    rejectErrors.value[quoteId] = !isOnline.value || isNetworkError(rejectError)
      ? 'Connexion perdue. Cette offre n’a pas été refusée.'
      : 'Impossible de refuser cette offre. Actualisez la page et réessayez.'
  } finally {
    rejectingResponseId.value = ''
  }
}

watch(quotes, requests => {
  const currentIds = new Set(requests.flatMap(quote => quote.id ? [quote.id] : []))
  for (const [quoteId, unsubscribe] of responseUnsubscribes) {
    if (!currentIds.has(quoteId)) {
      unsubscribe()
      responseUnsubscribes.delete(quoteId)
      delete responsesByQuote.value[quoteId]
      delete responseErrors.value[quoteId]
    }
  }

  requests.forEach(quote => {
    if (!quote.id || responseUnsubscribes.has(quote.id)) {
      return
    }

    responseUnsubscribes.set(
      quote.id,
      listenQuoteResponses(
        quote.id,
        responses => {
          responsesByQuote.value[quote.id!] = responses
        },
        listenerError => {
          console.error('Erreur lors du chargement des réponses au devis :', listenerError)
          responseErrors.value[quote.id!] = 'Impossible de charger les propositions pour cette demande.'
        }
      )
    )
  })
})

onMounted(() => {
  const clientId = auth.currentUser?.uid
  if (!clientId) {
    error.value = 'Vous devez être connecté pour consulter vos demandes.'
    loading.value = false
    return
  }

  unsubscribeQuotes = listenClientQuotes(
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

onUnmounted(() => {
  unsubscribeQuotes?.()
  responseUnsubscribes.forEach(unsubscribe => unsubscribe())
  responseUnsubscribes.clear()
})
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

.empty-state,
.quote-card {
  border: 1px solid #ebe5da;
  border-radius: 18px;
  background: #ffffff;
}

.empty-state {
  padding: 24px 18px;
  text-align: center;
}

.empty-state h2 {
  margin: 0;
  color: #2b221b;
  font-size: 15px;
}

.catalogue-button,
.accept-button {
  --background: #2b221b;
  --border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  text-transform: none;
}

.catalogue-button {
  margin-top: 12px;
  height: 44px;
}

.quote-list {
  display: grid;
  gap: 14px;
}

.quote-card {
  padding: 14px;
}

.quote-heading {
  display: flex;
  align-items: center;
  gap: 12px;
}

.quote-heading > img {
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
  color: #2b221b;
  font-size: 13px;
}

.quote-copy small,
.reservation-code small {
  color: #81796f;
  font-size: 10px;
}

.attachment-label {
  color: #6f7e25 !important;
}

.pickup-complete {
  display: grid;
  justify-items: start;
  gap: 5px;
  margin-top: 14px;
  padding: 13px;
  border-radius: 12px;
  background: #eef4d9;
  color: #46511c;
  font-size: 12px;
}

.pickup-complete span {
  color: #687243;
  font-size: 11px;
}

.invoice-link {
  margin: 4px 0 0;
  --background: #2b221b;
  --border-radius: 999px;
  font-size: 11px;
  text-transform: none;
}

.frame-link {
  margin-top: 8px;
  --color: #6f7e25;
  font-size: 11px;
  text-transform: none;
}

.waiting-message,
.inline-error,
.error-message {
  margin: 13px 0 0;
  font-size: 12px;
}

.waiting-message {
  color: #81796f;
}

.inline-error,
.error-message {
  color: #a13d31;
}

.error-message {
  padding: 14px;
  border-radius: 12px;
  background: #f8e9e5;
}

@media (max-width: 560px) {
  .quote-title {
    flex-direction: column;
  }
}
</style>
