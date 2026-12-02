<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-title>Scanner</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="page">
        <h1>Analyse de votre visage</h1>
        <p>
          Prenez une photo ou choisissez une image pour détecter les points
          caractéristiques de votre visage.
        </p>

        <ion-button
          expand="block"
          :disabled="isCameraLoading || isAnalyzing"
          @click="handleTakePhoto"
        >
          Prendre une photo
        </ion-button>

        <ion-button
          expand="block"
          fill="outline"
          :disabled="isCameraLoading || isAnalyzing"
          @click="handlePickImage"
        >
          Choisir depuis la galerie
        </ion-button>

        <ion-spinner v-if="isCameraLoading || isAnalyzing" />

        <div v-if="imageUrl" class="preview">
          <img
            ref="imageElement"
            :src="imageUrl"
            alt="Aperçu de la photo à analyser"
            @load="imageLoaded = true"
          />

          <ion-button
            expand="block"
            :disabled="!imageLoaded || isAnalyzing"
            @click="analyzeFace"
          >
            {{ isAnalyzing ? 'Analyse en cours...' : 'Analyser mon visage' }}
          </ion-button>

          <ion-button
            expand="block"
            fill="clear"
            color="medium"
            :disabled="isAnalyzing"
            @click="clearSelection"
          >
            Supprimer la photo
          </ion-button>
        </div>

        <ion-card v-if="analysisResult">
          <ion-card-header>
            <ion-card-title>Résultat de l'analyse</ion-card-title>
          </ion-card-header>
          <ion-card-content>{{ analysisResult }}</ion-card-content>
        </ion-card>

        <ion-text v-if="cameraError" color="danger">
          <p>{{ cameraError }}</p>
        </ion-text>
        <ion-text v-if="faceError" color="danger">
          <p>{{ faceError }}</p>
        </ion-text>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { nextTick, onUnmounted, ref } from 'vue'
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/vue'
import { useCamera } from '@/composables/useCamera'
import { useFaceLandmarks } from '@/composables/useFaceLandmarks'

const {
  imageUrl,
  isLoading: isCameraLoading,
  error: cameraError,
  takePhoto,
  pickFromGallery,
  clearPhoto,
} = useCamera()

const {
  error: faceError,
  initialize,
  detectFace,
  analyserVisage,
  close,
} = useFaceLandmarks()
const imageElement = ref<HTMLImageElement | null>(null)
const imageLoaded = ref(false)
const isAnalyzing = ref(false)
const analysisResult = ref<string | null>(null)

async function handleTakePhoto() {
  const photo = await takePhoto()
  if (photo) resetAnalysis()
}

async function handlePickImage() {
  const photo = await pickFromGallery()
  if (photo) resetAnalysis()
}

function resetAnalysis() {
  imageLoaded.value = false
  analysisResult.value = null
}

async function analyzeFace() {
  if (!imageElement.value) return

  isAnalyzing.value = true
  analysisResult.value = null

  try {
    await initialize()

    const result = detectFace(imageElement.value)

    if (!result || result.faceLandmarks.length === 0) {
      analysisResult.value =
        'Aucun visage détecté. Essayez avec une autre photo.'
      return
    }

    console.log(
      'Résultat MediaPipe :',
      result
    )

    console.log(
      'Nombre de visages :',
      result.faceLandmarks.length
    )

    console.log(
      'Nombre de points :',
      result.faceLandmarks[0].length
    )

    const resultatForme = analyserVisage()

    if (!resultatForme) {
      analysisResult.value =
        'Impossible de déterminer la forme du visage.'
      return
    }

    const confiance = Math.round(
      resultatForme.confidence * 100
    )

    analysisResult.value =
      `Forme du visage : ${resultatForme.shape} — ${confiance} %`

    console.log(
      'Résultat de la forme :',
      resultatForme
    )

  } catch (error) {
    console.error(
      "Erreur pendant l'analyse du visage :",
      error
    )

    analysisResult.value =
      "Une erreur est survenue pendant l'analyse."
  } finally {
    isAnalyzing.value = false
  }
}
async function clearSelection() {
  clearPhoto()
  resetAnalysis()
  await nextTick()
}

onUnmounted(close)
</script>

<style scoped>
.page {
  max-width: 500px;
  margin: 0 auto;
  padding: 32px 24px;
  text-align: center;
}

h1 {
  margin: 0 0 12px;
  color: var(--kolomaso-text);
  font-size: 24px;
}

.page > p {
  margin: 0 auto 24px;
  max-width: 360px;
  color: var(--kolomaso-text-secondary);
  line-height: 1.6;
}

.preview {
  margin-top: 24px;
}

.preview img {
  width: 100%;
  max-height: 400px;
  margin-bottom: 12px;
  border-radius: 12px;
  object-fit: contain;
}

ion-button {
  margin-top: 12px;
}

ion-card {
  margin-top: 24px;
  text-align: left;
}
</style>
