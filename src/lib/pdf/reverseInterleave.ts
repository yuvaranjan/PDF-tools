import { PDFDocument } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob } from './common'

export async function reversePdf(file: File): Promise<Blob> {
  const src = await loadPdfLibDoc(file)
  const out = await PDFDocument.create()
  const indices = src.getPageIndices().reverse()
  const pages = await out.copyPages(src, indices)
  for (const p of pages) out.addPage(p)
  return pdfBytesToBlob(await out.save())
}

export async function interleavePdfs(
  oddFile: File,
  evenFile: File,
  reverseEven: boolean,
): Promise<Blob> {
  const oddDoc = await loadPdfLibDoc(oddFile)
  const evenDoc = await loadPdfLibDoc(evenFile)
  const out = await PDFDocument.create()

  const oddCount = oddDoc.getPageCount()
  const evenCount = evenDoc.getPageCount()
  const maxLen = Math.max(oddCount, evenCount)

  const oddIndices = oddDoc.getPageIndices()
  const evenIndices = evenDoc.getPageIndices()
  if (reverseEven) evenIndices.reverse()

  for (let i = 0; i < maxLen; i++) {
    if (i < oddIndices.length) {
      const [p] = await out.copyPages(oddDoc, [oddIndices[i]])
      out.addPage(p)
    }
    if (i < evenIndices.length) {
      const [p] = await out.copyPages(evenDoc, [evenIndices[i]])
      out.addPage(p)
    }
  }

  return pdfBytesToBlob(await out.save())
}
