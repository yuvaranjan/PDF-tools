import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PageGrid, type PageCardItem } from '../components/pdf/PageGrid'
import { Button } from '../components/ui/Button'
import { ResultCard } from '../components/ui/ResultCard'
import { applyOrganizePages } from '../lib/pdf/organize'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { stripExtension } from '../utils/format'

function createInitialPages(numPages: number): PageCardItem[] {
  return Array.from({ length: numPages }, (_, i) => ({
    id: `p-${i + 1}-${Math.random().toString(36).slice(2, 7)}`,
    sourcePage: i + 1,
    rotation: 0,
  }))
}

export default function OrganizeTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [items, setItems] = useState<PageCardItem[]>([])
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      pdfDoc?.destroy()
    }
  }, [pdfDoc])

  const handleFile = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError(null)
    setResult(null)
    try {
      const doc = await loadPdfDocument(picked)
      pdfDoc?.destroy()
      setFile(picked)
      setPdfDoc(doc)
      setItems(createInitialPages(doc.numPages))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PDF.')
    }
  }

  useTransferredFile(handleFile)

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= items.length) return
    setItems((prev) => {
      const copy = [...prev]
      ;[copy[index], copy[target]] = [copy[target], copy[index]]
      return copy
    })
  }

  const rotateItem = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, rotation: (item.rotation + 90) % 360 } : item,
      ),
    )
  }

  const duplicateItem = (index: number) => {
    setItems((prev) => {
      const target = prev[index]
      if (!target) return prev
      const clone: PageCardItem = {
        ...target,
        id: `p-${target.sourcePage}-${Math.random().toString(36).slice(2, 7)}`,
      }
      const copy = [...prev]
      copy.splice(index + 1, 0, clone)
      return copy
    })
  }

  const deleteItem = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.id !== id) : prev))
  }

  const rotateAll = (delta: number) => {
    setItems((prev) =>
      prev.map((item) => ({ ...item, rotation: (item.rotation + delta + 360) % 360 })),
    )
  }

  const handleSave = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      const blob = await applyOrganizePages(file, items)
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update PDF.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    pdfDoc?.destroy()
    setFile(null)
    setPdfDoc(null)
    setItems([])
    setResult(null)
    setError(null)
  }

  return (
    <ToolShell
      title="Organize Pages"
      description="Reorder, rotate, duplicate, or delete pages."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Saving...' : 'Save PDF'}
      actionDisabled={processing || items.length === 0}
      onAction={handleSave}
      options={
        <div className="space-y-3">
          <div className="text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
              {items.length}
            </span>{' '}
            {items.length === 1 ? 'page' : 'pages'} in output
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" size="sm" onClick={() => rotateAll(-90)}>
              Rotate all left
            </Button>
            <Button variant="secondary" size="sm" onClick={() => rotateAll(90)}>
              Rotate all right
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => pdfDoc && setItems(createInitialPages(pdfDoc.numPages))}
          >
            Reset order
          </Button>
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_organized.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <PageGrid
          doc={pdfDoc}
          items={items}
          onMove={moveItem}
          onRotate={rotateItem}
          onDuplicate={duplicateItem}
          onDelete={deleteItem}
        />
      )}
    </ToolShell>
  )
}
