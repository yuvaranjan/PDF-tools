import { PDFDocument, PageSizes } from 'pdf-lib'
import { pdfBytesToBlob, yieldToMain } from './common'

export type ScanFilter = 'original' | 'contrast' | 'bw'

export interface ScanItemSpec {
  file: File
  filter: ScanFilter
  rotation: number // 0, 90, 180, 270
}

async function processScanImage(spec: ScanItemSpec): Promise<ArrayBuffer> {
  const bitmap = await createImageBitmap(spec.file)
  try {
    const rot = ((spec.rotation % 360) + 360) % 360
    const swap = rot === 90 || rot === 270
    const w = swap ? bitmap.height : bitmap.width
    const h = swap ? bitmap.width : bitmap.height

    // Cap very large phone camera photos (e.g. 12MP+) for mobile memory safety
    const maxDim = 2200
    const downscale = Math.min(1, maxDim / Math.max(w, h))
    const cw = Math.max(1, Math.floor(w * downscale))
    const ch = Math.max(1, Math.floor(h * downscale))

    const canvas = document.createElement('canvas')
    canvas.width = cw
    canvas.height = ch
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Canvas 2D context unavailable')

    ctx.save()
    ctx.translate(cw / 2, ch / 2)
    ctx.rotate((rot * Math.PI) / 180)
    const drawW = swap ? ch : cw
    const drawH = swap ? cw : ch
    ctx.drawImage(bitmap, -drawW / 2, -drawH / 2, drawW, drawH)
    ctx.restore()

    if (spec.filter !== 'original') {
      const imgData = ctx.getImageData(0, 0, cw, ch)
      const d = imgData.data
      for (let i = 0; i < d.length; i += 4) {
        if (spec.filter === 'bw') {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
          const v = lum >= 145 ? 255 : 0
          d[i] = v
          d[i + 1] = v
          d[i + 2] = v
        } else {
          // Enhanced document contrast
          for (let c = 0; c < 3; c++) {
            const v = (d[i + c] - 128) * 1.35 + 138
            d[i + c] = Math.max(0, Math.min(255, Math.round(v)))
          }
        }
      }
      ctx.putImageData(imgData, 0, 0)
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.88),
    )
    canvas.width = 0
    canvas.height = 0
    if (!blob) throw new Error(`Failed to process "${spec.file.name}".`)
    return blob.arrayBuffer()
  } finally {
    bitmap.close()
  }
}

export async function buildScanPdf(
  specs: ScanItemSpec[],
  onProgress?: (current: number, total: number) => void,
): Promise<Blob> {
  if (specs.length === 0) throw new Error('Capture or select at least one page.')

  const doc = await PDFDocument.create()
  const [a4W, a4H] = PageSizes.A4
  const margin = 18

  for (let i = 0; i < specs.length; i++) {
    onProgress?.(i + 1, specs.length)
    const jpgBytes = await processScanImage(specs[i])
    const embedded = await doc.embedJpg(jpgBytes)

    const isLandscape = embedded.width > embedded.height
    const pageW = isLandscape ? a4H : a4W
    const pageH = isLandscape ? a4W : a4H

    const page = doc.addPage([pageW, pageH])
    const availW = pageW - margin * 2
    const availH = pageH - margin * 2
    const scale = Math.min(availW / embedded.width, availH / embedded.height)
    const drawW = embedded.width * scale
    const drawH = embedded.height * scale

    page.drawImage(embedded, {
      x: (pageW - drawW) / 2,
      y: (pageH - drawH) / 2,
      width: drawW,
      height: drawH,
    })
    await yieldToMain()
  }

  return pdfBytesToBlob(await doc.save())
}
