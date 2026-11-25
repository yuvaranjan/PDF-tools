import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PageThumbnail } from '../components/pdf/PageThumbnail'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { Slider } from '../components/ui/Slider'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { exportPdfToImages, type ImageExportFormat } from '../lib/pdf/pdfToImages'
import { useTransferredFile } from '../hooks/useTransferredFile'

export default function PdfToImagesTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [format, setFormat] = useState<ImageExportFormat>('png')
  const [scale, setScale] = useState(2)
  const [quality, setQuality] = useState(0.9)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      pdfDoc?.destroy()
    }
  }, [pdfDoc])

  const handleFile = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError(null)
    setResult(null)
    try {
      const doc = await loadPdfDocument(picked)
      pdfDoc?.destroy()
      setFile(picked)
      setPdfDoc(doc)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PDF.')
    }
  }

  useTransferredFile(handleFile)

  const handleExport = async () => {
    if (!file || !pdfDoc) return
    setError(null)
    setProcessing(true)
    setProgress({ current: 0, total: pdfDoc.numPages })
    try {
      const res = await exportPdfToImages(
        pdfDoc,
        file.name,
        { format, scale, quality },
        (current, total) => setProgress({ current, total }),
      )
      setResult({ blob: res.blob, filename: res.outputName })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export images.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    pdfDoc?.destroy()
    setFile(null)
    setPdfDoc(null)
    setResult(null)
    setError(null)
  }

  return (
    <ToolShell
      title="PDF to Images"
      description="Export every page as PNG or JPG."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={
        processing
          ? 'Exporting...'
          : pdfDoc && pdfDoc.numPages > 1
            ? 'Export ZIP'
            : 'Export image'
      }
      actionDisabled={processing}
      onAction={handleExport}
      options={
        <div className="space-y-4">
          <Select
            label="Format"
            value={format}
            onChange={(e) => setFormat(e.target.value as ImageExportFormat)}
          >
            <option value="png">PNG (lossless)</option>
            <option value="jpeg">JPG (smaller)</option>
          </Select>

          <Select
            label="Resolution"
            value={String(scale)}
            onChange={(e) => setScale(Number(e.target.value))}
          >
            <option value="1">Standard (72 DPI)</option>
            <option value="2">High (144 DPI)</option>
            <option value="3">Very high (216 DPI)</option>
          </Select>

          {format === 'jpeg' && (
            <Slider
              label="JPG quality"
              valueLabel={`${Math.round(quality * 100)}%`}
              min={0.5}
              max={1}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
            />
          )}

          {processing && (
            <ProgressBar
              value={progress.current}
              max={progress.total}
              label={`Rendering page ${progress.current} of ${progress.total}`}
            />
          )}
        </div>
      }
    >
      {result ? (
        <ResultCard
          blob={result.blob}
          defaultFilename={result.filename}
          onReset={reset}
        />
      ) : !file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: pdfDoc.numPages }, (_, i) => i + 1).map((pageNum) => (
            <div
              key={pageNum}
              className="rounded-lg border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <PageThumbnail doc={pdfDoc} pageNumber={pageNum} />
              <div className="mt-1.5 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                Page {pageNum}
              </div>
            </div>
          ))}
        </div>
      )}
    </ToolShell>
  )
}
