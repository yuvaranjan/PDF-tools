import { useState } from 'react'
import { ToolShell } from '../components/layout/ToolShell'
import { FileDropzone } from '../components/pdf/FileDropzone'
import { useTransferredFile } from '../hooks/useTransferredFile'
import { inspectPdf, type PdfInspectionReport } from '../lib/pdf/inspect'
import { formatBytes } from '../utils/format'

export default function InspectTool() {
  const [report, setReport] = useState<PdfInspectionReport | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError(null)
    try {
      setReport(await inspectPdf(picked))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to inspect PDF.')
    }
  }

  useTransferredFile(handleFile)

  const reset = () => {
    setReport(null)
    setError(null)
  }

  return (
    <ToolShell
      title="Inspect PDF"
      description="View page dimensions, rotation angles, and document metadata."
      hasFile={Boolean(report)}
      error={error}
      onReset={reset}
    >
      {!report ? (
        <FileDropzone label="Select PDF file" onFiles={handleFile} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">File</p>
              <p className="mt-1 truncate text-sm font-medium">{report.fileName}</p>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Size</p>
              <p className="mt-1 font-mono text-sm font-medium">
                {formatBytes(report.fileSize)}
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Pages</p>
              <p className="mt-1 font-mono text-sm font-medium">{report.pageCount}</p>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Properties
            </h2>
            <dl className="grid gap-2 text-xs sm:grid-cols-2">
              {(
                [
                  ['Title', report.title],
                  ['Author', report.author],
                  ['Subject', report.subject],
                  ['Creator', report.creator],
                  ['Producer', report.producer],
                ] as const
              ).map(([label, val]) => (
                <div key={label} className="flex justify-between gap-2 border-b border-zinc-100 py-1.5 dark:border-zinc-800">
                  <dt className="text-zinc-500 dark:text-zinc-400">{label}</dt>
                  <dd className="truncate font-mono text-zinc-900 dark:text-zinc-100">
                    {val || '—'}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Page</th>
                  <th className="px-4 py-2.5 font-medium">Points (pt)</th>
                  <th className="px-4 py-2.5 font-medium">Millimeters (mm)</th>
                  <th className="px-4 py-2.5 font-medium">Rotation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-mono dark:divide-zinc-800">
                {report.pages.map((p) => (
                  <tr key={p.pageNumber}>
                    <td className="px-4 py-2">{p.pageNumber}</td>
                    <td className="px-4 py-2">
                      {p.widthPt} × {p.heightPt}
                    </td>
                    <td className="px-4 py-2">
                      {p.widthMm} × {p.heightMm}
                    </td>
                    <td className="px-4 py-2">{p.rotation}°</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </ToolShell>
  )
}
