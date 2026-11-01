import { PDFDocument } from 'pdf-lib'

export async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return file.arrayBuffer()
}

export async function loadPdfLibDoc(file: File): Promise<PDFDocument> {
  const bytes = await file.arrayBuffer()
  try {
    return await PDFDocument.load(bytes, { ignoreEncryption: false })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.toLowerCase().includes('encrypt')) {
      throw new Error(`"${file.name}" is password-protected and cannot be processed.`)
    }
    throw new Error(`Could not open "${file.name}". It may not be a valid PDF.`)
  }
}

export function pdfBytesToBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  })
}

export function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}
