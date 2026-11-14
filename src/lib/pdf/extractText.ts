import type { PDFDocumentProxy } from 'pdfjs-dist'
import { yieldToMain } from './common'

export async function extractPdfText(
  doc: PDFDocumentProxy,
  includePageHeaders: boolean,
  onProgress?: (current: number, total: number) => void,
): Promise<string> {
  const chunks: string[] = []

  for (let p = 1; p <= doc.numPages; p++) {
    onProgress?.(p, doc.numPages)
    const page = await doc.getPage(p)
    const content = await page.getTextContent()
    const lines: string[] = []
    let currentLine = ''

    for (const item of content.items) {
      if ('str' in item) {
        currentLine += item.str
        if (item.hasEOL) {
          lines.push(currentLine.trimEnd())
          currentLine = ''
        }
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trimEnd())

    const pageText = lines.join('\n').trim()
    if (includePageHeaders) {
      chunks.push(`--- Page ${p} ---\n${pageText}`)
    } else {
      chunks.push(pageText)
    }
    await yieldToMain()
  }

  return chunks.join('\n\n')
}
