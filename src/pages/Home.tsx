import { Link } from 'react-router-dom'
import { TOOL_CATEGORIES, TOOLS } from '../tools/registry'

export default function Home() {
  const readyTools = TOOLS.filter((t) => t.ready)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight">PDF Tools</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Runs locally in your browser. Files never leave your device.
        </p>
      </div>

      {readyTools.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          Tools are being added.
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
                        className="group flex flex-col gap-2 rounded-lg border border-zinc-200/90 bg-white p-4 transition-colors hover:border-zinc-400 dark:border-zinc-800/80 dark:bg-zinc-900/70 dark:hover:border-zinc-600 dark:hover:bg-zinc-900"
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
