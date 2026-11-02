import { PDFDocument } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob, yieldToMain } from './common'

export async function mergePdfs(
  files: File[],
  onProgress?: (current: number, total: number) => void,
): Promise<Blob> {
  if (files.length < 2) {
    throw new Error('Select at least 2 PDF files to merge.')
  }

  const out = await PDFDocument.create()
  for (let i = 0; i < files.length; i++) {
    onProgress?.(i + 1, files.length)
    const src = await loadPdfLibDoc(files[i])
    const pages = await out.copyPages(src, src.getPageIndices())
    for (const page of pages) {
      out.addPage(page)
    }
    await yieldToMain()
  }

  const bytes = await out.save()
  return pdfBytesToBlob(bytes)
}
