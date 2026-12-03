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
                  <span class="pending-badge">En attente</span>
                </div>
                <p>Client : {{ quote.clientPhone }}</p>
                <small>Reçue le {{ dateLabel(quote.createdAt) }}</small>
                <small v-if="quote.ordonnanceFileName" class="attachment-label">
                  Ordonnance : {{ quote.ordonnanceFileName }}
                </small>
                <small v-else-if="quote.ordonnanceBase64" class="attachment-label">
                  Ordonnance jointe
                </small>
              </div>
            </article>
          </div>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  IonButton,
  IonContent,
  IonPage,
  IonSpinner,
} from '@ionic/vue'
import { auth } from '@/services/firebase'
import { logout } from '@/services/auth'
import { listenOpticianQuotes } from '@/services/quotes'
import { getAppUser } from '@/services/users'
import type { QuoteRequest } from '@/types/quote'
import { formatDate } from '@/utils/format'

const router = useRouter()
const quotes = ref<QuoteRequest[]>([])
const establishmentName = ref('')
const loading = ref(true)
const error = ref('')
let unsubscribe: (() => void) | undefined

const pendingQuotes = computed(() =>
  quotes.value.filter(quote => quote.status === 'PENDING')
)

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
onUnmounted(() => unsubscribe?.())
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
.request-section {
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

.request-content p,
.request-content small {
  margin: 0;
  color: #81796f;
  font-size: 11px;
}

.pending-badge {
  flex: 0 0 auto;
  padding: 4px 8px;
  border-radius: 999px;
  background: #f4edcf;
  color: #79641c;
  font-size: 9px;
  font-weight: 700;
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
