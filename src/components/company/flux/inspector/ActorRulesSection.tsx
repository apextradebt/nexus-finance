import React, { useMemo, useState } from 'react'
import { Plus, Search, ShieldCheck, X } from 'lucide-react'
import type { ActorAccount, SimulationResult } from '../../../../engine'
import type { ArborescenceNode } from '../../../../types/company'
import type { FiscalRuleItem } from '../../../../data/fiscalRulesCatalog'

interface ActorRulesSectionProps {
  isDark: boolean
  inspectedAccount: ActorAccount
  rawNode: ArborescenceNode
  simulationResult: SimulationResult
  fiscalRules: FiscalRuleItem[]
  onToggleActorRule: (nodeId: string, ruleId: string, enabled: boolean) => void
  onAddActorRule: (nodeId: string, ruleId: string) => void
  onRemoveActorRule: (nodeId: string, ruleId: string) => void
}

const STATUS_BADGE: Record<
  FiscalRuleItem['status'],
  { label: string; className: string }
> = {
  ok: {
    label: 'Légal',
    className:
      'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  },
  cond: {
    label: 'Sous conditions',
    className:
      'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  },
  no: {
    label: 'Interdit',
    className:
      'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
  },
  later: {
    label: 'À prévoir',
    className:
      'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30',
  },
}

function isRuleCompatibleWithActor(
  rule: FiscalRuleItem,
  actor: ActorAccount,
): boolean {
  if (rule.entityTypes.includes(actor.actorType as never)) return true
  if (rule.sourceActorTypes?.includes(actor.actorType)) return true
  if (rule.targetActorTypes?.includes(actor.actorType)) return true
  return false
}

export const ActorRulesSection: React.FC<ActorRulesSectionProps> = ({
  isDark,
  inspectedAccount,
  rawNode,
  simulationResult,
  fiscalRules,
  onToggleActorRule,
  onAddActorRule,
  onRemoveActorRule,
}) => {
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [search, setSearch] = useState('')

  const ruleById = useMemo(
    () => new Map(fiscalRules.map((r) => [r.id, r])),
    [fiscalRules],
  )

  // Règles appliquées sur cet acteur : explicitement rattachées + IS + règles déclenchées sur ses flux
  const actorRuleIds = useMemo(() => {
    const ids = new Set<string>()
    for (const id of rawNode.ruleIds ?? []) ids.add(id)
    for (const id of Object.keys(rawNode.ruleOverrides ?? {})) ids.add(id)

    // Règles IS applicables aux sociétés à l'IS
    if (
      inspectedAccount.taxRegime === 'IS' &&
      inspectedAccount.actorType !== 'Client' &&
      inspectedAccount.actorType !== 'Compte perso'
    ) {
      for (const r of fiscalRules) {
        if (
          r.executable &&
          r.flowTypes?.includes('IS') &&
          (!r.sourceActorTypes?.length ||
            r.sourceActorTypes.includes(inspectedAccount.actorType))
        ) {
          ids.add(r.id)
        }
      }
    }

    // Règles IR global applicables aux personnes physiques
    if (inspectedAccount.actorType === 'Compte perso') {
      for (const r of fiscalRules) {
        if (r.executable && r.flowTypes?.includes('IR_GLOBAL')) {
          ids.add(r.id)
        }
      }
    }

    // Règles déclenchées sur les flux entrants ou sortants de cet acteur
    for (const flow of simulationResult.fluxResults) {
      if (
        flow.sourceId === inspectedAccount.actorId ||
        flow.targetId === inspectedAccount.actorId
      ) {
        for (const id of flow.matchedRuleIds) ids.add(id)
      }
    }

    return Array.from(ids)
  }, [fiscalRules, inspectedAccount, rawNode.ruleIds, rawNode.ruleOverrides, simulationResult.fluxResults])

  const pickerCandidates = useMemo(() => {
    const existing = new Set(actorRuleIds)
    const normQuery = search
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()

    return fiscalRules
      .filter((r) => !existing.has(r.id))
      .filter((r) => {
        if (!normQuery) return true
        const hay = `${r.title} ${r.description} ${r.id} ${r.entityTypes.join(' ')}`
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
        return hay.includes(normQuery)
      })
      .map((rule) => ({
        rule,
        compatible: isRuleCompatibleWithActor(rule, inspectedAccount),
      }))
      .sort((a, b) => {
        if (a.compatible !== b.compatible) return a.compatible ? -1 : 1
        if (Boolean(a.rule.executable) !== Boolean(b.rule.executable)) {
          return a.rule.executable ? -1 : 1
        }
        return a.rule.title.localeCompare(b.rule.title, 'fr')
      })
  }, [actorRuleIds, fiscalRules, inspectedAccount, search])

  return (
    <div className="space-y-3 pt-2 border-t border-slate-200/70 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <ShieldCheck size={12} className="text-indigo-500" />
          <span>Règles fiscales de cet acteur ({actorRuleIds.length})</span>
        </p>
        <button
          type="button"
          onClick={() => setIsPickerOpen((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold transition cursor-pointer"
        >
          <Plus size={12} />
          <span>Ajouter une règle</span>
        </button>
      </div>

      {/* Sélecteur filtré depuis le catalogue global */}
      {isPickerOpen && (
        <div
          className={`rounded-2xl border p-3 space-y-2.5 ${
            isDark
              ? 'bg-slate-950/70 border-slate-700'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="relative">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Rechercher une règle (${inspectedAccount.actorType})...`}
              className={`w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark
                  ? 'bg-slate-900 border-slate-700 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            />
          </div>

          <div className="max-h-48 overflow-y-auto custom-scrollbar space-y-1.5">
            {pickerCandidates.length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-2">
                Aucune autre règle disponible.
              </p>
            ) : (
              pickerCandidates.map(({ rule, compatible }) => {
                const statusInfo = STATUS_BADGE[rule.status]
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => {
                      onAddActorRule(rawNode.id, rule.id)
                      setIsPickerOpen(false)
                      setSearch('')
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                      isDark
                        ? 'bg-slate-900/80 border-slate-800 hover:border-indigo-500/60'
                        : 'bg-white border-slate-200/80 hover:border-indigo-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold truncate">
                        {rule.title}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {compatible && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500 font-semibold">
                            Compatible
                          </span>
                        )}
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded-full border font-semibold ${statusInfo.className}`}
                        >
                          {statusInfo.label}
                        </span>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-400 line-clamp-2 mt-1">
                      {rule.description}
                    </p>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* Liste des règles actives / applicables */}
      {actorRuleIds.length === 0 ? (
        <p className="text-xs text-slate-400 italic">
          Aucune règle fiscale active sur cet acteur.
        </p>
      ) : (
        <div className="space-y-2">
          {actorRuleIds.map((ruleId) => {
            const rule = ruleById.get(ruleId)
            if (!rule) return null
            const isDisabled = rawNode.ruleOverrides?.[ruleId] === false
            const isExplicit = rawNode.ruleIds?.includes(ruleId)
            const statusInfo = STATUS_BADGE[rule.status]

            return (
              <div
                key={ruleId}
                className={`rounded-2xl border p-3 space-y-1.5 transition ${
                  isDisabled
                    ? isDark
                      ? 'bg-slate-900/40 border-slate-800 opacity-60'
                      : 'bg-slate-50/60 border-slate-200 opacity-60'
                    : isDark
                      ? 'bg-slate-800/60 border-slate-700'
                      : 'bg-white border-slate-200 shadow-2xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-bold leading-snug">{rule.title}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${statusInfo.className}`}
                      >
                        {statusInfo.label}
                      </span>
                      {rule.executable && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500 font-semibold">
                          Exécutable
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!isDisabled}
                      onClick={() =>
                        onToggleActorRule(rawNode.id, ruleId, isDisabled)
                      }
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition cursor-pointer ${
                        !isDisabled
                          ? 'bg-indigo-600'
                          : isDark
                            ? 'bg-slate-700'
                            : 'bg-slate-300'
                      }`}
                      title={
                        isDisabled
                          ? 'Activer cette règle sur cet acteur'
                          : 'Désactiver cette règle sur cet acteur'
                      }
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                          !isDisabled ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                    {isExplicit && (
                      <button
                        type="button"
                        onClick={() => onRemoveActorRule(rawNode.id, ruleId)}
                        title="Retirer cette règle de l'acteur"
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {rule.description}
                </p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
