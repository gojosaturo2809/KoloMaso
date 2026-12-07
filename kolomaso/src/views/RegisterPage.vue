<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <div class="register-page">

        <div class="register-container">

          <!-- Retour -->
          <router-link to="/login" class="back-link">
            ← Retour à la connexion
          </router-link>

          <!-- Brand -->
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
            <h2>Créer votre compte</h2>

            <p>
              Rejoignez Kolomaso pour trouver des montures
              adaptées à votre visage.
            </p>
          </div>

          <!-- Formulaire -->
          <form @submit.prevent="handleRegister">

            <div class="field">
              <label for="name">Nom complet</label>

              <ion-input
                id="name"
                v-model="displayName"
                type="text"
                placeholder="Votre nom"
                fill="outline"
                :minlength="2"
                :maxlength="80"
                required
              />
            </div>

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
                placeholder="Au moins 6 caractères"
                fill="outline"
                :minlength="6"
                required
              />
            </div>

            <div class="field">
              <label for="confirmPassword">
                Confirmer le mot de passe
              </label>

              <ion-input
                id="confirmPassword"
                v-model="confirmPassword"
                type="password"
                placeholder="Répétez votre mot de passe"
                fill="outline"
                :minlength="6"
                required
              />
            </div>

            <div
              v-if="errorMessage"
              class="error-message"
            >
              {{ errorMessage }}
            </div>

            <ion-button
              type="submit"
              expand="block"
              class="register-button"
              :disabled="loading || !isOnline"
            >
              {{
                loading
                  ? 'Création du compte...'
                  : 'Créer mon compte'
              }}
            </ion-button>

          </form>

          <!-- Connexion -->
          <div class="login-link">
            <span>Vous avez déjà un compte ?</span>

            <router-link to="/login">
              Se connecter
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
import { isValidEmail } from '@/utils/validation'

const router = useRouter()

const { register, logout } = useAuth()
const { isOnline } = useOnlineStatus()

const displayName = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')

const loading = ref(false)
const errorMessage = ref('')

async function handleRegister() {
  errorMessage.value = ''

  const cleanDisplayName = displayName.value.trim()
  const cleanEmail = email.value.trim()
  if (cleanDisplayName.length < 2 || cleanDisplayName.length > 80) {
    errorMessage.value = 'Le nom doit contenir entre 2 et 80 caractères.'
    return
  }

  if (!isValidEmail(cleanEmail)) {
    errorMessage.value = 'Saisissez une adresse e-mail valide.'
    return
  }

  if (!isOnline.value) {
    errorMessage.value = 'Une connexion Internet est nécessaire pour créer un compte.'
    return
  }

  if (password.value !== confirmPassword.value) {
    errorMessage.value =
      'Les mots de passe ne correspondent pas.'
    return
  }

  if (password.value.length < 6) {
    errorMessage.value =
      'Le mot de passe doit contenir au moins 6 caractères.'
    return
  }

  loading.value = true

  try {
    await register(
      cleanEmail,
      password.value,
      cleanDisplayName
    )

    await logout()
    await router.replace('/login')

  } catch (error: unknown) {
    errorMessage.value =
      getFirebaseErrorMessage(error)
  } finally {
    loading.value = false
  }
}

function getFirebaseErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? error.code
    : undefined
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Cette adresse e-mail est déjà utilisée.'

    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.'

    case 'auth/weak-password':
      return 'Le mot de passe est trop faible.'

    case 'auth/network-request-failed':
      return 'Connexion impossible. Vérifiez votre accès à Internet.'

    default:
      return 'Impossible de créer le compte. Veuillez réessayer.'
  }
}
</script>

<style scoped>
.register-page {
  min-height: 100%;
  background:
    radial-gradient(circle at 100% 0%, rgb(217 242 79 / 18%), transparent 34%),
    var(--kolomaso-background);
  display: flex;
  justify-content: center;
  padding: 24px 18px;
}

.register-container {
  width: 100%;
  max-width: 402px;
  align-self: center;
  padding: 22px;
  border: 1px solid rgb(28 27 24 / 5%);
  border-radius: 24px;
  background: var(--kolomaso-surface);
  box-shadow: var(--kolomaso-shadow-sm);
}

/* Retour */

.back-link {
  display: inline-block;
  margin-bottom: 24px;
  color: var(--kolomaso-text-secondary);
  font-size: 13px;
  text-decoration: none;
}

/* Brand */

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
}

.brand-logo {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  background: #d9f24f;
  color: #1c1b18;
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
  font-size: 12px;
}

/* Welcome */

.welcome {
  margin-bottom: 20px;
}

.welcome h2 {
  margin: 0 0 8px;
  color: var(--kolomaso-text);
  font-family: var(--kolomaso-font-serif);
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.6px;
}

.welcome p {
  margin: 0;
  color: var(--kolomaso-text-secondary);
  font-size: 13px;
  line-height: 1.5;
}

/* Form */

.field {
  margin-bottom: 14px;
}

.field label {
  display: block;
  margin-bottom: 6px;
  color: var(--kolomaso-text);
  font-size: 12px;
  font-weight: 600;
}

ion-input {
  --border-color: var(--kolomaso-border);
  --border-radius: 14px;
  --background: var(--kolomaso-surface);
  --color: var(--kolomaso-text);
  --placeholder-color: var(--kolomaso-text-muted);
}

/* Error */

.error-message {
  margin: 10px 0 16px;
  padding: 12px 14px;
  border-radius: 14px;
  background: #fef2f2;
  color: var(--kolomaso-danger);
  font-size: 13px;
}

/* Button */

.register-button {
  margin-top: 8px;
  --background: #1c1b18;
  --background-hover: #2b2520;
  --border-radius: 999px;
  --color: #ffffff;
  height: 48px;
  font-weight: 600;
  text-transform: none;
}

/* Login */

.login-link {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 22px;
  color: var(--kolomaso-text-secondary);
  font-size: 12px;
}

.login-link a {
  color: var(--kolomaso-primary);
  font-weight: 700;
  text-decoration: none;
}

@media (max-height: 760px) {
  .register-container {
    padding: 18px;
  }

  .brand {
    margin-bottom: 16px;
  }

  .welcome {
    margin-bottom: 14px;
  }
}
</style>