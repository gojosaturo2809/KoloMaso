<template>
  <ion-page>
    <ion-content>
      <div class="page">
        <header class="page-header">
          <p>Précision Optique</p>
          <h1>Analyse Morphologique</h1>
        </header>
        <p>Prenez une photo ou choisissez une image pour détecter les points caractéristiques de votre visage.</p>

        <ion-button class="primary-action" expand="block" :disabled="isCameraLoading || isAnalyzing" @click="handleTakePhoto">
          Prendre une photo
        </ion-button>

        <ion-button class="secondary-action" expand="block" fill="outline" :disabled="isCameraLoading || isAnalyzing" @click="handlePickImage">
          Choisir depuis la galerie
        </ion-button>

        <ion-spinner v-if="isCameraLoading || isAnalyzing" />

        <div v-if="imageUrl" class="preview">
          <img ref="imageElement" :src="imageUrl" alt="Aperçu de la photo à analyser" @load="imageLoaded = true" />

          <ion-button class="primary-action" expand="block" :disabled="!imageLoaded || isAnalyzing" @click="analyzeFace">
            {{ isAnalyzing ? 'Analyse en cours...' : 'Analyser mon visage' }}
          </ion-button>

          <ion-button class="clear-action" expand="block" fill="clear" color="medium" :disabled="isAnalyzing" @click="clearSelection">
            Supprimer la photo
          </ion-button>
        </div>

        <ion-button
          v-if="placementManuelDisponible"
          class="secondary-action"
          expand="block"
          fill="outline"
          @click="goToTryOn"
        >
          Essayer quand même (placement manuel)
        </ion-button>

        <ion-card v-if="formes.length" class="analysis-card">
  <ion-card-header>
    <ion-card-title>Résultat de l'analyse</ion-card-title>
  </ion-card-header>
  <ion-card-content>
    <p v-for="f in formes" :key="f.shape">
      <strong>{{ faceShapeLabels[f.shape] }}</strong> : {{ f.pourcentage }} %
    </p>

    <h3>Montures recommandées</h3>
    <ion-chip v-for="m in montures" :key="m" color="primary">
      {{ frameShapeLabels[m] }}
    </ion-chip>
    <ion-button expand="block" @click="openRecommendedFrames">
      Voir les montures recommandées
    </ion-button>
    <ion-button expand="block" @click="goToTryOn">
      Essayer des montures en virtuel
    </ion-button>
  </ion-card-content>
</ion-card>

<ion-text v-if="message" color="medium">
  <p>{{ message }}</p>
</ion-text>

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
import { nextTick, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonPage,
  IonSpinner,
  IonText,
  IonChip,
} from '@ionic/vue';
import { useCamera } from '@/composables/useCamera';
import { useFaceLandmarks } from '@/composables/useFaceLandmarks';
import { useFaceSession } from '@/composables/useFaceSession';
import type { FaceShape } from '@/types/user';
import type { FormeScore } from '@/utils/faceShape';
import { recommanderMontures } from '@/utils/recommendations';
import type { FrameShape } from '@/types/frame';
import { normalizeToCanvas } from '@/utils/imageNormalize';

const {
  imageUrl,
  isLoading: isCameraLoading,
  error: cameraError,
  takePhoto,
  pickFromGallery,
  clearPhoto,
} = useCamera();

const { error: faceError, initialize, detectFace, analyserVisage, close } = useFaceLandmarks();
const faceSession = useFaceSession();
const router = useRouter();
const imageElement = ref<HTMLImageElement | null>(null);
const imageLoaded = ref(false);
const isAnalyzing = ref(false);
const placementManuelDisponible = ref(false);

const formes = ref<FormeScore[]>([]);
const montures = ref<FrameShape[]>([]);
const message = ref<string | null>(null);
const faceShapeLabels: Record<FaceShape, string> = {
  ovale: 'Ovale',
  rond: 'Ronde',
  carre: 'Carrée',
  coeur: 'Cœur',
};
const frameShapeLabels: Record<FrameShape, string> = {
  ronde: 'Ronde',
  carree: 'Carrée',
  aviateur: 'Aviateur',
  papillon: 'Papillon',
  rectangulaire: 'Rectangulaire',
};

function openRecommendedFrames() {
  return router.push({
    path: '/tabs/catalogue',
    query: {
      montures: montures.value,
      visages: formes.value.map(({ shape, pourcentage }) => `${shape}:${pourcentage}`),
    },
  });
}

function goToTryOn() {
  return router.push('/tryon');
}

async function handleTakePhoto() {
  const photo = await takePhoto();
  if (photo) resetAnalysis();
}

async function handlePickImage() {
  const photo = await pickFromGallery();
  if (photo) resetAnalysis();
}

function resetAnalysis() {
  imageLoaded.value = false
  formes.value = []
  montures.value = []
  placementManuelDisponible.value = false
  message.value = null
}

watch(imageUrl, resetAnalysis)

async function analyzeFace() {
  const img = imageElement.value
  if (!img) return

  isAnalyzing.value = true
  formes.value = []
  montures.value = []
  placementManuelDisponible.value = false
  message.value = null

  try {
    await initialize()

    const canvas = normalizeToCanvas(img)
    await faceSession.setPhoto(canvas)

    const result = await detectFace(canvas)

    if (!result || result.faceLandmarks.length === 0) {
      faceSession.setAnalysis(null, null, [])
      placementManuelDisponible.value = true
      message.value = 'Aucun visage détecté. Essayez avec une autre photo.'
      return
    }

    const pointsVisage = result.faceLandmarks[0]
    faceSession.setAnalysis(pointsVisage, null, [])

    const resultatForme = analyserVisage(canvas.width, canvas.height)

    if (!resultatForme) {
      faceSession.setAnalysis(pointsVisage, null, [])
      placementManuelDisponible.value = true
      message.value = 'Impossible de déterminer la forme du visage.'
      return
    }

    faceSession.setAnalysis(pointsVisage, resultatForme.shape, resultatForme.top2)
    formes.value = resultatForme.top2
    montures.value = recommanderMontures(resultatForme.top2)
  } catch (error) {
    console.error("Erreur pendant l'analyse du visage :", error)
    message.value = "Une erreur est survenue pendant l'analyse."
  } finally {
    isAnalyzing.value = false
  }
}
async function clearSelection() {
  clearPhoto();
  faceSession.clear();
  resetAnalysis();
  await nextTick();
}

onUnmounted(close);
</script>

<style scoped>
ion-content {
  --background: #f6f3ec;
}

ion-toolbar {
  --background: #f6f3ec;
}

.page {
  max-width: 460px;
  margin: 0 auto;
  padding: 18px 20px 108px;
}

.page-header {
  margin-bottom: 12px;
  text-align: center;
}

.page-header p {
  margin: 0 0 4px;
  color: #0f4c3a;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.5px;
  text-transform: uppercase;
}

.page-header h1 {
  margin: 0;
  color: #1c1b18;
  font-size: 16px;
  font-weight: 700;
}

.page > p {
  max-width: 340px;
  margin: 0 auto 18px;
  color: #6e695f;
  font-size: 12px;
  line-height: 1.5;
  text-align: center;
}

.page > .primary-action,
.page > .secondary-action {
  height: 46px;
  margin: 8px 0 0;
  font-size: 12px;
  font-weight: 600;
  text-transform: none;
  --border-radius: 999px;
}

.primary-action {
  --background: #d9f24f;
  --background-hover: #cbe638;
  --color: #1c1b18;
}

.secondary-action {
  --border-color: rgb(28 27 24 / 15%);
  --color: #1c1b18;
}

ion-spinner {
  display: block;
  margin: 20px auto;
  color: #0f4c3a;
}

.preview {
  margin-top: 18px;
  padding: 8px;
  overflow: hidden;
  border: 1px solid rgb(28 27 24 / 8%);
  border-radius: 28px;
  background: #231f1c;
  box-shadow: 0 10px 30px rgb(28 27 24 / 12%);
}

.preview img {
  width: 100%;
  height: 310px;
  margin-bottom: 2px;
  border-radius: 22px;
  object-fit: contain;
}

.preview .primary-action {
  margin-top: 8px;
}

.preview .clear-action {
  --color: rgb(255 255 255 / 75%);
  height: 38px;
  margin: 2px 0 0;
  font-size: 11px;
  text-transform: none;
}

.analysis-card {
  margin: 18px 0 0;
  padding: 2px;
  border: 1px solid rgb(28 27 24 / 5%);
  border-radius: 24px;
  background: white;
  box-shadow: 0 4px 20px -2px rgb(28 27 24 / 5%);
}

.analysis-card ion-card-title {
  color: #1c1b18;
  font-size: 16px;
}

.analysis-card ion-card-content {
  color: #6e695f;
  font-size: 12px;
  line-height: 1.55;
}

.analysis-card h3 {
  margin: 18px 0 8px;
  color: #1c1b18;
  font-size: 13px;
}

.analysis-card ion-chip {
  --background: #e6f0ec;
  --color: #0f4c3a;
  font-size: 11px;
}

.analysis-card ion-button {
  --background: #1c1b18;
  --background-hover: #2b2520;
  --border-radius: 999px;
  --color: white;
  height: 44px;
  margin-top: 14px;
  font-size: 12px;
  font-weight: 600;
  text-transform: none;
}

.page ion-text p {
  margin: 12px 0 0;
  font-size: 12px;
}
</style>
