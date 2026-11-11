import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob, yieldToMain } from './common'
import { loadPdfDocument } from './pdfjs'

export type AnnotationKind = 'text' | 'highlight' | 'redact'

export interface PageAnnotation {
  id: string
  kind: AnnotationKind
  pageNumber: number // 1-based
  normX: number // 0..1 from left
  normY: number // 0..1 from top
  normW: number // fraction of page width (for highlight/redact)
  normH: number // fraction of page height (for highlight/redact)
  text?: string
  fontSize?: number
}

export async function applyAnnotations(
  file: File,
  annotations: PageAnnotation[],
  rasterizeRedactedPages: boolean,
): Promise<Blob> {
  if (annotations.length === 0) {
    throw new Error('Add at least one annotation or redaction box.')
  }

  const doc = await loadPdfLibDoc(file)
  const font = await doc.embedFont(StandardFonts.Helvetica)

  const redactedPages = new Set(
    annotations.filter((a) => a.kind === 'redact').map((a) => a.pageNumber),
  )

  for (const item of annotations) {
    if (rasterizeRedactedPages && redactedPages.has(item.pageNumber)) {
      continue
    }
    const page = doc.getPage(item.pageNumber - 1)
    const { width, height } = page.getSize()

    if (item.kind === 'text' && item.text?.trim()) {
      const size = item.fontSize ?? 14
      page.drawText(item.text.trim(), {
        x: Math.max(8, item.normX * width),
        y: Math.max(8, height - item.normY * height - size),
        size,
        font,
        color: rgb(0.1, 0.1, 0.1),
      })
    } else if (item.kind === 'highlight') {
      const w = item.normW * width
      const h = item.normH * height
      page.drawRectangle({
        x: item.normX * width - w / 2,
        y: height - item.normY * height - h / 2,
        width: w,
        height: h,
        color: rgb(1, 0.92, 0.25),
        opacity: 0.45,
      })
    } else if (item.kind === 'redact') {
      const w = item.normW * width
      const h = item.normH * height
      page.drawRectangle({
        x: item.normX * width - w / 2,
        y: height - item.normY * height - h / 2,
        width: w,
        height: h,
        color: rgb(0, 0, 0),
      })
    }
  }

  if (rasterizeRedactedPages && redactedPages.size > 0) {
    const srcPdf = await loadPdfDocument(file)
    try {
      const out = await PDFDocument.create()
      const total = doc.getPageCount()

      for (let p = 1; p <= total; p++) {
        if (!redactedPages.has(p)) {
          const [copied] = await out.copyPages(doc, [p - 1])
          out.addPage(copied)
          continue
        }

        const jsPage = await srcPdf.getPage(p)
        const baseVp = jsPage.getViewport({ scale: 1 })
        const vp = jsPage.getViewport({ scale: 1.8 })
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.floor(vp.width))
        canvas.height = Math.max(1, Math.floor(vp.height))
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('Canvas 2D context unavailable')

        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        await jsPage.render({ canvasContext: ctx, canvas, viewport: vp }).promise

        for (const item of annotations.filter((a) => a.pageNumber === p)) {
          if (item.kind === 'redact') {
            const w = item.normW * canvas.width
            const h = item.normH * canvas.height
            ctx.fillStyle = '#000000'
            ctx.fillRect(
              item.normX * canvas.width - w / 2,
              item.normY * canvas.height - h / 2,
              w,
              h,
            )
          } else if (item.kind === 'highlight') {
            const w = item.normW * canvas.width
            const h = item.normH * canvas.height
            ctx.fillStyle = 'rgba(255, 235, 64, 0.45)'
            ctx.fillRect(
              item.normX * canvas.width - w / 2,
              item.normY * canvas.height - h / 2,
              w,
              h,
            )
          } else if (item.kind === 'text' && item.text?.trim()) {
            const scale = canvas.width / baseVp.width
            const size = (item.fontSize ?? 14) * scale
            ctx.fillStyle = '#18181b'
            ctx.font = `${size}px Helvetica, Arial, sans-serif`
            ctx.textBaseline = 'top'
            ctx.fillText(
              item.text.trim(),
              item.normX * canvas.width,
              item.normY * canvas.height,
            )
          }
        }

        const jpgBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', 0.9),
        )
        canvas.width = 0
        canvas.height = 0
        if (!jpgBlob) throw new Error(`Failed to flatten redacted page ${p}.`)

        const embedded = await out.embedJpg(await jpgBlob.arrayBuffer())
        const outPage = out.addPage([baseVp.width, baseVp.height])
        outPage.drawImage(embedded, {
          x: 0,
          y: 0,
          width: baseVp.width,
          height: baseVp.height,
        })
        await yieldToMain()
      }

      return pdfBytesToBlob(await out.save({ useObjectStreams: true }))
    } finally {
      srcPdf.destroy()
    }
  }

  return pdfBytesToBlob(await doc.save())
}
