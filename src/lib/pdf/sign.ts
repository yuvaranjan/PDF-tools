import { loadPdfLibDoc, pdfBytesToBlob } from './common'

export interface SignaturePlacement {
  pageNumber: number // 1-based
  normX: number // center X (0..1 from left)
  normY: number // center Y (0..1 from top)
  widthRatio: number // fraction of page width (e.g. 0.25)
  signaturePngDataUrl: string
}

export async function signPdf(
  file: File,
  placement: SignaturePlacement,
): Promise<Blob> {
  const doc = await loadPdfLibDoc(file)
  const page = doc.getPage(placement.pageNumber - 1)
  const { width, height } = page.getSize()

  const res = await fetch(placement.signaturePngDataUrl)
  const pngBytes = await res.arrayBuffer()
  const embedded = await doc.embedPng(pngBytes)

  const drawW = width * placement.widthRatio
  const drawH = (drawW / embedded.width) * embedded.height

  const x = placement.normX * width - drawW / 2
  const y = height - placement.normY * height - drawH / 2

  page.drawImage(embedded, {
    x: Math.max(0, Math.min(width - drawW, x)),
    y: Math.max(0, Math.min(height - drawH, y)),
    width: drawW,
    height: drawH,
  })

  return pdfBytesToBlob(await doc.save())
}
