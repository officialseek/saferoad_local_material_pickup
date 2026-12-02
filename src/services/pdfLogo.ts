import seeklabsLogo from '../assets/logos/svg/seeklabs-farg.svg'

export interface PdfLogo {
  jpeg: Uint8Array
  width: number
  height: number
}

let cachedLogo: Promise<PdfLogo | null> | null = null

export function loadPdfLogo(): Promise<PdfLogo | null> {
  cachedLogo ??= rasterizeLogo()
  return cachedLogo
}

async function rasterizeLogo(): Promise<PdfLogo | null> {
  try {
    const image = new Image()
    image.src = seeklabsLogo
    await image.decode()

    const height = 420
    const width = Math.max(1, Math.round(height * (image.naturalWidth / image.naturalHeight)))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) return null

    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', 0.92)
    })
    if (!blob) return null

    return {
      jpeg: new Uint8Array(await blob.arrayBuffer()),
      width,
      height,
    }
  } catch {
    return null
  }
}
