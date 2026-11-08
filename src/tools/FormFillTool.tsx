import { useState } from 'react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { Input } from '../components/ui/Input'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { useTransferredFile } from '../hooks/useTransferredFile'
import {
  applyPdfFormValues,
  readPdfFormFields,
  type FormFieldInfo,
} from '../lib/pdf/forms'
import { stripExtension } from '../utils/format'

export default function FormFillTool() {
  const [file, setFile] = useState<File | null>(null)
  const [fields, setFields] = useState<FormFieldInfo[]>([])
  const [values, setValues] = useState<Record<string, string | boolean>>({})
  const [flatten, setFlatten] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError(null)
    setResult(null)
    try {
      const detected = await readPdfFormFields(picked)
      setFile(picked)
      setFields(detected)
      const initial: Record<string, string | boolean> = {}
      for (const f of detected) initial[f.name] = f.value
      setValues(initial)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read form fields.')
    }
  }

  useTransferredFile(handleFile)

  const handleSave = async () => {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      const blob = await applyPdfFormValues(file, values, flatten)
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save form.')
    } finally {
      setProcessing(false)
    }
  }

  const reset = () => {
    setFile(null)
    setFields([])
    setValues({})
    setResult(null)
    setError(null)
  }

  return (
    <ToolShell
      title="Fill & Flatten Forms"
      description="Fill interactive PDF form fields and optionally flatten them."
      hasFile={Boolean(file && !result)}
      error={error}
      onReset={reset}
      actionLabel={processing ? 'Saving...' : flatten ? 'Fill & Flatten' : 'Save form'}
      actionDisabled={processing || fields.length === 0}
      onAction={handleSave}
      options={
        <div className="space-y-4">
          <div className="text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
              {fields.length}
            </span>{' '}
            {fields.length === 1 ? 'field' : 'fields'} detected
          </div>

          <label className="flex cursor-pointer items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={flatten}
              onChange={(e) => setFlatten(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
            />
            <span>Flatten form fields (make non-editable)</span>
          </label>
        </div>
      }
    >
      {result && file ? (
        <ResultCard
          blob={result}
          defaultFilename={`${stripExtension(file.name)}_filled.pdf`}
          originalSize={file.size}
          onReset={reset}
        />
      ) : !file ? (
        <FileDropzone label="Select PDF form" onFiles={handleFile} />
      ) : fields.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          No interactive AcroForm fields found in this PDF. Use Sign PDF or Annotate & Redact to place text on flat PDFs.
        </div>
      ) : (
        <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          {fields.map((field) => {
            if (field.type === 'checkbox') {
              return (
                <label
                  key={field.name}
                  className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(values[field.name])}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, [field.name]: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
                  />
                  <span>{field.name}</span>
                </label>
              )
            }

            if (field.type === 'dropdown' || field.type === 'radio') {
              return (
                <Select
                  key={field.name}
                  label={field.name}
                  value={String(values[field.name] ?? '')}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                >
                  <option value="">-- Select --</option>
                  {(field.options ?? []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </Select>
              )
            }

            return (
              <Input
                key={field.name}
                label={field.name}
                value={String(values[field.name] ?? '')}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                }
              />
            )
          })}
        </div>
      )}
    </ToolShell>
  )
}
