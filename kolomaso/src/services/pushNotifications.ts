import { Capacitor } from '@capacitor/core'
import {
  PushNotifications,
  type PushNotificationSchema,
  type Token,
} from '@capacitor/push-notifications'
import { onAuthStateChanged } from 'firebase/auth'
import { ref } from 'vue'
import type { Router } from 'vue-router'

import { auth } from '@/services/firebase'
import { callQuoteApi } from '@/services/quoteApi'

export interface ForegroundNotification {
  title: string
  body: string
  data: Record<string, unknown>
}

export const foregroundNotification = ref<ForegroundNotification | null>(null)
export const pushSetupError = ref('')

let listenersInitialized = false
let currentToken = ''
let notificationTimer: ReturnType<typeof setTimeout> | undefined

function showForegroundNotification(notification: PushNotificationSchema) {
  foregroundNotification.value = {
    title: notification.title || 'KoloMaso',
    body: notification.body || 'Vous avez une nouvelle notification.',
    data: notification.data ?? {},
  }
  if (notificationTimer !== undefined) {
    clearTimeout(notificationTimer)
  }
  notificationTimer = setTimeout(() => {
    foregroundNotification.value = null
  }, 8000)
}

function destinationForNotification(
  notification: ForegroundNotification
): { path: string; query?: Record<string, string> } {
  const type = notification.data.type
  const quoteId = notification.data.quoteId
  const isOpticianEvent = [
    'quote.created',
    'quote.accepted',
    'quote.rejected',
  ].includes(String(type))

  return {
    path: isOpticianEvent ? '/optician/quotes' : '/tabs/quotes',
    ...(typeof quoteId === 'string' ? { query: { quoteId } } : {}),
  }
}

async function saveDeviceToken(token: Token): Promise<void> {
  const platform = Capacitor.getPlatform()
  if (platform !== 'android') {
    pushSetupError.value = 'Les notifications push sont actuellement disponibles sur Android uniquement.'
    return
  }
  currentToken = token.value

  try {
    await callQuoteApi('/v1/push/register', {
      token: token.value,
      platform,
    })
    pushSetupError.value = ''
  } catch (error) {
    console.error('Unable to register FCM token:', error)
    pushSetupError.value = 'Le jeton de notification n’a pas pu être enregistré.'
  }
}

export function initializePushNotifications(router: Router): void {
  if (!Capacitor.isNativePlatform() || listenersInitialized) {
    return
  }
  listenersInitialized = true
  if (Capacitor.getPlatform() !== 'android') {
    pushSetupError.value = 'Les notifications push sont actuellement disponibles sur Android uniquement.'
    return
  }

  void PushNotifications.createChannel({
    id: 'quote_updates',
    name: 'Notifications de devis',
    description: 'Mises à jour de vos demandes et propositions de devis.',
    importance: 4,
    visibility: 1,
  }).catch(error => {
    console.error('Unable to create Android notification channel:', error)
    pushSetupError.value = 'Impossible de préparer les notifications sur cet appareil.'
  })

  void PushNotifications.addListener('registration', saveDeviceToken)
  void PushNotifications.addListener('registrationError', error => {
    console.error('FCM registration failed:', error)
    pushSetupError.value = 'Impossible d’activer les notifications sur cet appareil.'
  })
  void PushNotifications.addListener('pushNotificationReceived', showForegroundNotification)
  void PushNotifications.addListener('pushNotificationActionPerformed', action => {
    const notification = {
      title: action.notification.title || 'KoloMaso',
      body: action.notification.body || '',
      data: action.notification.data ?? {},
    }
    void router.push(destinationForNotification(notification))
  })

  onAuthStateChanged(auth, firebaseUser => {
    if (!firebaseUser) return
    void PushNotifications.checkPermissions().then(permission => {
      if (permission.receive === 'granted') {
        return PushNotifications.register()
      }
      return undefined
    }).catch(error => {
      console.error('Unable to check notification permission:', error)
      pushSetupError.value = 'Impossible de vérifier l’autorisation des notifications.'
    })
  })
}

export async function enablePushNotifications(): Promise<boolean> {
  if (Capacitor.getPlatform() !== 'android') {
    pushSetupError.value = 'Les notifications push sont actuellement disponibles sur Android uniquement.'
    return false
  }

  try {
    const permission = await PushNotifications.requestPermissions()
    if (permission.receive !== 'granted') {
      pushSetupError.value = 'Autorisez les notifications dans les réglages de l’appareil.'
      return false
    }

    await PushNotifications.register()
    pushSetupError.value = ''
    return true
  } catch (error) {
    console.error('Unable to enable push notifications:', error)
    pushSetupError.value = 'Impossible d’activer les notifications.'
    return false
  }
}

export async function unregisterPushDevice(): Promise<void> {
  const user = auth.currentUser
  if (!user || !currentToken) return

  try {
    await callQuoteApi('/v1/push/unregister', { token: currentToken })
    currentToken = ''
  } catch (error) {
    console.error('Unable to unregister FCM token:', error)
  }
}

export function openForegroundNotification(router: Router): void {
  if (!foregroundNotification.value) return
  void router.push(destinationForNotification(foregroundNotification.value))
  foregroundNotification.value = null
}

export function dismissForegroundNotification(): void {
  foregroundNotification.value = null
  if (notificationTimer !== undefined) {
    clearTimeout(notificationTimer)
    notificationTimer = undefined
  }
}
