import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PageThumbnail } from '../components/pdf/PageThumbnail'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { Slider } from '../components/ui/Slider'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import {
  resizePdfPages,
  type ResizeOrientation,
  type StandardPageSize,
} from '../lib/pdf/resize'
import { stripExtension } from '../utils/format'

export default function ResizeTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [size, setSize] = useState<StandardPageSize>('a4')
  const [orientation, setOrientation] = useState<ResizeOrientation>('auto')
  const [marginPt, setMarginPt] = useState(0)
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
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

  const handleResize = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      const blob = await resizePdfPages(file, { size, orientation, marginPt })
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resize pages.')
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
      title="Resize Pages"
      description="Standardize mixed page sizes to uniform A4, Letter, or Legal."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Resizing...' : 'Resize PDF'}
      actionDisabled={processing}
      onAction={handleResize}
      options={
        <div className="space-y-4">
          <Select
            label="Target size"
            value={size}
            onChange={(e) => setSize(e.target.value as StandardPageSize)}
          >
            <option value="a4">A4 (210 × 297 mm)</option>
            <option value="letter">US Letter (8.5 × 11 in)</option>
            <option value="legal">US Legal (8.5 × 14 in)</option>
          </Select>

          <Select
            label="Orientation"
            value={orientation}
            onChange={(e) => setOrientation(e.target.value as ResizeOrientation)}
          >
            <option value="auto">Match each page</option>
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </Select>

          <Slider
            label="Margin"
            valueLabel={`${marginPt} pt`}
            min={0}
            max={72}
            step={6}
            value={marginPt}
            onChange={(e) => setMarginPt(Number(e.target.value))}
          />
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_${size}.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="mx-auto max-w-sm rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
          <PageThumbnail doc={pdfDoc} pageNumber={1} scale={0.75} />
          <p className="mt-2 text-center font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {pdfDoc.numPages} {pdfDoc.numPages === 1 ? 'page' : 'pages'}
          </p>
        </div>
      )}
    </ToolShell>
  )
}
