export function normalizeToCanvas(
  source: HTMLImageElement,
  maxSide = 1024,
): HTMLCanvasElement {
  const sourceWidth = source.naturalWidth || source.width
  const sourceHeight = source.naturalHeight || source.height

  if (sourceWidth <= 0 || sourceHeight <= 0) {
    throw new Error('L’image source ne possède pas de dimensions valides.')
  }

  const scale = Math.min(1, maxSide / Math.max(sourceWidth, sourceHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(sourceWidth * scale)
  canvas.height = Math.round(sourceHeight * scale)

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Impossible de créer le contexte de dessin de l’image.')
  }

  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas
}
