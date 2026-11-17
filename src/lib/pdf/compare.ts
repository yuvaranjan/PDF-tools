import type { PDFDocumentProxy } from 'pdfjs-dist'

export interface PageVisualDiff {
  diffDataUrl: string
  changedPercent: number
}

export interface TextDiffLine {
  type: 'same' | 'added' | 'removed'
  text: string
}

async function renderToImageData(
  doc: PDFDocumentProxy,
  pageNumber: number,
  scale = 1.1,
): Promise<{ width: number; height: number; data: Uint8ClampedArray; dataUrl: string }> {
  const page = await doc.getPage(pageNumber)
  const vp = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(vp.width))
  canvas.height = Math.max(1, Math.floor(vp.height))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvasContext: ctx, canvas, viewport: vp }).promise

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const dataUrl = canvas.toDataURL('image/png')
  canvas.width = 0
  canvas.height = 0
  return { width: imageData.width, height: imageData.height, data: imageData.data, dataUrl }
}

export async function comparePageVisual(
  docA: PDFDocumentProxy,
  docB: PDFDocumentProxy,
  pageNumber: number,
): Promise<PageVisualDiff> {
  const hasA = pageNumber <= docA.numPages
  const hasB = pageNumber <= docB.numPages

  if (!hasA && !hasB) {
    return { diffDataUrl: '', changedPercent: 0 }
  }

  const a = hasA ? await renderToImageData(docA, pageNumber) : null
  const b = hasB ? await renderToImageData(docB, pageNumber) : null

  const w = Math.max(a?.width ?? 0, b?.width ?? 0)
  const h = Math.max(a?.height ?? 0, b?.height ?? 0)

  const outCanvas = document.createElement('canvas')
  outCanvas.width = w
  outCanvas.height = h
  const ctx = outCanvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  const outImg = ctx.createImageData(w, h)
  const out = outImg.data
  let diffPixels = 0

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idxOut = (y * w + x) * 4
      const inA = a && x < a.width && y < a.height
      const inB = b && x < b.width && y < b.height

      const idxA = inA ? (y * a.width + x) * 4 : -1
      const idxB = inB ? (y * b.width + x) * 4 : -1

      const rA = inA ? a.data[idxA] : 255
      const gA = inA ? a.data[idxA + 1] : 255
      const bA = inA ? a.data[idxA + 2] : 255

      const rB = inB ? b.data[idxB] : 255
      const gB = inB ? b.data[idxB + 1] : 255
      const bB = inB ? b.data[idxB + 2] : 255

      const delta = Math.abs(rA - rB) + Math.abs(gA - gB) + Math.abs(bA - bB)
      if (delta > 36) {
        diffPixels++
        out[idxOut] = 220
        out[idxOut + 1] = 38
        out[idxOut + 2] = 38
        out[idxOut + 3] = 255
      } else {
        const muted = Math.round(rB * 0.25 + 255 * 0.75)
        out[idxOut] = muted
        out[idxOut + 1] = muted
        out[idxOut + 2] = muted
        out[idxOut + 3] = 255
      }
    }
  }

  ctx.putImageData(outImg, 0, 0)
  const diffDataUrl = outCanvas.toDataURL('image/png')
  outCanvas.width = 0
  outCanvas.height = 0

  return {
    diffDataUrl,
    changedPercent: Math.round((diffPixels / (w * h)) * 1000) / 10,
  }
}

async function getPageLines(doc: PDFDocumentProxy, pageNumber: number): Promise<string[]> {
  if (pageNumber > doc.numPages) return []
  const page = await doc.getPage(pageNumber)
  const content = await page.getTextContent()
  const lines: string[] = []
  let current = ''
  for (const item of content.items) {
    if ('str' in item) {
      current += item.str
      if (item.hasEOL) {
        if (current.trim()) lines.push(current.trim())
        current = ''
      }
    }
  }
  if (current.trim()) lines.push(current.trim())
  return lines
}

export async function comparePageText(
  docA: PDFDocumentProxy,
  docB: PDFDocumentProxy,
  pageNumber: number,
): Promise<TextDiffLine[]> {
  const [linesA, linesB] = await Promise.all([
    getPageLines(docA, pageNumber),
    getPageLines(docB, pageNumber),
  ])

  const setA = new Set(linesA)
  const setB = new Set(linesB)
  const out: TextDiffLine[] = []

  for (const line of linesA) {
    out.push({ type: setB.has(line) ? 'same' : 'removed', text: line })
  }
  for (const line of linesB) {
    if (!setA.has(line)) {
      out.push({ type: 'added', text: line })
    }
  }
  return out
}
