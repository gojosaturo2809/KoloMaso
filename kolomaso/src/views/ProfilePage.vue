<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-title>Profil</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="page">
        <div class="avatar">
          {{ initial }}
        </div>

        <h1>{{ user?.displayName || 'Utilisateur' }}</h1>

        <p>{{ user?.email }}</p>

        <ion-button
          expand="block"
          fill="outline"
          @click="handleLogout"
        >
          Se déconnecter
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
} from '@ionic/vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'

const router = useRouter()
const { user, logout } = useAuth()

const initial = computed(() => {
  return user.value?.displayName?.charAt(0).toUpperCase()
    || user.value?.email?.charAt(0).toUpperCase()
    || '?'
})

async function handleLogout() {
  await logout()
  await router.replace('/login')
}
</script>

<style scoped>
.page {
  padding: 40px 24px;
  text-align: center;
}

.avatar {
  width: 72px;
  height: 72px;
  margin: 0 auto 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--kolomaso-primary-light);
  color: var(--kolomaso-primary);
  font-size: 26px;
  font-weight: 700;
}

h1 {
  margin: 0 0 6px;
  color: var(--kolomaso-text);
  font-size: 21px;
}

p {
  margin: 0 0 28px;
  color: var(--kolomaso-text-secondary);
}
</style>