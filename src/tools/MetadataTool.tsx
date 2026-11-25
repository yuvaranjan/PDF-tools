import { useState } from 'react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { ResultCard } from '../components/ui/ResultCard'
import {
  readPdfMetadata,
  writePdfMetadata,
  type PdfMetadataValues,
} from '../lib/pdf/metadata'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { stripExtension } from '../utils/format'

const EMPTY_META: PdfMetadataValues = {
  title: '',
  author: '',
  subject: '',
  keywords: '',
  creator: '',
  producer: '',
}

export default function MetadataTool() {
  const [file, setFile] = useState<File | null>(null)
  const [values, setValues] = useState<PdfMetadataValues>(EMPTY_META)
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError(null)
    setResult(null)
    try {
      const meta = await readPdfMetadata(picked)
      setFile(picked)
      setValues(meta)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read metadata.')
    }
  }

  useTransferredFile(handleFile)

  const handleSave = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      const blob = await writePdfMetadata(file, values)
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save metadata.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    setFile(null)
    setValues(EMPTY_META)
    setResult(null)
    setError(null)
  }

  return (
    <ToolShell
      title="Metadata"
      description="View, edit, or strip PDF document properties."
      hasFile={Boolean(file && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Saving...' : 'Save metadata'}
      actionDisabled={processing}
      onAction={handleSave}
      options={
        <div className="space-y-3">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Clear all fields to strip identifying metadata before sharing.
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={() => setValues(EMPTY_META)}
          >
            Strip all fields
          </Button>
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_metadata.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <Input
            label="Title"
            value={values.title}
            onChange={(e) => setValues({ ...values, title: e.target.value })}
          />
          <Input
            label="Author"
            value={values.author}
            onChange={(e) => setValues({ ...values, author: e.target.value })}
          />
          <Input
            label="Subject"
            value={values.subject}
            onChange={(e) => setValues({ ...values, subject: e.target.value })}
          />
          <Input
            label="Keywords (comma-separated)"
            value={values.keywords}
            onChange={(e) => setValues({ ...values, keywords: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Creator"
              value={values.creator}
              onChange={(e) => setValues({ ...values, creator: e.target.value })}
            />
            <Input
              label="Producer"
              value={values.producer}
              onChange={(e) => setValues({ ...values, producer: e.target.value })}
            />
          </div>
        </div>
      )}
    </ToolShell>
  )
}
