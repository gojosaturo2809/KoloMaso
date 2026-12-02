import type { Frame } from '@/types/frame'
import {
  getDocuments,
  getDocument,
  setDocument,
  updateDocument,
  deleteDocument,
} from './firestore'

export function getFrames() {
  return getDocuments<Frame>('frames')
}

export function getFrameById(id: string) {
  return getDocument<Frame>('frames', id)
}

export function saveFrame(frame: Frame) {
  return setDocument('frames', frame.id, frame)
}

export function updateFrame(
  id: string,
  data: Partial<Frame>
) {
  return updateDocument('frames', id, data)
}

export function deleteFrame(id: string) {
  return deleteDocument('frames', id)
}