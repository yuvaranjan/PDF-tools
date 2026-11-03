import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PageThumbnail } from '../components/pdf/PageThumbnail'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { Slider } from '../components/ui/Slider'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { createNUpPdf, type NUpCount, type SheetSize } from '../lib/pdf/nup'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { stripExtension } from '../utils/format'

export default function NUpTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [pagesPerSheet, setPagesPerSheet] = useState<NUpCount>(2)
  const [sheetSize, setSheetSize] = useState<SheetSize>('a4')
  const [marginPt, setMarginPt] = useState(18)
  const [drawBorder, setDrawBorder] = useState(false)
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PDF.')
    }
  }

  useTransferredFile(handleFile)

  const handleCreate = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      const blob = await createNUpPdf(file, {
        pagesPerSheet,
        sheetSize,
        marginPt,
        gapPt: 10,
        drawBorder,
      })
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create N-up PDF.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    pdfDoc?.destroy()
    setFile(null)
    setPdfDoc(null)
    setResult(null)
    setError(null)
  }

  return (
    <ToolShell
      title="N-Up / Pages per Sheet"
      description="Place 2, 4, or 6 pages onto a single sheet."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Building...' : `Create ${pagesPerSheet}-up PDF`}
      actionDisabled={processing}
      onAction={handleCreate}
      options={
        <div className="space-y-4">
          <Select
            label="Pages per sheet"
            value={String(pagesPerSheet)}
            onChange={(e) => setPagesPerSheet(Number(e.target.value) as NUpCount)}
          >
            <option value="2">2 pages per sheet</option>
            <option value="4">4 pages per sheet</option>
            <option value="6">6 pages per sheet</option>
          </Select>

          <Select
            label="Sheet size"
            value={sheetSize}
            onChange={(e) => setSheetSize(e.target.value as SheetSize)}
          >
            <option value="a4">A4</option>
            <option value="letter">US Letter</option>
          </Select>

          <Slider
            label="Margin"
            valueLabel={`${marginPt} pt`}
            min={0}
            max={48}
            step={6}
            value={marginPt}
            onChange={(e) => setMarginPt(Number(e.target.value))}
          />

          <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={drawBorder}
              onChange={(e) => setDrawBorder(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
            />
            <span>Draw cell borders</span>
          </label>
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_${pagesPerSheet}up.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="mx-auto max-w-sm rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
          <PageThumbnail doc={pdfDoc} pageNumber={1} scale={0.75} />
          <p className="mt-2 text-center font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {pdfDoc.numPages} pages → {Math.ceil(pdfDoc.numPages / pagesPerSheet)} sheets
          </p>
        </div>
      )}
    </ToolShell>
  )
}
