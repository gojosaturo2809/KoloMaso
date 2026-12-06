<template>
  <ion-page>
    <ion-content>
      <div class="profile-page">
        <h1>Mon Profil</h1>

        <section class="identity-card">
          <div class="avatar">
            {{ initial }}
          </div>
          <div class="identity-copy">
            <h2>{{ user?.displayName || 'Utilisateur' }}</h2>
            <p>{{ user?.email }}</p>
            <span class="account-badge">Compte client</span>
          </div>
        </section>

        <section class="account-card">
          <h2>Mon compte</h2>
          <div class="account-row">
            <span>Adresse e-mail</span>
            <strong>{{ user?.email || 'Non renseignée' }}</strong>
          </div>
          <div class="account-row">
            <span>Statut</span>
            <strong class="status">Connecté</strong>
          </div>
        </section>

        <PushNotificationSettings />

        <ion-button expand="block" fill="outline" class="logout-button" @click="handleLogout">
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
  IonContent,
  IonButton,
} from '@ionic/vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import PushNotificationSettings from '@/components/PushNotificationSettings.vue'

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
ion-content {
  --background: #f6f3ec;
}

.profile-page {
  max-width: 480px;
  margin: 0 auto;
  padding: 24px 20px 110px;
}

.profile-page > h1 {
  margin: 0 0 16px;
  color: var(--kolomaso-text);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.3px;
}

.identity-card,
.account-card {
  margin-bottom: 14px;
  padding: 16px;
  border: 1px solid rgb(28 27 24 / 5%);
  border-radius: 24px;
  background: var(--kolomaso-surface);
  box-shadow: var(--kolomaso-shadow-sm);
}

.identity-card {
  display: flex;
  align-items: center;
  gap: 14px;
}

.avatar {
  flex: 0 0 56px;
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #d9f24f;
  color: #1c1b18;
  font-size: 21px;
  font-weight: 700;
}

.identity-copy {
  min-width: 0;
}

.identity-copy h2,
.account-card h2 {
  margin: 0;
  color: var(--kolomaso-text);
  font-size: 15px;
  font-weight: 700;
}

.identity-copy p {
  overflow: hidden;
  margin: 3px 0 7px;
  color: var(--kolomaso-text-secondary);
  font-size: 12px;
  text-overflow: ellipsis;
}

.account-badge {
  display: inline-block;
  padding: 4px 9px;
  border-radius: 999px;
  background: #f6f3ec;
  color: var(--kolomaso-text);
  font-size: 10px;
  font-weight: 600;
}

.account-card h2 {
  margin-bottom: 10px;
}

.account-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 0;
  border-top: 1px solid rgb(28 27 24 / 6%);
  color: var(--kolomaso-text-secondary);
  font-size: 12px;
}

.account-row strong {
  overflow: hidden;
  color: var(--kolomaso-text);
  font-size: 11px;
  font-weight: 600;
  text-overflow: ellipsis;
}

.account-row .status {
  color: var(--kolomaso-primary);
}

.logout-button {
  --border-color: rgb(28 27 24 / 15%);
  --border-radius: 999px;
  --color: var(--kolomaso-text-secondary);
  height: 46px;
  font-size: 12px;
  font-weight: 600;
  text-transform: none;
}
</style>