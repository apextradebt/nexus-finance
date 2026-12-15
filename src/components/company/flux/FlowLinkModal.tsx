import React, { useMemo, useState } from 'react'
import { Link2, Percent, Trash2 } from 'lucide-react'
import {
  FLOW_TYPE_META,
  SELECTABLE_FLOW_TYPES,
  inferFlowTypeFromLegacyLabel,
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
import { ModalShell, SegmentedToggle } from '../../common'
import {
  FlowLinkRulesPreview,
  computePreviewMatchedRules,
} from './FlowLinkRulesPreview'
import { EdgeGeometryControls } from './EdgeGeometryControls'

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
  sourceHandle?: string
  targetHandle?: string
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

const INPUT_MODE_OPTIONS = [
  { value: 'FIXED' as const, label: 'Montant fixe' },
  { value: 'PERCENT_OF_PROFIT' as const, label: '% disponible' },
  { value: 'RESIDUAL' as const, label: 'Solde restant' },
]

const TAX_OPTION_CHOICES = [
  { value: 'PFU' as const, label: 'PFU (Flat Tax)' },
  { value: 'BAREME' as const, label: 'Barème IR (-40 %)' },
]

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
      : 'DIVIDENDES'

  const [edgeKind, setEdgeKind] = useState<'flow' | 'ownership'>(
    initialEdge?.edgeKind ?? 'flow',
  )
  const [flowType, setFlowType] = useState<SelectableFlowType>(initialFlowType)
  const [inputMode, setInputMode] = useState<FlowInputMode>(
    initialEdge?.inputMode ??
      (initialFlowType === 'CA' || initialFlowType === 'DIVIDENDES'
        ? 'RESIDUAL'
        : 'FIXED'),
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
            : '',
  )
  const [holdingPercent, setHoldingPercent] = useState<string>(
    String(initialEdge?.holdingPercent ?? 100),
  )
  const [holdingYears, setHoldingYears] = useState<string>(
    String(initialEdge?.holdingYears ?? 2),
  )
  const [taxOption, setTaxOption] = useState<'PFU' | 'BAREME'>(
    initialEdge?.taxOption ?? scenarioParams.defaultTaxOption,
  )
  const [curveType, setCurveType] = useState<EdgeCurveType>(
    initialEdge?.curveType ?? 'default',
  )
  const [sourceHandle, setSourceHandle] = useState<string | undefined>(
    initialEdge?.sourceHandle,
  )
  const [targetHandle, setTargetHandle] = useState<string | undefined>(
    initialEdge?.targetHandle,
  )

  const handleSelectFlowType = (nextType: SelectableFlowType) => {
    setFlowType(nextType)
    if (nextType === 'CA' || nextType === 'DIVIDENDES') {
      setInputMode('RESIDUAL')
    } else if (inputMode === 'RESIDUAL') {
      setInputMode('FIXED')
    }
  }

  const matchedRules = useMemo(
    () =>
      computePreviewMatchedRules({
        edgeKind,
        sourceNodeId: sourceNode.id,
        targetNodeId: targetNode.id,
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
      }),
    [
      arborescenceEdges,
      arborescenceNodes,
      edgeKind,
      entities,
      fiscalRules,
      flowType,
      initialEdge,
      inputMode,
      numericAmount,
      scenarioParams,
      sourceNode.id,
      targetNode.id,
      taxOption,
    ],
  )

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
        curveType,
        sourceHandle,
        targetHandle,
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
      curveType,
      sourceHandle,
      targetHandle,
      animated: true,
      ruleOverrides: initialEdge?.ruleOverrides,
    })
  }

  return (
    <ModalShell
      title={initialEdge ? 'Modifier le lien' : 'Nouveau lien'}
      subtitle={`${sourceNode.label} → ${targetNode.label}`}
      isDark={isDark}
      maxWidth="md"
      positioning="absolute"
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <SegmentedToggle
        options={[
          { value: 'flow', label: 'Flux monétaire', icon: <Link2 size={14} /> },
          { value: 'ownership', label: 'Détention (%)', icon: <Percent size={14} /> },
        ]}
        value={edgeKind}
        onChange={setEdgeKind}
        isDark={isDark}
        size="sm"
        className="mb-4"
      />

      {edgeKind === 'ownership' ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Détention (%)</label>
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
              <label className="block text-xs font-semibold mb-1">Durée (années)</label>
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
          <div>
            <label className="block text-xs font-semibold mb-1.5">Type de flux</label>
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

          <div>
            <label className="block text-xs font-semibold mb-1.5">Mode de montant</label>
            <SegmentedToggle
              options={INPUT_MODE_OPTIONS}
              value={inputMode}
              onChange={setInputMode}
              isDark={isDark}
              size="xs"
            />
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
              <SegmentedToggle
                options={TAX_OPTION_CHOICES}
                value={taxOption}
                onChange={setTaxOption}
                isDark={isDark}
                size="sm"
              />
            </div>
          )}

          <FlowLinkRulesPreview isDark={isDark} matchedRules={matchedRules} />
        </div>
      )}

      <div className="pt-4 mt-4 border-t border-slate-200/70 dark:border-slate-800">
        <EdgeGeometryControls
          isDark={isDark}
          curveType={curveType}
          sourceHandle={sourceHandle}
          targetHandle={targetHandle}
          onChangeCurveType={setCurveType}
          onChangeSourceHandle={setSourceHandle}
          onChangeTargetHandle={setTargetHandle}
        />
      </div>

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
    </ModalShell>
  )
}
