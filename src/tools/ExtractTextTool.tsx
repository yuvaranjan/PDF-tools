import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { Check, Copy, Download } from 'lucide-react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { Button } from '../components/ui/Button'
import { ProgressBar } from '../components/ui/ProgressBar'
import { extractPdfText } from '../lib/pdf/extractText'
import { loadPdfDocument } from '../lib/pdf/pdfjs'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { downloadBlob, stripExtension } from '../utils/format'

export default function ExtractTextTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [includeHeaders, setIncludeHeaders] = useState(true)
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      pdfDoc?.destroy()
    }
  }, [pdfDoc])

  const runExtraction = async (doc: PDFDocumentProxy, withHeaders: boolean) => {
    setProcessing(true)
    setProgress({ current: 0, total: doc.numPages })
    try {
      const out = await extractPdfText(doc, withHeaders, (current, total) =>
        setProgress({ current, total }),
      )
      setText(out)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract text.')
    } finally {
      setProcessing(false)
    }
  }

  const handleFile = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError(null)
    setText('')
    try {
      const doc = await loadPdfDocument(picked)
      pdfDoc?.destroy()
      setFile(picked)
      setPdfDoc(doc)
      await runExtraction(doc, includeHeaders)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PDF.')
    }
  }

  useTransferredFile(handleFile)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const handleDownload = () => {
    if (!file) return
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `${stripExtension(file.name)}.txt`)
  }

  const reset = () => {
    pdfDoc?.destroy()
    setFile(null)
    setPdfDoc(null)
    setText('')
    setError(null)
  }

  return (
    <ToolShell
      title="Extract Text"
      description="Pull selectable text from a PDF to copy or save as TXT."
      hasFile={Boolean(file && pdfDoc)}
      error={error}
      onReset={reset}
      actionLabel="Download TXT"
      actionDisabled={processing || !text}
      onAction={handleDownload}
      options={
        <div className="space-y-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeHeaders}
              onChange={(e) => {
                const next = e.target.checked
                setIncludeHeaders(next)
                if (pdfDoc) runExtraction(pdfDoc, next)
              }}
              className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
            />
            <span>Include page headers</span>
          </label>

          <Button
            variant="secondary"
            className="w-full"
            disabled={processing || !text}
            onClick={handleCopy}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copied' : 'Copy text'}</span>
          </Button>

          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-mono">{text.length.toLocaleString()}</span> characters
          </div>

          {processing && (
            <ProgressBar
              value={progress.current}
              max={progress.total}
              label={`Reading page ${progress.current} of ${progress.total}`}
            />
          )}
        </div>
      }
    >
      {!file || !pdfDoc ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
              {file.name}
            </span>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!text}
              className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Save .txt</span>
            </button>
          </div>
          <textarea
            readOnly
            value={
              processing
                ? 'Extracting text...'
                : text || 'No selectable text found (this PDF may be scanned images).'
            }
            rows={18}
            className="w-full rounded-lg border border-zinc-200 bg-white p-3 font-mono text-xs leading-relaxed text-zinc-800 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          />
        </div>
      )}
    </ToolShell>
  )
}
