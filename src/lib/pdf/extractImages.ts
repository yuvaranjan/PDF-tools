import JSZip from 'jszip'
import { OPS, type PDFDocumentProxy } from 'pdfjs-dist'
import { stripExtension } from '../../utils/format'
import { yieldToMain } from './common'

export interface ExtractedImageItem {
  id: string
  pageNumber: number
  width: number
  height: number
  blob: Blob
  previewUrl: string
  filename: string
}

interface PdfJsImageObj {
  width: number
  height: number
  data?: Uint8ClampedArray | Uint8Array
  kind?: number // 1=GRAYSCALE_1BPP, 2=RGB_24BPP, 3=RGBA_32BPP
  bitmap?: ImageBitmap
}

async function imageObjToPngBlob(img: PdfJsImageObj): Promise<Blob | null> {
  if (!img || img.width < 8 || img.height < 8) return null
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  if (img.bitmap) {
    ctx.drawImage(img.bitmap, 0, 0)
  } else if (img.data) {
    const rgba = new Uint8ClampedArray(img.width * img.height * 4)
    const pixelCount = img.width * img.height
    if (img.data.length === pixelCount * 4) {
      rgba.set(img.data)
    } else if (img.data.length === pixelCount * 3) {
      for (let i = 0, j = 0; i < img.data.length; i += 3, j += 4) {
        rgba[j] = img.data[i]
        rgba[j + 1] = img.data[i + 1]
        rgba[j + 2] = img.data[i + 2]
        rgba[j + 3] = 255
      }
    } else if (img.data.length === pixelCount) {
      for (let i = 0, j = 0; i < img.data.length; i++, j += 4) {
        const g = img.data[i]
        rgba[j] = g
        rgba[j + 1] = g
        rgba[j + 2] = g
        rgba[j + 3] = 255
      }
    } else {
      return null
    }
    ctx.putImageData(new ImageData(rgba, img.width, img.height), 0, 0)
  } else {
    return null
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  )
  canvas.width = 0
  canvas.height = 0
  return blob
}

export async function extractEmbeddedImages(
  doc: PDFDocumentProxy,
  sourceName: string,
  onProgress?: (current: number, total: number) => void,
): Promise<ExtractedImageItem[]> {
  const results: ExtractedImageItem[] = []
  const base = stripExtension(sourceName)
  let counter = 0

  for (let p = 1; p <= doc.numPages; p++) {
    onProgress?.(p, doc.numPages)
    const page = await doc.getPage(p)
    // Render at tiny scale or call getOperatorList so objs are populated
    const opList = await page.getOperatorList()
    const seenNames = new Set<string>()

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i]
      if (fn === OPS.paintImageXObject) {
        const name = opList.argsArray[i]?.[0]
        if (typeof name !== 'string' || seenNames.has(name)) continue
        seenNames.add(name)

        const imgObj = await new Promise<PdfJsImageObj | null>((resolve) => {
          try {
            if (page.objs.has(name)) {
              resolve(page.objs.get(name) as PdfJsImageObj)
            } else {
              page.objs.get(name, (data: unknown) =>
                resolve((data as PdfJsImageObj) ?? null),
              )
            }
          } catch {
            resolve(null)
          }
        })

        if (imgObj) {
          const blob = await imageObjToPngBlob(imgObj)
          if (blob) {
            counter++
            results.push({
              id: `img-${counter}`,
              pageNumber: p,
              width: imgObj.width,
              height: imgObj.height,
              blob,
              previewUrl: URL.createObjectURL(blob),
              filename: `${base}_p${p}_img${counter}.png`,
            })
          }
        }
      } else if (fn === OPS.paintInlineImageXObject) {
        const imgObj = opList.argsArray[i]?.[0] as PdfJsImageObj | undefined
        if (imgObj) {
          const blob = await imageObjToPngBlob(imgObj)
          if (blob) {
            counter++
            results.push({
              id: `img-${counter}`,
              pageNumber: p,
              width: imgObj.width,
              height: imgObj.height,
              blob,
              previewUrl: URL.createObjectURL(blob),
              filename: `${base}_p${p}_img${counter}.png`,
            })
          }
        }
      }
    }
    await yieldToMain()
  }

  return results
}

export async function bundleImagesZip(items: ExtractedImageItem[]): Promise<Blob> {
  const zip = new JSZip()
  for (const item of items) {
    zip.file(item.filename, item.blob)
  }
  return zip.generateAsync({ type: 'blob' })
}
