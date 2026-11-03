import { useState } from 'react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { ResultCard } from '../components/ui/ResultCard'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { interleavePdfs, reversePdf } from '../lib/pdf/reverseInterleave'
import { formatBytes, stripExtension } from '../utils/format'

type Mode = 'reverse' | 'interleave'

export default function ReverseInterleaveTool() {
  const [mode, setMode] = useState<Mode>('reverse')
  const [fileA, setFileA] = useState<File | null>(null)
  const [fileB, setFileB] = useState<File | null>(null)
  const [reverseEven, setReverseEven] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  useTransferredFile((files) => {
    if (files[0]) {
      setFileA(files[0])
      setResult(null)
    }
  })

  const handleRun = async () => {
    if (!fileA) return
    setError(null)
    setProcessing(true)
    try {
      if (mode === 'reverse') {
        setResult(await reversePdf(fileA))
      } else {
        if (!fileB) throw new Error('Select the even pages PDF.')
        setResult(await interleavePdfs(fileA, fileB, reverseEven))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    setFileA(null)
    setFileB(null)
    setResult(null)
    setError(null)
  }

  const hasReadyFiles = mode === 'reverse' ? Boolean(fileA) : Boolean(fileA && fileB)

  return (
    <ToolShell
      title="Reverse & Interleave"
      description="Reverse page order or alternate-mix odd and even scanned PDFs."
      hasFile={Boolean(fileA && !result)}
      error={error}
      onReset={reset}
      actionLabel={
        processing
          ? 'Processing...'
          : mode === 'reverse'
            ? 'Reverse pages'
            : 'Interleave PDFs'
      }
      actionDisabled={processing || !hasReadyFiles}
      onAction={handleRun}
      options={
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-md border border-zinc-200 p-1 dark:border-zinc-700">
            {(
              [
                ['reverse', 'Reverse'],
                ['interleave', 'Interleave'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setMode(val)
                  setResult(null)
                  setError(null)
                }}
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

          {mode === 'interleave' && (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={reverseEven}
                onChange={(e) => setReverseEven(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
              />
              <span>Reverse even pages (for single-sided ADF scans)</span>
            </label>
          )}
        </div>
      }
    >
      {result && fileA ? (
        <ResultCard
          blob={result}
          defaultFilename={
            mode === 'reverse'
              ? `${stripExtension(fileA.name)}_reversed.pdf`
              : `${stripExtension(fileA.name)}_interleaved.pdf`
          }
          originalSize={fileA.size + (mode === 'interleave' && fileB ? fileB.size : 0)}
          onReset={reset}
        />
      ) : !fileA ? (
        <FileDropzone
          label={mode === 'reverse' ? 'Select PDF file' : 'Select odd pages PDF'}
          onFiles={(files) => files[0] && setFileA(files[0])}
        />
      ) : (
        <div className="space-y-4">
          <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {mode === 'reverse' ? 'Selected file' : 'Odd pages'}
            </p>
            <p className="mt-1 truncate text-sm font-medium">{fileA.name}</p>
            <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
              {formatBytes(fileA.size)}
            </p>
          </div>

          {mode === 'interleave' && (
            fileB ? (
              <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Even pages
                </p>
                <p className="mt-1 truncate text-sm font-medium">{fileB.name}</p>
                <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {formatBytes(fileB.size)}
                </p>
              </div>
            ) : (
              <FileDropzone
                label="Select even pages PDF"
                onFiles={(files) => files[0] && setFileB(files[0])}
              />
            )
          )}
        </div>
      )}
    </ToolShell>
  )
}
