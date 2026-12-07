import type { User } from 'firebase/auth'
import { getDocument } from '@/services/firestore'
import type { AppUser } from '@/types/user'

export function getAppUser(uid: string): Promise<AppUser | null> {
  return getDocument<AppUser>('users', uid)
}

export async function getUserLandingRoute(user: User): Promise<string> {
  const appUser = await getAppUser(user.uid)
  if (appUser?.role === 'optician') {
    return '/optician/quotes'
  }

  return '/tabs/home'
}
