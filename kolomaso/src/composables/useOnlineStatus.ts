import { onMounted, onUnmounted, ref } from 'vue'

const isOnline = ref(
  typeof navigator === 'undefined' || navigator.onLine
)

function updateOnlineStatus() {
  isOnline.value = navigator.onLine
}

export function useOnlineStatus() {
  onMounted(() => {
    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)
  })

  onUnmounted(() => {
    window.removeEventListener('online', updateOnlineStatus)
    window.removeEventListener('offline', updateOnlineStatus)
  })

  return { isOnline }
}
