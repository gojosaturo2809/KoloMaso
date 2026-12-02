import { ref, computed } from 'vue';
import {
  Camera,
  CameraResultType,
  CameraSource,
  type Photo,
} from '@capacitor/camera';

export function useCamera() {
  const photo = ref<Photo | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  // URL de l'image exploitable dans l'application
  const imageUrl = computed(() => photo.value?.webPath ?? null);

  // Fonction commune pour récupérer une image
  async function selectImage(source: CameraSource) {
    isLoading.value = true;
    error.value = null;

    try {
      const result = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source,
      });

      photo.value = result;
      return result;
    } catch (err) {
      error.value = 'Impossible de récupérer cette image.';
      console.error('Erreur caméra :', err);
      return null;
    } finally {
      isLoading.value = false;
    }
  }

  // Prendre une photo avec la caméra
  async function takePhoto() {
    return selectImage(CameraSource.Camera);
  }

  // Choisir une image dans la galerie
  async function pickFromGallery() {
    return selectImage(CameraSource.Photos);
  }

  // Réinitialiser l'image
  function clearPhoto() {
    photo.value = null;
    error.value = null;
  }

  return {
    photo,
    imageUrl,
    isLoading,
    error,
    takePhoto,
    pickFromGallery,
    clearPhoto,
  };
}
