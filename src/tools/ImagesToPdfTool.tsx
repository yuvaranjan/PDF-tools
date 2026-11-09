import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { Button } from '../components/ui/Button'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { Slider } from '../components/ui/Slider'
import {
  imagesToPdf,
  type OrientationOption,
  type PageSizeOption,
} from '../lib/pdf/imagesToPdf'
import { formatBytes } from '../utils/format'

interface ImageItem {
  id: string
  file: File
  previewUrl: string
}

export default function ImagesToPdfTool() {
  const [items, setItems] = useState<ImageItem[]>([])
  const [pageSize, setPageSize] = useState<PageSizeOption>('a4')
  const [orientation, setOrientation] = useState<OrientationOption>('portrait')
  const [marginPt, setMarginPt] = useState(24)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)
  const addInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) =>
        f.type.startsWith('image/'),
      )
      if (files.length > 0) addFiles(files)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  useEffect(() => {
    return () => {
      items.forEach((item) => URL.revokeObjectURL(item.previewUrl))
    }
  }, [items])

  const addFiles = (files: File[]) => {
    const imageFiles = files.filter((f) => f.type.startsWith('image/'))
    if (imageFiles.length === 0) return
    setError(null)
    setResult(null)
    const next = imageFiles.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }))
    setItems((prev) => [...prev, ...next])
  }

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
    setItems((prev) => {
      const target = prev.find((i) => i.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((i) => i.id !== id)
    })
  }

  const handleConvert = async () => {
    if (items.length === 0) return
    setError(null)
    setProcessing(true)
    setProgress({ current: 0, total: items.length })
    try {
      const blob = await imagesToPdf(
        items.map((i) => i.file),
        { pageSize, orientation, marginPt },
        (current, total) => setProgress({ current, total }),
      )
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert images.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    items.forEach((item) => URL.revokeObjectURL(item.previewUrl))
    setItems([])
    setResult(null)
    setError(null)
  }

  const totalSize = items.reduce((sum, i) => sum + i.file.size, 0)

  return (
    <ToolShell
      title="Images to PDF"
      description="Combine JPG, PNG, or WebP images into a PDF. Paste with Ctrl+V."
      hasFile={items.length > 0 && !result}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Creating PDF...' : 'Create PDF'}
      actionDisabled={processing || items.length === 0}
      onAction={handleConvert}
      options={
        <div className="space-y-4">
          <Select
            label="Page size"
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value as PageSizeOption)}
          >
            <option value="a4">A4</option>
            <option value="letter">Letter</option>
            <option value="fit">Fit to image</option>
          </Select>

          {pageSize !== 'fit' && (
            <Select
              label="Orientation"
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as OrientationOption)}
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </Select>
          )}

          <Slider
            label="Margin"
            valueLabel={`${marginPt} pt`}
            min={0}
            max={72}
            step={6}
            value={marginPt}
            onChange={(e) => setMarginPt(Number(e.target.value))}
          />

          <Button
            variant="secondary"
            className="w-full"
            onClick={() => addInputRef.current?.click()}
          >
            <Plus className="h-4 w-4" />
            <span>Add images</span>
          </Button>
          <input
            ref={addInputRef}
            type="file"
            accept="image/*"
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
              label={`Embedding image ${progress.current} of ${progress.total}`}
            />
          )}
        </div>
      }
    >
      {result ? (
        <ResultCard
          blob={result}
          defaultFilename="images.pdf"
          originalSize={totalSize}
          onReset={reset}
        />
      ) : items.length === 0 ? (
        <FileDropzone
          accept="image/*"
          multiple
          label="Select images"
          hint="Drag and drop, tap to browse, or paste (Ctrl+V)"
          onFiles={addFiles}
        />
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-12 w-12 shrink-0 rounded border border-zinc-200 object-cover dark:border-zinc-700"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.file.name}</p>
                  <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    {formatBytes(item.file.size)}
                  </p>
                </div>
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
                  aria-label="Remove image"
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
