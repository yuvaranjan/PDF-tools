import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ArrowLeft, ArrowRight, Copy, RotateCw, Trash2 } from 'lucide-react'
import { PageThumbnail } from './PageThumbnail'

export interface PageCardItem {
  id: string
  sourcePage: number
  rotation: number
}

interface PageGridProps {
  doc: PDFDocumentProxy
  items: PageCardItem[]
  onMove: (index: number, delta: -1 | 1) => void
  onRotate: (id: string) => void
  onDuplicate: (index: number) => void
  onDelete: (id: string) => void
}

export function PageGrid({
  doc,
  items,
  onMove,
  onRotate,
  onDuplicate,
  onDelete,
}: PageGridProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {items.map((item, idx) => (
        <div
          key={item.id}
          className="flex flex-col rounded-lg border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <PageThumbnail
            doc={doc}
            pageNumber={item.sourcePage}
            rotation={item.rotation}
          />
          <div className="mt-2 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-mono">
              #{idx + 1} (p.{item.sourcePage})
            </span>
            {item.rotation !== 0 && (
              <span className="font-mono">{item.rotation}°</span>
            )}
          </div>
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            <button
              type="button"
              onClick={() => onMove(idx, -1)}
              disabled={idx === 0}
              className="inline-flex min-h-[40px] items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              aria-label="Move earlier"
              title="Move earlier"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onMove(idx, 1)}
              disabled={idx === items.length - 1}
              className="inline-flex min-h-[40px] items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              aria-label="Move later"
              title="Move later"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onRotate(item.id)}
              className="inline-flex min-h-[40px] items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              aria-label="Rotate 90 degrees"
              title="Rotate 90°"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicate(idx)}
              className="inline-flex min-h-[40px] items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              aria-label="Duplicate page"
              title="Duplicate"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              disabled={items.length <= 1}
              className="inline-flex min-h-[40px] items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              aria-label="Delete page"
              title="Delete"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
