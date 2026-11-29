import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  RefreshCw,
} from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import { CompanyControlBar } from './CompanyControlBar'
import { RestrictedAccessCard } from './RestrictedAccessCard'
import { EntityIdentityBanner } from './EntityIdentityBanner'
import { RevolutCashflowWidget } from './RevolutCashflowWidget'
import { CompanySchemaNetworkView } from './CompanySchemaNetworkView'
import { CompanyFilesView } from './CompanyFilesView'
import { CompanyRulesTabView } from './CompanyRulesTabView'
import { GroupFlowNetworkView } from './GroupFlowNetworkView'
import { TaxOptimizationSimulator } from './TaxOptimizationSimulator'
import { PanneauFlux } from './flux/PanneauFlux'
import { FicheAssocie } from './flux/FicheAssocie'
import { NewEntityModal } from './modal/NewEntityModal'
import { AddRuleModal } from './modal/AddRuleModal'

interface CompanyViewProps {
  theme?: 'light' | 'dark'
}

export const CompanyView: React.FC<CompanyViewProps> = ({ theme = 'light' }) => {
  const {
    hasAccess,
    activeTab,
    setIsNewRuleModalOpen,
    apiError,
    refreshCompanies,
    toasts,
    dismissToast,
  } = useCompany()

  const isDark = theme === 'dark'

  // RBAC protection check
  if (!hasAccess) {
    return (
      <div className="flex-1 flex flex-col min-w-0 h-full p-4 sm:p-6 overflow-hidden">
        <CompanyControlBar theme={theme} />
        <RestrictedAccessCard theme={theme} />
      </div>
    )
  }

  return (
    <div className="relative flex-1 flex flex-col min-w-0 h-full p-4 sm:p-6 overflow-hidden space-y-4">
      {/* Top Company Control Bar (Tabs + Entity Selector + Action '+' + Demo Role Switcher) */}
      <CompanyControlBar
        theme={theme}
        onContextAction={() => {
          if (activeTab === 'schemas') {
            const addBlockBtn = document.getElementById('company-schema-add-block-btn')
            if (addBlockBtn) {
              addBlockBtn.click()
            } else {
              setIsNewRuleModalOpen(true)
            }
          } else if (activeTab === 'files') {
            const input = document.getElementById('company-file-input')
            input?.click()
          } else if (activeTab === 'arborescence') {
            const addBtn = document.getElementById('arborescence-add-actor-btn')
            if (addBtn) {
              addBtn.click()
            } else {
              const sim = document.getElementById('simulation-amount-input')
              sim?.focus()
            }
          } else if (activeTab === 'rules') {
            const addRuleBtn = document.getElementById('company-add-fiscal-rule-btn')
            addRuleBtn?.click()
          }
        }}
      />

      {/* Nextcloud API Warning Banner if offline */}
      {apiError && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border text-xs ${
            isDark
              ? 'bg-rose-950/60 border-rose-800/70 text-rose-200'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle size={15} className="text-rose-500 flex-shrink-0" />
            <span className="truncate font-medium">
              Synchronisation Nextcloud indisponible : {apiError}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refreshCompanies()}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold bg-rose-500 text-white hover:bg-rose-600 transition-colors cursor-pointer flex-shrink-0"
          >
            <RefreshCw size={12} />
            <span>Réessayer</span>
          </button>
        </div>
      )}

      {/* Main Workspace based on active tab */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {/* TAB 1: GÉNÉRAL */}
          {activeTab === 'schemas' && (
            <motion.div
              key="schemas-tab"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex flex-col gap-4 overflow-y-auto pr-1 custom-scrollbar"
            >
              {/* Identity Banner */}
              <EntityIdentityBanner theme={theme} />

              {/* 2-column Grid: Left Revolut Pro Trésorerie / Right Schéma interactif propre à l'entreprise */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-2 flex-1">
                <RevolutCashflowWidget theme={theme} />
                <CompanySchemaNetworkView theme={theme} />
              </div>
            </motion.div>
          )}

          {/* TAB 2: FILES */}
          {activeTab === 'files' && (
            <motion.div
              key="files-tab"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex flex-col min-h-0"
            >
              <CompanyFilesView theme={theme} />
            </motion.div>
          )}

          {/* TAB 3: ARBORESCENCE */}
          {activeTab === 'arborescence' && (
            <motion.div
              key="arborescence-tab"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 overflow-y-auto lg:overflow-hidden pr-1 custom-scrollbar"
            >
              {/* Schéma : occupe toute la hauteur disponible sur grand écran (zoom et mini-carte visibles) */}
              <div className="flex-1 min-w-0 min-h-[460px] lg:min-h-0 flex flex-col">
                <GroupFlowNetworkView theme={theme} />
              </div>

              {/* Droite : gestion des flux (et l'ancien comparatif mère-fille, replié) */}
              <div className="w-full lg:w-[420px] flex-shrink-0 flex flex-col gap-3 lg:min-h-0 lg:overflow-y-auto custom-scrollbar lg:pr-1 lg:pb-2">
                <PanneauFlux theme={theme} />
                <details className="group">
                  <summary className="cursor-pointer text-[11px] font-semibold text-slate-400 hover:text-slate-600 px-2 py-1">
                    Comparatif rapide mère-fille vs sortie directe
                  </summary>
                  <div className="mt-2">
                    <TaxOptimizationSimulator theme={theme} />
                  </div>
                </details>
              </div>
            </motion.div>
          )}

          {/* TAB 4: RÈGLES */}
          {activeTab === 'rules' && (
            <motion.div
              key="rules-tab"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex flex-col min-h-0"
            >
              <CompanyRulesTabView theme={theme} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Floating Toasts (matching Roadmap feedback system) */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className={`pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border shadow-xl text-xs font-medium backdrop-blur-xl ${
                isDark
                  ? 'bg-slate-900/95 border-slate-700 text-slate-100'
                  : 'bg-white/95 border-slate-200 text-slate-800'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
              ) : toast.type === 'error' ? (
                <AlertCircle size={14} className="text-rose-500 flex-shrink-0" />
              ) : (
                <Info size={14} className="text-indigo-500 flex-shrink-0" />
              )}
              <span className="max-w-sm truncate">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="opacity-60 hover:opacity-100 cursor-pointer"
                aria-label="Fermer la notification"
              >
                <X size={13} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Modals */}
      <NewEntityModal theme={theme} />
      <AddRuleModal theme={theme} />
      <FicheAssocie theme={theme} />
    </div>
  )
}
