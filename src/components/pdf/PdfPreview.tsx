import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { renderPageToCanvas } from '../../lib/pdf/pdfjs'

interface PdfPreviewProps {
  doc: PDFDocumentProxy
  pageNumber: number
  onPageChange: (page: number) => void
  onContainerClick?: (normX: number, normY: number) => void
  overlay?: ReactNode
}

export function PdfPreview({
  doc,
  pageNumber,
  onPageChange,
  onContainerClick,
  overlay,
}: PdfPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [rendering, setRendering] = useState(false)

  useEffect(() => {
    if (!canvasRef.current) return
    let cancelled = false
    setRendering(true)
    renderPageToCanvas(doc, pageNumber, canvasRef.current, 1.3)
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setRendering(false)
      })
    return () => {
      cancelled = true
    }
  }, [doc, pageNumber])

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-md border border-zinc-200 bg-white px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, pageNumber - 1))}
          disabled={pageNumber <= 1}
          className="inline-flex h-9 w-9 items-center justify-center rounded text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-300 dark:hover:bg-zinc-800"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
          Page {pageNumber} of {doc.numPages}
          {rendering ? ' ...' : ''}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(doc.numPages, pageNumber + 1))}
          disabled={pageNumber >= doc.numPages}
          className="inline-flex h-9 w-9 items-center justify-center rounded text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-300 dark:hover:bg-zinc-800"
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="flex justify-center overflow-auto rounded-lg border border-zinc-200 bg-zinc-100 p-3 dark:border-zinc-800 dark:bg-zinc-950">
        <div
          ref={wrapperRef}
          onClick={(e) => {
            if (!onContainerClick || !wrapperRef.current) return
            const rect = wrapperRef.current.getBoundingClientRect()
            const normX = (e.clientX - rect.left) / rect.width
            const normY = (e.clientY - rect.top) / rect.height
            onContainerClick(
              Math.max(0, Math.min(1, normX)),
              Math.max(0, Math.min(1, normY)),
            )
          }}
          className="relative inline-block cursor-crosshair bg-white shadow-sm"
        >
          <canvas ref={canvasRef} className="block max-w-full h-auto" />
          {overlay}
        </div>
      </div>
    </div>
  )
}
