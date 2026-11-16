import { useState } from 'react'
import { CheckCircle2, Download, RotateCcw } from 'lucide-react'
import { Button } from './Button'
import { Input } from './Input'
import { downloadBlob, formatBytes } from '../../utils/format'

interface ResultCardProps {
  blob: Blob
  defaultFilename: string
  originalSize?: number
  onReset: () => void
  note?: string
}

export function ResultCard({
  blob,
  defaultFilename,
  originalSize,
  onReset,
  note,
}: ResultCardProps) {
  const [filename, setFilename] = useState(defaultFilename)

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <h2 className="text-sm font-semibold">Ready</h2>
            <p className="mt-0.5 font-mono text-xs text-zinc-600 dark:text-zinc-400">
              {originalSize !== undefined && originalSize > 0
                ? (() => {
                    const diffPct = Math.round(
                      ((originalSize - blob.size) / originalSize) * 100,
                    )
                    const deltaLabel =
                      diffPct > 0
                        ? ` (${diffPct}% smaller)`
                        : diffPct < 0
                          ? ` (${Math.abs(diffPct)}% larger)`
                          : ' (same size)'
                    return `${formatBytes(originalSize)} → ${formatBytes(blob.size)}${deltaLabel}`
                  })()
                : formatBytes(blob.size)}
            </p>
            {note && (
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{note}</p>
            )}
          </div>

          <Input
            label="File name"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
          />

          <div className="flex flex-wrap gap-2 pt-1">
            <Button onClick={() => downloadBlob(blob, filename)}>
              <Download className="h-4 w-4" />
              <span>Download</span>
            </Button>
            <Button variant="secondary" onClick={onReset}>
              <RotateCcw className="h-4 w-4" />
              <span>Start over</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
