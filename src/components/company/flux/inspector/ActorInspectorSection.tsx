import React from 'react'
import { Building2, Landmark } from 'lucide-react'
import {
  formatEuros,
  formatPercent,
  type ActorAccount,
  type SimulationResult,
} from '../../../../engine'
import type { ArborescenceNode } from '../../../../types/company'
import type { FiscalRuleItem } from '../../../../data/fiscalRulesCatalog'
import { SegmentedToggle } from '../../../common'
import { ActorRulesSection } from './ActorRulesSection'

interface ActorInspectorSectionProps {
  isDark: boolean
  inspectedAccount: ActorAccount | null
  rawNode: ArborescenceNode | null
  isEtatNode: boolean
  simulationResult: SimulationResult
  fiscalRules: FiscalRuleItem[]
  defaultTaxOption: 'PFU' | 'BAREME'
  onUpdateNodeTaxOption: (nodeId: string, taxOption: 'PFU' | 'BAREME' | undefined) => void
  onUpdateNodeFiscalParts: (nodeId: string, fiscalParts: number) => void
  onToggleActorRule: (nodeId: string, ruleId: string, enabled: boolean) => void
  onAddActorRule: (nodeId: string, ruleId: string) => void
  onRemoveActorRule: (nodeId: string, ruleId: string) => void
  onRenameNode: (nextLabel: string) => void
}

type TaxOptionToggleValue = 'DEFAULT' | 'PFU' | 'BAREME'

export const ActorInspectorSection: React.FC<ActorInspectorSectionProps> = ({
  isDark,
  inspectedAccount,
  rawNode,
  isEtatNode,
  simulationResult,
  fiscalRules,
  defaultTaxOption,
  onUpdateNodeTaxOption,
  onUpdateNodeFiscalParts,
  onToggleActorRule,
  onAddActorRule,
  onRemoveActorRule,
  onRenameNode,
}) => {
  if (isEtatNode && !inspectedAccount) {
    return (
      <div className="space-y-4">
        <div
          className={`rounded-2xl border divide-y text-xs ${
            isDark
              ? 'bg-slate-800/50 border-slate-700/70 divide-slate-800'
              : 'bg-slate-50 border-slate-200/70 divide-slate-200/70'
          }`}
        >
          <InspectorRow
            label="Impôts (IS + IR / PFU)"
            value={formatEuros(simulationResult.etatNode.impots)}
            tone="danger"
          />
          <InspectorRow
            label="Cotisations sociales (URSSAF)"
            value={formatEuros(simulationResult.etatNode.urssaf)}
            tone="danger"
          />
          <InspectorRow
            label="Total prélèvements"
            value={formatEuros(simulationResult.etatNode.total)}
            tone="danger"
            bold
          />
          <InspectorRow
            label="Taux effectif global"
            value={formatPercent(simulationResult.kpis.tauxEffectifGlobal)}
          />
        </div>
      </div>
    )
  }

  if (!inspectedAccount) return null

  const currentTaxToggle: TaxOptionToggleValue = rawNode?.taxOption ?? 'DEFAULT'

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Building2 size={14} className="text-indigo-500" />
        <span>{inspectedAccount.actorType}</span>
        <span>·</span>
        <span>Régime {inspectedAccount.taxRegime}</span>
      </div>

      {/* Compte de résultat simplifié */}
      <div
        className={`rounded-2xl border divide-y text-xs ${
          isDark
            ? 'bg-slate-800/50 border-slate-700/70 divide-slate-800'
            : 'bg-slate-50/80 border-slate-200/70 divide-slate-200/70'
        }`}
      >
        <InspectorRow label="Entrées brutes" value={formatEuros(inspectedAccount.entreesBrutes)} />
        <InspectorRow
          label="Charges déductibles"
          value={`-${formatEuros(inspectedAccount.chargesDeductibles)}`}
        />
        <InspectorRow
          label="Résultat avant IS"
          value={formatEuros(inspectedAccount.resultatAvantIS)}
        />
        <InspectorRow
          label="Impôt sur les sociétés (IS)"
          value={`-${formatEuros(inspectedAccount.impotSocietes)}`}
          tone="danger"
        />
        <InspectorRow
          label="Cotisations sociales (URSSAF)"
          value={`-${formatEuros(inspectedAccount.cotisationsSociales)}`}
          tone="danger"
        />
        <InspectorRow
          label="Impôt sur le revenu / PFU"
          value={`-${formatEuros(inspectedAccount.impotRevenu)}`}
          tone="danger"
        />
        <InspectorRow
          label="Trésorerie nette finale"
          value={formatEuros(inspectedAccount.tresorerieNette)}
          tone="success"
          bold
        />
      </div>

      {inspectedAccount.traceIS.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Landmark size={12} />
            Détail du calcul IS
          </p>
          <div
            className={`rounded-2xl p-3 border space-y-1 font-mono text-[11px] ${
              isDark
                ? 'bg-slate-950/70 border-slate-800 text-slate-300'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {inspectedAccount.traceIS.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>
      )}

      {inspectedAccount.traceIR.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Landmark size={12} />
            Détail du calcul IR
          </p>
          <div
            className={`rounded-2xl p-3 border space-y-1 font-mono text-[11px] ${
              isDark
                ? 'bg-slate-950/70 border-slate-800 text-slate-300'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {inspectedAccount.traceIR.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>
      )}

      {rawNode && inspectedAccount.actorType === 'Compte perso' && (
        <div className="space-y-3 pt-2 border-t border-slate-200/70 dark:border-slate-800">
          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Option fiscale dividendes
            </label>
            <SegmentedToggle<TaxOptionToggleValue>
              options={[
                { value: 'DEFAULT', label: `Défaut (${defaultTaxOption})` },
                { value: 'PFU', label: 'PFU (31,4 %)' },
                { value: 'BAREME', label: 'Barème IR' },
              ]}
              value={currentTaxToggle}
              onChange={(val) =>
                onUpdateNodeTaxOption(rawNode.id, val === 'DEFAULT' ? undefined : val)
              }
              isDark={isDark}
              size="xs"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="text-[11px] font-semibold text-slate-400">
              Parts fiscales (quotient familial)
            </label>
            <input
              type="number"
              min={1}
              max={10}
              step={0.5}
              value={rawNode.fiscalParts ?? 1}
              onChange={(e) =>
                onUpdateNodeFiscalParts(rawNode.id, Number(e.target.value) || 1)
              }
              className={`w-20 px-2.5 py-1.5 rounded-xl text-xs font-semibold tabular-nums text-right border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            />
          </div>
        </div>
      )}

      {rawNode && (
        <ActorRulesSection
          isDark={isDark}
          inspectedAccount={inspectedAccount}
          rawNode={rawNode}
          simulationResult={simulationResult}
          fiscalRules={fiscalRules}
          onToggleActorRule={onToggleActorRule}
          onAddActorRule={onAddActorRule}
          onRemoveActorRule={onRemoveActorRule}
        />
      )}

      {rawNode && (
        <div className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Nom affiché sur le graphe
          </label>
          <input
            type="text"
            value={rawNode.label}
            onChange={(e) => onRenameNode(e.target.value)}
            className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}
          />
        </div>
      )}
    </div>
  )
}

function InspectorRow({
  label,
  value,
  tone,
  bold,
}: {
  label: string
  value: string
  tone?: 'danger' | 'success'
  bold?: boolean
}) {
  const color =
    tone === 'danger'
      ? 'text-rose-500'
      : tone === 'success'
        ? 'text-emerald-500'
        : ''
  return (
    <div className="flex items-center justify-between px-3.5 py-2.5">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span className={`tabular-nums ${bold ? 'font-bold text-sm' : 'font-semibold'} ${color}`}>
        {value}
      </span>
    </div>
  )
}
