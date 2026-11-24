import { loadPdfLibDoc, pdfBytesToBlob } from './common'

export interface PdfMetadataValues {
  title: string
  author: string
  subject: string
  keywords: string
  creator: string
  producer: string
}

export async function readPdfMetadata(file: File): Promise<PdfMetadataValues> {
  const doc = await loadPdfLibDoc(file)
  return {
    title: doc.getTitle() ?? '',
    author: doc.getAuthor() ?? '',
    subject: doc.getSubject() ?? '',
    keywords: doc.getKeywords() ?? '',
    creator: doc.getCreator() ?? '',
    producer: doc.getProducer() ?? '',
  }
}

export async function writePdfMetadata(
  file: File,
  values: PdfMetadataValues,
): Promise<Blob> {
  const doc = await loadPdfLibDoc(file)
  doc.setTitle(values.title)
  doc.setAuthor(values.author)
  doc.setSubject(values.subject)
  doc.setKeywords(
    values.keywords
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  )
  doc.setCreator(values.creator)
  doc.setProducer(values.producer)
  return pdfBytesToBlob(await doc.save())
}
