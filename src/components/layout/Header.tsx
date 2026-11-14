import { Link, useLocation } from 'react-router-dom'
import { FileText, Moon, Sun, ArrowLeft } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'

export function Header() {
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const isHome = location.pathname === '/'

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/95 backdrop-blur dark:border-zinc-800/80 dark:bg-zinc-950/90">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-3">
          {!isHome && (
            <Link
              to="/"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
              aria-label="Back to tools"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
          )}
          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <FileText className="h-5 w-5 text-zinc-900 dark:text-zinc-100" />
            <span>PDF Tools</span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden rounded-md border border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-600 sm:inline-block dark:border-zinc-800 dark:text-zinc-400">
            Local only
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  )
}
