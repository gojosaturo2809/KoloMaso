import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type QueryConstraint,
} from 'firebase/firestore'

import { db } from './firebase'

// ==============================
// CREATE
// ==============================

export async function createDocument<T extends DocumentData>(
  collectionName: string,
  data: T
): Promise<string> {
  const collectionRef = collection(db, collectionName)

  const documentRef = await addDoc(collectionRef, data)

  return documentRef.id
}

// ==============================
// CREATE WITH CUSTOM ID
// ==============================

export async function setDocument<T extends DocumentData>(
  collectionName: string,
  documentId: string,
  data: T
): Promise<void> {
  const documentRef = doc(
    db,
    collectionName,
    documentId
  )

  await setDoc(documentRef, data)
}

// ==============================
// GET ONE
// ==============================

export async function getDocument<T>(
  collectionName: string,
  documentId: string
): Promise<(T & { id: string }) | null> {
  const documentRef = doc(
    db,
    collectionName,
    documentId
  )

  const snapshot = await getDoc(documentRef)

  if (!snapshot.exists()) {
    return null
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as T & { id: string }
}

// ==============================
// GET ALL
// ==============================

export async function getDocuments<T>(
  collectionName: string
): Promise<(T & { id: string })[]> {
  const collectionRef = collection(
    db,
    collectionName
  )

  const snapshot = await getDocs(collectionRef)

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  })) as (T & { id: string })[]
}

// ==============================
// GET WITH CONDITIONS
// ==============================

export async function getDocumentsWhere<T>(
  collectionName: string,
  field: string,
  operator:
    | '=='
    | '!='
    | '<'
    | '<='
    | '>'
    | '>=',
  value: unknown
): Promise<(T & { id: string })[]> {
  const collectionRef = collection(
    db,
    collectionName
  )

  const q = query(
    collectionRef,
    where(field, operator, value)
  )

  const snapshot = await getDocs(q)

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  })) as (T & { id: string })[]
}

// ==============================
// GET WITH MULTIPLE CONDITIONS
// ==============================

export async function getDocumentsQuery<T>(
  collectionName: string,
  constraints: QueryConstraint[]
): Promise<(T & { id: string })[]> {
  const collectionRef = collection(
    db,
    collectionName
  )

  const q = query(
    collectionRef,
    ...constraints
  )

  const snapshot = await getDocs(q)

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  })) as (T & { id: string })[]
}

// ==============================
// UPDATE
// ==============================

export async function updateDocument(
  collectionName: string,
  documentId: string,
  data: DocumentData
): Promise<void> {
  const documentRef = doc(
    db,
    collectionName,
    documentId
  )

  await updateDoc(documentRef, data)
}

// ==============================
// DELETE
// ==============================

export async function deleteDocument(
  collectionName: string,
  documentId: string
): Promise<void> {
  const documentRef = doc(
    db,
    collectionName,
    documentId
  )

  await deleteDoc(documentRef)
}