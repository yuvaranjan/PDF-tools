import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { Button } from '../components/ui/Button'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ResultCard } from '../components/ui/ResultCard'
import { mergePdfs } from '../lib/pdf/merge'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { formatBytes } from '../utils/format'

interface FileItem {
  id: string
  file: File
}

export default function MergeTool() {
  const [items, setItems] = useState<FileItem[]>([])
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)
  const addInputRef = useRef<HTMLInputElement>(null)

  const addFiles = (files: File[]) => {
    setError(null)
    setResult(null)
    const next = files.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
      file,
    }))
    setItems((prev) => [...prev, ...next])
  }

  useTransferredFile(addFiles)

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= items.length) return
    setItems((prev) => {
      const copy = [...prev]
      ;[copy[index], copy[target]] = [copy[target], copy[index]]
      return copy
    })
  }

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }

  const handleMerge = async () => {
    if (items.length < 2) {
      setError('Add at least 2 PDF files to merge.')
      return
    }
    setError(null)
    setProcessing(true)
    setProgress({ current: 0, total: items.length })
    try {
      const blob = await mergePdfs(
        items.map((i) => i.file),
        (current, total) => setProgress({ current, total }),
      )
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge PDFs.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    setItems([])
    setResult(null)
    setError(null)
  }

  const totalSize = items.reduce((sum, i) => sum + i.file.size, 0)

  return (
    <ToolShell
      title="Merge PDF"
      description="Combine multiple PDF files into one document."
      hasFile={items.length > 0 && !result}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Merging...' : `Merge ${items.length} files`}
      actionDisabled={processing || items.length < 2}
      onAction={handleMerge}
      options={
        <div className="space-y-3">
          <div className="text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
              {items.length}
            </span>{' '}
            {items.length === 1 ? 'file' : 'files'} ·{' '}
            <span className="font-mono">{formatBytes(totalSize)}</span>
          </div>
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => addInputRef.current?.click()}
          >
            <Plus className="h-4 w-4" />
            <span>Add more files</span>
          </Button>
          <input
            ref={addInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) addFiles(Array.from(e.target.files))
              e.target.value = ''
            }}
          />
          {processing && (
            <ProgressBar
              value={progress.current}
              max={progress.total}
              label={`Merging file ${progress.current} of ${progress.total}`}
            />
          )}
        </div>
      }
    >
      {result ? (
        <ResultCard
          blob={result}
          defaultFilename="merged.pdf"
          originalSize={totalSize}
          onReset={reset}
        />
      ) : items.length === 0 ? (
        <FileDropzone
          multiple
          label="Select PDF files to merge"
          hint="Select 2 or more PDF files"
          onFiles={addFiles}
        />
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.file.name}</p>
                <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {formatBytes(item.file.size)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveItem(idx, -1)}
                  disabled={idx === 0}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  aria-label="Move up"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(idx, 1)}
                  disabled={idx === items.length - 1}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  aria-label="Move down"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-zinc-200 text-zinc-600 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  aria-label="Remove file"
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
