<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <div class="login-page">

        <div class="login-container">

          <!-- Logo / identité -->
          <div class="brand">
            <div class="brand-logo">
              O
            </div>

            <div>
              <h1>OptiMada</h1>
              <p>Votre vision, votre style.</p>
            </div>
          </div>

          <!-- Introduction -->
          <div class="welcome">
            <h2>Voir net.<br />Rester soi.</h2>
            <p>
              Essayez nos montures chez vous et découvrez celles qui
              correspondent à votre style et à votre visage.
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
              :disabled="loading || !isOnline"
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
            :disabled="loading || !isOnline"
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
import { useOnlineStatus } from '@/composables/useOnlineStatus'
import { getUserLandingRoute } from '@/services/users'
import { isValidEmail } from '@/utils/validation'

const router = useRouter()
const { isOnline } = useOnlineStatus()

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
  if (!isValidEmail(email.value) || !password.value) {
    errorMessage.value = 'Saisissez une adresse e-mail valide et votre mot de passe.'
    return
  }
  if (!isOnline.value) {
    errorMessage.value = 'Une connexion Internet est nécessaire pour vous connecter.'
    return
  }
  loading.value = true

  try {
    const loggedUser = await login(
      email.value.trim(),
      password.value
    )

    await router.replace(await getUserLandingRoute(loggedUser))

  } catch (error: unknown) {
    errorMessage.value = getFirebaseErrorMessage(error)
  } finally {
    loading.value = false
  }
}

async function handleGoogleLogin() {
  errorMessage.value = ''
  if (!isOnline.value) {
    errorMessage.value = 'Une connexion Internet est nécessaire pour vous connecter.'
    return
  }
  loading.value = true

  try {
    const loggedUser = await loginWithGoogle()
    await router.replace(await getUserLandingRoute(loggedUser))

  } catch (error: unknown) {
    errorMessage.value = getFirebaseErrorMessage(error)
  } finally {
    loading.value = false
  }
}

function getFirebaseErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? error.code
    : undefined
  switch (code) {
    case 'auth/network-request-failed':
      return 'Connexion impossible. Vérifiez votre accès à Internet.'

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
  position: relative;
  isolation: isolate;
  min-height: 100dvh;
  overflow: auto;
  background:
    linear-gradient(180deg, rgb(24 21 18 / 35%) 0%, rgb(24 21 18 / 46%) 42%, #181512 100%),
    url('https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85')
      center 32% / cover no-repeat,
    #2a231e;
  display: flex;
  justify-content: center;
  padding: 52px 24px 28px;
}

ion-content {
  --background: #2a231e;
}

.login-container {
  width: 100%;
  max-width: 402px;
  min-height: calc(100dvh - 80px);
  display: flex;
  flex-direction: column;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: auto;
  padding-bottom: 48px;
}

.brand-logo {
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgb(255 255 255 / 28%);
  border-radius: 14px;
  background: #d9f24f;
  color: #1c1b18;
  font-size: 19px;
  font-weight: 800;
}

.brand h1 {
  margin: 0;
  color: white;
  font-size: 21px;
  font-weight: 700;
  letter-spacing: -0.5px;
}

.brand p {
  margin: 3px 0 0;
  color: rgb(255 255 255 / 72%);
  font-size: 12px;
}

.welcome {
  margin-bottom: 22px;
}

.welcome h2 {
  margin: 0 0 9px;
  color: white;
  font-family: var(--kolomaso-font-serif);
  font-size: clamp(38px, 11vw, 46px);
  font-weight: 400;
  letter-spacing: -1.2px;
  line-height: 0.98;
}

.welcome p {
  max-width: 320px;
  margin: 0;
  color: rgb(255 255 255 / 78%);
  font-size: 13px;
  line-height: 1.55;
}

form {
  padding: 18px;
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 22px;
  background: rgb(24 21 18 / 42%);
  backdrop-filter: blur(14px);
}

.field {
  margin-bottom: 14px;
}

.field label {
  display: block;
  margin-bottom: 6px;
  color: rgb(255 255 255 / 88%);
  font-size: 12px;
  font-weight: 600;
}

ion-input {
  --border-color: rgb(255 255 255 / 24%);
  --border-radius: 14px;
  --background: rgb(255 255 255 / 10%);
  --color: #ffffff;
  --placeholder-color: rgb(255 255 255 / 54%);
}

.login-button {
  margin-top: 6px;
  --background: #d9f24f;
  --background-hover: #cbe638;
  --background-activated: #cbe638;
  --border-radius: 999px;
  --color: #1c1b18;
  height: 48px;
  font-weight: 700;
  text-transform: none;
}

.error-message {
  margin: 10px 0;
  padding: 12px 14px;
  border: 1px solid rgb(255 255 255 / 18%);
  border-radius: 14px;
  background: rgb(180 35 24 / 22%);
  color: #fff1ed;
  font-size: 13px;
}

.separator {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 18px 0;
  color: rgb(255 255 255 / 60%);
  font-size: 12px;
}

.separator::before,
.separator::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgb(255 255 255 / 22%);
}

.separator span {
  padding: 0 4px;
}

.google-button {
  --border-color: rgb(255 255 255 / 30%);
  --border-radius: 999px;
  --background: rgb(255 255 255 / 10%);
  --background-hover: rgb(255 255 255 / 18%);
  --color: #ffffff;
  height: 48px;
  font-weight: 600;
  text-transform: none;
}

.register-link {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 5px;
  margin-top: 20px;
  color: rgb(255 255 255 / 72%);
  font-size: 12px;
}

.register-link a {
  color: #d9f24f;
  font-weight: 700;
  text-decoration: none;
}

@media (max-height: 720px) {
  .login-page {
    padding-top: 28px;
  }

  .brand {
    padding-bottom: 24px;
  }

  .welcome h2 {
    font-size: 36px;
  }

  form {
    padding: 14px;
  }
}
</style>