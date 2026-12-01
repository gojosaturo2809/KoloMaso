import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
  type DocumentData,
  type QueryConstraint,
} from 'firebase/firestore'

import { db } from './firebase'

// ==============================
// CREATE
// ==============================

export async function createDocument(
  collectionName: string,
  data: DocumentData
) {
  const collectionRef = collection(db, collectionName)

  const documentRef = await addDoc(collectionRef, data)

  return documentRef.id
}

// ==============================
// GET ONE
// ==============================

export async function getDocument(
  collectionName: string,
  documentId: string
) {
  const documentRef = doc(db, collectionName, documentId)
  const snapshot = await getDoc(documentRef)

  if (!snapshot.exists()) {
    return null
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  }
}

// ==============================
// GET ALL
// ==============================

export async function getDocuments(
  collectionName: string
) {
  const collectionRef = collection(db, collectionName)
  const snapshot = await getDocs(collectionRef)

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }))
}

// ==============================
// GET WITH CONDITIONS
// ==============================

export async function getDocumentsWhere(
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
) {
  const collectionRef = collection(db, collectionName)

  const q = query(
    collectionRef,
    where(field, operator, value)
  )

  const snapshot = await getDocs(q)

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }))
}

// ==============================
// GET WITH MULTIPLE CONDITIONS
// ==============================

export async function getDocumentsQuery(
  collectionName: string,
  constraints: QueryConstraint[]
) {
  const collectionRef = collection(db, collectionName)

  const q = query(collectionRef, ...constraints)

  const snapshot = await getDocs(q)

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }))
}

// ==============================
// UPDATE
// ==============================

export async function updateDocument(
  collectionName: string,
  documentId: string,
  data: DocumentData
) {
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
) {
  const documentRef = doc(
    db,
    collectionName,
    documentId
  )

  await deleteDoc(documentRef)
}