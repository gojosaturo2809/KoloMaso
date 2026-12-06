<template>
  <ion-app>
    <div v-if="!isOnline" class="offline-banner" role="status">
      Hors ligne : les données en cache restent consultables, mais l’envoi et les pièces jointes nécessitent Internet.
    </div>
    <div v-if="foregroundNotification" class="push-toast" role="status">
      <button class="push-toast-message" @click="openNotification">
        <strong>{{ foregroundNotification.title }}</strong>
        <span>{{ foregroundNotification.body }}</span>
      </button>
      <button
        class="push-toast-dismiss"
        aria-label="Fermer la notification"
        @click="dismissForegroundNotification"
      >
        ×
      </button>
    </div>
    <ion-router-outlet />
  </ion-app>
</template>

<script setup lang="ts">
import { IonApp, IonRouterOutlet } from '@ionic/vue'
import { useRouter } from 'vue-router'
import { useOnlineStatus } from '@/composables/useOnlineStatus'
import {
  dismissForegroundNotification,
  foregroundNotification,
  openForegroundNotification,
} from '@/services/pushNotifications'

const router = useRouter()
const { isOnline } = useOnlineStatus()

function openNotification() {
  openForegroundNotification(router)
}
</script>

<style>
.offline-banner {
  position: fixed;
  z-index: 10000;
  top: env(safe-area-inset-top, 0);
  right: 0;
  left: 0;
  padding: 8px 14px;
  background: #8d352d;
  color: #ffffff;
  font-size: 11px;
  line-height: 1.4;
  text-align: center;
}

.push-toast {
  position: fixed;
  z-index: 10001;
  top: calc(env(safe-area-inset-top, 0) + 52px);
  right: 12px;
  left: 12px;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px;
  border: 1px solid rgb(28 27 24 / 8%);
  border-radius: 14px;
  background: #ffffff;
  box-shadow: 0 8px 24px rgb(28 27 24 / 16%);
}

.push-toast button {
  border: 0;
  background: transparent;
  color: #1c1b18;
}

.push-toast-message {
  display: grid;
  flex: 1;
  gap: 4px;
  padding: 0;
  text-align: left;
}

.push-toast-message strong {
  font-size: 13px;
}

.push-toast-message span {
  color: #5e5c55;
  font-size: 12px;
}

.push-toast-dismiss {
  padding: 0 3px;
  font-size: 20px;
  line-height: 1;
}
</style>
