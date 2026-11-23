import JSZip from 'jszip'
import { stripExtension } from '../../utils/format'
import { compressPdf, type CompressPreset } from './compress'
import { convertPdfGrayscale } from './grayscale'
import { writePdfMetadata } from './metadata'
import { addPageNumbers } from './pageNumbers'
import { applyWatermark } from './watermark'

export type BatchOperation =
  | 'compress'
  | 'grayscale'
  | 'page-numbers'
  | 'watermark'
  | 'strip-metadata'

export interface BatchConfig {
  operation: BatchOperation
  compressPreset: CompressPreset
  watermarkText: string
}

export interface BatchResult {
  blob: Blob
  processedCount: number
  skipped: { name: string; reason: string }[]
}

export async function runBatchProcess(
  files: File[],
  config: BatchConfig,
  onProgress?: (current: number, total: number) => void,
): Promise<BatchResult> {
  if (files.length === 0) throw new Error('Select at least one PDF file.')
  const zip = new JSZip()
  const skipped: { name: string; reason: string }[] = []
  let processedCount = 0

  for (let i = 0; i < files.length; i++) {
    onProgress?.(i + 1, files.length)
    const file = files[i]

    try {
      let outBlob: Blob

      switch (config.operation) {
        case 'compress':
          outBlob = await compressPdf(file, config.compressPreset)
          break
        case 'grayscale':
          outBlob = await convertPdfGrayscale(file, 'grayscale')
          break
        case 'page-numbers':
          outBlob = await addPageNumbers(file, {
            position: 'bottom-center',
            format: 'plain',
            startNumber: 1,
            fontSize: 11,
            margin: 24,
          })
          break
        case 'watermark':
          outBlob = await applyWatermark(file, {
            kind: 'text',
            text: config.watermarkText || 'CONFIDENTIAL',
            imageFile: null,
            opacity: 0.25,
            rotation: -35,
            fontSize: 42,
            imageScale: 0.35,
            layout: 'center',
            pageRange: '',
          })
          break
        case 'strip-metadata':
          outBlob = await writePdfMetadata(file, {
            title: '',
            author: '',
            subject: '',
            keywords: '',
            creator: '',
            producer: '',
          })
          break
      }

      const base = stripExtension(file.name)
      zip.file(`${base}_${config.operation}.pdf`, outBlob)
      processedCount++
    } catch (err) {
      skipped.push({
        name: file.name,
        reason: err instanceof Error ? err.message : 'Failed to process',
      })
    }
  }

  if (processedCount === 0) {
    throw new Error(skipped[0]?.reason || 'All files failed to process.')
  }

  const blob = await zip.generateAsync({ type: 'blob' })
  return { blob, processedCount, skipped }
}
