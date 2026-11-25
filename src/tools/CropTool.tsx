import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PdfPreview } from '../components/pdf/PdfPreview'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { Slider } from '../components/ui/Slider'
import { cropPdfPages } from '../lib/pdf/crop'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { stripExtension } from '../utils/format'

export default function CropTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [scope, setScope] = useState<'all' | 'current'>('all')
  const [top, setTop] = useState(0.05)
  const [right, setRight] = useState(0.05)
  const [bottom, setBottom] = useState(0.05)
  const [left, setLeft] = useState(0.05)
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
      setPageNumber(1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PDF.')
    }
  }

  useTransferredFile(handleFile)

  const handleCrop = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      const blob = await cropPdfPages(
        file,
        { top, right, bottom, left },
        scope,
        pageNumber,
      )
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to crop pages.')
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
      title="Crop Pages"
      description="Trim margins on one page or across the whole document."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Cropping...' : 'Apply crop'}
      actionDisabled={processing}
      onAction={handleCrop}
      options={
        <div className="space-y-4">
          <Select
            label="Apply to"
            value={scope}
            onChange={(e) => setScope(e.target.value as 'all' | 'current')}
          >
            <option value="all">All pages</option>
            <option value="current">Current page only (page {pageNumber})</option>
          </Select>

          <Slider
            label="Top"
            valueLabel={`${Math.round(top * 100)}%`}
            min={0}
            max={0.4}
            step={0.01}
            value={top}
            onChange={(e) => setTop(Number(e.target.value))}
          />
          <Slider
            label="Bottom"
            valueLabel={`${Math.round(bottom * 100)}%`}
            min={0}
            max={0.4}
            step={0.01}
            value={bottom}
            onChange={(e) => setBottom(Number(e.target.value))}
          />
          <Slider
            label="Left"
            valueLabel={`${Math.round(left * 100)}%`}
            min={0}
            max={0.4}
            step={0.01}
            value={left}
            onChange={(e) => setLeft(Number(e.target.value))}
          />
          <Slider
            label="Right"
            valueLabel={`${Math.round(right * 100)}%`}
            min={0}
            max={0.4}
            step={0.01}
            value={right}
            onChange={(e) => setRight(Number(e.target.value))}
          />
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_cropped.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <PdfPreview
          doc={pdfDoc}
          pageNumber={pageNumber}
          onPageChange={setPageNumber}
          overlay={
            <div className="pointer-events-none absolute inset-0">
              <div
                className="absolute border-2 border-dashed border-zinc-900 bg-transparent shadow-[0_0_0_9999px_rgba(0,0,0,0.32)]"
                style={{
                  top: `${top * 100}%`,
                  right: `${right * 100}%`,
                  bottom: `${bottom * 100}%`,
                  left: `${left * 100}%`,
                }}
              />
            </div>
          }
        />
      )}
    </ToolShell>
  )
}
