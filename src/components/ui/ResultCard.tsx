import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Download, RotateCcw } from 'lucide-react'
import { useFileTransfer } from '../../context/FileTransferContext'
import { TOOLS } from '../../tools/registry'
import { downloadBlob, formatBytes, sanitizeFilename } from '../../utils/format'
import { Button } from './Button'
import { Input } from './Input'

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
  const [targetPath, setTargetPath] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const { sendFile } = useFileTransfer()

  const isPdfOutput =
    blob.type === 'application/pdf' ||
    defaultFilename.toLowerCase().endsWith('.pdf')

  const chainTargets = TOOLS.filter(
    (t) => t.ready && t.acceptsPdf && t.path !== location.pathname,
  )

  const handleSendTo = (path: string) => {
    if (!path) return
    const nextFile = new File([blob], sanitizeFilename(filename, 'output.pdf'), {
      type: 'application/pdf',
    })
    sendFile(nextFile)
    navigate(path)
  }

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

          {isPdfOutput && chainTargets.length > 0 && (
            <div className="border-t border-zinc-200 pt-3 dark:border-zinc-800">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Send output to another tool"
                  value={targetPath}
                  onChange={(e) => setTargetPath(e.target.value)}
                  className="min-h-[38px] flex-1 rounded-md border border-zinc-300 bg-white px-2.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value="">Send to another tool...</option>
                  {chainTargets.map((t) => (
                    <option key={t.id} value={t.path}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!targetPath}
                  onClick={() => handleSendTo(targetPath)}
                >
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
