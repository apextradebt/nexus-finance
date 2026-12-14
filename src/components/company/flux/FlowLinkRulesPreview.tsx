import React from 'react'
import { CheckCircle2, ShieldCheck } from 'lucide-react'
import {
  buildSimulationInputFromArborescence,
  matchRulesForFlow,
  type ExecutableFiscalRule,
  type FlowInputMode,
  type ScenarioParams,
  type SelectableFlowType,
} from '../../../engine'
import type {
  ArborescenceEdge,
  ArborescenceNode,
  CompanyEntity,
} from '../../../types/company'
import type { FiscalRuleItem } from '../../../data/fiscalRulesCatalog'

export function computePreviewMatchedRules(params: {
  edgeKind: 'flow' | 'ownership'
  sourceNodeId: string
  targetNodeId: string
  flowType: SelectableFlowType
  inputMode: FlowInputMode
  numericAmount: string
  taxOption: 'PFU' | 'BAREME'
  initialEdge?: ArborescenceEdge | null
  arborescenceNodes: ArborescenceNode[]
  arborescenceEdges: ArborescenceEdge[]
  entities: CompanyEntity[]
  fiscalRules: FiscalRuleItem[]
  scenarioParams: ScenarioParams
}): ExecutableFiscalRule[] {
  const {
    edgeKind,
    sourceNodeId,
    targetNodeId,
    flowType,
    inputMode,
    numericAmount,
    taxOption,
    initialEdge,
    arborescenceNodes,
    arborescenceEdges,
    entities,
    fiscalRules,
    scenarioParams,
  } = params

  if (edgeKind !== 'flow') return []

  const parsedAmt = parseFloat(numericAmount)
  const previewInput = buildSimulationInputFromArborescence(
    arborescenceNodes,
    arborescenceEdges,
    entities,
    fiscalRules,
    scenarioParams,
  )

  const sourceActor = previewInput.actors.find((a) => a.id === sourceNodeId)
  const targetActor = previewInput.actors.find((a) => a.id === targetNodeId)
  if (!sourceActor || !targetActor) return []

  const ownership = previewInput.ownershipEdges.find(
    (o) =>
      (o.ownerId === targetActor.id && o.targetId === sourceActor.id) ||
      (o.ownerId === sourceActor.id && o.targetId === targetActor.id),
  )

  const { activeRules } = matchRulesForFlow(
    {
      flow: {
        id: initialEdge?.id ?? 'preview',
        sourceId: sourceActor.id,
        targetId: targetActor.id,
        flowType,
        inputMode,
        amount: Number.isFinite(parsedAmt) ? parsedAmt : 0,
        taxOption: flowType === 'DIVIDENDES' ? taxOption : undefined,
        ruleOverrides: initialEdge?.ruleOverrides,
      },
      montantBrut: Number.isFinite(parsedAmt) && parsedAmt > 0 ? parsedAmt : 50000,
      sourceActor,
      targetActor,
      holdingPercent: ownership?.holdingPercent ?? 0,
      holdingYears: ownership?.holdingYears ?? 0,
      taxOption:
        flowType === 'DIVIDENDES' ? taxOption : scenarioParams.defaultTaxOption,
    },
    fiscalRules,
  )

  return activeRules
}

interface FlowLinkRulesPreviewProps {
  isDark: boolean
  matchedRules: ExecutableFiscalRule[]
}

export const FlowLinkRulesPreview: React.FC<FlowLinkRulesPreviewProps> = ({
  isDark,
  matchedRules,
}) => {
  return (
    <div
      className={`rounded-2xl p-3 border ${
        isDark
          ? 'bg-slate-800/60 border-slate-700/80'
          : 'bg-slate-50 border-slate-200'
      }`}
    >
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-2">
        <ShieldCheck size={13} className="text-indigo-500" />
        Règles exécutables détectées ({matchedRules.length})
      </div>
      {matchedRules.length === 0 ? (
        <p className="text-[11px] text-slate-400">
          Aucun prélèvement direct sur ce flux (flux neutre ou traité au niveau du résultat IS).
        </p>
      ) : (
        <ul className="space-y-1.5">
          {matchedRules.map((rule) => (
            <li
              key={rule.id}
              className="flex items-center justify-between gap-2 text-[11px]"
            >
              <span className="flex items-center gap-1.5 min-w-0 font-medium">
                <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                <span className="truncate">{rule.title}</span>
              </span>
              {rule.calculationType && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-500 font-semibold shrink-0">
                  {rule.calculationType === 'PUBLICODES'
                    ? 'Publicodes'
                    : rule.calculationType === 'MERE_FILLE_QPFC'
                      ? 'QPFC 5 %'
                      : rule.calculationType === 'FIXED_RATE' &&
                          rule.parameters?.rate !== undefined
                        ? `${(rule.parameters.rate * 100).toFixed(1)} %`
                        : rule.calculationType}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
