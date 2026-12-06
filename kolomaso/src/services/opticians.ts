import type { Optician } from '@/types/optician'
import {
  getDocuments,
  getDocument,
  setDocument,
  updateDocument,
  deleteDocument,
} from './firestore'

export function getOpticians() {
  return getDocuments<Optician>('opticians')
}

export function getOpticianById(id: string) {
  return getDocument<Optician>('opticians', id)
}

export function saveOptician(optician: Optician) {
  return setDocument(
    'opticians',
    optician.id,
    optician
  )
}

export function updateOptician(
  id: string,
  data: Partial<Optician>
) {
  return updateDocument(
    'opticians',
    id,
    data
  )
}

export function deleteOptician(id: string) {
  return deleteDocument(
    'opticians',
    id
  )
}