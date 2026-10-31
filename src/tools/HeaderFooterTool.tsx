import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PageThumbnail } from '../components/pdf/PageThumbnail'
import { Input } from '../components/ui/Input'
import { ResultCard } from '../components/ui/ResultCard'
import { Slider } from '../components/ui/Slider'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { applyHeaderFooter } from '../lib/pdf/headerFooter'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { stripExtension } from '../utils/format'

export default function HeaderFooterTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [headerLeft, setHeaderLeft] = useState('')
  const [headerCenter, setHeaderCenter] = useState('')
  const [headerRight, setHeaderRight] = useState('{date}')
  const [footerLeft, setFooterLeft] = useState('')
  const [footerCenter, setFooterCenter] = useState('Page {page} of {total}')
  const [footerRight, setFooterRight] = useState('')
  const [fontSize, setFontSize] = useState(10)
  const [margin, setMargin] = useState(24)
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

  const handleApply = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      const blob = await applyHeaderFooter(file, {
        headerLeft,
        headerCenter,
        headerRight,
        footerLeft,
        footerCenter,
        footerRight,
        fontSize,
        margin,
      })
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add header/footer.')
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

  const hasAnyText = Boolean(
    headerLeft.trim() ||
      headerCenter.trim() ||
      headerRight.trim() ||
      footerLeft.trim() ||
      footerCenter.trim() ||
      footerRight.trim(),
  )

  return (
    <ToolShell
      title="Header & Footer"
      description="Add custom header and footer text. Supports {page}, {total}, and {date}."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Applying...' : 'Apply header & footer'}
      actionDisabled={processing || !hasAnyText}
      onAction={handleApply}
      options={
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Header</p>
            <Input placeholder="Left" value={headerLeft} onChange={(e) => setHeaderLeft(e.target.value)} />
            <Input placeholder="Center" value={headerCenter} onChange={(e) => setHeaderCenter(e.target.value)} />
            <Input placeholder="Right" value={headerRight} onChange={(e) => setHeaderRight(e.target.value)} />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Footer</p>
            <Input placeholder="Left" value={footerLeft} onChange={(e) => setFooterLeft(e.target.value)} />
            <Input placeholder="Center" value={footerCenter} onChange={(e) => setFooterCenter(e.target.value)} />
            <Input placeholder="Right" value={footerRight} onChange={(e) => setFooterRight(e.target.value)} />
          </div>

          <Slider
            label="Font size"
            valueLabel={`${fontSize} pt`}
            min={8}
            max={20}
            step={1}
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
          />

          <Slider
            label="Margin"
            valueLabel={`${margin} pt`}
            min={10}
            max={60}
            step={2}
            value={margin}
            onChange={(e) => setMargin(Number(e.target.value))}
          />
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_header_footer.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="mx-auto max-w-sm rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
          <PageThumbnail doc={pdfDoc} pageNumber={1} scale={0.75} />
          <p className="mt-2 text-center font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {pdfDoc.numPages} {pdfDoc.numPages === 1 ? 'page' : 'pages'}
          </p>
        </div>
      )}
    </ToolShell>
  )
}
