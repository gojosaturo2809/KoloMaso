<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <div class="login-page">

        <div class="login-container">

          <!-- Logo / identité -->
          <div class="brand">
            <div class="brand-logo">
              K
            </div>

            <div>
              <h1>Kolomaso</h1>
              <p>Votre vision, votre style.</p>
            </div>
          </div>

          <!-- Introduction -->
          <div class="welcome">
            <h2>Bienvenue</h2>
            <p>
              Connectez-vous pour découvrir les montures
              adaptées à votre visage.
            </p>
          </div>

          <!-- Formulaire -->
          <form @submit.prevent="handleLogin">

            <div class="field">
              <label for="email">Adresse e-mail</label>

              <ion-input
                id="email"
                v-model="email"
                type="email"
                placeholder="exemple@email.com"
                fill="outline"
                required
              />
            </div>

            <div class="field">
              <label for="password">Mot de passe</label>

              <ion-input
                id="password"
                v-model="password"
                type="password"
                placeholder="Votre mot de passe"
                fill="outline"
                required
              />
            </div>

            <div v-if="errorMessage" class="error-message">
              {{ errorMessage }}
            </div>

            <ion-button
              type="submit"
              expand="block"
              :disabled="loading"
              class="login-button"
            >
              {{ loading ? 'Connexion...' : 'Se connecter' }}
            </ion-button>

          </form>

          <!-- Séparateur -->
          <div class="separator">
            <span>ou</span>
          </div>

          <!-- Google -->
          <ion-button
            expand="block"
            fill="outline"
            class="google-button"
            @click="handleGoogleLogin"
            :disabled="loading"
          >
            Continuer avec Google
          </ion-button>

          <!-- Inscription -->
          <div class="register-link">
            <span>Vous n'avez pas encore de compte ?</span>

            <router-link to="/register">
              Créer un compte
            </router-link>
          </div>

        </div>

      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  IonPage,
  IonContent,
  IonInput,
  IonButton,
} from '@ionic/vue'

import { useAuth } from '@/composables/useAuth'

const router = useRouter()

const {
  login,
  loginWithGoogle,
} = useAuth()

const email = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

async function handleLogin() {
  errorMessage.value = ''
  loading.value = true

  try {
    const loggedUser = await login(
      email.value,
      password.value
    )

  console.log('Connexion réussie')
  console.log('UID :', loggedUser.uid)
  console.log('Email :', loggedUser.email)

    await router.push('/tabs/home')

  } catch (error: any) {
    errorMessage.value = getFirebaseErrorMessage(error)
  } finally {
    loading.value = false
  }
}

async function handleGoogleLogin() {
  errorMessage.value = ''
  loading.value = true

  try {
    await loginWithGoogle()

    await router.push('/tabs/home')

  } catch (error: any) {
    errorMessage.value = getFirebaseErrorMessage(error)
  } finally {
    loading.value = false
  }
}

function getFirebaseErrorMessage(error: any): string {
  switch (error?.code) {
    case 'auth/invalid-credential':
      return 'E-mail ou mot de passe incorrect.'

    case 'auth/user-not-found':
      return 'Aucun compte ne correspond à cette adresse e-mail.'

    case 'auth/wrong-password':
      return 'Mot de passe incorrect.'

    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.'

    case 'auth/popup-closed-by-user':
      return 'La fenêtre Google a été fermée.'

    default:
      return 'Une erreur est survenue. Veuillez réessayer.'
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100%;
  background: var(--kolomaso-background);
  display: flex;
  justify-content: center;
  padding: 32px 20px;
}

.login-container {
  width: 100%;
  max-width: 420px;
  padding-top: 32px;
}

/* Brand */

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 48px;
}

.brand-logo {
  width: 44px;
  height: 44px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 12px;

  background: var(--kolomaso-primary);
  color: white;

  font-size: 20px;
  font-weight: 700;
}

.brand h1 {
  margin: 0;
  color: var(--kolomaso-text);
  font-size: 20px;
  font-weight: 700;
}

.brand p {
  margin: 3px 0 0;
  color: var(--kolomaso-text-secondary);
  font-size: 13px;
}

/* Welcome */

.welcome {
  margin-bottom: 28px;
}

.welcome h2 {
  margin: 0 0 8px;

  color: var(--kolomaso-text);

  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.5px;
}

.welcome p {
  margin: 0;

  color: var(--kolomaso-text-secondary);

  font-size: 15px;
  line-height: 1.6;
}

/* Form */

.field {
  margin-bottom: 18px;
}

.field label {
  display: block;

  margin-bottom: 7px;

  color: var(--kolomaso-text);

  font-size: 14px;
  font-weight: 600;
}

ion-input {
  --border-color: var(--kolomaso-border);
  --border-radius: var(--kolomaso-radius-md);
  --background: var(--kolomaso-surface);
  --color: var(--kolomaso-text);
  --placeholder-color: var(--kolomaso-text-muted);
}

/* Button */

.login-button {
  margin-top: 8px;

  --background: var(--kolomaso-primary);
  --background-hover: var(--kolomaso-primary-dark);
  --border-radius: var(--kolomaso-radius-md);

  height: 48px;

  font-weight: 600;
  text-transform: none;
}

/* Error */

.error-message {
  margin: 10px 0;

  padding: 12px 14px;

  border-radius: var(--kolomaso-radius-md);

  background: #fef2f2;
  color: var(--kolomaso-danger);

  font-size: 13px;
}

/* Separator */

.separator {
  display: flex;
  align-items: center;
  gap: 12px;

  margin: 28px 0;

  color: var(--kolomaso-text-muted);

  font-size: 13px;
}

.separator::before,
.separator::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--kolomaso-border);
}

.separator span {
  padding: 0 4px;
}

/* Google */

.google-button {
  --border-color: var(--kolomaso-border);
  --border-radius: var(--kolomaso-radius-md);

  height: 48px;

  color: var(--kolomaso-text);

  font-weight: 600;
  text-transform: none;
}

/* Register */

.register-link {
  display: flex;
  justify-content: center;
  gap: 5px;

  margin-top: 28px;

  font-size: 13px;
  color: var(--kolomaso-text-secondary);
}

.register-link a {
  color: var(--kolomaso-primary);
  font-weight: 600;
  text-decoration: none;
}
</style>