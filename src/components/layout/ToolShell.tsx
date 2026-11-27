import { useState, type ReactNode } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { Button } from '../ui/Button'

interface ToolShellProps {
  title: string
  description: string
  hasFile: boolean
  options?: ReactNode
  actionLabel?: string
  actionDisabled?: boolean
  onAction?: () => void
  onReset?: () => void
  error?: string | null
  children: ReactNode
}

export function ToolShell({
  title,
  description,
  hasFile,
  options,
  actionLabel,
  actionDisabled,
  onAction,
  onReset,
  error,
  children,
}: ToolShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-24 lg:pb-8">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
        </div>
        {hasFile && onReset && (
          <Button variant="ghost" size="sm" onClick={onReset}>
            Clear
          </Button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-red-300 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <div className={hasFile && options ? 'grid gap-6 lg:grid-cols-[1fr_320px]' : ''}>
        <div className="min-w-0">{children}</div>

        {hasFile && (options || onAction) && (
          <aside className="hidden lg:block">
            <div className="sticky top-20 space-y-4 rounded-lg border border-zinc-200/90 bg-white p-4 dark:border-zinc-800/80 dark:bg-zinc-900/80">
              {options}
              {onAction && actionLabel && (
                <Button
                  className="w-full"
                  disabled={actionDisabled}
                  onClick={onAction}
                >
                  {actionLabel}
                </Button>
              )}
            </div>
          </aside>
        )}
      </div>

      {hasFile && (options || onAction) && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur lg:hidden dark:border-zinc-800 dark:bg-zinc-950/95">
          <div className="mx-auto flex max-w-6xl items-center gap-2">
            {options && (
              <Button
                variant="secondary"
                className="shrink-0"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open options"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Options</span>
              </Button>
            )}
            {onAction && actionLabel && (
              <Button
                className="flex-1"
                disabled={actionDisabled}
                onClick={onAction}
              >
                {actionLabel}
              </Button>
            )}
          </div>
        </div>
      )}

      {drawerOpen && options && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-xl border-t border-zinc-200 bg-white p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Options</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                aria-label="Close options"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">{options}</div>
            {onAction && actionLabel && (
              <div className="mt-5">
                <Button
                  className="w-full"
                  disabled={actionDisabled}
                  onClick={() => {
                    setDrawerOpen(false)
                    onAction()
                  }}
                >
                  {actionLabel}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
