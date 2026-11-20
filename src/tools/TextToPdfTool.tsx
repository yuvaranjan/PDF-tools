import { useState } from 'react'
import { ToolShell } from '../components/layout/ToolShell'
import { ResultCard } from '../components/ui/ResultCard'
import { Select } from '../components/ui/Select'
import { Slider } from '../components/ui/Slider'
import { markdownTextToPdf } from '../lib/pdf/textToPdf'

const SAMPLE = `# Notes

Write plain text or Markdown here:
- Headings (#, ##, ###)
- Bullet lists (- or *)
- Horizontal dividers (---)

---

Everything is converted locally in your browser.`

export default function TextToPdfTool() {
  const [content, setContent] = useState(SAMPLE)
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4')
  const [fontSize, setFontSize] = useState(11)
  const [marginPt, setMarginPt] = useState(48)
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleGenerate = async () => {
    setError(null)
    setProcessing(true)
    try {
      const blob = await markdownTextToPdf(content, {
        pageSize,
        fontSize,
        marginPt,
      })
      setResult(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create PDF.')
    } finally {
      setProcessing(false)
    }
  }

  const handleLoadTxt = async (file: File | undefined) => {
    if (!file) return
    setContent(await file.text())
  }

  return (
    <ToolShell
      title="Markdown / Text to PDF"
      description="Convert plain text or Markdown notes into a formatted PDF."
      hasFile={!result}
      error={error}
      actionLabel={processing ? 'Creating PDF...' : 'Create PDF'}
      actionDisabled={processing || !content.trim()}
      onAction={handleGenerate}
      options={
        <div className="space-y-4">
          <Select
            label="Page size"
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter')}
          >
            <option value="a4">A4</option>
            <option value="letter">US Letter</option>
          </Select>

          <Slider
            label="Font size"
            valueLabel={`${fontSize} pt`}
            min={9}
            max={16}
            step={1}
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
          />

          <Slider
            label="Margin"
            valueLabel={`${marginPt} pt`}
            min={24}
            max={72}
            step={6}
            value={marginPt}
            onChange={(e) => setMarginPt(Number(e.target.value))}
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Load .txt or .md file
            </label>
            <input
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              onChange={(e) => handleLoadTxt(e.target.files?.[0])}
              className="block w-full text-xs text-zinc-600 file:mr-2 file:rounded file:border file:border-zinc-300 file:bg-white file:px-2.5 file:py-1.5 file:text-xs file:font-medium dark:text-zinc-400 dark:file:border-zinc-700 dark:file:bg-zinc-800 dark:file:text-zinc-200"
            />
          </div>
        </div>
      }
    >
      {result ? (
        <ResultCard
          blob={result}
          defaultFilename="document.pdf"
          onReset={() => setResult(null)}
        />
      ) : (
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={18}
          placeholder="Type or paste text / Markdown..."
          className="w-full rounded-lg border border-zinc-200 bg-white p-4 font-mono text-xs leading-relaxed text-zinc-900 focus:border-zinc-900 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-500"
        />
      )}
    </ToolShell>
  )
}
