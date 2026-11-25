import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PageThumbnail } from '../components/pdf/PageThumbnail'
import { Input } from '../components/ui/Input'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ResultCard } from '../components/ui/ResultCard'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { extractPages, parsePageRanges, splitEveryN } from '../lib/pdf/split'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { stripExtension } from '../utils/format'

type SplitMode = 'select' | 'range' | 'every'

export default function SplitTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [mode, setMode] = useState<SplitMode>('select')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [rangeText, setRangeText] = useState('')
  const [chunkSize, setChunkSize] = useState(1)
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
      setSelected(new Set())
      setRangeText(`1-${doc.numPages}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PDF.')
    }
  }

  useTransferredFile(handleFile)

  const togglePage = (pageNum: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(pageNum)) next.delete(pageNum)
      else next.add(pageNum)
      return next
    })
  }

  const handleRun = async () => {
    if (!file || !pdfDoc) return
    setError(null)
    setProcessing(true)
    const base = stripExtension(file.name)
    try {
      if (mode === 'every') {
        setProgress({ current: 0, total: Math.ceil(pdfDoc.numPages / chunkSize) })
        const blob = await splitEveryN(file, chunkSize, (current, total) =>
          setProgress({ current, total }),
        )
        setResult({ blob, filename: `${base}_split.zip` })
      } else {
        const pages =
          mode === 'range'
            ? parsePageRanges(rangeText, pdfDoc.numPages)
            : Array.from(selected).sort((a, b) => a - b)
        const blob = await extractPages(file, pages)
        setResult({ blob, filename: `${base}_extracted.pdf` })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to split PDF.')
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

  const actionDisabled =
    processing ||
    (mode === 'select' && selected.size === 0) ||
    (mode === 'range' && !rangeText.trim()) ||
    (mode === 'every' && chunkSize < 1)

  return (
    <ToolShell
      title="Split & Extract"
      description="Extract specific pages or split into multiple PDFs."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={
        processing
          ? 'Processing...'
          : mode === 'every'
            ? 'Split to ZIP'
            : 'Extract pages'
      }
      actionDisabled={actionDisabled}
      onAction={handleRun}
      options={
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-1 rounded-md border border-zinc-200 p-1 dark:border-zinc-700">
            {(
              [
                ['select', 'Pick'],
                ['range', 'Range'],
                ['every', 'Every N'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setMode(val)}
                className={`min-h-[36px] rounded text-xs font-medium transition-colors ${
                  mode === val
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'select' && (
            <div className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <p>
                Tap pages to select ({selected.size} of {pdfDoc?.numPages ?? 0}).
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!pdfDoc) return
                    setSelected(
                      new Set(Array.from({ length: pdfDoc.numPages }, (_, i) => i + 1)),
                    )
                  }}
                  className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(new Set())}
                  className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {mode === 'range' && (
            <Input
              label="Page ranges"
              placeholder="e.g. 1-3, 5, 8-10"
              value={rangeText}
              onChange={(e) => setRangeText(e.target.value)}
              hint={
                pdfDoc
                  ? `${parsePageRanges(rangeText, pdfDoc.numPages).length} of ${pdfDoc.numPages} pages matched`
                  : undefined
              }
            />
          )}

          {mode === 'every' && (
            <Input
              label="Pages per file"
              type="number"
              min={1}
              max={pdfDoc?.numPages ?? 999}
              value={chunkSize}
              onChange={(e) => setChunkSize(Math.max(1, Number(e.target.value) || 1))}
            />
          )}

          {processing && mode === 'every' && (
            <ProgressBar
              value={progress.current}
              max={progress.total}
              label={`Splitting part ${progress.current} of ${progress.total}`}
            />
          )}
        </div>
      }
    >
      {result ? (
        <ResultCard
          blob={result.blob}
          defaultFilename={result.filename}
          originalSize={file?.size}
          onReset={reset}
        />
      ) : !file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: pdfDoc.numPages }, (_, i) => i + 1).map((pageNum) => {
            const isSelected = selected.has(pageNum)
            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => {
                  if (mode !== 'select') setMode('select')
                  togglePage(pageNum)
                }}
                className={`group rounded-lg border p-2 text-left transition-colors ${
                  isSelected && mode === 'select'
                    ? 'border-zinc-900 bg-zinc-100 dark:border-zinc-100 dark:bg-zinc-800'
                    : 'border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600'
                }`}
              >
                <PageThumbnail doc={pdfDoc} pageNumber={pageNum} />
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="font-mono text-zinc-600 dark:text-zinc-400">
                    Page {pageNum}
                  </span>
                  {mode === 'select' && isSelected && (
                    <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">
                      Selected
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </ToolShell>
  )
}
