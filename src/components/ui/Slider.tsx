import type { InputHTMLAttributes } from 'react'

interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  valueLabel?: string
}

export function Slider({ label, valueLabel, className = '', id, ...props }: SliderProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={id} className="font-medium text-zinc-700 dark:text-zinc-300">
          {label}
        </label>
        {valueLabel !== undefined && (
          <span className="font-mono text-zinc-600 dark:text-zinc-400">{valueLabel}</span>
        )}
      </div>
      <input
        id={id}
        type="range"
        className={`w-full accent-zinc-900 dark:accent-zinc-100 ${className}`}
        {...props}
      />
    </div>
  )
}
