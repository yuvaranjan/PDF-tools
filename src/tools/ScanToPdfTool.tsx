import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Camera, ImagePlus, RotateCw, Trash2 } from 'lucide-react'
import { ToolShell } from '../components/layout/ToolShell'
import { Button } from '../components/ui/Button'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { buildScanPdf, type ScanFilter } from '../lib/pdf/scanEnhance'

interface ScanPage {
  id: string
  file: File
  previewUrl: string
  filter: ScanFilter
  rotation: number
}

export default function ScanToPdfTool() {
  const [pages, setPages] = useState<ScanPage[]>([])
  const [globalFilter, setGlobalFilter] = useState<ScanFilter>('contrast')
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    return () => {
      pages.forEach((p) => URL.revokeObjectURL(p.previewUrl))
    }
  }, [pages])

  const addFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'))
    if (imageFiles.length === 0) return
    setError(null)
    setResult(null)
    const next: ScanPage[] = imageFiles.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      filter: globalFilter,
      rotation: 0,
    }))
    setPages((prev) => [...prev, ...next])
  }

  const movePage = (idx: number, delta: -1 | 1) => {
    const target = idx + delta
    if (target < 0 || target >= pages.length) return
    setPages((prev) => {
      const copy = [...prev]
      ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
      return copy
    })
  }

  const rotatePage = (id: string) => {
    setPages((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, rotation: (p.rotation + 90) % 360 } : p,
      ),
    )
  }

  const removePage = (id: string) => {
    setPages((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((p) => p.id !== id)
    })
  }

  const applyFilterToAll = (filter: ScanFilter) => {
    setGlobalFilter(filter)
    setPages((prev) => prev.map((p) => ({ ...p, filter })))
  }

  const handleBuild = async () => {
    if (pages.length === 0) return
    setError(null)
    setProcessing(true)
    setProgress({ current: 0, total: pages.length })
    try {
      const blob = await buildScanPdf(pages, (c, t) =>
        setProgress({ current: c, total: t }),
      )
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create scan PDF.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    pages.forEach((p) => URL.revokeObjectURL(p.previewUrl))
    setPages([])
    setResult(null)
    setError(null)
  }

  return (
    <ToolShell
      title="Camera Scan to PDF"
      description="Capture document photos from your camera or gallery with contrast cleanup."
      hasFile={pages.length > 0 && !result}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Creating PDF...' : `Save ${pages.length} ${pages.length === 1 ? 'page' : 'pages'}`}
      actionDisabled={processing || pages.length === 0}
      onAction={handleBuild}
      options={
        <div className="space-y-4">
          <Select
            label="Scan filter"
            value={globalFilter}
            onChange={(e) => applyFilterToAll(e.target.value as ScanFilter)}
          >
            <option value="contrast">Enhanced document</option>
            <option value="bw">Black & White</option>
            <option value="original">Original photo</option>
          </Select>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => cameraRef.current?.click()}
            >
              <Camera className="h-4 w-4" />
              <span>Camera</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => galleryRef.current?.click()}
            >
              <ImagePlus className="h-4 w-4" />
              <span>Photos</span>
            </Button>
          </div>

          {processing && (
            <ProgressBar
              value={progress.current}
              max={progress.total}
              label={`Processing scan ${progress.current} of ${progress.total}`}
            />
          )}
        </div>
      }
    >
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files)
          e.target.value = ''
        }}
      />

      {result ? (
        <ResultCard
          blob={result}
          defaultFilename="scanned_document.pdf"
          onReset={reset}
        />
      ) : pages.length === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            className="flex min-h-[160px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-300 bg-white p-6 text-center hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900/50 dark:hover:border-zinc-600"
          >
            <Camera className="mb-2 h-7 w-7 text-zinc-500 dark:text-zinc-400" />
            <span className="text-sm font-medium">Take photo</span>
            <span className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Opens rear camera on mobile
            </span>
          </button>
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            className="flex min-h-[160px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-300 bg-white p-6 text-center hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900/50 dark:hover:border-zinc-600"
          >
            <ImagePlus className="mb-2 h-7 w-7 text-zinc-500 dark:text-zinc-400" />
            <span className="text-sm font-medium">Choose photos</span>
            <span className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Select existing document images
            </span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {pages.map((p, idx) => (
            <div
              key={p.id}
              className="flex flex-col rounded-lg border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded bg-zinc-100 dark:bg-zinc-800">
                <img
                  src={p.previewUrl}
                  alt={`Scan ${idx + 1}`}
                  style={{
                    transform: `rotate(${p.rotation}deg)`,
                    filter:
                      p.filter === 'bw'
                        ? 'grayscale(100%) contrast(220%)'
                        : p.filter === 'contrast'
                          ? 'contrast(135%) brightness(105%)'
                          : undefined,
                  }}
                  className="max-h-full max-w-full object-contain transition-transform"
                />
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => movePage(idx, -1)}
                  disabled={idx === 0}
                  className="inline-flex min-h-[38px] items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  aria-label="Move earlier"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => movePage(idx, 1)}
                  disabled={idx === pages.length - 1}
                  className="inline-flex min-h-[38px] items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  aria-label="Move later"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => rotatePage(p.id)}
                  className="inline-flex min-h-[38px] items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  aria-label="Rotate 90 degrees"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removePage(p.id)}
                  className="inline-flex min-h-[38px] items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  aria-label="Remove scan"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </ToolShell>
  )
}
