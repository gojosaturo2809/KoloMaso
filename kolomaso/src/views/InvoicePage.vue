<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <main class="invoice-page">
        <header class="page-header">
          <button aria-label="Retour" @click="router.back()">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <h1>Reçu de retrait</h1>
          <ion-button class="print-button" @click="printInvoice">
            Imprimer / PDF
          </ion-button>
        </header>

        <div v-if="loading" class="state-message">
          <ion-spinner />
          <p>Chargement du reçu…</p>
        </div>
        <p v-else-if="error" class="error-message" role="alert">{{ error }}</p>
        <article v-else-if="invoice" class="invoice-sheet">
          <header class="invoice-heading">
            <div>
              <span class="eyebrow">KOLOMASO</span>
              <h2>Reçu de retrait</h2>
            </div>
            <strong class="invoice-number">{{ invoiceNumber }}</strong>
          </header>

          <dl class="invoice-meta">
            <div>
              <dt>Opticien</dt>
              <dd>{{ invoice.opticianName }}</dd>
            </div>
            <div>
              <dt>Client</dt>
              <dd>{{ invoice.clientPhone }}</dd>
            </div>
            <div>
              <dt>Date d’émission</dt>
              <dd>{{ issuedDate }}</dd>
            </div>
          </dl>

          <section class="invoice-item">
            <h3>{{ invoice.frameName }}</h3>
            <div><span>Monture</span><strong>{{ formatAriary(invoice.prixMonture) }}</strong></div>
            <div><span>Verres</span><strong>{{ formatAriary(invoice.prixVerres) }}</strong></div>
          </section>

          <footer class="invoice-total">
            <span>Total payé</span>
            <strong>{{ formatAriary(invoice.total) }}</strong>
          </footer>
          <p class="thank-you">Merci pour votre confiance.</p>
        </article>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  IonButton,
  IonContent,
  IonIcon,
  IonPage,
  IonSpinner,
} from '@ionic/vue'
import { arrowBackOutline } from 'ionicons/icons'
import { getInvoiceById } from '@/services/invoices'
import type { QuoteInvoice } from '@/types/quote'
import { formatAriary, formatDate } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const invoice = ref<(QuoteInvoice & { id: string }) | null>(null)
const loading = ref(true)
const error = ref('')

const invoiceId = computed(() =>
  typeof route.params.invoiceId === 'string' ? route.params.invoiceId : ''
)
const invoiceNumber = computed(() =>
  invoice.value
    ? `KM-${String(invoice.value.sequenceNumber).padStart(6, '0')}`
    : ''
)

const issuedDate = computed(() => {
  const value = invoice.value?.issuedAt
  if (value instanceof Date || typeof value === 'string') {
    return formatDate(value)
  }
  if (
    typeof value === 'object'
    && value !== null
    && 'toDate' in value
    && typeof value.toDate === 'function'
  ) {
    return formatDate(value.toDate())
  }
  return 'Date indisponible'
})

onMounted(async () => {
  if (!invoiceId.value) {
    error.value = 'Identifiant de reçu invalide.'
    loading.value = false
    return
  }

  try {
    invoice.value = await getInvoiceById(invoiceId.value)
    if (!invoice.value) {
      error.value = 'Ce reçu est introuvable ou ne vous est pas accessible.'
    }
  } catch (loadError) {
    console.error('Erreur lors du chargement du reçu :', loadError)
    error.value = 'Impossible de charger ce reçu.'
  } finally {
    loading.value = false
  }
})

function printInvoice() {
  window.print()
}
</script>

<style scoped>
ion-content {
  --background: #f6f3ec;
}

.invoice-page {
  min-height: 100%;
  padding: 18px 20px 48px;
  background: #f6f3ec;
}

.page-header {
  display: grid;
  grid-template-columns: 40px 1fr auto;
  align-items: center;
  gap: 10px;
  max-width: 700px;
  margin: 0 auto 22px;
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

.page-header h1 {
  margin: 0;
  color: #2b221b;
  font-size: 17px;
  text-align: center;
}

.print-button {
  --background: #2b221b;
  --border-radius: 999px;
  font-size: 11px;
  text-transform: none;
}

.invoice-sheet {
  max-width: 700px;
  margin: 0 auto;
  padding: 32px;
  border: 1px solid #ebe5da;
  border-radius: 18px;
  background: #ffffff;
  color: #2b221b;
}

.invoice-heading {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 20px;
  border-bottom: 1px solid #ebe5da;
}

.eyebrow {
  color: #6f7e25;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.1em;
}

.invoice-heading h2 {
  margin: 7px 0 0;
  font-size: 22px;
}

.invoice-number {
  align-self: flex-start;
  font-size: 15px;
}

.invoice-meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin: 22px 0;
}

.invoice-meta dt {
  margin-bottom: 5px;
  color: #81796f;
  font-size: 11px;
}

.invoice-meta dd {
  overflow-wrap: anywhere;
  margin: 0;
  font-size: 12px;
  font-weight: 600;
}

.invoice-item {
  padding: 18px 0;
  border-top: 1px solid #ebe5da;
  border-bottom: 1px solid #ebe5da;
}

.invoice-item h3 {
  margin: 0 0 14px;
  font-size: 15px;
}

.invoice-item div,
.invoice-total {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  margin-top: 9px;
  font-size: 12px;
}

.invoice-total {
  margin-top: 18px;
  font-size: 16px;
}

.thank-you {
  margin: 26px 0 0;
  color: #81796f;
  font-size: 11px;
  text-align: center;
}

.state-message {
  padding: 36px;
  color: #81796f;
  text-align: center;
}

.state-message ion-spinner {
  color: #6f7e25;
}

.error-message {
  max-width: 700px;
  margin: 20px auto;
  color: #a13d31;
}

@media (max-width: 560px) {
  .invoice-sheet {
    padding: 20px;
  }

  .invoice-meta {
    grid-template-columns: 1fr;
  }
}

@media print {
  :global(body *) {
    visibility: hidden !important;
  }

  .invoice-sheet,
  .invoice-sheet * {
    visibility: visible !important;
  }

  .invoice-sheet {
    position: absolute;
    inset: 0;
    width: 100%;
    max-width: none;
    margin: 0;
    padding: 20mm;
    border: 0;
    border-radius: 0;
    background: #ffffff;
    box-shadow: none;
  }
}
</style>
