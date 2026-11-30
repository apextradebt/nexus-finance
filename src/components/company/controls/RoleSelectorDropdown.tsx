import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, ChevronDown, Shield } from 'lucide-react'
import type { UserRole } from '../../../types/company'

interface RoleSelectorDropdownProps {
  isDark: boolean
  userRole: UserRole
  onSelectRole: (role: UserRole) => void
}

const ROLES: { value: UserRole; short: string; label: string }[] = [
  { value: 'GERANT', short: 'Gérant', label: 'Gérant (Accès complet)' },
  { value: 'ADMIN', short: 'Admin', label: 'Admin (Accès complet)' },
  {
    value: 'COLLABORATEUR',
    short: 'Collaborateur',
    label: 'Collaborateur (Restreint)',
  },
]

export function RoleSelectorDropdown({
  isDark,
  userRole,
  onSelectRole,
}: RoleSelectorDropdownProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const currentLabel = ROLES.find((r) => r.value === userRole)?.short ?? userRole

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border backdrop-blur-md transition-all cursor-pointer ${
          userRole === 'COLLABORATEUR'
            ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300'
            : isDark
              ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
              : 'bg-slate-100/80 border-slate-200 text-slate-600 hover:bg-slate-200/60'
        }`}
        title="Sélecteur de rôle pour démonstration"
      >
        <Shield
          size={12}
          className={
            userRole === 'COLLABORATEUR' ? 'text-rose-500' : 'text-emerald-500'
          }
        />
        <span>Vue : {currentLabel}</span>
        <ChevronDown size={12} className="opacity-60" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            className={`absolute right-0 mt-2 w-48 rounded-2xl p-1.5 z-50 backdrop-blur-xl shadow-xl border ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-slate-100'
                : 'bg-white border-slate-150 text-slate-800 shadow-xl'
            }`}
          >
            <div className="px-2.5 py-1 text-[10px] uppercase font-semibold text-slate-400">
              Rôle Démonstration
            </div>
            {ROLES.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => {
                  onSelectRole(r.value)
                  setOpen(false)
                }}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-left cursor-pointer transition-colors ${
                  userRole === r.value
                    ? 'bg-indigo-50 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-300'
                }`}
              >
                <span>{r.label}</span>
                {userRole === r.value && <Check size={12} />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
