import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  ChevronDown,
  Check,
  Building2,
  Shield,
  FileText,
  Network,
  Landmark,
  Loader2,
  Trash2,
  BookOpen,
} from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import type { UserRole } from '../../types/company'

interface CompanyControlBarProps {
  theme?: 'light' | 'dark'
  onContextAction?: () => void
}

export const CompanyControlBar: React.FC<CompanyControlBarProps> = ({
  theme = 'light',
  onContextAction,
}) => {
  const {
    activeTab,
    setActiveTab,
    entities,
    activeEntity,
    setActiveEntityId,
    deleteEntity,
    isLoadingCompanies,
    setIsNewEntityModalOpen,
    setIsNewRuleModalOpen,
    userRole,
    setUserRole,
  } = useCompany()

  const [isEntityDropdownOpen, setIsEntityDropdownOpen] = useState(false)
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false)

  const entityDropdownRef = useRef<HTMLDivElement>(null)
  const roleDropdownRef = useRef<HTMLDivElement>(null)
  const isDark = theme === 'dark'

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        entityDropdownRef.current &&
        !entityDropdownRef.current.contains(e.target as Node)
      ) {
        setIsEntityDropdownOpen(false)
      }
      if (
        roleDropdownRef.current &&
        !roleDropdownRef.current.contains(e.target as Node)
      ) {
        setIsRoleDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleActionClick = () => {
    if (onContextAction) {
      onContextAction()
      return
    }
    if (activeTab === 'schemas') {
      const addBlockBtn = document.getElementById('company-schema-add-block-btn')
      if (addBlockBtn) {
        addBlockBtn.click()
      } else {
        setIsNewRuleModalOpen(true)
      }
    } else if (activeTab === 'files') {
      const fileInput = document.getElementById('company-file-input')
      fileInput?.click()
    } else if (activeTab === 'arborescence') {
      const addBtn = document.getElementById('arborescence-add-actor-btn')
      addBtn?.click()
    } else if (activeTab === 'rules') {
      const addRuleBtn = document.getElementById('company-add-fiscal-rule-btn')
      addRuleBtn?.click()
    }
  }

  const tabs: {
    id: 'schemas' | 'files' | 'arborescence' | 'rules'
    label: string
    icon: React.ReactNode
  }[] = [
    {
      id: 'schemas',
      label: 'Général',
      icon: <Landmark size={14} className="opacity-70" />,
    },
    {
      id: 'files',
      label: 'Files',
      icon: <FileText size={14} className="opacity-70" />,
    },
    {
      id: 'arborescence',
      label: 'Arborescence',
      icon: <Network size={14} className="opacity-70" />,
    },
    {
      id: 'rules',
      label: 'Règles',
      icon: <BookOpen size={14} className="opacity-70" />,
    },
  ]

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      {/* Left: 3 Tab Pills ("Schémas", "Files", "Arborescence") */}
      <nav
        className={`inline-flex items-center gap-1.5 p-1 rounded-full backdrop-blur-md transition-colors duration-200 ${
          isDark
            ? 'bg-slate-900/80 border border-slate-700/60 shadow-[0_4px_20px_rgba(0,0,0,0.4)]'
            : 'bg-white/95 border border-slate-200/60 shadow-[0_2px_12px_rgba(0,0,0,0.04)]'
        }`}
        role="tablist"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <motion.button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`flex items-center gap-2 px-5 py-2 rounded-full text-[13px] font-medium transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-[#111827] text-white shadow-sm font-semibold'
                  : isDark
                    ? 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                    : 'text-[#4B5563] hover:text-[#111827] hover:bg-slate-100/70'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </motion.button>
          )
        })}
      </nav>

      {/* Right: Demo Role Switcher + Entity Selector Dropdown + Contextual '+' Button */}
      <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
        {/* Demo Role Switcher */}
        <div className="relative" ref={roleDropdownRef}>
          <button
            type="button"
            onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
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
                userRole === 'COLLABORATEUR'
                  ? 'text-rose-500'
                  : 'text-emerald-500'
              }
            />
            <span>
              Vue :{' '}
              {userRole === 'GERANT'
                ? 'Gérant'
                : userRole === 'ADMIN'
                  ? 'Admin'
                  : 'Collaborateur'}
            </span>
            <ChevronDown size={12} className="opacity-60" />
          </button>

          <AnimatePresence>
            {isRoleDropdownOpen && (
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
                {(['GERANT', 'ADMIN', 'COLLABORATEUR'] as UserRole[]).map(
                  (r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setUserRole(r)
                        setIsRoleDropdownOpen(false)
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-left cursor-pointer transition-colors ${
                        userRole === r
                          ? 'bg-indigo-50 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 font-semibold'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span>
                        {r === 'GERANT'
                          ? 'Gérant (Accès complet)'
                          : r === 'ADMIN'
                            ? 'Admin (Accès complet)'
                            : 'Collaborateur (Restreint)'}
                      </span>
                      {userRole === r && <Check size={12} />}
                    </button>
                  )
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Entity Selector Dropdown */}
        <div className="relative" ref={entityDropdownRef}>
          <motion.button
            type="button"
            onClick={() => setIsEntityDropdownOpen(!isEntityDropdownOpen)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-[13px] font-medium backdrop-blur-md transition-all cursor-pointer ${
              isDark
                ? 'bg-slate-900/80 border border-slate-700/60 text-slate-100 hover:bg-slate-800'
                : 'bg-white/95 border border-slate-200/70 text-[#1E293B] hover:bg-white shadow-[0_2px_12px_rgba(0,0,0,0.04)]'
            }`}
          >
            {isLoadingCompanies ? (
              <Loader2 size={14} className="animate-spin text-indigo-500" />
            ) : (
              <Building2 size={15} className="text-indigo-500 flex-shrink-0" />
            )}
            <span className="max-w-[180px] truncate font-semibold">
              {activeEntity.name}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 font-mono">
              {activeEntity.type}
            </span>
            <ChevronDown
              size={14}
              className={`transition-transform duration-200 text-slate-400 ${
                isEntityDropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </motion.button>

          {/* Dropdown Menu */}
          <AnimatePresence>
            {isEntityDropdownOpen && (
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
                    const isCurrent = entity.id === activeEntity.id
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
                            setActiveEntityId(entity.id)
                            setIsEntityDropdownOpen(false)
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
                                  void deleteEntity(entity.id)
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
                      setIsEntityDropdownOpen(false)
                      setIsNewEntityModalOpen(true)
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

        {/* Circular Dark Contextual Action Button '+' */}
        <motion.button
          type="button"
          onClick={handleActionClick}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          title={
            activeTab === 'schemas'
              ? "Ajouter un bloc au schéma de l'entreprise"
              : activeTab === 'files'
                ? 'Importer un justificatif ou une facture'
                : activeTab === 'rules'
                  ? "Ajouter une règle d'entreprise"
                  : "Ajouter un acteur à l'arborescence"
          }
          className="flex items-center justify-center w-10 h-10 rounded-full bg-[#111827] text-white shadow-md hover:bg-black transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827]/40"
        >
          <Plus size={18} strokeWidth={2.5} />
        </motion.button>
      </div>
    </div>
  )
}
