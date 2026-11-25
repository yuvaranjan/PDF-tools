import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PageThumbnail } from '../components/pdf/PageThumbnail'
import { Input } from '../components/ui/Input'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { Slider } from '../components/ui/Slider'
import {
  addPageNumbers,
  type NumberFormat,
  type NumberPosition,
} from '../lib/pdf/pageNumbers'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { stripExtension } from '../utils/format'

const POSITIONS: { id: NumberPosition; label: string }[] = [
  { id: 'top-left', label: 'Top L' },
  { id: 'top-center', label: 'Top C' },
  { id: 'top-right', label: 'Top R' },
  { id: 'bottom-left', label: 'Bot L' },
  { id: 'bottom-center', label: 'Bot C' },
  { id: 'bottom-right', label: 'Bot R' },
]

export default function PageNumbersTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [position, setPosition] = useState<NumberPosition>('bottom-center')
  const [format, setFormat] = useState<NumberFormat>('plain')
  const [startNumber, setStartNumber] = useState(1)
  const [fontSize, setFontSize] = useState(11)
  const [margin, setMargin] = useState(24)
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

  const handleApply = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      const blob = await addPageNumbers(file, {
        position,
        format,
        startNumber,
        fontSize,
        margin,
      })
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add page numbers.')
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
      title="Page Numbers"
      description="Stamp page numbers onto every page."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Applying...' : 'Add page numbers'}
      actionDisabled={processing}
      onAction={handleApply}
      options={
        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Position
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {POSITIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPosition(p.id)}
                  className={`min-h-[38px] rounded border text-xs font-medium transition-colors ${
                    position === p.id
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <Select
            label="Format"
            value={format}
            onChange={(e) => setFormat(e.target.value as NumberFormat)}
          >
            <option value="plain">1, 2, 3</option>
            <option value="of">1 / 10</option>
            <option value="page">Page 1</option>
          </Select>

          <Input
            label="Start from"
            type="number"
            min={1}
            value={startNumber}
            onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value) || 1))}
          />

          <Slider
            label="Font size"
            valueLabel={`${fontSize} pt`}
            min={8}
            max={24}
            step={1}
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
          />

          <Slider
            label="Margin"
            valueLabel={`${margin} pt`}
            min={10}
            max={60}
            step={2}
            value={margin}
            onChange={(e) => setMargin(Number(e.target.value))}
          />
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_numbered.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="mx-auto max-w-sm rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
          <PageThumbnail doc={pdfDoc} pageNumber={1} scale={0.75} />
          <p className="mt-2 text-center font-mono text-xs text-zinc-500 dark:text-zinc-400">
            Page 1 of {pdfDoc.numPages} · {position}
          </p>
        </div>
      )}
    </ToolShell>
  )
}
