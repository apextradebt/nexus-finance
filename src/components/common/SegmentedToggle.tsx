import React from 'react'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  icon?: React.ReactNode
}

interface SegmentedToggleProps<T extends string> {
  options: readonly SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  isDark?: boolean
  size?: 'xs' | 'sm'
  className?: string
}

export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
  isDark = false,
  size = 'xs',
  className = '',
}: SegmentedToggleProps<T>) {
  const colsClass =
    options.length === 2
      ? 'grid-cols-2'
      : options.length === 3
        ? 'grid-cols-3'
        : 'grid-cols-4'

  const paddingClass = size === 'xs' ? 'py-2 px-2 text-[11px]' : 'py-2.5 px-3 text-xs'

  return (
    <div className={`grid ${colsClass} gap-1.5 ${className}`}>
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`flex items-center justify-center gap-1.5 rounded-xl border font-semibold transition-all cursor-pointer ${paddingClass} ${
              active
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300'
                : isDark
                  ? 'border-slate-700 text-slate-400 hover:text-white hover:border-slate-600'
                  : 'border-slate-200 text-slate-500 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            {opt.icon}
            <span className="truncate">{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}
