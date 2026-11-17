import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PageThumbnail } from '../components/pdf/PageThumbnail'
import { useTransferredFile } from '../hooks/useTransferredFile'
import {
  comparePageText,
  comparePageVisual,
  type PageVisualDiff,
  type TextDiffLine,
} from '../lib/pdf/compare'
import { loadPdfDocument } from '../lib/pdf/pdfjs'

type CompareView = 'side' | 'visual' | 'text'

export default function CompareTool() {
  const [fileA, setFileA] = useState<File | null>(null)
  const [fileB, setFileB] = useState<File | null>(null)
  const [docA, setDocA] = useState<PDFDocumentProxy | null>(null)
  const [docB, setDocB] = useState<PDFDocumentProxy | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [view, setView] = useState<CompareView>('visual')
  const [visualDiff, setVisualDiff] = useState<PageVisualDiff | null>(null)
  const [textDiff, setTextDiff] = useState<TextDiffLine[]>([])
  const [loadingDiff, setLoadingDiff] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      docA?.destroy()
      docB?.destroy()
    }
  }, [docA, docB])

  const loadFile = async (which: 'a' | 'b', files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError(null)
    try {
      const doc = await loadPdfDocument(picked)
      if (which === 'a') {
        docA?.destroy()
        setFileA(picked)
        setDocA(doc)
      } else {
        docB?.destroy()
        setFileB(picked)
        setDocB(doc)
      }
      setPageNumber(1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PDF.')
    }
  }

  useTransferredFile((files) => {
    if (files[0]) loadFile('a', files)
  })

  useEffect(() => {
    if (!docA || !docB) return
    let cancelled = false
    setLoadingDiff(true)

    const run = async () => {
      try {
        if (view === 'visual') {
          const res = await comparePageVisual(docA, docB, pageNumber)
          if (!cancelled) setVisualDiff(res)
        } else if (view === 'text') {
          const lines = await comparePageText(docA, docB, pageNumber)
          if (!cancelled) setTextDiff(lines)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Comparison failed.')
        }
      } finally {
        if (!cancelled) setLoadingDiff(false)
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [docA, docB, pageNumber, view])

  const reset = () => {
    docA?.destroy()
    docB?.destroy()
    setFileA(null)
    setFileB(null)
    setDocA(null)
    setDocB(null)
    setVisualDiff(null)
    setTextDiff([])
    setError(null)
  }

  const maxPages = Math.max(docA?.numPages ?? 1, docB?.numPages ?? 1)

  return (
    <ToolShell
      title="Compare PDFs"
      description="Compare two PDF versions visually or by extracted text."
      hasFile={Boolean(fileA || fileB)}
      error={error}
      onReset={reset}
      options={
        docA && docB ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-1 rounded-md border border-zinc-200 p-1 dark:border-zinc-700">
              {(
                [
                  ['visual', 'Diff'],
                  ['side', 'Side'],
                  ['text', 'Text'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setView(val)}
                  className={`min-h-[36px] rounded text-xs font-medium transition-colors ${
                    view === val
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {view === 'visual' && visualDiff && (
              <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                Changed pixels: {visualDiff.changedPercent}%
              </p>
            )}

            <div className="space-y-1 text-xs text-zinc-500 dark:text-zinc-400">
              <p className="truncate">A: {fileA?.name} ({docA.numPages}p)</p>
              <p className="truncate">B: {fileB?.name} ({docB.numPages}p)</p>
            </div>
          </div>
        ) : undefined
      }
    >
      {!docA || !docB ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Original (A)
            </p>
            {fileA ? (
              <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900">
                {fileA.name}
              </div>
            ) : (
              <FileDropzone label="Select PDF A" onFiles={(f) => loadFile('a', f)} />
            )}
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Modified (B)
            </p>
            {fileB ? (
              <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900">
                {fileB.name}
              </div>
            ) : (
              <FileDropzone label="Select PDF B" onFiles={(f) => loadFile('b', f)} />
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-md border border-zinc-200 bg-white px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              disabled={pageNumber <= 1}
              className="inline-flex h-9 w-9 items-center justify-center rounded text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-300 dark:hover:bg-zinc-800"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
              Page {pageNumber} of {maxPages}
              {loadingDiff ? ' ...' : ''}
            </span>
            <button
              type="button"
              onClick={() => setPageNumber((p) => Math.min(maxPages, p + 1))}
              disabled={pageNumber >= maxPages}
              className="inline-flex h-9 w-9 items-center justify-center rounded text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-300 dark:hover:bg-zinc-800"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {view === 'visual' && visualDiff?.diffDataUrl && (
            <div className="flex justify-center rounded-lg border border-zinc-200 bg-zinc-100 p-3 dark:border-zinc-800 dark:bg-zinc-950">
              <img
                src={visualDiff.diffDataUrl}
                alt={`Page ${pageNumber} diff`}
                className="max-w-full rounded bg-white shadow-sm"
              />
            </div>
          )}

          {view === 'side' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="mb-2 truncate text-xs font-medium text-zinc-500">
                  A: {fileA?.name}
                </p>
                {pageNumber <= docA.numPages ? (
                  <PageThumbnail doc={docA} pageNumber={pageNumber} scale={0.9} />
                ) : (
                  <div className="flex aspect-[3/4] items-center justify-center text-xs text-zinc-400">
                    No page {pageNumber}
                  </div>
                )}
              </div>
              <div className="rounded-lg border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="mb-2 truncate text-xs font-medium text-zinc-500">
                  B: {fileB?.name}
                </p>
                {pageNumber <= docB.numPages ? (
                  <PageThumbnail doc={docB} pageNumber={pageNumber} scale={0.9} />
                ) : (
                  <div className="flex aspect-[3/4] items-center justify-center text-xs text-zinc-400">
                    No page {pageNumber}
                  </div>
                )}
              </div>
            </div>
          )}

          {view === 'text' && (
            <div className="max-h-[60vh] space-y-1 overflow-y-auto rounded-lg border border-zinc-200 bg-white p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900">
              {textDiff.length === 0 ? (
                <p className="text-zinc-500">No selectable text on this page.</p>
              ) : (
                textDiff.map((line, i) => (
                  <div
                    key={i}
                    className={`rounded px-2 py-0.5 ${
                      line.type === 'added'
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : line.type === 'removed'
                          ? 'bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300'
                          : 'text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {line.type === 'added' ? '+ ' : line.type === 'removed' ? '- ' : '  '}
                    {line.text}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </ToolShell>
  )
}
