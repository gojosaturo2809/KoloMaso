<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />

      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="home" href="/tabs/home">
          <ion-icon :icon="homeOutline" />
          <ion-label>Accueil</ion-label>
        </ion-tab-button>

        <ion-tab-button
          tab="scan"
          href="/tabs/scan"
          class="scan-tab"
          aria-label="Ouvrir le scanner"
        >
          <ion-icon :icon="scanOutline" />
          <ion-label>Scan</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="profile" href="/tabs/profile">
          <ion-icon :icon="personOutline" />
          <ion-label>Profil</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage,
  IonTabs,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
} from '@ionic/vue'

import {
  homeOutline,
  scanOutline,
  personOutline,
} from 'ionicons/icons'
</script>

<style scoped>
ion-tabs {
  --background: transparent;
  --ion-tab-bar-background: transparent;
}

ion-tab-bar {
  --background: rgb(28 27 24 / 96%);
  --ion-tab-bar-background: rgb(28 27 24 / 96%);
  position: absolute;
  bottom: calc(18px + env(safe-area-inset-bottom));
  left: 50%;
  width: min(280px, calc(100% - 40px));
  height: 70px;
  padding: 5px 18px;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 28px;
  background: rgb(28 27 24 / 96%);
  box-shadow: 0 14px 32px -6px rgb(28 27 24 / 35%);
  backdrop-filter: blur(14px);
  transform: translateX(-50%);
}

ion-tab-button {
  --background: transparent;
  --background-focused: transparent;
  --background-hover: transparent;
  --background-activated: transparent;
  --color: rgb(255 255 255 / 62%);
  --color-selected: #d9f24f;
  --ripple-color: rgb(255 255 255 / 12%);
  min-width: 0;
  border-radius: 18px;
  font-size: 10px;
}

ion-tab-button::part(native) {
  background: transparent;
  padding: 6px 2px;
}

ion-tab-button ion-icon {
  font-size: 19px;
}

ion-tab-button ion-label {
  margin-top: 2px;
  font-size: 9px;
}

ion-tab-button.scan-tab {
  z-index: 1;
  flex: 0 0 60px;
  width: 60px;
  height: 60px;
  margin-top: -25px;
  border: 5px solid #1c1b18;
  border-radius: 50%;
  background: #d9f24f;
  color: #1c1b18;
  --background: #d9f24f;
  --background-focused: #d9f24f;
  --background-hover: #cbe638;
  --background-activated: #cbe638;
  --color: #1c1b18;
  --color-selected: #1c1b18;
}

ion-tab-button.scan-tab ion-icon {
  font-size: 24px;
}

ion-tab-button.scan-tab ion-label {
  display: none;
}

ion-tab-button.scan-tab::part(native) {
  border-radius: 50%;
  background: #d9f24f;
}
</style>