import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  Landmark,
  X,
} from 'lucide-react'
import { useCompany } from '../../../context/CompanyContext'
import { FLOW_TYPE_META, formatEuros, formatPercent } from '../../../engine'
import { openExternalUrl } from '../../../utils/openExternalUrl'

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
    toggleEdgeRuleOverride,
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

  const handleRenameNode = (nextLabel: string) => {
    if (!rawNode) return
    const nextNodes = arborescenceNodes.map((n) =>
      n.id === rawNode.id ? { ...n, label: nextLabel } : n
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
          {/* Header */}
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

          {/* VUE FLÈCHE / FLUX */}
          {inspectedFlow && rawEdge && (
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
                    const applied = inspectedFlow.appliedRules.find(
                      (r) => r.ruleId === ruleId
                    )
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
                            onClick={() =>
                              toggleEdgeRuleOverride(rawEdge.id, ruleId, isDisabled)
                            }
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
                      <ArrowRight
                        size={11}
                        className="text-indigo-500 shrink-0 mt-1"
                      />
                      <span>{line}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VUE ACTEUR */}
          {inspectedAccount && (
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
                <Row label="Entrées brutes" value={formatEuros(inspectedAccount.entreesBrutes)} />
                <Row
                  label="Charges déductibles"
                  value={`-${formatEuros(inspectedAccount.chargesDeductibles)}`}
                />
                <Row
                  label="Résultat avant IS"
                  value={formatEuros(inspectedAccount.resultatAvantIS)}
                />
                <Row
                  label="Impôt sur les sociétés (IS)"
                  value={`-${formatEuros(inspectedAccount.impotSocietes)}`}
                  tone="danger"
                />
                <Row
                  label="Cotisations sociales (URSSAF)"
                  value={`-${formatEuros(inspectedAccount.cotisationsSociales)}`}
                  tone="danger"
                />
                <Row
                  label="Impôt sur le revenu / PFU"
                  value={`-${formatEuros(inspectedAccount.impotRevenu)}`}
                  tone="danger"
                />
                <Row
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

              {/* Propriété éditable rapide */}
              {rawNode && (
                <div className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Nom affiché sur le graphe
                  </label>
                  <input
                    type="text"
                    value={rawNode.label}
                    onChange={(e) => handleRenameNode(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      isDark
                        ? 'bg-slate-800 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              )}
            </div>
          )}

          {/* Nœud État virtuel */}
          {inspectedItem.kind === 'actor' && !inspectedAccount && inspectedItem.id === '__etat__' && (
            <div className="space-y-4">
              <div
                className={`rounded-2xl border divide-y text-xs ${
                  isDark
                    ? 'bg-slate-800/50 border-slate-700/70 divide-slate-800'
                    : 'bg-slate-50 border-slate-200/70 divide-slate-200/70'
                }`}
              >
                <Row
                  label="Impôts (IS + IR / PFU)"
                  value={formatEuros(simulationResult.etatNode.impots)}
                  tone="danger"
                />
                <Row
                  label="Cotisations sociales (URSSAF)"
                  value={formatEuros(simulationResult.etatNode.urssaf)}
                  tone="danger"
                />
                <Row
                  label="Total prélèvements"
                  value={formatEuros(simulationResult.etatNode.total)}
                  tone="danger"
                  bold
                />
                <Row
                  label="Taux effectif global"
                  value={formatPercent(simulationResult.kpis.tauxEffectifGlobal)}
                />
              </div>
            </div>
          )}
        </motion.aside>
      </div>
    </AnimatePresence>
  )
}

function Row({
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
