<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>KoloMaso - Analyse faciale</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">

      <div class="container">

        <h2>Analyse de mon visage</h2>
        <p>Prends une photo ou sélectionne une image pour commencer.</p>

        <!-- Boutons caméra et galerie -->
        <ion-button expand="block" @click="handleTakePhoto" :disabled="isCameraLoading">
          Prendre une photo
        </ion-button>

        <ion-button expand="block" fill="outline" @click="handlePickImage" :disabled="isCameraLoading">
          Choisir depuis la galerie
        </ion-button>

        <ion-spinner v-if="isCameraLoading" />

        <!-- Aperçu de la photo -->
        <div v-if="imageUrl" class="preview">

          <h3>Photo sélectionnée</h3>

          <img
            ref="imageElement"
            :src="imageUrl"
            alt="Photo du visage"
            @load="imageLoaded = true"
          />

          <ion-button
            expand="block"
            color="success"
            :disabled="!imageLoaded || isAnalyzing"
            @click="analyzeFace"
          >
            {{ isAnalyzing ? 'Analyse en cours...' : 'Analyser mon visage' }}
          </ion-button>

          <ion-button
            expand="block"
            color="medium"
            fill="clear"
            @click="clearSelection"
          >
            Supprimer la photo
          </ion-button>

        </div>

        <!-- Résultat -->
        <ion-card v-if="analysisResult">
          <ion-card-header>
            <ion-card-title>Résultat de l'analyse</ion-card-title>
          </ion-card-header>

          <ion-card-content>
            {{ analysisResult }}
          </ion-card-content>
        </ion-card>

        <!-- Erreurs -->
        <ion-text color="danger" v-if="cameraError">
          <p>{{ cameraError }}</p>
        </ion-text>

        <ion-text color="danger" v-if="faceError">
          <p>{{ faceError }}</p>
        </ion-text>

      </div>

    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, nextTick, onUnmounted } from 'vue';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonSpinner,
  IonText
} from '@ionic/vue';

import { useCamera } from '@/composables/useCamera';
import { useFaceLandmarks } from '@/composables/useFaceLandmarks';

// Gestion caméra
const {
  imageUrl,
  isLoading: isCameraLoading,
  error: cameraError,
  takePhoto: capturePhoto,
  pickFromGallery,
  clearPhoto
} = useCamera();

// Gestion MediaPipe
const {
  isLoading: isModelLoading,
  error: faceError,
  initialize,
  detectFace,
  close
} = useFaceLandmarks();

// Variables locales
const imageElement = ref<HTMLImageElement | null>(null);
const imageLoaded = ref(false);
const isAnalyzing = ref(false);
const analysisResult = ref<string | null>(null);

// Prendre une photo
async function handleTakePhoto() {
  imageLoaded.value = false;
  analysisResult.value = null;

  await capturePhoto();
}

// Sélectionner une image
async function handlePickImage() {
  imageLoaded.value = false;
  analysisResult.value = null;

  await pickFromGallery();
}

// Analyser le visage
async function analyzeFace() {
  if (!imageElement.value) return;

  isAnalyzing.value = true;
  analysisResult.value = null;

  try {
    // Initialiser MediaPipe
    await initialize();

    // Détecter les points du visage
    const result = detectFace(imageElement.value);

    if (!result || result.faceLandmarks.length === 0) {
      analysisResult.value = 'Aucun visage détecté.';
      return;
    }

    // Récupérer les points du premier visage
    const points = result.faceLandmarks[0];

    analysisResult.value =
      `Visage détecté avec succès ! ${points.length} points caractéristiques récupérés.`;

    console.log('Landmarks détectés :', points);

  } catch (err) {
    console.error('Erreur analyse :', err);
    analysisResult.value = 'Une erreur est survenue pendant l’analyse.';
  } finally {
    isAnalyzing.value = false;
  }
}

// Supprimer la photo
async function clearSelection() {
  clearPhoto();
  imageLoaded.value = false;
  analysisResult.value = null;
  await nextTick();
}

// Libérer MediaPipe
onUnmounted(() => {
  close();
});
</script>

<style scoped>
.container {
  max-width: 500px;
  margin: auto;
  text-align: center;
}

h2 {
  margin-top: 25px;
}

.preview {
  margin-top: 25px;
}

.preview img {
  width: 100%;
  max-height: 400px;
  object-fit: contain;
  border-radius: 12px;
  margin-bottom: 15px;
}

ion-button {
  margin-top: 12px;
}

ion-card {
  margin-top: 25px;
}
</style>