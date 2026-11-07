import { PDFDocument, degrees } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob } from './common'

export interface OrganizePageSpec {
  sourcePage: number // 1-based
  rotation: number // delta in degrees (0, 90, 180, 270)
}

export async function applyOrganizePages(
  file: File,
  specs: OrganizePageSpec[],
): Promise<Blob> {
  if (specs.length === 0) {
    throw new Error('Keep at least one page in the document.')
  }

  const src = await loadPdfLibDoc(file)
  const out = await PDFDocument.create()
  const copied = await out.copyPages(
    src,
    specs.map((s) => s.sourcePage - 1),
  )

  copied.forEach((page, idx) => {
    const delta = specs[idx].rotation
    if (delta !== 0) {
      const current = page.getRotation().angle
      page.setRotation(degrees((current + delta) % 360))
    }
    out.addPage(page)
  })

  return pdfBytesToBlob(await out.save())
}
