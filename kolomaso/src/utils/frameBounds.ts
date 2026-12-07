export interface AlphaBounds {
  x: number
  y: number
  w: number
  h: number
}

export interface LoadedFrame {
  img: HTMLImageElement
  bounds: AlphaBounds
  centerX: number
  centerY: number
}

const frameCache = new Map<string, Promise<LoadedFrame>>()

export function computeAlphaBounds(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  threshold = 20,
): AlphaBounds | null {
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  const pixelCount = Math.min(width * height, Math.floor(data.length / 4))

  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    if (data[pixel * 4 + 3] <= threshold) continue

    const x = pixel % width
    const y = Math.floor(pixel / width)
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  }

  if (maxX < 0) return null

  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}

function fileNameFromUrl(url: string): string {
  const path = url.split(/[?#]/, 1)[0]
  return path?.split('/').pop() || url
}

function loadUncachedFrame(url: string): Promise<LoadedFrame> {
  return new Promise((resolve, reject) => {
    const img = new Image()

    img.onload = () => {
      const width = img.naturalWidth
      const height = img.naturalHeight

      if (width <= 0 || height <= 0) {
        reject(new Error(`L’image ${fileNameFromUrl(url)} n’a pas de dimensions valides.`))
        return
      }

      const scale = Math.min(1, 400 / Math.max(width, height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(width * scale))
      canvas.height = Math.max(1, Math.round(height * scale))

      const context = canvas.getContext('2d')
      if (!context) {
        reject(new Error('Impossible de créer le contexte de lecture de la monture.'))
        return
      }

      context.drawImage(img, 0, 0, canvas.width, canvas.height)
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
      const hasTransparency = pixels.some((_, index) => index % 4 === 3 && pixels[index] !== 255)
      const reducedBounds = computeAlphaBounds(pixels, canvas.width, canvas.height)

      let bounds: AlphaBounds
      if (!hasTransparency || !reducedBounds) {
        console.warn(
          `La monture ${fileNameFromUrl(url)} ne contient pas de transparence exploitable ; utilisation de l’image entière.`,
        )
        bounds = { x: 0, y: 0, w: width, h: height }
      } else {
        const scaleX = width / canvas.width
        const scaleY = height / canvas.height
        const x = Math.floor(reducedBounds.x * scaleX)
        const y = Math.floor(reducedBounds.y * scaleY)
        const right = Math.ceil((reducedBounds.x + reducedBounds.w) * scaleX)
        const bottom = Math.ceil((reducedBounds.y + reducedBounds.h) * scaleY)
        bounds = { x, y, w: right - x, h: bottom - y }
      }

      resolve({
        img,
        bounds,
        centerX: bounds.x + bounds.w / 2,
        centerY: bounds.y + bounds.h / 2,
      })
    }

    img.onerror = () => reject(new Error(`Impossible de charger la monture ${fileNameFromUrl(url)}.`))
    img.src = url
  })
}

export function loadFrameImage(url: string): Promise<LoadedFrame> {
  const cachedFrame = frameCache.get(url)
  if (cachedFrame) return cachedFrame

  const frame = loadUncachedFrame(url)
  frameCache.set(url, frame)
  void frame.catch(() => frameCache.delete(url))
  return frame
}
