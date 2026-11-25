import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PageThumbnail } from '../components/pdf/PageThumbnail'
import { Input } from '../components/ui/Input'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { Slider } from '../components/ui/Slider'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { useTransferredFile } from '../hooks/useTransferredFile'
import {
  applyWatermark,
  type WatermarkKind,
  type WatermarkLayout,
} from '../lib/pdf/watermark'
import { stripExtension } from '../utils/format'

export default function WatermarkTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [kind, setKind] = useState<WatermarkKind>('text')
  const [text, setText] = useState('CONFIDENTIAL')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [opacity, setOpacity] = useState(0.25)
  const [rotation, setRotation] = useState(-35)
  const [fontSize, setFontSize] = useState(42)
  const [imageScale, setImageScale] = useState(0.35)
  const [layout, setLayout] = useState<WatermarkLayout>('center')
  const [pageRange, setPageRange] = useState('')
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
      const blob = await applyWatermark(file, {
        kind,
        text,
        imageFile,
        opacity,
        rotation,
        fontSize,
        imageScale,
        layout,
        pageRange,
      })
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply watermark.')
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
      title="Watermark"
      description="Add a text or image watermark over PDF pages."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Applying...' : 'Apply watermark'}
      actionDisabled={
        processing ||
        (kind === 'text' && !text.trim()) ||
        (kind === 'image' && !imageFile)
      }
      onAction={handleApply}
      options={
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-md border border-zinc-200 p-1 dark:border-zinc-700">
            {(
              [
                ['text', 'Text'],
                ['image', 'Image'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setKind(val)}
                className={`min-h-[36px] rounded text-xs font-medium transition-colors ${
                  kind === val
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {kind === 'text' ? (
            <>
              <Input
                label="Watermark text"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <Slider
                label="Font size"
                valueLabel={`${fontSize} pt`}
                min={14}
                max={96}
                step={2}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
              />
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  PNG or JPG image
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-zinc-600 file:mr-2 file:rounded file:border file:border-zinc-300 file:bg-white file:px-2.5 file:py-1.5 file:text-xs file:font-medium dark:text-zinc-400 dark:file:border-zinc-700 dark:file:bg-zinc-800 dark:file:text-zinc-200"
                />
              </div>
              <Slider
                label="Image width"
                valueLabel={`${Math.round(imageScale * 100)}%`}
                min={0.1}
                max={0.9}
                step={0.05}
                value={imageScale}
                onChange={(e) => setImageScale(Number(e.target.value))}
              />
            </>
          )}

          <Select
            label="Layout"
            value={layout}
            onChange={(e) => setLayout(e.target.value as WatermarkLayout)}
          >
            <option value="center">Centered</option>
            <option value="tile">Tiled across page</option>
          </Select>

          <Slider
            label="Opacity"
            valueLabel={`${Math.round(opacity * 100)}%`}
            min={0.05}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
          />

          <Slider
            label="Rotation"
            valueLabel={`${rotation}°`}
            min={-90}
            max={90}
            step={5}
            value={rotation}
            onChange={(e) => setRotation(Number(e.target.value))}
          />

          <Input
            label="Pages (optional)"
            placeholder="All pages, or e.g. 1-3, 5"
            value={pageRange}
            onChange={(e) => setPageRange(e.target.value)}
          />
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_watermarked.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="mx-auto max-w-sm rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
          <PageThumbnail doc={pdfDoc} pageNumber={1} scale={0.75} />
          <p className="mt-2 text-center font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {pdfDoc.numPages} {pdfDoc.numPages === 1 ? 'page' : 'pages'} · {layout}
          </p>
        </div>
      )}
    </ToolShell>
  )
}
