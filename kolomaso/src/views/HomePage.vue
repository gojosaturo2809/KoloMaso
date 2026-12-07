<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <div class="home-page">0
        <section class="home-hero">
          <div class="welcome-row">
            <div class="welcome-copy">
              <span class="brand-name">OptiMada<span class="brand-dot" /></span>
              <h1>Bonjour, {{ firstName }}</h1>
              <p>Antananarivo, Madagascar</p>
            </div>
            <button
              class="profile-button"
              aria-label="Ouvrir mon profil"
              @click="router.push('/tabs/profile')"
            >
              <ion-icon :icon="personOutline" />
            </button>
          </div>

          <button class="partner-banner" @click="goToCatalogue()">
            <span>
              <strong>Partenaires OptiMada</strong>
              <small><i /> 4 opticiens agréés à Tana</small>
            </span>
            <ion-icon :icon="arrowForwardOutline" />
          </button>

          <div class="shortcuts" aria-label="Accès rapides">
            <button @click="router.push('/tabs/scan')">
              <span class="shortcut-icon scan"><ion-icon :icon="scanOutline" /></span>
              <span>Morpho</span>
            </button>
            <button @click="goToCatalogue('vue')">
              <span class="shortcut-icon"><ion-icon :icon="eyeOutline" /></span>
              <span>Vue</span>
            </button>
            <button @click="goToCatalogue('soleil')">
              <span class="shortcut-icon"><ion-icon :icon="sunnyOutline" /></span>
              <span>Soleil</span>
            </button>
            <button @click="goToCatalogue('sport')">
              <span class="shortcut-icon"><ion-icon :icon="flashOutline" /></span>
              <span>Sport</span>
            </button>
            <button @click="goToCatalogue('enfant')">
              <span class="shortcut-icon"><ion-icon :icon="happyOutline" /></span>
              <span>Enfant</span>
            </button>
          </div>

          <div class="feature-cards">
            <button class="feature-card" @click="goToCatalogue()">
              <span>
                <strong>Sélection Tana</strong>
                <small>Découvrez les montures disponibles près de vous.</small>
              </span>
              <span class="feature-arrow"><ion-icon :icon="arrowForwardOutline" /></span>
            </button>
            <button class="feature-card" @click="router.push('/tabs/quotes')">
              <span>
                <strong>Devis &amp; verres</strong>
                <small>Consultez les demandes envoyées aux opticiens.</small>
              </span>
              <span class="feature-arrow"><ion-icon :icon="arrowForwardOutline" /></span>
            </button>
          </div>
        </section>

        <section class="featured-section">
          <div class="section-heading">
            <div>
              <h2>À découvrir</h2>
              <p>Une sélection de montures OptiMada</p>
            </div>
            <button @click="goToCatalogue()">Tout voir</button>
          </div>

          <p v-if="frameError" class="load-error">{{ frameError }}</p>
          <div v-else-if="loading" class="featured-grid">
            <div v-for="index in 4" :key="index" class="featured-skeleton" />
          </div>
          <div v-else-if="featuredFrames.length" class="featured-grid">
            <FrameCard
              v-for="frame in featuredFrames"
              :key="frame.id"
              :frame="frame"
            />
          </div>
          <p v-else class="empty-selection">Aucune monture n’est disponible pour le moment.</p>
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { IonContent, IonIcon, IonPage } from '@ionic/vue'
import {
  arrowForwardOutline,
  eyeOutline,
  flashOutline,
  happyOutline,
  personOutline,
  scanOutline,
  sunnyOutline,
} from 'ionicons/icons'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import FrameCard from '@/components/FrameCard.vue'
import type { Frame } from '@/types/frame'
import { getFrames } from '@/services/frames'

const router = useRouter()
const { user } = useAuth()
const frames = ref<Frame[]>([])
const loading = ref(true)
const frameError = ref('')
const firstName = computed(() => user.value?.displayName?.split(' ')[0] || 'vous')
const featuredFrames = computed(() => frames.value.slice(0, 4))

function goToCatalogue(category?: string) {
  return router.push({
    path: '/tabs/catalogue',
    query: category ? { category } : undefined,
  })
}

async function loadFrames() {
  try {
    frames.value = await getFrames()
  } catch (error) {
    console.error('Erreur lors du chargement des montures :', error)
    frameError.value = 'Impossible de charger les montures pour le moment.'
  } finally {
    loading.value = false
  }
}

onMounted(loadFrames)
</script>

<style scoped>
ion-content {
  --background: #f6f3ec;
}

.home-page {
  min-height: 100%;
  padding-bottom: 110px;
  background: #f6f3ec;
}

.home-hero {
  padding: 18px 20px 24px;
  border-radius: 0 0 32px 32px;
  background: linear-gradient(155deg, #2b221b 0%, #3a2e25 58%, #4a3b30 100%);
  color: #ffffff;
}

.welcome-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.brand-name {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 12px;
  color: #d9f24f;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1px;
}

.brand-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #d9f24f;
}

.welcome-copy h1 {
  margin: 0;
  color: white;
  font-size: 18px;
  font-weight: 700;
}

.welcome-copy p {
  margin: 4px 0 0;
  color: rgb(255 255 255 / 65%);
  font-size: 11px;
}

.profile-button,
.feature-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 50%;
  background: rgb(255 255 255 / 14%);
  color: white;
}

.profile-button {
  width: 40px;
  height: 40px;
  font-size: 19px;
}

.partner-banner {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 16px;
  background: #0f4c3a;
  color: white;
  text-align: left;
}

.partner-banner strong,
.partner-banner small {
  display: block;
}

.partner-banner strong {
  font-size: 13px;
}

.partner-banner small {
  margin-top: 5px;
  color: rgb(255 255 255 / 80%);
  font-size: 11px;
}

.partner-banner i {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 5px;
  border-radius: 50%;
  background: #d9f24f;
}

.partner-banner > ion-icon {
  color: rgb(255 255 255 / 75%);
  font-size: 17px;
}

.shortcuts {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 4px;
  margin: 20px 0;
  text-align: center;
}

.shortcuts button {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 0;
  border: 0;
  background: none;
  color: rgb(255 255 255 / 86%);
  font-size: 10px;
}

.shortcut-icon {
  display: grid;
  width: 46px;
  height: 46px;
  place-items: center;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 50%;
  background: rgb(255 255 255 / 12%);
  font-size: 19px;
}

.shortcut-icon.scan {
  border: 0;
  background: #d9f24f;
  color: #1c1b18;
}

.feature-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.feature-card {
  display: flex;
  min-height: 118px;
  flex-direction: column;
  align-items: stretch;
  justify-content: space-between;
  padding: 12px;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 16px;
  background: rgb(255 255 255 / 10%);
  color: white;
  text-align: left;
}

.feature-card strong,
.feature-card small {
  display: block;
}

.feature-card strong {
  font-size: 12px;
}

.feature-card small {
  margin-top: 6px;
  color: rgb(255 255 255 / 70%);
  font-size: 10px;
  line-height: 1.4;
}

.feature-arrow {
  width: 26px;
  height: 26px;
  align-self: flex-end;
  font-size: 14px;
}

.featured-section {
  padding: 20px 20px 0;
}

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.section-heading h2 {
  margin: 0;
  color: #1c1b18;
  font-size: 17px;
  font-weight: 700;
}

.section-heading p {
  margin: 4px 0 0;
  color: #6e695f;
  font-size: 11px;
}

.section-heading button {
  padding: 6px 12px;
  border: 1px solid rgb(28 27 24 / 10%);
  border-radius: 999px;
  background: white;
  color: #1c1b18;
  font-size: 11px;
  font-weight: 600;
}

.featured-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.featured-skeleton {
  height: 190px;
  border-radius: 22px;
  background: #efece4;
  animation: pulse 1.3s ease-in-out infinite alternate;
}

.load-error,
.empty-selection {
  padding: 18px;
  border-radius: 16px;
  background: white;
  color: #6e695f;
  font-size: 12px;
  text-align: center;
}

@keyframes pulse {
  from {
    opacity: 0.6;
  }
  to {
    opacity: 1;
  }
}
</style>
