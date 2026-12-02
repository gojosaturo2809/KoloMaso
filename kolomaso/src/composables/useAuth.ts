import { ref, computed } from 'vue'
import {
  onAuthStateChanged,
  type User,
} from 'firebase/auth'

import { auth } from '@/services/firebase'
import {
  register,
  login,
  loginWithGoogle,
  logout,
} from '@/services/auth'

const user = ref<User | null>(null)
const loading = ref(true)

let initialized = false

export function initializeAuth() {
  if (initialized) {
    return
  }

  initialized = true

  onAuthStateChanged(auth, (firebaseUser) => {
    user.value = firebaseUser
    loading.value = false
  })
}

export function useAuth() {
  const isAuthenticated = computed(() => {
    return user.value !== null
  })

  return {
    user,
    loading,
    isAuthenticated,

    register,
    login,
    loginWithGoogle,
    logout,
  }
}