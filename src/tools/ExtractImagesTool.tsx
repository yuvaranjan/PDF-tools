import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { ProgressBar } from '../components/ui/ProgressBar'
import { useTransferredFile } from '../hooks/useTransferredFile'
import {
  bundleImagesZip,
  extractEmbeddedImages,
  type ExtractedImageItem,
} from '../lib/pdf/extractImages'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { downloadBlob, formatBytes, stripExtension } from '../utils/format'

export default function ExtractImagesTool() {
  const [file, setFile] = useState<File | null>(null)
  const [items, setItems] = useState<ExtractedImageItem[]>([])
  const [scanning, setScanning] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      items.forEach((item) => URL.revokeObjectURL(item.previewUrl))
    }
  }, [items])

  const handleFile = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError(null)
    items.forEach((item) => URL.revokeObjectURL(item.previewUrl))
    setItems([])
    setScanning(true)
    try {
      const doc = await loadPdfDocument(picked)
      try {
        setFile(picked)
        setProgress({ current: 0, total: doc.numPages })
        const extracted = await extractEmbeddedImages(doc, picked.name, (c, t) =>
          setProgress({ current: c, total: t }),
        )
        setItems(extracted)
      } finally {
        doc.destroy()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract images.')
    } finally {
      setScanning(false)
    }
  }

  useTransferredFile(handleFile)

  const handleDownloadAll = async () => {
    if (!file || items.length === 0) return
    const zip = await bundleImagesZip(items)
    downloadBlob(zip, `${stripExtension(file.name)}_images.zip`)
  }

  const reset = () => {
    items.forEach((item) => URL.revokeObjectURL(item.previewUrl))
    setFile(null)
    setItems([])
    setError(null)
  }

  return (
    <ToolShell
      title="Extract Images"
      description="Pull embedded images out of a PDF without re-rendering pages."
      hasFile={Boolean(file)}
      error={error}
      onReset={reset}
      actionLabel={items.length > 0 ? `Download ZIP (${items.length})` : undefined}
      actionDisabled={scanning || items.length === 0}
      onAction={handleDownloadAll}
      options={
        <div className="space-y-3">
          <div className="text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
              {items.length}
            </span>{' '}
            {items.length === 1 ? 'image' : 'images'} found
          </div>
          {scanning && (
            <ProgressBar
              value={progress.current}
              max={progress.total}
              label={`Scanning page ${progress.current} of ${progress.total}`}
            />
          )}
        </div>
      }
    >
      {!file ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : scanning ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <ProgressBar
            value={progress.current}
            max={progress.total}
            label={`Scanning page ${progress.current} of ${progress.total}`}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          No embedded images found in this PDF.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col rounded-lg border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded bg-zinc-100 dark:bg-zinc-800">
                <img
                  src={item.previewUrl}
                  alt={item.filename}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="mt-2 flex items-center justify-between gap-1 text-xs">
                <span className="truncate font-mono text-zinc-500 dark:text-zinc-400">
                  {item.width}×{item.height} · {formatBytes(item.blob.size)}
                </span>
                <button
                  type="button"
                  onClick={() => downloadBlob(item.blob, item.filename)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  aria-label="Download image"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </ToolShell>
  )
}
