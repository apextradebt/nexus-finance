import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useCompany } from '../../../context/CompanyContext'
import { FLOW_TYPE_META } from '../../../engine'
import { FlowInspectorSection } from './inspector/FlowInspectorSection'
import { ActorInspectorSection } from './inspector/ActorInspectorSection'

export const SimulationInspectorDrawer: React.FC<{
  theme?: 'light' | 'dark'
}> = ({ theme = 'light' }) => {
  const isDark = theme === 'dark'
  const {
    inspectedItem,
    setInspectedItem,
    simulationResult,
    arborescenceNodes,
    arborescenceEdges,
    fiscalRules,
    scenarioParams,
    toggleEdgeRuleOverride,
    updateEdgeTaxOption,
    updateEdgeGeometry,
    updateNodeTaxOption,
    updateNodeFiscalParts,
    upsertOwnershipEdge,
    toggleActorRuleOverride,
    addActorRule,
    removeActorRule,
    persistArborescence,
    simulationAmount,
  } = useCompany()

  if (!inspectedItem) return null

  const ruleById = new Map(fiscalRules.map((r) => [r.id, r]))

  const inspectedFlow =
    inspectedItem.kind === 'edge'
      ? simulationResult.fluxResults.find((f) => f.flowId === inspectedItem.id) ?? null
      : null
  const rawEdge =
    inspectedItem.kind === 'edge'
      ? arborescenceEdges.find((e) => e.id === inspectedItem.id) ?? null
      : null

  const inspectedAccount =
    inspectedItem.kind === 'actor'
      ? simulationResult.accountsByActorId[inspectedItem.id] ?? null
      : null
  const rawNode =
    inspectedItem.kind === 'actor'
      ? arborescenceNodes.find((n) => n.id === inspectedItem.id) ?? null
      : null

  const inspectedFlowTargetAccount = inspectedFlow
    ? simulationResult.accountsByActorId[inspectedFlow.targetId] ?? null
    : null
  const isDividendToPerson =
    inspectedFlow?.flowType === 'DIVIDENDES' &&
    inspectedFlowTargetAccount?.actorType === 'Compte perso'

  const defaultTaxLabel = inspectedFlow
    ? arborescenceNodes.find((n) => n.id === inspectedFlow.targetId)?.taxOption ??
      scenarioParams.defaultTaxOption
    : scenarioParams.defaultTaxOption

  const handleRenameNode = (nextLabel: string) => {
    if (!rawNode) return
    const nextNodes = arborescenceNodes.map((n) =>
      n.id === rawNode.id ? { ...n, label: nextLabel } : n,
    )
    persistArborescence(nextNodes, arborescenceEdges, simulationAmount, false)
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end pointer-events-none">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setInspectedItem(null)}
          className="fixed inset-0 bg-slate-950/30 backdrop-blur-[1px] pointer-events-auto"
        />

        <motion.aside
          initial={{ x: 420 }}
          animate={{ x: 0 }}
          exit={{ x: 420 }}
          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
          className={`relative z-10 w-full max-w-md h-full border-l p-6 shadow-2xl overflow-y-auto custom-scrollbar pointer-events-auto flex flex-col gap-5 ${
            isDark
              ? 'bg-slate-900/95 border-slate-700/80 text-slate-100'
              : 'bg-white/95 border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-slate-800">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">
                {inspectedItem.kind === 'edge'
                  ? 'Inspection du flux'
                  : "Inspection de l'acteur"}
              </p>
              <h2 className="text-base font-bold truncate mt-0.5">
                {inspectedFlow
                  ? FLOW_TYPE_META[inspectedFlow.flowType].label
                  : inspectedAccount?.name ?? rawNode?.label ?? 'Détail'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setInspectedItem(null)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Fermer le tiroir d'inspection"
            >
              <X size={16} />
            </button>
          </div>

          {inspectedFlow && rawEdge && (
            <FlowInspectorSection
              isDark={isDark}
              inspectedFlow={inspectedFlow}
              rawEdge={rawEdge}
              isDividendToPerson={isDividendToPerson}
              defaultTaxLabel={defaultTaxLabel}
              ruleById={ruleById}
              onToggleRuleOverride={toggleEdgeRuleOverride}
              onUpdateEdgeTaxOption={updateEdgeTaxOption}
              onUpdateEdgeGeometry={updateEdgeGeometry}
              onUpsertOwnership={upsertOwnershipEdge}
            />
          )}

          {inspectedItem.kind === 'actor' && (
            <ActorInspectorSection
              isDark={isDark}
              inspectedAccount={inspectedAccount}
              rawNode={rawNode}
              isEtatNode={inspectedItem.id === '__etat__'}
              simulationResult={simulationResult}
              fiscalRules={fiscalRules}
              defaultTaxOption={scenarioParams.defaultTaxOption}
              onUpdateNodeTaxOption={updateNodeTaxOption}
              onUpdateNodeFiscalParts={updateNodeFiscalParts}
              onToggleActorRule={toggleActorRuleOverride}
              onAddActorRule={addActorRule}
              onRemoveActorRule={removeActorRule}
              onRenameNode={handleRenameNode}
            />
          )}
        </motion.aside>
      </div>
    </AnimatePresence>
  )
}
