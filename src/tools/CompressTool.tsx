import { useState } from 'react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ResultCard } from '../components/ui/ResultCard'
import { compressPdf, type CompressPreset } from '../lib/pdf/compress'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { formatBytes, stripExtension } from '../utils/format'

const PRESETS: { id: CompressPreset; title: string; detail: string }[] = [
  {
    id: 'clean',
    title: 'Clean (lossless)',
    detail: 'Strips metadata and optimizes structure. Keeps sharp text.',
  },
  {
    id: 'light',
    title: 'Light',
    detail: 'Re-encodes pages as high-quality JPEG (108 DPI).',
  },
  {
    id: 'balanced',
    title: 'Balanced',
    detail: 'Good size reduction for scanned or image-heavy PDFs.',
  },
  {
    id: 'strong',
    title: 'Strong',
    detail: 'Smallest size, lower image sharpness.',
  },
]

export default function CompressTool() {
  const [file, setFile] = useState<File | null>(null)
  const [preset, setPreset] = useState<CompressPreset>('balanced')
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFile = (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setFile(picked)
    setResult(null)
    setError(null)
  }

  useTransferredFile(handleFile)

  const handleCompress = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    setProgress({ current: 0, total: 1 })
    try {
      const blob = await compressPdf(file, preset, (current, total) =>
        setProgress({ current, total }),
      )
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compress PDF.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    setFile(null)
    setResult(null)
    setError(null)
  }

  return (
    <ToolShell
      title="Compress PDF"
      description="Reduce PDF file size locally in your browser."
      hasFile={Boolean(file && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Compressing...' : 'Compress PDF'}
      actionDisabled={processing || !file}
      onAction={handleCompress}
      options={
        <div className="space-y-3">
          <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Compression mode
          </p>
          <div className="space-y-2">
            {PRESETS.map((p) => (
              <label
                key={p.id}
                className={`block cursor-pointer rounded-md border p-2.5 transition-colors ${
                  preset === p.id
                    ? 'border-zinc-900 bg-zinc-50 dark:border-zinc-200 dark:bg-zinc-800/70'
                    : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="preset"
                    checked={preset === p.id}
                    onChange={() => setPreset(p.id)}
                  />
                  <span className="text-xs font-medium">{p.title}</span>
                </div>
                <p className="mt-1 pl-5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {p.detail}
                </p>
              </label>
            ))}
          </div>

          {processing && (
            <ProgressBar
              value={progress.current}
              max={progress.total}
              label={`Processing page ${progress.current} of ${progress.total}`}
            />
          )}
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_compressed.pdf`}
          originalSize={file.size}
          note={
            result.size >= file.size
              ? 'This PDF is already well-compressed. Try a stronger preset if it contains scanned images.'
              : undefined
          }
          onReset={reset}
        />
      ) : !file ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="truncate text-sm font-medium">{file.name}</p>
          <p className="mt-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {formatBytes(file.size)}
          </p>
          {preset !== 'clean' && (
            <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
              Note: Light, Balanced, and Strong modes flatten text into page images for smaller size. Use Clean to preserve selectable text.
            </p>
          )}
        </div>
      )}
    </ToolShell>
  )
}
