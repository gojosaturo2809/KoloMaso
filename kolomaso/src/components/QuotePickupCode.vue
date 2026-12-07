<template>
  <div class="pickup-code">
    <div>
      <span>Code de retrait</span>
      <strong>{{ reservationCode }}</strong>
      <small>Présentez ce QR code à l’opticien lors du retrait.</small>
    </div>
    <img v-if="qrDataUrl" :src="qrDataUrl" alt="QR code de retrait">
    <p v-else-if="error" class="qr-error" role="alert">{{ error }}</p>
    <ion-spinner v-else aria-label="Génération du QR code" />
  </div>
</template>

<script setup lang="ts">
import { IonSpinner } from '@ionic/vue'
import { toDataURL } from 'qrcode'
import { ref, watch } from 'vue'
import { createQuotePickupQrPayload } from '@/utils/quotePickup'

const props = defineProps<{
  quoteId: string
  reservationCode: string
}>()

const qrDataUrl = ref('')
const error = ref('')
let generation = 0

watch(
  [() => props.quoteId, () => props.reservationCode],
  async ([quoteId, reservationCode]) => {
    const currentGeneration = ++generation
    qrDataUrl.value = ''
    error.value = ''

    try {
      const dataUrl = await toDataURL(
        createQuotePickupQrPayload(quoteId, reservationCode),
        { width: 220, margin: 2, errorCorrectionLevel: 'M' }
      )
      if (currentGeneration === generation) {
        qrDataUrl.value = dataUrl
      }
    } catch (generationError) {
      console.error('Erreur lors de la génération du QR code de retrait :', generationError)
      if (currentGeneration === generation) {
        error.value = 'Impossible de générer le QR code. Utilisez le code de retrait ci-dessus.'
      }
    }
  },
  { immediate: true }
)
</script>

<style scoped>
.pickup-code {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 14px;
  padding: 14px;
  border-radius: 12px;
  background: #eef4d9;
  color: #46511c;
}

.pickup-code > div {
  display: grid;
  gap: 5px;
}

.pickup-code span {
  font-size: 11px;
  font-weight: 700;
}

.pickup-code strong {
  font-size: 22px;
  letter-spacing: 0.12em;
}

.pickup-code small {
  color: #687243;
  font-size: 10px;
  line-height: 1.5;
}

.pickup-code img {
  width: 132px;
  height: 132px;
  flex: 0 0 auto;
  padding: 5px;
  border-radius: 8px;
  background: #ffffff;
}

.pickup-code ion-spinner {
  color: #53611e;
}

.qr-error {
  color: #9c4439;
  font-size: 11px;
}

@media (max-width: 430px) {
  .pickup-code {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
