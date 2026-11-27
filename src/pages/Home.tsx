import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { TOOL_CATEGORIES, TOOLS } from '../tools/registry'

export default function Home() {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const normalized = query.trim().toLowerCase()
  const readyTools = TOOLS.filter((t) => {
    if (!t.ready) return false
    if (!normalized) return true
    return (
      t.name.toLowerCase().includes(normalized) ||
      t.description.toLowerCase().includes(normalized) ||
      t.category.toLowerCase().includes(normalized)
    )
  })

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">PDF Tools</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Runs locally in your browser. Files never leave your device.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tools... (/)"
            aria-label="Filter tools"
            className="h-10 w-full rounded-md border border-zinc-300 bg-white pl-9 pr-8 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {readyTools.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          No tools match "{query}".
        </div>
      ) : (
        <div className="space-y-8">
          {TOOL_CATEGORIES.map((category) => {
            const items = readyTools.filter((t) => t.category === category)
            if (items.length === 0) return null
            return (
              <section key={category}>
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {category}
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {items.map((tool) => {
                    const Icon = tool.icon
                    return (
                      <Link
                        key={tool.id}
                        to={tool.path}
                        className="group flex flex-col gap-2 rounded-lg border border-zinc-200/90 bg-white p-4 transition-colors hover:border-zinc-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-800/80 dark:bg-zinc-900/70 dark:hover:border-zinc-600 dark:hover:bg-zinc-900 dark:focus-visible:outline-zinc-100"
                      >
                        <Icon className="h-5 w-5 text-zinc-700 dark:text-zinc-300" />
                        <div>
                          <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {tool.name}
                          </div>
                          <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                            {tool.description}
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
