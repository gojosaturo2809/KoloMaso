import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
  signOut,
  type User,
} from 'firebase/auth'

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore'

import { auth, db } from './firebase'
import { unregisterPushDevice } from './pushNotifications'

export async function register(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const credential = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  )

  const user = credential.user

  await updateProfile(user, {
    displayName,
  })

  await setDoc(doc(db, 'users', user.uid), {
    uid: user.uid,
    email: user.email,
    displayName,
    role: 'client',
    createdAt: serverTimestamp(),
  })

  return user
}

export async function login(
  email: string,
  password: string
): Promise<User> {
  const credential = await signInWithEmailAndPassword(
    auth,
    email,
    password
  )

  return credential.user
}

export async function loginWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider()

  const result = await signInWithPopup(auth, provider)
  const user = result.user
  const userReference = doc(db, 'users', user.uid)
  const profileSnapshot = await getDoc(userReference)

  if (!profileSnapshot.exists()) {
    await setDoc(userReference, {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName ?? '',
      role: 'client',
      createdAt: serverTimestamp(),
    })
  } else {
    const profileUpdate: { email?: string; displayName?: string } = {}
    if (user.email) {
      profileUpdate.email = user.email
    }
    if (
      profileSnapshot.get('role') !== 'optician'
      && user.displayName
    ) {
      profileUpdate.displayName = user.displayName
    }

    if (Object.keys(profileUpdate).length) {
      await setDoc(userReference, profileUpdate, { merge: true })
    }
  }

  return user
}

export async function logout(): Promise<void> {
  await unregisterPushDevice()
  await signOut(auth)
}

