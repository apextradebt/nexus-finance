import React from 'react'
import { motion } from 'framer-motion'
import { BookOpen, FileText, Landmark, Network, Plus } from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import { RoleSelectorDropdown } from './controls/RoleSelectorDropdown'
import { EntitySelectorDropdown } from './controls/EntitySelectorDropdown'

interface CompanyControlBarProps {
  theme?: 'light' | 'dark'
  onContextAction?: () => void
}

const TABS: {
  id: 'général' | 'files' | 'rules' | 'arborescence globale'
  label: string
  icon: React.ReactNode
}[] = [
    {
      id: 'général',
      label: 'général',
      icon: <Landmark size={14} className="opacity-70" />,
    },
    {
      id: 'files',
      label: 'Files',
      icon: <FileText size={14} className="opacity-70" />,
    },

    {
      id: 'rules',
      label: 'Règles',
      icon: <BookOpen size={14} className="opacity-70" />,
    },
    {
      id: 'arborescence globale',
      label: 'arborescence globale',
      icon: <Network size={14} className="opacity-70" />,
    },
  ]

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

  const isDark = theme === 'dark'

  const handleActionClick = () => {
    if (onContextAction) {
      onContextAction()
      return
    }
    if (activeTab === 'général') {
      setIsNewRuleModalOpen(true)
    } else if (activeTab === 'files') {
      document.getElementById('company-file-input')?.click()
    } else if (activeTab === 'arborescence globale') {
      document.getElementById('arborescence-add-actor-btn')?.click()
    } else if (activeTab === 'rules') {
      document.getElementById('company-add-fiscal-rule-btn')?.click()
    }
  }

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      {/* Left: Tab Pills */}
      <nav
        className={`inline-flex items-center gap-1.5 p-1 rounded-full backdrop-blur-md transition-colors duration-200 ${isDark
          ? 'bg-slate-900/80 border border-slate-700/60 shadow-[0_4px_20px_rgba(0,0,0,0.4)]'
          : 'bg-white/95 border border-slate-200/60 shadow-[0_2px_12px_rgba(0,0,0,0.04)]'
          }`}
        role="tablist"
      >
        {TABS.map((tab) => {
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
              className={`flex items-center gap-2 px-5 py-2 rounded-full text-[13px] font-medium transition-all duration-200 cursor-pointer ${isActive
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

      {/* Right: Role Switcher + Entity Selector + Contextual '+' Button */}
      <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
        <RoleSelectorDropdown
          isDark={isDark}
          userRole={userRole}
          onSelectRole={setUserRole}
        />

        <EntitySelectorDropdown
          isDark={isDark}
          entities={entities}
          activeEntity={activeEntity}
          isLoading={isLoadingCompanies}
          onSelectEntity={setActiveEntityId}
          onDeleteEntity={deleteEntity}
          onOpenNewEntityModal={() => setIsNewEntityModalOpen(true)}
        />

        <motion.button
          type="button"
          onClick={handleActionClick}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          title={
            activeTab === 'général'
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
