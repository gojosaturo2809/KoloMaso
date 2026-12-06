<template>
  <section v-if="isNative" class="push-settings">
    <ion-button
      expand="block"
      fill="outline"
      :disabled="enabled"
      @click="handleEnable"
    >
      {{ enabled ? 'Notifications activées' : 'Activer les notifications push' }}
    </ion-button>
    <p v-if="message" role="status">{{ message }}</p>
    <p v-if="pushSetupError" class="error" role="alert">{{ pushSetupError }}</p>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Capacitor } from '@capacitor/core'
import { IonButton } from '@ionic/vue'

import {
  enablePushNotifications,
  pushSetupError,
} from '@/services/pushNotifications'

const isNative = Capacitor.isNativePlatform()
const enabled = ref(false)
const message = ref('')

async function handleEnable() {
  const registered = await enablePushNotifications()
  enabled.value = registered
  message.value = registered
    ? 'Cet appareil est inscrit aux notifications.'
    : ''
}
</script>

<style scoped>
.push-settings {
  margin: 14px 0;
}

.push-settings ion-button {
  --border-radius: 999px;
  text-transform: none;
}

.push-settings p {
  margin: 8px 0 0;
  color: var(--kolomaso-text-secondary);
  font-size: 12px;
}

.push-settings .error {
  color: #a8382f;
}
</style>
