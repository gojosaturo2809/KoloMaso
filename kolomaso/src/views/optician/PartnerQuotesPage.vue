<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <main class="optician-page">
        <header class="page-header">
          <div>
            <span class="eyebrow">Espace opticien</span>
            <h1>Devis en attente</h1>
            <p v-if="establishmentName" class="establishment-name">
              {{ establishmentName }}
            </p>
          </div>
          <ion-button fill="clear" class="logout-button" @click="handleLogout">
            Déconnexion
          </ion-button>
        </header>

        <div class="pickup-action">
          <ion-button class="scan-button" @click="router.push('/optician/pickup')">
            Scanner un retrait
          </ion-button>
        </div>

        <PushNotificationSettings />

        <section class="request-section">
          <div class="section-heading">
            <h2>Demandes à traiter</h2>
            <span>{{ pendingQuotes.length }}</span>
          </div>

          <div v-if="loading" class="loading-state">
            <ion-spinner />
            <p>Chargement des demandes…</p>
          </div>

          <p v-else-if="error" class="error-message" role="alert">{{ error }}</p>

          <div v-else-if="!pendingQuotes.length" class="empty-state">
            <h3>Aucun devis en attente</h3>
            <p>Les nouvelles demandes adressées à votre établissement apparaîtront ici.</p>
          </div>

          <div v-else class="request-list">
            <article
              v-for="quote in pendingQuotes"
              :key="quote.id ?? quote.frameId"
              class="request-card"
            >
              <img :src="quote.frameImage" :alt="quote.frameName">
              <div class="request-content">
                <div class="request-heading">
                  <h3>{{ quote.frameName }}</h3>
                  <QuoteStatusBadge :status="quote.status" />
                </div>
                <p>Client : {{ quote.clientPhone }}</p>
                <small>Reçue le {{ dateLabel(quote.createdAt) }}</small>
                <div class="attachment-actions">
                  <button
                    v-if="quote.ordonnanceUrl || quote.ordonnanceBase64"
                    class="attachment-button"
                    @click="openAttachment(quote)"
                  >
                    Voir l’ordonnance
                    <span v-if="quote.ordonnanceFileName">· {{ quote.ordonnanceFileName }}</span>
                  </button>
                  <a
                    v-if="quote.photoEssayageUrl"
                    :href="quote.photoEssayageUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="attachment-button"
                  >
                    Voir la photo d’essayage
                  </a>
                </div>
              </div>
              <form v-if="quote.id" class="response-form" @submit.prevent="submitResponse(quote)">
                <h4>Votre proposition</h4>
                <div class="price-fields">
                  <label>
                    Prix monture (MGA)
                    <input
                      v-model.number="draftFor(quote.id).prixMonture"
                      type="number"
                      min="0"
                      step="1"
                      required
                    >
                  </label>
                  <label>
                    Prix verres (MGA)
                    <input
                      v-model.number="draftFor(quote.id).prixVerres"
                      type="number"
                      min="0"
                      step="1"
                      required
                    >
                  </label>
                  <label>
                    Délai (jours)
                    <input
                      v-model.number="draftFor(quote.id).delaiJours"
                      type="number"
                      min="1"
                      step="1"
                      required
                    >
                  </label>
                </div>
                <label class="comment-field">
                  Commentaire (facultatif)
                  <textarea
                    v-model="draftFor(quote.id).commentaire"
                    rows="3"
                    maxlength="500"
                    placeholder="Précisions sur votre proposition"
                  />
                </label>
                <p v-if="responseErrors[quote.id]" class="error-message" role="alert">
                  {{ responseErrors[quote.id] }}
                </p>
                <ion-button
                  type="submit"
                  class="submit-button"
                  :disabled="!isOnline || submittingQuoteId === quote.id"
                >
                  {{ submittingQuoteId === quote.id ? 'Envoi…' : 'Envoyer ma proposition' }}
                </ion-button>
              </form>
            </article>
          </div>
        </section>
      </main>
    </ion-content>

    <div v-if="viewerSource" class="viewer-overlay" role="dialog" aria-modal="true" aria-label="Ordonnance">
      <header class="viewer-header">
        <strong>Ordonnance</strong>
        <button aria-label="Fermer l’ordonnance" @click="closeAttachment">Fermer</button>
      </header>
      <label v-if="viewerIsImage" class="zoom-control">
        Zoom
        <input v-model.number="zoom" type="range" min="1" max="3" step="0.1">
      </label>
      <div class="viewer-content">
        <img
          v-if="viewerIsImage"
          :src="viewerSource"
          alt="Ordonnance du client"
          :style="{ transform: `scale(${zoom})` }"
        >
        <iframe v-else :src="viewerSource" title="Ordonnance PDF" />
      </div>
    </div>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  IonButton,
  IonContent,
  IonPage,
  IonSpinner,
} from '@ionic/vue'
import { auth } from '@/services/firebase'
import { logout } from '@/services/auth'
import { addQuoteResponse, listenOpticianQuotes, listenQuoteResponses } from '@/services/quotes'
import { getAppUser } from '@/services/users'
import { useOnlineStatus } from '@/composables/useOnlineStatus'
import QuoteStatusBadge from '@/components/QuoteStatusBadge.vue'
import type { QuoteRequest, QuoteResponse } from '@/types/quote'
import { formatDate } from '@/utils/format'
import { isNetworkError } from '@/utils/network'
import PushNotificationSettings from '@/components/PushNotificationSettings.vue'

interface ResponseDraft {
  prixMonture: number | null
  prixVerres: number | null
  delaiJours: number
  commentaire: string
}

const router = useRouter()
const { isOnline } = useOnlineStatus()
const quotes = ref<QuoteRequest[]>([])
const responsesByQuote = ref<Record<string, QuoteResponse[]>>({})
const responseErrors = ref<Record<string, string>>({})
const drafts = reactive<Record<string, ResponseDraft>>({})
const establishmentName = ref('')
const opticianId = ref('')
const loading = ref(true)
const error = ref('')
const submittingQuoteId = ref('')
const viewerSource = ref('')
const viewerIsImage = ref(false)
const zoom = ref(1)
let unsubscribe: (() => void) | undefined
const responseUnsubscribes = new Map<string, () => void>()

const pendingQuotes = computed(() =>
  quotes.value.filter(quote =>
    (quote.status === 'PENDING' || quote.status === 'REPLIED')
    && !responsesByQuote.value[quote.id ?? '']?.some(
      response => response.opticianId === opticianId.value
    )
  )
)

function draftFor(quoteId: string): ResponseDraft {
  if (!drafts[quoteId]) {
    drafts[quoteId] = {
      prixMonture: null,
      prixVerres: null,
      delaiJours: 1,
      commentaire: '',
    }
  }
  return drafts[quoteId]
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

  return 'date inconnue'
}

function openAttachment(quote: QuoteRequest) {
  if (quote.ordonnanceUrl) {
    viewerSource.value = quote.ordonnanceUrl
  } else if (quote.ordonnanceBase64) {
    const contentType = quote.ordonnanceContentType || 'application/pdf'
    viewerSource.value = `data:${contentType};base64,${quote.ordonnanceBase64}`
  } else {
    return
  }

  viewerIsImage.value = quote.ordonnanceContentType?.startsWith('image/') ?? false
  zoom.value = 1
}

function closeAttachment() {
  viewerSource.value = ''
}

async function submitResponse(quote: QuoteRequest) {
  if (!quote.id || !opticianId.value || !establishmentName.value) {
    return
  }

  if (!isOnline.value) {
    responseErrors.value[quote.id] = 'Une connexion Internet est nécessaire pour envoyer votre proposition.'
    return
  }

  const draft = draftFor(quote.id)
  if (
    draft.prixMonture === null
    || draft.prixVerres === null
    || !Number.isSafeInteger(draft.prixMonture)
    || !Number.isSafeInteger(draft.prixVerres)
    || draft.prixMonture < 0
    || draft.prixVerres < 0
    || !Number.isInteger(draft.delaiJours)
    || draft.delaiJours < 1
    || draft.commentaire.trim().length > 500
  ) {
    responseErrors.value[quote.id] = 'Saisissez des prix valides et un délai d’au moins un jour.'
    return
  }

  responseErrors.value[quote.id] = ''
  submittingQuoteId.value = quote.id
  try {
    await addQuoteResponse(quote.id, {
      prixMonture: draft.prixMonture,
      prixVerres: draft.prixVerres,
      delaiJours: draft.delaiJours,
      ...(draft.commentaire.trim()
        ? { commentaire: draft.commentaire.trim() }
        : {}),
    })
  } catch (submitError) {
    console.error('Erreur lors de l’envoi de la proposition :', submitError)
    responseErrors.value[quote.id] = !isOnline.value || isNetworkError(submitError)
      ? 'Connexion perdue. Votre proposition n’a pas été envoyée.'
      : submitError instanceof Error
        ? submitError.message
      : 'Impossible d’envoyer votre proposition.'
  } finally {
    submittingQuoteId.value = ''
  }
}

watch(quotes, requests => {
  const currentIds = new Set(requests.flatMap(quote => quote.id ? [quote.id] : []))
  for (const [quoteId, stop] of responseUnsubscribes) {
    if (!currentIds.has(quoteId)) {
      stop()
      responseUnsubscribes.delete(quoteId)
      delete responsesByQuote.value[quoteId]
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
          responseErrors.value[quote.id!] = 'Impossible de vérifier le statut de cette demande.'
        }
      )
    )
  })
})

async function loadPendingQuotes() {
  const firebaseUser = auth.currentUser
  if (!firebaseUser) {
    error.value = 'Votre session a expiré. Reconnectez-vous.'
    loading.value = false
    return
  }

  try {
    const appUser = await getAppUser(firebaseUser.uid)
    if (appUser?.role !== 'optician' || !appUser.opticianId) {
      error.value = 'Ce compte n’est pas associé à un établissement opticien.'
      loading.value = false
      return
    }

    establishmentName.value = appUser.displayName
    opticianId.value = appUser.opticianId
    unsubscribe = listenOpticianQuotes(
      appUser.opticianId,
      requests => {
        quotes.value = requests
        loading.value = false
      },
      listenerError => {
        console.error('Erreur lors du chargement des devis opticien :', listenerError)
        error.value = 'Impossible de charger les demandes de devis.'
        loading.value = false
      }
    )
  } catch (loadError) {
    console.error('Erreur lors du chargement du profil opticien :', loadError)
    error.value = 'Impossible de charger le profil opticien.'
    loading.value = false
  }
}

async function handleLogout() {
  await logout()
  await router.replace('/login')
}

onMounted(loadPendingQuotes)
onUnmounted(() => {
  unsubscribe?.()
  responseUnsubscribes.forEach(stop => stop())
  responseUnsubscribes.clear()
})
</script>

<style scoped>
ion-content {
  --background: #f6f3ec;
}

.optician-page {
  min-height: 100%;
  padding: 28px 20px 48px;
  background: #f6f3ec;
}

.page-header,
.request-section,
.pickup-action {
  width: 100%;
  max-width: 760px;
  margin-right: auto;
  margin-left: auto;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 28px;
}

.eyebrow {
  color: #6f7e25;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

h1 {
  margin: 8px 0 0;
  color: #2b221b;
  font-size: 25px;
  font-weight: 750;
}

.establishment-name {
  margin: 5px 0 0;
  color: #81796f;
  font-size: 12px;
}

.logout-button {
  --color: #6e695f;
  font-size: 12px;
  text-transform: none;
}

.pickup-action {
  margin-bottom: 20px;
}

.scan-button {
  --background: #2b221b;
  --border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  text-transform: none;
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.section-heading h2 {
  margin: 0;
  color: #2b221b;
  font-size: 16px;
}

.section-heading > span {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 50%;
  background: #e9efc8;
  color: #53611e;
  font-size: 12px;
  font-weight: 700;
}

.loading-state,
.empty-state {
  padding: 28px 20px;
  border: 1px solid #ebe5da;
  border-radius: 18px;
  background: #ffffff;
  text-align: center;
}

.loading-state ion-spinner {
  color: #6f7e25;
}

.loading-state p,
.empty-state p {
  color: #81796f;
  font-size: 12px;
  line-height: 1.6;
}

.empty-state h3 {
  margin: 0;
  color: #2b221b;
  font-size: 15px;
}

.request-list {
  display: grid;
  gap: 12px;
}

.request-card {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 14px;
  padding: 14px;
  border: 1px solid #ebe5da;
  border-radius: 17px;
  background: #ffffff;
}

.request-card > img {
  width: 88px;
  height: 82px;
  flex: 0 0 auto;
  border-radius: 12px;
  background: #f6f3ec;
  object-fit: contain;
}

.request-content {
  display: grid;
  flex: 1;
  gap: 6px;
  min-width: 0;
}

.request-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.request-heading h3 {
  margin: 0;
  color: #2b221b;
  font-size: 13px;
}

.attachment-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.attachment-button {
  padding: 0;
  border: 0;
  background: transparent;
  color: #53611e;
  font: inherit;
  font-size: 11px;
  text-align: left;
  text-decoration: underline;
}

.attachment-button span {
  color: #81796f;
  text-decoration: none;
}

.request-content p,
.request-content small {
  margin: 0;
  color: #81796f;
  font-size: 11px;
}

.response-form {
  flex: 1 0 100%;
  display: grid;
  gap: 12px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #ebe5da;
}

.response-form h4 {
  margin: 0;
  color: #2b221b;
  font-size: 13px;
}

.price-fields {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.response-form label {
  display: grid;
  gap: 6px;
  color: #554c42;
  font-size: 11px;
  font-weight: 700;
}

.response-form input,
.response-form textarea {
  width: 100%;
  min-width: 0;
  padding: 10px;
  border: 1px solid #e8e1d6;
  border-radius: 10px;
  background: #ffffff;
  color: #2b221b;
  font: inherit;
  font-weight: 400;
}

.response-form textarea {
  resize: vertical;
}

.submit-button {
  justify-self: start;
  --background: #2b221b;
  --border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  text-transform: none;
}

.error-message {
  margin: 0;
  color: #a13d31;
  font-size: 11px;
}

.viewer-overlay {
  position: fixed;
  z-index: 20;
  inset: 0;
  display: flex;
  flex-direction: column;
  padding: 16px;
  background: #171411;
  color: #ffffff;
}

.viewer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
}

.viewer-header button {
  padding: 8px 12px;
  border: 1px solid #ffffff80;
  border-radius: 999px;
  background: transparent;
  color: #ffffff;
}

.zoom-control {
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: 360px;
  margin: 12px auto;
  font-size: 12px;
}

.zoom-control input {
  width: min(60vw, 260px);
}

.viewer-content {
  display: grid;
  flex: 1;
  min-height: 0;
  place-items: center;
  overflow: auto;
}

.viewer-content img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  transform-origin: center;
}

.viewer-content iframe {
  width: min(100%, 1000px);
  height: 100%;
  border: 0;
  background: #ffffff;
}

@media (max-width: 600px) {
  .price-fields {
    grid-template-columns: 1fr;
  }

  .request-card {
    flex-wrap: wrap;
  }

  .response-form {
    flex-basis: 100%;
  }
}

.request-content .attachment-label {
  color: #53611e;
}

.error-message {
  padding: 13px;
  border-radius: 12px;
  background: #f8e9e5;
  color: #9c4439;
  font-size: 12px;
}
</style>
