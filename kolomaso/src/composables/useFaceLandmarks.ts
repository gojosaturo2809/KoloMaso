import { ref } from 'vue'
import {
  FaceLandmarker,
  FilesetResolver,
  type FaceLandmarkerResult,
} from '@mediapipe/tasks-vision'

import { calculerGeometrieVisage } from '@/utils/geometry'
import { classerFormeVisage } from '@/utils/faceShape'

export function useFaceLandmarks() {
  let faceLandmarker: FaceLandmarker | null = null

  const isLoading = ref(false)
  const isInitialized = ref(false)
  const error = ref<string | null>(null)

  const landmarks = ref<FaceLandmarkerResult['faceLandmarks']>([])

  // 1. Charger le modèle MediaPipe
  async function initialize() {
    if (faceLandmarker) return

    isLoading.value = true
    error.value = null

    try {
      const vision = await FilesetResolver.forVisionTasks(
        '/mediapipe/wasm'
      )

      faceLandmarker = await FaceLandmarker.createFromOptions(
        vision,
        {
          baseOptions: {
            modelAssetPath: '/models/face_landmarker.task',
          },
          runningMode: 'IMAGE',
          numFaces: 1,
        }
      )

      isInitialized.value = true
    } catch (err) {
      error.value = 'Impossible de charger le modèle facial.'

      console.error(
        'Erreur MediaPipe :',
        err
      )

      throw err
    } finally {
      isLoading.value = false
    }
  }

  // 2. Détecter les points du visage
  function detectFace(
    image: HTMLImageElement |
      HTMLVideoElement |
      HTMLCanvasElement
  ): FaceLandmarkerResult | null {
    if (!faceLandmarker) {
      error.value = 'Le modèle facial n’est pas initialisé.'
      return null
    }

    try {
      const resultat = faceLandmarker.detect(image)

      landmarks.value = resultat.faceLandmarks

      if (resultat.faceLandmarks.length === 0) {
        error.value = 'Aucun visage détecté.'
        return resultat
      }

      error.value = null

      return resultat
    } catch (err) {
      error.value = 'Erreur pendant la détection du visage.'

      console.error(
        'Erreur détection :',
        err
      )

      return null
    }
  }

  // 3. Analyser la forme du visage
  function analyserVisage() {
    if (landmarks.value.length === 0) {
      error.value = 'Aucun visage détecté.'
      return null
    }

    const points = landmarks.value[0]

    const geometrie = calculerGeometrieVisage(
      points
    )

    const resultat = classerFormeVisage(
      geometrie
    )

    console.log(
      'Géométrie du visage :',
      geometrie
    )

    console.log(
      'Forme détectée :',
      resultat.shape
    )

    console.log(
      'Confiance :',
      resultat.confidence
    )

    return resultat
  }

  // 4. Libérer les ressources
  function close() {
    faceLandmarker?.close()

    faceLandmarker = null

    landmarks.value = []

    isInitialized.value = false
  }

  return {
    landmarks,
    isLoading,
    isInitialized,
    error,
    initialize,
    detectFace,
    analyserVisage,
    close,
  }
}