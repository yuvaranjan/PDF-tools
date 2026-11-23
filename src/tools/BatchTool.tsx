import { useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { runBatchProcess, type BatchOperation, type BatchResult } from '../lib/pdf/batch'
import type { CompressPreset } from '../lib/pdf/compress'
import { formatBytes } from '../utils/format'

export default function BatchTool() {
  const [files, setFiles] = useState<File[]>([])
  const [operation, setOperation] = useState<BatchOperation>('compress')
  const [compressPreset, setCompressPreset] = useState<CompressPreset>('balanced')
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL')
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [result, setResult] = useState<BatchResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const addRef = useRef<HTMLInputElement>(null)

  const addFiles = (incoming: File[]) => {
    setError(null)
    setResult(null)
    setFiles((prev) => [...prev, ...incoming])
  }

  const removeAt = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleRun = async () => {
    if (files.length === 0) return
    setError(null)
    setProcessing(true)
    setProgress({ current: 0, total: files.length })
    try {
      const blob = await runBatchProcess(
        files,
        { operation, compressPreset, watermarkText },
        (current, total) => setProgress({ current, total }),
      )
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Batch processing failed.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    setFiles([])
    setResult(null)
    setError(null)
  }

  const totalSize = files.reduce((s, f) => s + f.size, 0)

  return (
    <ToolShell
      title="Batch Mode"
      description="Apply one operation to multiple PDFs and download a ZIP."
      hasFile={files.length > 0 && !result}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Processing...' : `Run on ${files.length} files`}
      actionDisabled={processing || files.length === 0}
      onAction={handleRun}
      options={
        <div className="space-y-4">
          <Select
            label="Operation"
            value={operation}
            onChange={(e) => setOperation(e.target.value as BatchOperation)}
          >
            <option value="compress">Compress PDF</option>
            <option value="grayscale">Convert to Grayscale</option>
            <option value="page-numbers">Add Page Numbers</option>
            <option value="watermark">Add Text Watermark</option>
            <option value="strip-metadata">Strip Metadata</option>
          </Select>

          {operation === 'compress' && (
            <Select
              label="Compression preset"
              value={compressPreset}
              onChange={(e) => setCompressPreset(e.target.value as CompressPreset)}
            >
              <option value="clean">Clean (lossless)</option>
              <option value="light">Light</option>
              <option value="balanced">Balanced</option>
              <option value="strong">Strong</option>
            </Select>
          )}

          {operation === 'watermark' && (
            <Input
              label="Watermark text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
            />
          )}

          <Button
            variant="secondary"
            className="w-full"
            onClick={() => addRef.current?.click()}
          >
            <Plus className="h-4 w-4" />
            <span>Add more PDFs</span>
          </Button>
          <input
            ref={addRef}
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
              label={`Processing file ${progress.current} of ${progress.total}`}
            />
          )}
        </div>
      }
    >
      {result ? (
        <ResultCard
          blob={result.blob}
          defaultFilename={`batch_${operation}.zip`}
          originalSize={totalSize}
          note={
            result.skipped.length > 0
              ? `Processed ${result.processedCount} files. Skipped ${result.skipped.length}: ${result.skipped.map((s) => s.name).join(', ')}`
              : `Processed ${result.processedCount} files.`
          }
          onReset={reset}
        />
      ) : files.length === 0 ? (
        <FileDropzone
          multiple
          label="Select multiple PDFs"
          hint="Drag and drop or tap to browse"
          onFiles={addFiles}
        />
      ) : (
        <div className="space-y-2">
          {files.map((f, idx) => (
            <div
              key={`${f.name}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{f.name}</p>
                <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {formatBytes(f.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-zinc-200 text-zinc-500 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                aria-label="Remove file"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </ToolShell>
  )
}
