<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-title>Scanner</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="page">
        <div class="icon">📷</div>

        <h1>Analyse de votre visage</h1>

        <p>
          Le scanner permettra bientôt d'analyser votre morphologie
          et de vous proposer les montures adaptées.
        </p>

        <ion-button expand="block" disabled>
          Scanner bientôt disponible
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
} from '@ionic/vue'
</script>

<style scoped>
.page {
  padding: 48px 24px;
  text-align: center;
}

.icon {
  font-size: 56px;
  margin-bottom: 20px;
}

h1 {
  margin: 0 0 12px;
  color: var(--kolomaso-text);
  font-size: 24px;
}

p {
  margin: 0 auto 24px;
  max-width: 360px;
  color: var(--kolomaso-text-secondary);
  line-height: 1.6;
}
</style>