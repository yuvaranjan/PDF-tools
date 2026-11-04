import JSZip from 'jszip'
import { PDFDocument } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob, yieldToMain } from './common'
import { stripExtension } from '../../utils/format'

export function parsePageRanges(input: string, maxPages: number): number[] {
  const result: number[] = []
  const parts = input.split(',')
  for (const part of parts) {
    const trimmed = part.trim()
    if (!trimmed) continue
    if (trimmed.includes('-')) {
      const [startStr, endStr] = trimmed.split('-')
      const start = parseInt(startStr, 10)
      const end = parseInt(endStr, 10)
      if (!Number.isNaN(start) && !Number.isNaN(end)) {
        for (let p = start; p <= end; p++) {
          if (p >= 1 && p <= maxPages) result.push(p)
        }
      }
    } else {
      const page = parseInt(trimmed, 10)
      if (!Number.isNaN(page) && page >= 1 && page <= maxPages) {
        result.push(page)
      }
    }
  }
  return result
}

export async function extractPages(file: File, pages: number[]): Promise<Blob> {
  if (pages.length === 0) throw new Error('Select at least one page.')
  const src = await loadPdfLibDoc(file)
  const out = await PDFDocument.create()
  const copied = await out.copyPages(
    src,
    pages.map((p) => p - 1),
  )
  for (const page of copied) out.addPage(page)
  return pdfBytesToBlob(await out.save())
}

export async function splitEveryN(
  file: File,
  chunkSize: number,
  onProgress?: (current: number, total: number) => void,
): Promise<Blob> {
  if (chunkSize < 1) throw new Error('Chunk size must be at least 1.')
  const src = await loadPdfLibDoc(file)
  const totalPages = src.getPageCount()
  const totalChunks = Math.ceil(totalPages / chunkSize)
  const zip = new JSZip()
  const base = stripExtension(file.name)

  for (let i = 0; i < totalChunks; i++) {
    onProgress?.(i + 1, totalChunks)
    const start = i * chunkSize
    const end = Math.min(start + chunkSize, totalPages)
    const indices: number[] = []
    for (let idx = start; idx < end; idx++) indices.push(idx)

    const part = await PDFDocument.create()
    const copied = await part.copyPages(src, indices)
    for (const page of copied) part.addPage(page)
    const bytes = await part.save()
    zip.file(`${base}_part_${i + 1}.pdf`, bytes)
    await yieldToMain()
  }

  return zip.generateAsync({ type: 'blob' })
}
