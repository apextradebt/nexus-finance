import React from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react'
import { formatEuros, type FluxResult } from '../../../../engine'
import type { ArborescenceEdge, EdgeCurveType } from '../../../../types/company'
import type { FiscalRuleItem } from '../../../../data/fiscalRulesCatalog'
import { openExternalUrl } from '../../../../utils/openExternalUrl'
import { SegmentedToggle } from '../../../common'
import { EdgeGeometryControls } from '../EdgeGeometryControls'
import { MereFilleCard } from './MereFilleCard'

interface FlowInspectorSectionProps {
  isDark: boolean
  inspectedFlow: FluxResult
  rawEdge: ArborescenceEdge
  isDividendToPerson: boolean
  defaultTaxLabel: string
  ruleById: Map<string, FiscalRuleItem>
  onToggleRuleOverride: (edgeId: string, ruleId: string, enabled: boolean) => void
  onUpdateEdgeTaxOption: (edgeId: string, taxOption: 'PFU' | 'BAREME' | undefined) => void
  onUpdateEdgeGeometry: (
    edgeId: string,
    patch: { curveType?: EdgeCurveType; sourceHandle?: string; targetHandle?: string },
  ) => void
  onUpsertOwnership: (
    ownerId: string,
    targetId: string,
    holdingPercent: number,
    holdingYears: number,
  ) => void
}

type TaxOptionToggleValue = 'DEFAULT' | 'PFU' | 'BAREME'

export const FlowInspectorSection: React.FC<FlowInspectorSectionProps> = ({
  isDark,
  inspectedFlow,
  rawEdge,
  isDividendToPerson,
  defaultTaxLabel,
  ruleById,
  onToggleRuleOverride,
  onUpdateEdgeTaxOption,
  onUpdateEdgeGeometry,
  onUpsertOwnership,
}) => {
  const currentTaxToggle: TaxOptionToggleValue = rawEdge.taxOption ?? 'DEFAULT'

  return (
    <div className="space-y-5">
      {/* Résumé Brut -> Prélèvements -> Net */}
      <div
        className={`rounded-2xl p-4 border grid grid-cols-3 gap-2 text-center ${
          isDark
            ? 'bg-slate-800/60 border-slate-700/70'
            : 'bg-slate-50 border-slate-200/70'
        }`}
      >
        <div>
          <p className="text-[10px] text-slate-400">Montant brut</p>
          <p className="text-sm font-bold tabular-nums mt-0.5">
            {formatEuros(inspectedFlow.montantBrut)}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-rose-500">Prélèvements</p>
          <p className="text-sm font-bold tabular-nums text-rose-500 mt-0.5">
            -{formatEuros(inspectedFlow.totalPrelevements)}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-emerald-500">Net reçu</p>
          <p className="text-sm font-bold tabular-nums text-emerald-500 mt-0.5">
            {formatEuros(inspectedFlow.montantNetRecu)}
          </p>
        </div>
      </div>

      {inspectedFlow.mereFilleStatus && (
        <MereFilleCard
          isDark={isDark}
          flow={inspectedFlow}
          onUpsertOwnership={onUpsertOwnership}
        />
      )}

      {isDividendToPerson && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Option fiscale sur ce flux
          </p>
          <SegmentedToggle<TaxOptionToggleValue>
            options={[
              { value: 'DEFAULT', label: `Défaut (${defaultTaxLabel})` },
              { value: 'PFU', label: 'PFU (31,4 %)' },
              { value: 'BAREME', label: 'Barème IR' },
            ]}
            value={currentTaxToggle}
            onChange={(val) =>
              onUpdateEdgeTaxOption(rawEdge.id, val === 'DEFAULT' ? undefined : val)
            }
            isDark={isDark}
            size="xs"
          />
        </div>
      )}

      {/* Règles applicables (avec toggle on/off) */}
      <div className="space-y-2.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Règles applicables ({inspectedFlow.matchedRuleIds.length})
        </p>

        {inspectedFlow.matchedRuleIds.length === 0 ? (
          <p className="text-xs text-slate-400 italic">
            Aucune règle fiscale ne s&apos;applique à ce flux (transfert neutre).
          </p>
        ) : (
          inspectedFlow.matchedRuleIds.map((ruleId) => {
            const isDisabled = inspectedFlow.disabledRuleIds.includes(ruleId)
            const applied = inspectedFlow.appliedRules.find((r) => r.ruleId === ruleId)
            const ruleDef = ruleById.get(ruleId)
            const validation = applied?.validationStatus ?? ruleDef?.validationStatus
            const sourceUrl = applied?.sourceUrl ?? ruleDef?.sourceUrl
            const sourceLabel = applied?.sourceLabel ?? ruleDef?.sourceLabel

            return (
              <div
                key={ruleId}
                className={`rounded-2xl border p-3.5 space-y-2 transition ${
                  isDisabled
                    ? isDark
                      ? 'bg-slate-900/40 border-slate-800 opacity-60'
                      : 'bg-slate-50/60 border-slate-200 opacity-60'
                    : isDark
                      ? 'bg-slate-800/70 border-slate-700'
                      : 'bg-white border-slate-200 shadow-2xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold">
                      {applied?.ruleTitle ?? ruleDef?.title ?? ruleId}
                    </p>
                    {applied && (
                      <p className="text-[11px] font-semibold text-rose-500 tabular-nums mt-0.5">
                        {applied.taxDestination === 'URSSAF'
                          ? 'URSSAF'
                          : applied.taxDestination === 'ETAT_FISC'
                            ? 'État / Fisc'
                            : 'Neutre'}{' '}
                        : {formatEuros(applied.amount)}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={!isDisabled}
                    onClick={() => onToggleRuleOverride(rawEdge.id, ruleId, isDisabled)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition cursor-pointer ${
                      !isDisabled
                        ? 'bg-indigo-600'
                        : isDark
                          ? 'bg-slate-700'
                          : 'bg-slate-300'
                    }`}
                    title={
                      isDisabled
                        ? 'Réactiver cette règle sur ce flux'
                        : 'Désactiver cette règle sur ce flux'
                    }
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                        !isDisabled ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  {validation?.status === 'concordant' && (
                    <span
                      title={validation.detail}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold"
                    >
                      <CheckCircle2 size={10} />
                      Concordant Publicodes
                    </span>
                  )}
                  {validation?.status === 'ecart' && (
                    <span
                      title={validation.detail}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold"
                    >
                      <AlertTriangle size={10} />
                      Écart Publicodes ({validation.deltaPercent ?? 0} %)
                    </span>
                  )}
                  {sourceUrl && (
                    <a
                      href={sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.preventDefault()
                        void openExternalUrl(sourceUrl)
                      }}
                      className="inline-flex items-center gap-1 text-indigo-500 hover:underline font-medium"
                    >
                      <ExternalLink size={10} />
                      <span>{sourceLabel || 'Source Légifrance'}</span>
                    </a>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Trace de calcul ligne par ligne */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Trace de calcul
        </p>
        <div
          className={`rounded-2xl p-3.5 border space-y-1.5 font-mono text-[11px] leading-relaxed ${
            isDark
              ? 'bg-slate-950/70 border-slate-800 text-slate-300'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          {inspectedFlow.traceCalcul.map((line, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <ArrowRight size={11} className="text-indigo-500 shrink-0 mt-1" />
              <span>{line}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Forme et ancrage de la flèche */}
      <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800">
        <EdgeGeometryControls
          isDark={isDark}
          curveType={rawEdge.curveType ?? 'default'}
          sourceHandle={rawEdge.sourceHandle}
          targetHandle={rawEdge.targetHandle}
          onChangeCurveType={(curveType) =>
            onUpdateEdgeGeometry(rawEdge.id, { curveType })
          }
          onChangeSourceHandle={(sourceHandle) =>
            onUpdateEdgeGeometry(rawEdge.id, { sourceHandle })
          }
          onChangeTargetHandle={(targetHandle) =>
            onUpdateEdgeGeometry(rawEdge.id, { targetHandle })
          }
        />
      </div>
    </div>
  )
}
