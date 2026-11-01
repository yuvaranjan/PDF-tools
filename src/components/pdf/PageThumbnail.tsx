import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { renderPageToCanvas } from '../../lib/pdf/pdfjs'

interface PageThumbnailProps {
  doc: PDFDocumentProxy
  pageNumber: number
  scale?: number
  rotation?: number
  className?: string
}

export function PageThumbnail({
  doc,
  pageNumber,
  scale = 0.4,
  rotation = 0,
  className = '',
}: PageThumbnailProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [visible, setVisible] = useState(false)
  const [rendered, setRendered] = useState(false)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '120px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || !canvasRef.current) return
    let cancelled = false
    setRendered(false)

    renderPageToCanvas(doc, pageNumber, canvasRef.current, scale, rotation)
      .then(() => {
        if (!cancelled) setRendered(true)
      })
      .catch(() => {
        if (!cancelled) setRendered(true)
      })

    return () => {
      cancelled = true
    }
  }, [visible, doc, pageNumber, scale, rotation])

  return (
    <div
      ref={containerRef}
      className={`relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded bg-zinc-100 dark:bg-zinc-800 ${className}`}
    >
      {!rendered && (
        <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
          {pageNumber}
        </span>
      )}
      <canvas
        ref={canvasRef}
        className={`max-h-full max-w-full object-contain transition-opacity ${
          rendered ? 'opacity-100' : 'opacity-0 absolute'
        }`}
      />
    </div>
  )
}
