import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Building2,
  Check,
  ChevronDown,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react'
import type { CompanyEntity } from '../../../types/company'

interface EntitySelectorDropdownProps {
  isDark: boolean
  entities: CompanyEntity[]
  activeEntity: CompanyEntity | null
  isLoading: boolean
  onSelectEntity: (id: string) => void
  onDeleteEntity: (id: string) => Promise<void>
  onOpenNewEntityModal: () => void
}

export function EntitySelectorDropdown({
  isDark,
  entities,
  activeEntity,
  isLoading,
  onSelectEntity,
  onDeleteEntity,
  onOpenNewEntityModal,
}: EntitySelectorDropdownProps) {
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

  return (
    <div className="relative" ref={containerRef}>
      <motion.button
        type="button"
        onClick={() => setOpen((p) => !p)}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-[13px] font-medium backdrop-blur-md transition-all cursor-pointer ${
          isDark
            ? 'bg-slate-900/80 border border-slate-700/60 text-slate-100 hover:bg-slate-800'
            : 'bg-white/95 border border-slate-200/70 text-[#1E293B] hover:bg-white shadow-[0_2px_12px_rgba(0,0,0,0.04)]'
        }`}
      >
        {isLoading ? (
          <Loader2 size={14} className="animate-spin text-indigo-500" />
        ) : (
          <Building2 size={15} className="text-indigo-500 flex-shrink-0" />
        )}
        <span className="max-w-[180px] truncate font-semibold">
          {activeEntity ? activeEntity.name : isLoading ? 'Chargement...' : 'Aucune société'}
        </span>
        {activeEntity && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 font-mono">
            {activeEntity.type}
          </span>
        )}
        <ChevronDown
          size={14}
          className={`transition-transform duration-200 text-slate-400 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className={`absolute right-0 mt-2 w-80 rounded-3xl p-2 z-50 backdrop-blur-xl shadow-2xl ${
              isDark
                ? 'bg-slate-900/95 border border-slate-700/70 text-slate-100 shadow-[0_12px_40px_rgba(0,0,0,0.6)]'
                : 'bg-white/95 border border-slate-100 text-slate-800 shadow-[0_12px_40px_rgba(0,0,0,0.12)]'
            }`}
          >
            <div className="px-3 py-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Structures du Groupe</span>
              <span className="text-[10px] font-mono text-emerald-500 normal-case">
                Nextcloud WebDAV
              </span>
            </div>

            <div className="space-y-1 max-h-64 overflow-y-auto custom-scrollbar">
              {entities.map((entity) => {
                const isCurrent = activeEntity ? entity.id === activeEntity.id : false
                return (
                  <div
                    key={entity.id}
                    className={`group flex items-center justify-between px-3 py-2 rounded-2xl text-[13px] transition-colors ${
                      isCurrent
                        ? isDark
                          ? 'bg-slate-800 text-white font-medium'
                          : 'bg-slate-100 text-[#111827] font-semibold'
                        : isDark
                          ? 'text-slate-300 hover:bg-slate-800/60'
                          : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectEntity(entity.id)
                        setOpen(false)
                      }}
                      className="flex-1 flex items-center gap-2 truncate text-left cursor-pointer"
                    >
                      <span
                        className={`w-2 h-2 rounded-full flex-shrink-0 ${
                          entity.type === 'Holding'
                            ? 'bg-amber-400'
                            : entity.type === 'SCI'
                              ? 'bg-emerald-400'
                              : 'bg-indigo-400'
                        }`}
                      />
                      <span className="truncate">{entity.name}</span>
                      <span className="text-[10px] text-slate-400">
                        ({entity.type})
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {isCurrent && (
                        <Check size={14} className="text-emerald-500" />
                      )}
                      {entities.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (
                              window.confirm(
                                `Supprimer "${entity.name}" et son dossier Nextcloud ?`
                              )
                            ) {
                              void onDeleteEntity(entity.id)
                            }
                          }}
                          title="Supprimer cette société"
                          className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            <div
              className={`mt-2 pt-2 border-t ${
                isDark ? 'border-slate-800' : 'border-slate-100'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onOpenNewEntityModal()
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-2xl text-[13px] font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
              >
                <Plus size={15} />
                <span>Nouvelle entreprise</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
