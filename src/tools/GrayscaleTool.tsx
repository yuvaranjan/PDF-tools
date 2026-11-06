import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PageThumbnail } from '../components/pdf/PageThumbnail'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { Slider } from '../components/ui/Slider'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { convertPdfGrayscale, type GrayscaleMode } from '../lib/pdf/grayscale'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { stripExtension } from '../utils/format'

export default function GrayscaleTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [mode, setMode] = useState<GrayscaleMode>('grayscale')
  const [threshold, setThreshold] = useState(175)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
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

  const handleConvert = async () => {
    if (!file || !pdfDoc) return
    setError(null)
    setProcessing(true)
    setProgress({ current: 0, total: pdfDoc.numPages })
    try {
      const blob = await convertPdfGrayscale(
        file,
        mode,
        threshold,
        (current, total) => setProgress({ current, total }),
      )
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert PDF.')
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
      title="Grayscale / B&W"
      description="Convert color PDFs to grayscale or high-contrast black and white."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Converting...' : 'Convert PDF'}
      actionDisabled={processing}
      onAction={handleConvert}
      options={
        <div className="space-y-4">
          <Select
            label="Output mode"
            value={mode}
            onChange={(e) => setMode(e.target.value as GrayscaleMode)}
          >
            <option value="grayscale">Grayscale</option>
            <option value="bw">Black & White (high contrast)</option>
          </Select>

          {mode === 'bw' && (
            <Slider
              label="Threshold"
              valueLabel={String(threshold)}
              min={90}
              max={230}
              step={5}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
            />
          )}

          {processing && (
            <ProgressBar
              value={progress.current}
              max={progress.total}
              label={`Converting page ${progress.current} of ${progress.total}`}
            />
          )}
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_${mode}.pdf`}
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
