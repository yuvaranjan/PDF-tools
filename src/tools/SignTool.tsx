import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { PdfPreview } from '../components/pdf/PdfPreview'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { ResultCard } from '../components/ui/ResultCard'
import { Slider } from '../components/ui/Slider'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { signPdf } from '../lib/pdf/sign'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { stripExtension } from '../utils/format'

type SigMode = 'draw' | 'type' | 'upload'

export default function SignTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [sigMode, setSigMode] = useState<SigMode>('draw')
  const [typedText, setTypedText] = useState('Your Name')
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null)
  const [pos, setPos] = useState({ x: 0.72, y: 0.82 })
  const [widthRatio, setWidthRatio] = useState(0.24)
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  const padRef = useRef<HTMLCanvasElement>(null)
  const drawingRef = useRef(false)

  useEffect(() => {
    return () => {
      pdfDoc?.destroy()
    }
  }, [pdfDoc])

  useEffect(() => {
    if (sigMode !== 'type') return
    const text = typedText.trim()
    if (!text) {
      setSignatureUrl(null)
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = 480
    canvas.height = 140
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#111827'
    ctx.font = 'italic 54px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, canvas.width / 2, canvas.height / 2)
    setSignatureUrl(canvas.toDataURL('image/png'))
  }, [sigMode, typedText])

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

  useEffect(() => {
    if (sigMode !== 'draw' || !padRef.current) return
    const canvas = padRef.current
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const cssW = 280
    const cssH = 110
    canvas.width = cssW * dpr
    canvas.height = cssH * dpr
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
  }, [sigMode, file])

  const getPadPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = padRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * 280,
      y: ((e.clientY - rect.top) / rect.height) * 110,
    }
  }

  const onPadDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = padRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    canvas.setPointerCapture(e.pointerId)
    drawingRef.current = true
    const pt = getPadPoint(e)
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(pt.x, pt.y)
  }

  const onPadMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    const ctx = padRef.current?.getContext('2d')
    if (!ctx) return
    const pt = getPadPoint(e)
    ctx.lineTo(pt.x, pt.y)
    ctx.stroke()
  }

  const onPadUp = () => {
    if (!drawingRef.current || !padRef.current) return
    drawingRef.current = false
    setSignatureUrl(padRef.current.toDataURL('image/png'))
  }

  const clearPad = () => {
    const canvas = padRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
    setSignatureUrl(null)
  }

  const handleUploadSig = (uploadFile: File | undefined) => {
    if (!uploadFile) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          canvas.width = img.width
          canvas.height = img.height
          const ctx = canvas.getContext('2d')
          if (!ctx) return
          ctx.drawImage(img, 0, 0)
          setSignatureUrl(canvas.toDataURL('image/png'))
        }
        img.src = reader.result
      }
    }
    reader.readAsDataURL(uploadFile)
  }

  const handleApply = async () => {
    if (!file || !signatureUrl) return
    setError(null)
    setProcessing(true)
    try {
      const blob = await signPdf(file, {
        pageNumber,
        normX: pos.x,
        normY: pos.y,
        widthRatio,
        signaturePngDataUrl: signatureUrl,
      })
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign PDF.')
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
      title="Sign PDF"
      description="Draw, type, or upload a signature and tap the page to place it."
      hasFile={Boolean(file && pdfDoc && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Signing...' : 'Apply signature'}
      actionDisabled={processing || !signatureUrl}
      onAction={handleApply}
      options={
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-1 rounded-md border border-zinc-200 p-1 dark:border-zinc-700">
            {(
              [
                ['draw', 'Draw'],
                ['type', 'Type'],
                ['upload', 'Upload'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSigMode(val)}
                className={`min-h-[36px] rounded text-xs font-medium transition-colors ${
                  sigMode === val
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {sigMode === 'draw' && (
            <div className="space-y-2">
              <canvas
                ref={padRef}
                width={280}
                height={110}
                onPointerDown={onPadDown}
                onPointerMove={onPadMove}
                onPointerUp={onPadUp}
                onPointerCancel={onPadUp}
                onPointerLeave={onPadUp}
                className="w-full touch-none cursor-crosshair rounded-md border border-zinc-300 bg-white dark:border-zinc-700"
              />
              <Button variant="ghost" size="sm" onClick={clearPad}>
                Clear pad
              </Button>
            </div>
          )}

          {sigMode === 'type' && (
            <Input
              label="Signature text"
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
            />
          )}

          {sigMode === 'upload' && (
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleUploadSig(e.target.files?.[0])}
              className="block w-full text-xs text-zinc-600 file:mr-2 file:rounded file:border file:border-zinc-300 file:bg-white file:px-2.5 file:py-1.5 file:text-xs file:font-medium dark:text-zinc-400 dark:file:border-zinc-700 dark:file:bg-zinc-800 dark:file:text-zinc-200"
            />
          )}

          <Slider
            label="Signature size"
            valueLabel={`${Math.round(widthRatio * 100)}%`}
            min={0.1}
            max={0.5}
            step={0.02}
            value={widthRatio}
            onChange={(e) => setWidthRatio(Number(e.target.value))}
          />

          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Tap anywhere on the page preview to move the signature.
          </p>
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_signed.pdf`}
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
          onContainerClick={(x, y) => setPos({ x, y })}
          overlay={
            signatureUrl ? (
              <img
                src={signatureUrl}
                alt="Signature preview"
                style={{
                  left: `${pos.x * 100}%`,
                  top: `${pos.y * 100}%`,
                  width: `${widthRatio * 100}%`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded border border-dashed border-zinc-400/80"
              />
            ) : null
          }
        />
      )}
    </ToolShell>
  )
}
