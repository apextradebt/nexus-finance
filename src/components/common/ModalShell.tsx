import React from 'react'
import { X } from 'lucide-react'

interface ModalShellProps {
  title: string
  subtitle?: string
  isDark?: boolean
  maxWidth?: 'sm' | 'md' | 'lg' | '2xl'
  positioning?: 'fixed' | 'absolute'
  onClose: () => void
  onSubmit?: (e: React.FormEvent) => void
  children: React.ReactNode
}

const MAX_WIDTH_CLASS: Record<NonNullable<ModalShellProps['maxWidth']>, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  '2xl': 'max-w-2xl',
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  isDark = false,
  maxWidth = 'md',
  positioning = 'absolute',
  onClose,
  onSubmit,
  children,
}) => {
  const containerClass = `w-full ${MAX_WIDTH_CLASS[maxWidth]} max-h-full overflow-y-auto custom-scrollbar rounded-3xl p-6 shadow-2xl border ${
    isDark
      ? 'bg-slate-900 border-slate-700 text-white'
      : 'bg-white border-slate-200 text-slate-800'
  }`

  const header = (
    <div className="flex items-center justify-between gap-2 mb-4">
      <div className="min-w-0">
        <h3 className="text-base font-bold truncate">{title}</h3>
        {subtitle && (
          <p className="text-[11px] text-slate-400 truncate mt-0.5">{subtitle}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
        aria-label="Fermer"
      >
        <X size={16} />
      </button>
    </div>
  )

  return (
    <div
      className={`${positioning} inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4`}
    >
      {onSubmit ? (
        <form onSubmit={onSubmit} className={containerClass}>
          {header}
          {children}
        </form>
      ) : (
        <div role="dialog" aria-modal="true" className={containerClass}>
          {header}
          {children}
        </div>
      )}
    </div>
  )
}
