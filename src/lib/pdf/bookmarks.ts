import { PDFHexString, PDFName, PDFNumber, type PDFRef } from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob } from './common'
import { loadPdfDocument } from './pdfjs'

export interface BookmarkEntry {
  id: string
  title: string
  pageNumber: number // 1-based
}

export async function readPdfBookmarks(
  file: File,
): Promise<{ numPages: number; bookmarks: BookmarkEntry[] }> {
  const doc = await loadPdfDocument(file)
  try {
    const outline = await doc.getOutline()
    const entries: BookmarkEntry[] = []

    const walk = async (items: Awaited<ReturnType<typeof doc.getOutline>>) => {
      if (!items) return
      for (const item of items) {
        let pageNumber = 1
        try {
          let dest = item.dest
          if (typeof dest === 'string') {
            dest = await doc.getDestination(dest)
          }
          if (Array.isArray(dest) && dest[0]) {
            const idx = await doc.getPageIndex(dest[0] as Parameters<typeof doc.getPageIndex>[0])
            pageNumber = idx + 1
          }
        } catch {
          pageNumber = 1
        }
        entries.push({
          id: `bm-${entries.length + 1}-${Math.random().toString(36).slice(2, 6)}`,
          title: item.title || 'Untitled',
          pageNumber,
        })
        if (item.items && item.items.length > 0) {
          await walk(item.items)
        }
      }
    }

    await walk(outline)
    return { numPages: doc.numPages, bookmarks: entries }
  } finally {
    doc.destroy()
  }
}

export async function writePdfBookmarks(
  file: File,
  bookmarks: BookmarkEntry[],
): Promise<Blob> {
  const doc = await loadPdfLibDoc(file)
  const valid = bookmarks.filter((b) => b.title.trim().length > 0)

  if (valid.length === 0) {
    doc.catalog.delete(PDFName.of('Outlines'))
    return pdfBytesToBlob(await doc.save())
  }

  const ctx = doc.context
  const pages = doc.getPages()
  const maxPage = pages.length

  const outlineDictRef = ctx.nextRef()
  const itemRefs: PDFRef[] = valid.map(() => ctx.nextRef())

  valid.forEach((bm, idx) => {
    const targetIdx = Math.max(0, Math.min(maxPage - 1, bm.pageNumber - 1))
    const pageRef = pages[targetIdx].ref
    const destArray = ctx.obj([pageRef, PDFName.of('XYZ'), null, null, null])

    const dict = ctx.obj({
      Title: PDFHexString.fromText(bm.title.trim()),
      Parent: outlineDictRef,
      Dest: destArray,
    })

    if (idx > 0) dict.set(PDFName.of('Prev'), itemRefs[idx - 1])
    if (idx < valid.length - 1) dict.set(PDFName.of('Next'), itemRefs[idx + 1])

    ctx.assign(itemRefs[idx], dict)
  })

  const outlineDict = ctx.obj({
    Type: PDFName.of('Outlines'),
    First: itemRefs[0],
    Last: itemRefs[itemRefs.length - 1],
    Count: PDFNumber.of(valid.length),
  })
  ctx.assign(outlineDictRef, outlineDict)
  doc.catalog.set(PDFName.of('Outlines'), outlineDictRef)

  return pdfBytesToBlob(await doc.save())
}
