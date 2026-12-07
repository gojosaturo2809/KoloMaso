export interface ImageCompressOptions {
  maxSide: number
  quality: number
  maxBytes: number
}

const DEFAULT_OPTIONS: ImageCompressOptions = {
  maxSide: 1024,
  quality: 0.75,
  maxBytes: 300 * 1024,
}

const MIN_QUALITY = 0.4
const QUALITY_STEP = 0.05

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Impossible de charger l’image à compresser.'))
    image.src = url
  })
}

function exportJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('Impossible de compresser l’image.'))
        }
      },
      'image/jpeg',
      quality,
    )
  })
}

export async function compressImage(
  blob: Blob,
  opts: ImageCompressOptions = DEFAULT_OPTIONS,
): Promise<Blob> {
  const imageUrl = URL.createObjectURL(blob)

  try {
    const image = await loadImage(imageUrl)
    const sourceWidth = image.naturalWidth
    const sourceHeight = image.naturalHeight

    if (sourceWidth <= 0 || sourceHeight <= 0) {
      throw new Error('L’image à compresser n’a pas de dimensions valides.')
    }

    const scale = Math.min(1, opts.maxSide / Math.max(sourceWidth, sourceHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(sourceWidth * scale))
    canvas.height = Math.max(1, Math.round(sourceHeight * scale))

    const context = canvas.getContext('2d')
    if (!context) throw new Error('Impossible de créer le canvas de compression.')

    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    let quality = Math.max(MIN_QUALITY, Math.min(1, opts.quality))
    let compressed = await exportJpeg(canvas, quality)

    while (compressed.size > opts.maxBytes && quality > MIN_QUALITY) {
      quality = Math.max(MIN_QUALITY, Math.round((quality - QUALITY_STEP) * 100) / 100)
      compressed = await exportJpeg(canvas, quality)
    }

    return compressed
  } finally {
    URL.revokeObjectURL(imageUrl)
  }
}
