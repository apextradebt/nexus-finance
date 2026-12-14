import React, { useMemo, useState } from 'react'
import { CheckCircle2, Link2, Percent, ShieldCheck, Trash2, X } from 'lucide-react'
import {
  FLOW_TYPE_META,
  SELECTABLE_FLOW_TYPES,
  buildSimulationInputFromArborescence,
  inferFlowTypeFromLegacyLabel,
  matchRulesForFlow,
  type FlowInputMode,
  type ScenarioParams,
  type SelectableFlowType,
} from '../../../engine'
import type {
  ArborescenceEdge,
  ArborescenceNode,
  CompanyEntity,
  EdgeCurveType,
  EdgeStyleType,
} from '../../../types/company'
import type { FiscalRuleItem } from '../../../data/fiscalRulesCatalog'

export interface FlowLinkFormResult {
  edgeKind: 'flow' | 'ownership'
  flowType: string
  inputMode: FlowInputMode
  numericAmount?: number
  holdingPercent?: number
  holdingYears?: number
  taxOption?: 'PFU' | 'BAREME'
  amount?: string
  color: string
  lineStyle: EdgeStyleType
  curveType: EdgeCurveType
  animated: boolean
  ruleOverrides?: Record<string, boolean>
}

interface FlowLinkModalProps {
  isDark: boolean
  sourceNode: ArborescenceNode
  targetNode: ArborescenceNode
  initialEdge?: ArborescenceEdge | null
  arborescenceNodes: ArborescenceNode[]
  arborescenceEdges: ArborescenceEdge[]
  entities: CompanyEntity[]
  fiscalRules: FiscalRuleItem[]
  scenarioParams: ScenarioParams
  onSave: (result: FlowLinkFormResult) => void
  onDelete?: () => void
  onClose: () => void
}

export const FlowLinkModal: React.FC<FlowLinkModalProps> = ({
  isDark,
  sourceNode,
  targetNode,
  initialEdge,
  arborescenceNodes,
  arborescenceEdges,
  entities,
  fiscalRules,
  scenarioParams,
  onSave,
  onDelete,
  onClose,
}) => {
  const initialFlowType: SelectableFlowType = initialEdge?.flowType
    ? inferFlowTypeFromLegacyLabel(initialEdge.flowType)
    : sourceNode.category === 'client'
      ? 'CA'
      : targetNode.category === 'person'
        ? 'DIVIDENDES'
        : 'DIVIDENDES'

  const [edgeKind, setEdgeKind] = useState<'flow' | 'ownership'>(
    initialEdge?.edgeKind ?? 'flow'
  )
  const [flowType, setFlowType] = useState<SelectableFlowType>(initialFlowType)
  const [inputMode, setInputMode] = useState<FlowInputMode>(
    initialEdge?.inputMode ??
      (initialFlowType === 'CA' || initialFlowType === 'DIVIDENDES'
        ? 'RESIDUAL'
        : 'FIXED')
  )
  const [numericAmount, setNumericAmount] = useState<string>(
    initialEdge?.numericAmount !== undefined
      ? String(initialEdge.numericAmount)
      : initialFlowType === 'SALAIRE'
        ? '36000'
        : initialFlowType === 'MANAGEMENT_FEES'
          ? '12000'
          : initialFlowType === 'LOYER'
            ? '18000'
            : ''
  )
  const [holdingPercent, setHoldingPercent] = useState<string>(
    String(initialEdge?.holdingPercent ?? 100)
  )
  const [holdingYears, setHoldingYears] = useState<string>(
    String(initialEdge?.holdingYears ?? 2)
  )
  const [taxOption, setTaxOption] = useState<'PFU' | 'BAREME'>(
    initialEdge?.taxOption ?? scenarioParams.defaultTaxOption
  )

  const handleSelectFlowType = (nextType: SelectableFlowType) => {
    setFlowType(nextType)
    if (nextType === 'CA' || nextType === 'DIVIDENDES') {
      setInputMode('RESIDUAL')
    } else if (inputMode === 'RESIDUAL') {
      setInputMode('FIXED')
    }
  }

  // Prévisualisation temps réel des règles fiscales exécutables qui se déclencheront sur ce flux
  const matchedRules = useMemo(() => {
    if (edgeKind !== 'flow') return []

    const parsedAmt = parseFloat(numericAmount)
    const previewInput = buildSimulationInputFromArborescence(
      arborescenceNodes,
      arborescenceEdges,
      entities,
      fiscalRules,
      scenarioParams
    )

    const sourceActor = previewInput.actors.find((a) => a.id === sourceNode.id)
    const targetActor = previewInput.actors.find((a) => a.id === targetNode.id)
    if (!sourceActor || !targetActor) return []

    const ownership = previewInput.ownershipEdges.find(
      (o) =>
        (o.ownerId === targetActor.id && o.targetId === sourceActor.id) ||
        (o.ownerId === sourceActor.id && o.targetId === targetActor.id)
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
          flowType === 'DIVIDENDES'
            ? taxOption
            : scenarioParams.defaultTaxOption,
      },
      fiscalRules
    )

    return activeRules
  }, [
    arborescenceEdges,
    arborescenceNodes,
    edgeKind,
    entities,
    fiscalRules,
    flowType,
    initialEdge?.id,
    initialEdge?.ruleOverrides,
    inputMode,
    numericAmount,
    scenarioParams,
    sourceNode.id,
    targetNode.id,
    taxOption,
  ])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (edgeKind === 'ownership') {
      const pct = Math.min(100, Math.max(0, parseFloat(holdingPercent) || 0))
      const yrs = Math.max(0, parseFloat(holdingYears) || 0)
      onSave({
        edgeKind: 'ownership',
        flowType: 'Détention',
        inputMode: 'FIXED',
        holdingPercent: pct,
        holdingYears: yrs,
        amount: `${pct} %`,
        color: '#94A3B8',
        lineStyle: 'dashed',
        curveType: 'default',
        animated: false,
      })
      return
    }

    const meta = FLOW_TYPE_META[flowType]
    const parsed = parseFloat(numericAmount)
    const validAmount = Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined

    const formattedLabelAmount =
      inputMode === 'FIXED' && validAmount
        ? `${Math.round(validAmount).toLocaleString('fr-FR')} €`
        : inputMode === 'PERCENT_OF_PROFIT' && validAmount
          ? `${validAmount} %`
          : undefined

    onSave({
      edgeKind: 'flow',
      flowType,
      inputMode,
      numericAmount: inputMode === 'RESIDUAL' ? undefined : validAmount,
      taxOption: flowType === 'DIVIDENDES' ? taxOption : undefined,
      amount: formattedLabelAmount,
      color: meta.color,
      lineStyle: meta.lineStyle,
      curveType: initialEdge?.curveType ?? 'default',
      animated: true,
      ruleOverrides: initialEdge?.ruleOverrides,
    })
  }

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
      <form
        onSubmit={handleSubmit}
        className={`w-full max-w-md max-h-full overflow-y-auto custom-scrollbar rounded-3xl p-6 shadow-2xl border ${
          isDark
            ? 'bg-slate-900 border-slate-700 text-white'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="min-w-0">
            <h3 className="text-base font-bold">
              {initialEdge ? 'Modifier le lien' : 'Nouveau lien'}
            </h3>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              {sourceNode.label} → {targetNode.label}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Sélecteur Flux monétaire / Détention capitalistique */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            type="button"
            onClick={() => setEdgeKind('flow')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl border text-xs font-semibold transition-all cursor-pointer ${
              edgeKind === 'flow'
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            <Link2 size={14} />
            Flux monétaire
          </button>
          <button
            type="button"
            onClick={() => setEdgeKind('ownership')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl border text-xs font-semibold transition-all cursor-pointer ${
              edgeKind === 'ownership'
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            <Percent size={14} />
            Détention (%)
          </button>
        </div>

        {edgeKind === 'ownership' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Détention (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  required
                  value={holdingPercent}
                  onChange={(e) => setHoldingPercent(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Durée (années)
                </label>
                <input
                  type="number"
                  min={0}
                  max={99}
                  step={1}
                  value={holdingYears}
                  onChange={(e) => setHoldingYears(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div
              className={`rounded-2xl p-3 text-[11px] border ${
                Number(holdingPercent) >= 5 && Number(holdingYears) >= 2
                  ? isDark
                    ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : isDark
                    ? 'bg-slate-800/60 border-slate-700 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              {Number(holdingPercent) >= 5 && Number(holdingYears) >= 2
                ? 'Régime mère-fille activable automatiquement (≥ 5 % et ≥ 2 ans) sur les dividendes entre sociétés à l’IS.'
                : 'Sous 5 % ou 2 ans de détention, les dividendes entre sociétés à l’IS ne bénéficient pas du régime mère-fille.'}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Type de flux typé */}
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Type de flux
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {SELECTABLE_FLOW_TYPES.map((ft) => {
                  const meta = FLOW_TYPE_META[ft]
                  const active = flowType === ft
                  return (
                    <button
                      key={ft}
                      type="button"
                      onClick={() => handleSelectFlowType(ft)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-all cursor-pointer ${
                        active
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="truncate">{meta.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Mode de calcul du montant */}
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Mode de montant
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'FIXED' as const, label: 'Montant fixe' },
                  { id: 'PERCENT_OF_PROFIT' as const, label: '% disponible' },
                  { id: 'RESIDUAL' as const, label: 'Solde restant' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setInputMode(opt.id)}
                    className={`py-2 px-2 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer ${
                      inputMode === opt.id
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {inputMode !== 'RESIDUAL' && (
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {inputMode === 'FIXED'
                    ? 'Montant annuel brut (€)'
                    : 'Part du disponible (%)'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={inputMode === 'PERCENT_OF_PROFIT' ? 100 : undefined}
                  step={inputMode === 'PERCENT_OF_PROFIT' ? 1 : 100}
                  value={numericAmount}
                  onChange={(e) => setNumericAmount(e.target.value)}
                  placeholder={inputMode === 'FIXED' ? 'Ex : 36000' : 'Ex : 80'}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            {flowType === 'DIVIDENDES' && targetNode.category === 'person' && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Option fiscale dividendes
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'PFU' as const, label: 'PFU (Flat Tax)' },
                    { id: 'BAREME' as const, label: 'Barème IR (-40 %)' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTaxOption(opt.id)}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        taxOption === opt.id
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Prévisualisation automatique des règles fiscales applicables */}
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
                        <CheckCircle2
                          size={12}
                          className="text-emerald-500 shrink-0"
                        />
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
          </div>
        )}

        <div className="flex items-center justify-between gap-2 mt-6">
          {initialEdge && onDelete ? (
            <button
              type="button"
              onClick={onDelete}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
            >
              <Trash2 size={14} />
              Supprimer
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
