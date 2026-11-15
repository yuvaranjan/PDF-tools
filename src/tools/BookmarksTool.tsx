import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { Button } from '../components/ui/Button'
import { ResultCard } from '../components/ui/ResultCard'
import { useTransferredFile } from '../hooks/useTransferredFile'
import {
  readPdfBookmarks,
  writePdfBookmarks,
  type BookmarkEntry,
} from '../lib/pdf/bookmarks'
import { stripExtension } from '../utils/format'

export default function BookmarksTool() {
  const [file, setFile] = useState<File | null>(null)
  const [numPages, setNumPages] = useState(1)
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>([])
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError(null)
    setResult(null)
    try {
      const res = await readPdfBookmarks(picked)
      setFile(picked)
      setNumPages(res.numPages)
      setBookmarks(res.bookmarks)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read bookmarks.')
    }
  }

  useTransferredFile(handleFile)

  const addEntry = () => {
    setBookmarks((prev) => [
      ...prev,
      {
        id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: `Section ${prev.length + 1}`,
        pageNumber: 1,
      },
    ])
  }

  const updateEntry = (id: string, patch: Partial<BookmarkEntry>) => {
    setBookmarks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    )
  }

  const removeEntry = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id))
  }

  const moveEntry = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= bookmarks.length) return
    setBookmarks((prev) => {
      const copy = [...prev]
      ;[copy[index], copy[target]] = [copy[target], copy[index]]
      return copy
    })
  }

  const handleSave = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      setResult(await writePdfBookmarks(file, bookmarks))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save bookmarks.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    setFile(null)
    setBookmarks([])
    setResult(null)
    setError(null)
  }

  return (
    <ToolShell
      title="Bookmarks"
      description="View, add, or edit the PDF table of contents outline."
      hasFile={Boolean(file && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Saving...' : 'Save bookmarks'}
      actionDisabled={processing}
      onAction={handleSave}
      options={
        <div className="space-y-3">
          <div className="text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
              {bookmarks.length}
            </span>{' '}
            {bookmarks.length === 1 ? 'bookmark' : 'bookmarks'} ·{' '}
            <span className="font-mono">{numPages}</span> pages
          </div>
          <Button variant="secondary" className="w-full" onClick={addEntry}>
            <Plus className="h-4 w-4" />
            <span>Add bookmark</span>
          </Button>
          {bookmarks.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => setBookmarks([])}
            >
              Clear all bookmarks
            </Button>
          )}
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_bookmarks.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : bookmarks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          No bookmarks yet. Click "Add bookmark" to create one.
        </div>
      ) : (
        <div className="space-y-2">
          {bookmarks.map((bm, idx) => (
            <div
              key={bm.id}
              className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <input
                type="text"
                value={bm.title}
                onChange={(e) => updateEntry(bm.id, { title: e.target.value })}
                placeholder="Bookmark title"
                className="min-h-[40px] min-w-[160px] flex-1 rounded border border-zinc-300 bg-white px-2.5 text-sm focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Page</span>
                <input
                  type="number"
                  min={1}
                  max={numPages}
                  value={bm.pageNumber}
                  onChange={(e) => {
                    const raw = Number(e.target.value) || 1
                    const clamped = Math.max(1, Math.min(numPages, raw))
                    updateEntry(bm.id, { pageNumber: clamped })
                  }}
                  className="min-h-[40px] w-16 rounded border border-zinc-300 bg-white px-2 font-mono text-sm focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={() => moveEntry(idx, -1)}
                  disabled={idx === 0}
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded border border-zinc-200 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  aria-label="Move bookmark up"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveEntry(idx, 1)}
                  disabled={idx === bookmarks.length - 1}
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded border border-zinc-200 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  aria-label="Move bookmark down"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => removeEntry(bm.id)}
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded border border-zinc-200 text-zinc-500 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  aria-label="Remove bookmark"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </ToolShell>
  )
}
