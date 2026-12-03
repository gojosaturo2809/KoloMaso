<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <main class="quote-page">
        <header class="page-header">
          <button aria-label="Retour au détail" @click="backToFrame">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <span>Demande de devis</span>
          <span class="header-spacer" />
        </header>

        <div v-if="loadingData" class="loading-state">
          <ion-spinner />
          <p>Préparation de votre demande…</p>
        </div>

        <section v-else-if="frame" class="form-content">
          <h1>Recevez jusqu’à 3 propositions</h1>
          <p class="intro">
            Choisissez les opticiens à contacter pour cette monture.
          </p>

          <article class="frame-card">
            <img :src="frame.imageUrl" :alt="frame.name">
            <div>
              <span>Monture sélectionnée</span>
              <strong>{{ frame.name }}</strong>
              <small>{{ formatAriary(frame.priceMga) }}</small>
            </div>
          </article>

          <section class="form-section">
            <div class="section-title">
              <h2>Choisir les opticiens</h2>
              <span>{{ opticianIds.length }}/3</span>
            </div>
            <p class="help-text">Sélectionnez entre 1 et 3 opticiens partenaires.</p>

            <p v-if="opticianError" class="inline-error">{{ opticianError }}</p>
            <p v-else-if="!availableOpticians.length" class="empty-message">
              Aucun opticien partenaire n’est disponible pour cette monture.
            </p>

            <label
              v-for="optician in availableOpticians"
              :key="optician.id"
              class="optician-option"
              :class="{ selected: opticianIds.includes(optician.id) }"
            >
              <input
                type="checkbox"
                :checked="opticianIds.includes(optician.id)"
                :disabled="!opticianIds.includes(optician.id) && opticianIds.length >= 3"
                @change="toggleOptician(optician.id)"
              >
              <span class="optician-copy">
                <strong>{{ optician.name }}</strong>
                <small>{{ optician.district }} · {{ optician.address }}</small>
              </span>
              <span class="checkmark" aria-hidden="true" />
            </label>
          </section>

          <section class="form-section">
            <label class="field-label" for="client-phone">Numéro de téléphone</label>
            <p class="help-text">Les opticiens vous contacteront à ce numéro.</p>
            <input
              id="client-phone"
              v-model="telephone"
              class="text-input"
              type="tel"
              autocomplete="tel"
              placeholder="034 XX XXX XX"
            >
          </section>

          <section class="form-section">
            <label class="field-label" for="prescription">Ordonnance (facultatif)</label>
            <p class="help-text">Ajoutez une photo ou un PDF. Les images seront compressées et le document envoyé en Base64.</p>
            <input
              id="prescription"
              class="file-input"
              type="file"
              accept="image/*,.pdf"
              @change="onOrdonnanceChange"
            >
            <small v-if="ordonnance" class="selected-file">{{ ordonnance.name }}</small>
          </section>

          <p v-if="error" class="form-error" role="alert">{{ error }}</p>
          <div v-if="success" class="success-message" role="status">
            <strong>Demande envoyée avec succès.</strong>
            <span>Vous allez être redirigé vers vos demandes de devis.</span>
          </div>

          <ion-button
            expand="block"
            class="submit-button"
            :disabled="loading || !availableOpticians.length"
            @click="envoyerDemande"
          >
            {{ loading ? 'Envoi en cours…' : 'Envoyer ma demande' }}
          </ion-button>
        </section>

        <section v-else class="error-state">
          <h1>Monture indisponible</h1>
          <p>{{ frameError }}</p>
          <ion-button class="submit-button" @click="router.push('/tabs/catalogue')">
            Retour au catalogue
          </ion-button>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  IonButton,
  IonContent,
  IonIcon,
  IonPage,
  IonSpinner,
} from '@ionic/vue'
import { arrowBackOutline } from 'ionicons/icons'
import { createQuoteRequest } from '@/services/quotes'
import { auth } from '@/services/firebase'
import { getFrameById } from '@/services/frames'
import { getOpticians } from '@/services/opticians'
import type { Frame } from '@/types/frame'
import type { Optician } from '@/types/optician'
import { formatAriary } from '@/utils/format'
import { convertFileForUpload } from '@/utils/fileConverters'

const route = useRoute()
const router = useRouter()
const frameId = computed(() =>
  typeof route.params.frameId === 'string' ? route.params.frameId : ''
)
const frame = ref<Frame | null>(null)
const MAX_ORDONNANCE_BASE64_LENGTH = 700 * 1024
const opticians = ref<Optician[]>([])
const opticianIds = ref<string[]>([])
const telephone = ref(auth.currentUser?.phoneNumber ?? '')
const ordonnance = ref<File | null>(null)
const loadingData = ref(true)
const loading = ref(false)
const error = ref('')
const frameError = ref('')
const opticianError = ref('')
const success = ref(false)
let redirectTimer: number | undefined

const availableOpticians = computed(() =>
  opticians.value.filter(optician =>
    frame.value?.availableOpticianIds.includes(optician.id)
  )
)

function toggleOptician(id: string) {
  const index = opticianIds.value.indexOf(id)

  if (index >= 0) {
    opticianIds.value.splice(index, 1)
  } else if (opticianIds.value.length < 3) {
    opticianIds.value.push(id)
  }
}

function onOrdonnanceChange(event: Event) {
  const input = event.target as HTMLInputElement
  ordonnance.value = input.files?.[0] ?? null
}

function backToFrame() {
  if (!frameId.value) {
    return router.push('/tabs/home')
  }

  return router.push(`/tabs/frame/${frameId.value}`)
}

async function loadDetails(id: string) {
  loadingData.value = true
  frame.value = null
  opticians.value = []
  opticianIds.value = []
  frameError.value = ''
  opticianError.value = ''

  const [frameResult, opticianResult] = await Promise.allSettled([
    getFrameById(id),
    getOpticians(),
  ])

  if (frameResult.status === 'fulfilled') {
    frame.value = frameResult.value
    if (!frameResult.value) {
      frameError.value = 'Cette monture n’existe pas ou n’est plus disponible.'
    }
  } else {
    console.error('Erreur lors du chargement de la monture :', frameResult.reason)
    frameError.value = 'Impossible de charger cette monture pour le moment.'
  }

  if (opticianResult.status === 'fulfilled') {
    opticians.value = opticianResult.value
  } else {
    console.error('Erreur lors du chargement des opticiens :', opticianResult.reason)
    opticianError.value = 'Impossible de charger les opticiens pour le moment.'
  }

  loadingData.value = false
}

async function envoyerDemande() {
  error.value = ''

  const user = auth.currentUser
  if (!user) {
    error.value = 'Vous devez être connecté pour envoyer une demande.'
    return
  }

  if (!frame.value) {
    error.value = 'La monture sélectionnée est introuvable.'
    return
  }

  if (!telephone.value.trim()) {
    error.value = 'Veuillez saisir votre numéro de téléphone.'
    return
  }

  if (opticianIds.value.length < 1 || opticianIds.value.length > 3) {
    error.value = 'Sélectionnez entre 1 et 3 opticiens.'
    return
  }

  loading.value = true

  try {
    let ordonnanceData: {
      ordonnanceBase64?: string
      ordonnanceContentType?: string
      ordonnanceFileName?: string
    } = {}

    if (ordonnance.value) {
      try {
        const encodedFile = await convertFileForUpload(ordonnance.value)
        if (encodedFile.base64.length > MAX_ORDONNANCE_BASE64_LENGTH) {
          error.value = 'Le fichier est trop volumineux après conversion. Choisissez un fichier plus léger.'
          return
        }

        ordonnanceData = {
          ordonnanceBase64: encodedFile.base64,
          ordonnanceContentType: encodedFile.contentType,
          ordonnanceFileName: ordonnance.value.name,
        }
      } catch (conversionError) {
        console.error('Erreur lors de la conversion de l’ordonnance :', conversionError)
        error.value = 'Impossible de compresser ou convertir l’ordonnance.'
        return
      }
    }

    await createQuoteRequest({
      clientId: user.uid,
      clientPhone: telephone.value.trim(),
      frameId: frame.value.id,
      frameName: frame.value.name,
      frameImage: frame.value.imageUrl,
      opticianIds: [...opticianIds.value],
      ...ordonnanceData,
    })

    success.value = true

    redirectTimer = window.setTimeout(() => {
      void router.push('/quotes')
    }, 1400)
  } catch (requestError) {
    console.error('Erreur lors de la création de la demande de devis :', requestError)
    error.value = 'Impossible d’envoyer la demande. Veuillez réessayer.'
  } finally {
    loading.value = false
  }
}

watch(frameId, id => {
  if (id) {
    void loadDetails(id)
  } else {
    frameError.value = 'Identifiant de monture invalide.'
    loadingData.value = false
  }
}, { immediate: true })

onUnmounted(() => {
  if (redirectTimer !== undefined) {
    window.clearTimeout(redirectTimer)
  }
})
</script>

<style scoped>
ion-content {
  --background: #f6f3ec;
}

.quote-page {
  min-height: 100%;
  padding: 10px 20px 110px;
  background: #f6f3ec;
}

.page-header {
  display: grid;
  grid-template-columns: 40px 1fr 40px;
  align-items: center;
  min-height: 46px;
  margin-bottom: 16px;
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

.form-content h1,
.error-state h1 {
  margin: 4px 0 7px;
  color: #2b221b;
  font-size: 25px;
  font-weight: 750;
}

.intro,
.help-text,
.error-state p {
  color: #81796f;
  font-size: 12px;
  line-height: 1.6;
}

.intro {
  margin: 0 0 18px;
}

.frame-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px;
  border: 1px solid #ebe5da;
  border-radius: 18px;
  background: #ffffff;
}

.frame-card img {
  width: 82px;
  height: 72px;
  border-radius: 12px;
  background: #f6f3ec;
  object-fit: contain;
}

.frame-card div {
  display: grid;
  gap: 5px;
}

.frame-card span,
.frame-card small {
  color: #81796f;
  font-size: 10px;
}

.frame-card strong {
  color: #2b221b;
  font-size: 13px;
}

.form-section {
  margin-top: 24px;
}

.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-title h2 {
  margin: 0;
  color: #2b221b;
  font-size: 15px;
  font-weight: 700;
}

.section-title > span {
  color: #71663f;
  font-size: 11px;
  font-weight: 700;
}

.help-text {
  margin: 6px 0 12px;
}

.optician-option {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 9px;
  padding: 13px;
  border: 1px solid #e8e1d6;
  border-radius: 14px;
  background: #ffffff;
  cursor: pointer;
}

.optician-option.selected {
  border-color: #b6c843;
  background: #fbfceF;
}

.optician-option input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.optician-copy {
  display: grid;
  flex: 1;
  gap: 5px;
}

.optician-copy strong {
  color: #2b221b;
  font-size: 12px;
}

.optician-copy small {
  color: #81796f;
  font-size: 10px;
  line-height: 1.4;
}

.checkmark {
  width: 18px;
  height: 18px;
  border: 1px solid #c9c1b6;
  border-radius: 50%;
}

.selected .checkmark {
  border: 5px solid #6f7e25;
}

.field-label {
  display: block;
  color: #2b221b;
  font-size: 13px;
  font-weight: 700;
}

.text-input,
.file-input {
  width: 100%;
  padding: 13px 14px;
  border: 1px solid #e8e1d6;
  border-radius: 12px;
  background: #ffffff;
  color: #2b221b;
  font: inherit;
  font-size: 12px;
}

.file-input {
  padding: 10px;
}

.selected-file {
  display: block;
  margin-top: 7px;
  color: #6f7e25;
  font-size: 11px;
}

.inline-error,
.form-error {
  color: #a13d31;
  font-size: 12px;
}

.empty-message {
  padding: 12px;
  border-radius: 12px;
  background: #ffffff;
  color: #81796f;
  font-size: 12px;
}

.form-error {
  margin: 16px 0 0;
}

.success-message {
  display: grid;
  gap: 4px;
  margin-top: 16px;
  padding: 13px;
  border-radius: 12px;
  background: #eef4d9;
  color: #46511c;
  font-size: 12px;
}

.submit-button {
  margin-top: 20px;
  --background: #2b221b;
  --background-hover: #43362c;
  --border-radius: 999px;
  height: 48px;
  font-size: 12px;
  font-weight: 700;
  text-transform: none;
}

.loading-state,
.error-state {
  padding-top: 42px;
  text-align: center;
}

.loading-state ion-spinner {
  color: #6f7e25;
}

.loading-state p {
  color: #81796f;
  font-size: 12px;
}

.error-state .submit-button {
  margin: 22px auto 0;
}
</style>
