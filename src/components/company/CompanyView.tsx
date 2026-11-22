import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useCompany } from '../../context/CompanyContext'
import { CompanyControlBar } from './CompanyControlBar'
import { RestrictedAccessCard } from './RestrictedAccessCard'
import { EntityIdentityBanner } from './EntityIdentityBanner'
import { RevolutCashflowWidget } from './RevolutCashflowWidget'
import { EntityRulesWidget } from './EntityRulesWidget'
import { CompanyFilesView } from './CompanyFilesView'
import { GroupFlowNetworkView } from './GroupFlowNetworkView'
import { TaxOptimizationSimulator } from './TaxOptimizationSimulator'
import { NewEntityModal } from './modal/NewEntityModal'
import { AddRuleModal } from './modal/AddRuleModal'

interface CompanyViewProps {
  theme?: 'light' | 'dark'
}

export const CompanyView: React.FC<CompanyViewProps> = ({ theme = 'light' }) => {
  const { hasAccess, activeTab, setIsNewRuleModalOpen } = useCompany()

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
    <div className="flex-1 flex flex-col min-w-0 h-full p-4 sm:p-6 overflow-hidden space-y-4">
      {/* Top Company Control Bar (Tabs + Entity Selector + Action '+' + Demo Role Switcher) */}
      <CompanyControlBar
        theme={theme}
        onContextAction={() => {
          if (activeTab === 'schemas') {
            setIsNewRuleModalOpen(true)
          } else if (activeTab === 'files') {
            const input = document.getElementById('company-file-input')
            input?.click()
          } else if (activeTab === 'arborescence') {
            const sim = document.getElementById('simulation-amount-input')
            sim?.focus()
          }
        }}
      />

      {/* Main Workspace based on active tab */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {/* TAB 1: SCHÉMAS */}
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

              {/* 2-column Grid: Left Revolut Pro Trésorerie / Right Règles Entreprise */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-2">
                <RevolutCashflowWidget theme={theme} />
                <EntityRulesWidget theme={theme} />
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
              className="flex-1 flex flex-col lg:flex-row gap-4 overflow-y-auto pr-1 custom-scrollbar"
            >
              {/* Left/Center: Interactive Group Nodal Network */}
              <div className="flex-1 min-h-[460px] flex flex-col">
                <GroupFlowNetworkView theme={theme} />
              </div>

              {/* Right: Tax Optimization Simulator */}
              <div className="w-full lg:w-[420px] flex-shrink-0">
                <TaxOptimizationSimulator theme={theme} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modals */}
      <NewEntityModal theme={theme} />
      <AddRuleModal theme={theme} />
    </div>
  )
}
