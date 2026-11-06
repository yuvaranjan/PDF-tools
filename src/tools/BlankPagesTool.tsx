import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PageThumbnail } from '../components/pdf/PageThumbnail'
import { Button } from '../components/ui/Button'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ResultCard } from '../components/ui/ResultCard'
import { Slider } from '../components/ui/Slider'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { detectBlankPages, removePagesFromPdf } from '../lib/pdf/blankPages'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { stripExtension } from '../utils/format'

export default function BlankPagesTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [sensitivity, setSensitivity] = useState(0.4) // % non-white threshold
  const [flagged, setFlagged] = useState<Set<number>>(new Set())
  const [scanning, setScanning] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      pdfDoc?.destroy()
    }
  }, [pdfDoc])

  const scan = async (doc: PDFDocumentProxy, pct: number) => {
    setScanning(true)
    setProgress({ current: 0, total: doc.numPages })
    try {
      const blanks = await detectBlankPages(doc, pct / 100, (c, t) =>
        setProgress({ current: c, total: t }),
      )
      setFlagged(new Set(blanks))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to scan pages.')
    } finally {
      setScanning(false)
    }
  }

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
      await scan(doc, sensitivity)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PDF.')
    }
  }

  useTransferredFile(handleFile)

  const toggleFlag = (pageNum: number) => {
    setFlagged((prev) => {
      const next = new Set(prev)
      if (next.has(pageNum)) next.delete(pageNum)
      else next.add(pageNum)
      return next
    })
  }

  const handleRemove = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      const blob = await removePagesFromPdf(file, flagged)
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove pages.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    pdfDoc?.destroy()
    setFile(null)
    setPdfDoc(null)
    setFlagged(new Set())
    setResult(null)
    setError(null)
  }

  return (
    <ToolShell
      title="Blank Page Remover"
      description="Detect empty or near-white scanned pages and remove them."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={
        processing
          ? 'Removing...'
          : `Remove ${flagged.size} ${flagged.size === 1 ? 'page' : 'pages'}`
      }
      actionDisabled={processing || scanning || flagged.size === 0}
      onAction={handleRemove}
      options={
        <div className="space-y-4">
          <Slider
            label="Blank tolerance"
            valueLabel={`${sensitivity.toFixed(1)}%`}
            min={0.1}
            max={3}
            step={0.1}
            value={sensitivity}
            onChange={(e) => setSensitivity(Number(e.target.value))}
          />
          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            disabled={scanning || !pdfDoc}
            onClick={() => pdfDoc && scan(pdfDoc, sensitivity)}
          >
            Re-scan pages
          </Button>
          {!scanning && pdfDoc && (
            <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
              <span>
                <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
                  {flagged.size}
                </span>{' '}
                of {pdfDoc.numPages} flagged
              </span>
              {flagged.size > 0 && (
                <button
                  type="button"
                  onClick={() => setFlagged(new Set())}
                  className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  Clear
                </button>
              )}
            </div>
          )}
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
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_cleaned.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: pdfDoc.numPages }, (_, i) => i + 1).map((pageNum) => {
            const isFlagged = flagged.has(pageNum)
            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => toggleFlag(pageNum)}
                className={`rounded-lg border p-2 text-left transition-colors ${
                  isFlagged
                    ? 'border-red-500 bg-red-50/70 dark:border-red-500/80 dark:bg-red-950/30'
                    : 'border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600'
                }`}
              >
                <PageThumbnail doc={pdfDoc} pageNumber={pageNum} />
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="font-mono text-zinc-600 dark:text-zinc-400">
                    Page {pageNum}
                  </span>
                  {isFlagged && (
                    <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      Remove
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
