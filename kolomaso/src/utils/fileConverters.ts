export interface EncodedFile {
  base64: string
  contentType: string
}

export function compressImage(file: File): Promise<Blob> {
  return createImageBitmap(file).then(async image => {
    try {
      const maxDimension = 1600
      const scale = Math.min(1, maxDimension / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)

      const context = canvas.getContext('2d')
      if (!context) {
        throw new Error('Impossible de préparer la compression de l’image.')
      }

      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)

      const compressed = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          result => result
            ? resolve(result)
            : reject(new Error('Impossible de compresser l’image.')),
          'image/jpeg',
          0.78
        )
      })

      return compressed.size < file.size ? compressed : file
    } finally {
      image.close()
    }
  })
}

export function convertFileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Impossible de convertir le fichier en Base64.'))
        return
      }

      const separatorIndex = reader.result.indexOf(',')
      if (separatorIndex < 0) {
        reject(new Error('Le contenu Base64 du fichier est invalide.'))
        return
      }

      resolve(reader.result.slice(separatorIndex + 1))
    }
    reader.onerror = () => reject(
      reader.error ?? new Error('Impossible de lire le fichier.')
    )
    reader.readAsDataURL(file)
  })
}

export async function convertFileForUpload(file: File): Promise<EncodedFile> {
  const content = file.type.startsWith('image/')
    ? await compressImage(file)
    : file
  const contentType = content.type || file.type || 'application/octet-stream'

  return {
    base64: await convertFileToBase64(content),
    contentType,
  }
}
