import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { Trash2 } from 'lucide-react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PdfPreview } from '../components/pdf/PdfPreview'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { ResultCard } from '../components/ui/ResultCard'
import { Slider } from '../components/ui/Slider'
import { useTransferredFile } from '../hooks/useTransferredFile'
import {
  applyAnnotations,
  type AnnotationKind,
  type PageAnnotation,
} from '../lib/pdf/annotate'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { stripExtension } from '../utils/format'

export default function AnnotateRedactTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [kind, setKind] = useState<AnnotationKind>('redact')
  const [noteText, setNoteText] = useState('Note')
  const [fontSize, setFontSize] = useState(14)
  const [boxWidth, setBoxWidth] = useState(0.24)
  const [boxHeight, setBoxHeight] = useState(0.05)
  const [rasterizeRedacted, setRasterizeRedacted] = useState(true)
  const [items, setItems] = useState<PageAnnotation[]>([])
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
      setPageNumber(1)
      setItems([])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PDF.')
    }
  }

  useTransferredFile(handleFile)

  const handlePlace = (normX: number, normY: number) => {
    if (kind === 'text' && !noteText.trim()) return
    const next: PageAnnotation = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      pageNumber,
      normX,
      normY,
      normW: boxWidth,
      normH: boxHeight,
      text: kind === 'text' ? noteText.trim() : undefined,
      fontSize,
    }
    setItems((prev) => [...prev, next])
  }

  const handleSave = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      const blob = await applyAnnotations(file, items, rasterizeRedacted)
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply annotations.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    pdfDoc?.destroy()
    setFile(null)
    setPdfDoc(null)
    setItems([])
    setResult(null)
    setError(null)
  }

  const pageItems = items.filter((i) => i.pageNumber === pageNumber)

  return (
    <ToolShell
      title="Annotate & Redact"
      description="Tap a page to place text notes, highlights, or black redaction boxes."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Saving...' : `Save (${items.length})`}
      actionDisabled={processing || items.length === 0}
      onAction={handleSave}
      options={
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-1 rounded-md border border-zinc-200 p-1 dark:border-zinc-700">
            {(
              [
                ['redact', 'Redact'],
                ['highlight', 'Highlight'],
                ['text', 'Text'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setKind(val)}
                className={`min-h-[36px] rounded text-xs font-medium transition-colors ${
                  kind === val
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {kind === 'text' ? (
            <>
              <Input
                label="Text to place"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <Slider
                label="Font size"
                valueLabel={`${fontSize} pt`}
                min={9}
                max={28}
                step={1}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
              />
            </>
          ) : (
            <>
              <Slider
                label="Box width"
                valueLabel={`${Math.round(boxWidth * 100)}%`}
                min={0.05}
                max={0.8}
                step={0.01}
                value={boxWidth}
                onChange={(e) => setBoxWidth(Number(e.target.value))}
              />
              <Slider
                label="Box height"
                valueLabel={`${Math.round(boxHeight * 100)}%`}
                min={0.02}
                max={0.35}
                step={0.01}
                value={boxHeight}
                onChange={(e) => setBoxHeight(Number(e.target.value))}
              />
            </>
          )}

          <label className="flex cursor-pointer items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={rasterizeRedacted}
              onChange={(e) => setRasterizeRedacted(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
            />
            <span>Flatten redacted pages to images (removes underlying text)</span>
          </label>

          {!rasterizeRedacted && items.some((i) => i.kind === 'redact') && (
            <p className="rounded border border-amber-300 bg-amber-50 p-2 text-[11px] text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              Without flattening, black boxes only cover text visually—underlying text can still be copied.
            </p>
          )}

          {pageItems.length > 0 && (
            <div className="space-y-1.5 border-t border-zinc-200 pt-3 dark:border-zinc-800">
              <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                On page {pageNumber} ({pageItems.length})
              </p>
              <div className="max-h-36 space-y-1 overflow-y-auto">
                {pageItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded border border-zinc-200 px-2 py-1 text-xs dark:border-zinc-700"
                  >
                    <span className="truncate capitalize">
                      {item.kind}
                      {item.text ? `: ${item.text}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => prev.filter((x) => x.id !== item.id))
                      }
                      className="text-zinc-400 hover:text-red-600 dark:hover:text-red-400"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {items.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => setItems((prev) => prev.slice(0, -1))}
            >
              Undo last ({items.length})
            </Button>
          )}
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_annotated.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <PdfPreview
          doc={pdfDoc}
          pageNumber={pageNumber}
          onPageChange={setPageNumber}
          onContainerClick={handlePlace}
          overlay={
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {pageItems.map((item) => {
                if (item.kind === 'text') {
                  return (
                    <span
                      key={item.id}
                      style={{
                        left: `${item.normX * 100}%`,
                        top: `${item.normY * 100}%`,
                        fontSize: `${item.fontSize ?? 14}px`,
                      }}
                      className="absolute whitespace-nowrap font-sans font-medium text-zinc-900"
                    >
                      {item.text}
                    </span>
                  )
                }
                return (
                  <div
                    key={item.id}
                    style={{
                      left: `${item.normX * 100}%`,
                      top: `${item.normY * 100}%`,
                      width: `${item.normW * 100}%`,
                      height: `${item.normH * 100}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                      item.kind === 'redact' ? 'bg-black' : 'bg-yellow-300/45'
                    }`}
                  />
                )
              })}
            </div>
          }
        />
      )}
    </ToolShell>
  )
}
