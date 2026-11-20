import { PDFDocument, PageSizes, StandardFonts, rgb, type PDFFont } from 'pdf-lib'
import { pdfBytesToBlob } from './common'

export interface TextToPdfOptions {
  pageSize: 'a4' | 'letter'
  fontSize: number
  marginPt: number
}

function splitLongToken(token: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const parts: string[] = []
  let chunk = ''
  for (const ch of token) {
    const next = chunk + ch
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      chunk = next
    } else {
      if (chunk) parts.push(chunk)
      chunk = ch
    }
  }
  if (chunk) parts.push(chunk)
  return parts
}

function wrapLine(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  if (!text) return ['']
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate
    } else {
      if (current) lines.push(current)
      if (font.widthOfTextAtSize(word, size) > maxWidth) {
        const chunks = splitLongToken(word, font, size, maxWidth)
        lines.push(...chunks.slice(0, -1))
        current = chunks[chunks.length - 1] ?? ''
      } else {
        current = word
      }
    }
  }
  if (current) lines.push(current)
  return lines
}

export async function markdownTextToPdf(
  input: string,
  options: TextToPdfOptions,
): Promise<Blob> {
  if (!input.trim()) throw new Error('Enter some text or Markdown.')

  const doc = await PDFDocument.create()
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const [pageW, pageH] =
    options.pageSize === 'letter' ? PageSizes.Letter : PageSizes.A4
  const maxWidth = pageW - options.marginPt * 2

  let page = doc.addPage([pageW, pageH])
  let cursorY = pageH - options.marginPt

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < options.marginPt) {
      page = doc.addPage([pageW, pageH])
      cursorY = pageH - options.marginPt
    }
  }

  const rawLines = input.replace(/\r\n/g, '\n').split('\n')
  for (const raw of rawLines) {
    const line = raw.trimEnd()
    if (!line.trim()) {
      cursorY -= options.fontSize * 0.8
      continue
    }

    if (/^---+$/.test(line.trim())) {
      ensureSpace(14)
      cursorY -= 6
      page.drawLine({
        start: { x: options.marginPt, y: cursorY },
        end: { x: pageW - options.marginPt, y: cursorY },
        thickness: 0.75,
        color: rgb(0.75, 0.75, 0.75),
      })
      cursorY -= 10
      continue
    }

    let font = regular
    let size = options.fontSize
    let text = line
    let indent = 0

    if (line.startsWith('### ')) {
      font = bold
      size = options.fontSize * 1.15
      text = line.slice(4)
      cursorY -= 4
    } else if (line.startsWith('## ')) {
      font = bold
      size = options.fontSize * 1.35
      text = line.slice(3)
      cursorY -= 6
    } else if (line.startsWith('# ')) {
      font = bold
      size = options.fontSize * 1.65
      text = line.slice(2)
      cursorY -= 8
    } else if (/^[-*]\s+/.test(line)) {
      text = `•  ${line.replace(/^[-*]\s+/, '')}`
      indent = 10
    }

    const wrapped = wrapLine(text, font, size, maxWidth - indent)
    const lineHeight = size * 1.45
    for (const wLine of wrapped) {
      ensureSpace(lineHeight)
      page.drawText(wLine, {
        x: options.marginPt + indent,
        y: cursorY - size,
        size,
        font,
        color: rgb(0.12, 0.12, 0.12),
      })
      cursorY -= lineHeight
    }
  }

  return pdfBytesToBlob(await doc.save())
}
