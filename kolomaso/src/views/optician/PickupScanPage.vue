<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <main class="pickup-page">
        <header class="page-header">
          <button aria-label="Retour aux demandes" @click="router.push('/optician/quotes')">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <h1>Valider un retrait</h1>
          <span />
        </header>

        <section class="scanner-card">
          <p>Scannez le QR code présenté par le client pour confirmer le retrait et générer son reçu.</p>
          <p v-if="establishmentName" class="establishment-name">
            {{ establishmentName }}
          </p>
          <p v-if="error" class="error-message" role="alert">{{ error }}</p>
          <ion-spinner v-if="loading" />
          <ion-button
            expand="block"
            class="scan-button"
            :disabled="loading || !opticianId || !isOnline"
            @click="scanPickupCode"
          >
            {{ loading ? 'Vérification du retrait…' : 'Ouvrir le scanner QR' }}
          </ion-button>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  CapacitorBarcodeScanner,
  CapacitorBarcodeScannerCameraDirection,
  CapacitorBarcodeScannerScanOrientation,
  CapacitorBarcodeScannerTypeHint,
  CapacitorBarcodeScannerAndroidScanningLibrary,
} from '@capacitor/barcode-scanner'
import {
  IonButton,
  IonContent,
  IonIcon,
  IonPage,
  IonSpinner,
} from '@ionic/vue'
import { arrowBackOutline } from 'ionicons/icons'
import { auth } from '@/services/firebase'
import { getAppUser } from '@/services/users'
import { issuePickupInvoice } from '@/services/invoices'
import { useOnlineStatus } from '@/composables/useOnlineStatus'
import { parseQuotePickupQrPayload } from '@/utils/quotePickup'
import { isNetworkError } from '@/utils/network'

const router = useRouter()
const { isOnline } = useOnlineStatus()
const opticianId = ref('')
const establishmentName = ref('')
const loading = ref(false)
const error = ref('')

onMounted(async () => {
  try {
    const user = auth.currentUser
    if (!user) {
      error.value = 'Votre session a expiré. Reconnectez-vous.'
      return
    }

    const appUser = await getAppUser(user.uid)
    if (appUser?.role !== 'optician' || !appUser.opticianId) {
      error.value = 'Ce compte n’est pas associé à un opticien.'
      return
    }

    opticianId.value = appUser.opticianId
    establishmentName.value = appUser.displayName
  } catch (loadError) {
    console.error('Erreur lors du chargement du compte opticien :', loadError)
    error.value = 'Impossible de charger votre établissement.'
  }
})

async function scanPickupCode() {
  if (!opticianId.value) {
    return
  }
  if (!isOnline.value) {
    error.value = 'Une connexion Internet est nécessaire pour valider un retrait.'
    return
  }

  loading.value = true
  error.value = ''
  try {
    const scanResult = await CapacitorBarcodeScanner.scanBarcode({
      hint: CapacitorBarcodeScannerTypeHint.QR_CODE,
      cameraDirection: CapacitorBarcodeScannerCameraDirection.BACK,
      scanOrientation: CapacitorBarcodeScannerScanOrientation.PORTRAIT,
      scanInstructions: 'Placez le QR code dans le cadre',
      scanText: 'Annuler',
      android: {
        scanningLibrary: CapacitorBarcodeScannerAndroidScanningLibrary.ZXING,
      },
      web: { scannerFPS: 12 },
    })

    if (!scanResult.ScanResult) {
      return
    }

    const payload = parseQuotePickupQrPayload(scanResult.ScanResult)
    if (!payload) {
      error.value = 'Ce QR code n’est pas un code de retrait KoloMaso valide.'
      return
    }

    const invoice = await issuePickupInvoice(
      payload.quoteId,
      payload.reservationCode
    )
    await router.replace({
      name: 'optician-invoice',
      params: { invoiceId: invoice.id },
    })
  } catch (scanError) {
    console.error('Erreur lors de la validation du retrait :', scanError)
    error.value = !isOnline.value || isNetworkError(scanError)
      ? 'Connexion perdue. Le retrait n’a pas été enregistré.'
      : 'Impossible de valider ce retrait. Vérifiez le QR code et réessayez.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
ion-content {
  --background: #f6f3ec;
}

.pickup-page {
  min-height: 100%;
  padding: 18px 20px 48px;
  background: #f6f3ec;
}

.page-header {
  display: grid;
  grid-template-columns: 40px 1fr 40px;
  align-items: center;
  gap: 10px;
  max-width: 560px;
  margin: 0 auto 20px;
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
  font-size: 19px;
  text-align: center;
}

.scanner-card {
  max-width: 480px;
  margin: 50px auto;
  padding: 22px;
  border: 1px solid #ebe5da;
  border-radius: 20px;
  background: #ffffff;
  text-align: center;
}

.scanner-card > p {
  color: #625a50;
  font-size: 13px;
  line-height: 1.6;
}

.scanner-card .establishment-name {
  color: #6f7e25;
  font-weight: 700;
}

.scanner-card ion-spinner {
  color: #6f7e25;
}

.scan-button {
  margin-top: 18px;
  --background: #2b221b;
  --border-radius: 999px;
  height: 46px;
  font-size: 12px;
  font-weight: 700;
  text-transform: none;
}

.error-message {
  color: #a13d31;
  font-size: 12px;
}
</style>
