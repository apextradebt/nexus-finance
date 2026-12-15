import React from 'react'
import { Cpu, Plus, Trash2 } from 'lucide-react'
import type {
  ActorKind,
  CalculationType,
  FlowType,
  RuleBracket,
  RuleCondition,
  RuleParameters,
  TaxDestination,
} from '../../../engine'

const ALL_FLOW_TYPES: { id: FlowType; label: string }[] = [
  { id: 'CA', label: 'CA' },
  { id: 'SALAIRE', label: 'Salaire' },
  { id: 'DIVIDENDES', label: 'Dividendes' },
  { id: 'MANAGEMENT_FEES', label: 'Fees' },
  { id: 'LOYER', label: 'Loyer' },
  { id: 'REINVESTISSEMENT', label: 'Réinvest.' },
  { id: 'PRET_INTRAGROUPE', label: 'Prêt' },
  { id: 'IS', label: 'IS Société' },
  { id: 'IR_GLOBAL', label: 'IR Global' },
]

const ALL_ACTOR_KINDS: ActorKind[] = [
  'Client',
  'SAS',
  'Holding',
  'SCI',
  'SARL',
  'EURL',
  'Compte perso',
]

export interface EngineParamsDraft {
  executable: boolean
  flowTypes: FlowType[]
  sourceActorTypes: ActorKind[]
  targetActorTypes: ActorKind[]
  calculationType: CalculationType
  taxDestination: TaxDestination
  executionPriority: number
  taxOption: '' | 'PFU' | 'BAREME'
  minHoldingPercent: string
  minHoldingYears: string
  ratePercent: string
  abatementPercent: string
  socialLeviesPercent: string
  deductibleCsgPercent: string
  qpfPercent: string
  isRatePercent: string
  passCeiling: string
  smicAnnual: string
  publicodesRule: string
  formula: string
  brackets: { upTo: string; ratePercent: string }[]
}

export function buildEngineDraftFromRule(rule?: {
  executable?: boolean
  flowTypes?: FlowType[]
  sourceActorTypes?: ActorKind[]
  targetActorTypes?: ActorKind[]
  calculationType?: CalculationType
  taxDestination?: TaxDestination
  executionPriority?: number
  conditions?: RuleCondition[]
  parameters?: RuleParameters
}): EngineParamsDraft {
  const cond = rule?.conditions?.[0]
  const params = rule?.parameters
  const toPct = (v?: number) =>
    v !== undefined ? String(Math.round(v * 10000) / 100) : ''

  return {
    executable: Boolean(rule?.executable),
    flowTypes: rule?.flowTypes ? [...rule.flowTypes] : [],
    sourceActorTypes: rule?.sourceActorTypes ? [...rule.sourceActorTypes] : [],
    targetActorTypes: rule?.targetActorTypes ? [...rule.targetActorTypes] : [],
    calculationType: rule?.calculationType ?? 'FIXED_RATE',
    taxDestination: rule?.taxDestination ?? 'ETAT_FISC',
    executionPriority: rule?.executionPriority ?? 50,
    taxOption: cond?.taxOption ?? '',
    minHoldingPercent:
      cond?.minHoldingPercent !== undefined ? String(cond.minHoldingPercent) : '',
    minHoldingYears:
      cond?.minHoldingYears !== undefined ? String(cond.minHoldingYears) : '',
    ratePercent: toPct(params?.rate),
    abatementPercent: toPct(params?.abatementRate),
    socialLeviesPercent: toPct(params?.socialLeviesRate),
    deductibleCsgPercent: toPct(params?.deductibleCsgRate),
    qpfPercent: toPct(params?.qpfRate),
    isRatePercent: toPct(params?.isRate),
    passCeiling: params?.passCeiling !== undefined ? String(params.passCeiling) : '',
    smicAnnual: params?.smicAnnual !== undefined ? String(params.smicAnnual) : '',
    publicodesRule: params?.publicodesRule ?? '',
    formula: params?.formula ?? '',
    brackets:
      params?.brackets?.map((b) => ({
        upTo: b.upTo === null ? '' : String(b.upTo),
        ratePercent: toPct(b.rate),
      })) ?? [
        { upTo: '42500', ratePercent: '15' },
        { upTo: '', ratePercent: '25' },
      ],
  }
}

export function serializeEngineDraft(draft: EngineParamsDraft): {
  executable: boolean
  flowTypes?: FlowType[]
  sourceActorTypes?: ActorKind[]
  targetActorTypes?: ActorKind[]
  calculationType?: CalculationType
  taxDestination?: TaxDestination
  executionPriority?: number
  conditions?: RuleCondition[]
  parameters?: RuleParameters
} {
  if (!draft.executable) {
    return { executable: false }
  }

  const numOrUndef = (s: string) => {
    const n = parseFloat(s.replace(',', '.'))
    return Number.isFinite(n) ? n : undefined
  }
  const pctOrUndef = (s: string) => {
    const n = numOrUndef(s)
    return n !== undefined ? n / 100 : undefined
  }

  const cond: RuleCondition = {}
  if (draft.taxOption) cond.taxOption = draft.taxOption
  const minPct = numOrUndef(draft.minHoldingPercent)
  if (minPct !== undefined) cond.minHoldingPercent = minPct
  const minYrs = numOrUndef(draft.minHoldingYears)
  if (minYrs !== undefined) cond.minHoldingYears = minYrs

  const parameters: RuleParameters = {}
  if (draft.calculationType === 'FIXED_RATE') {
    parameters.rate = pctOrUndef(draft.ratePercent) ?? 0
    const abat = pctOrUndef(draft.abatementPercent)
    if (abat !== undefined) parameters.abatementRate = abat
  } else if (draft.calculationType === 'MERE_FILLE_QPFC') {
    parameters.qpfRate = pctOrUndef(draft.qpfPercent) ?? 0.05
    parameters.isRate = pctOrUndef(draft.isRatePercent) ?? 0.25
  } else if (draft.calculationType === 'PROGRESSIVE_BRACKETS') {
    const abat = pctOrUndef(draft.abatementPercent)
    if (abat !== undefined) parameters.abatementRate = abat
    const ps = pctOrUndef(draft.socialLeviesPercent)
    if (ps !== undefined) parameters.socialLeviesRate = ps
    const csg = pctOrUndef(draft.deductibleCsgPercent)
    if (csg !== undefined) parameters.deductibleCsgRate = csg
    const brackets: RuleBracket[] = draft.brackets
      .filter((b) => b.ratePercent.trim() !== '')
      .map((b) => ({
        upTo: b.upTo.trim() === '' ? null : Number(b.upTo) || 0,
        rate: (parseFloat(b.ratePercent.replace(',', '.')) || 0) / 100,
      }))
    parameters.brackets = brackets
  } else if (draft.calculationType === 'PUBLICODES') {
    parameters.publicodesRule = draft.publicodesRule.trim() || 'sas_president_salary'
    const fallbackRate = pctOrUndef(draft.ratePercent)
    if (fallbackRate !== undefined) parameters.rate = fallbackRate
    const pass = numOrUndef(draft.passCeiling)
    if (pass !== undefined) parameters.passCeiling = pass
    const smic = numOrUndef(draft.smicAnnual)
    if (smic !== undefined) parameters.smicAnnual = smic
  } else if (draft.calculationType === 'CUSTOM_FORMULA') {
    parameters.formula = draft.formula.trim()
  }

  return {
    executable: true,
    flowTypes: draft.flowTypes,
    sourceActorTypes: draft.sourceActorTypes.length ? draft.sourceActorTypes : undefined,
    targetActorTypes: draft.targetActorTypes.length ? draft.targetActorTypes : undefined,
    calculationType: draft.calculationType,
    taxDestination: draft.taxDestination,
    executionPriority: draft.executionPriority,
    conditions: Object.keys(cond).length > 0 ? [cond] : undefined,
    parameters,
  }
}

interface RuleEngineParamsSectionProps {
  isDark: boolean
  inputClass: string
  draft: EngineParamsDraft
  onChange: (next: EngineParamsDraft) => void
}

export const RuleEngineParamsSection: React.FC<RuleEngineParamsSectionProps> = ({
  isDark,
  inputClass,
  draft,
  onChange,
}) => {
  const patch = (p: Partial<EngineParamsDraft>) => onChange({ ...draft, ...p })

  const toggleItem = <T extends string>(arr: T[], val: T): T[] =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]

  const chipClass = (active: boolean) =>
    `px-2.5 py-1 rounded-full text-[10px] font-semibold border transition cursor-pointer ${
      active
        ? 'bg-indigo-600 text-white border-indigo-600'
        : isDark
          ? 'bg-slate-800 border-slate-700 text-slate-300'
          : 'bg-slate-50 border-slate-200 text-slate-600'
    }`

  return (
    <div
      className={`rounded-2xl border p-3.5 space-y-3 ${
        isDark
          ? 'bg-slate-950/50 border-slate-700/80'
          : 'bg-slate-50/90 border-slate-200'
      }`}
    >
      <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-500">
          <Cpu size={14} />
          <span>Paramètres de calcul (Moteur)</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
          <input
            type="checkbox"
            checked={draft.executable}
            onChange={(e) => patch({ executable: e.target.checked })}
            className="rounded accent-indigo-600"
          />
          Exécutable
        </span>
      </label>

      {draft.executable && (
        <div className="space-y-3 pt-2 border-t border-slate-200/70 dark:border-slate-800">
          {/* Types de flux */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Types de flux concernés
            </label>
            <div className="flex flex-wrap gap-1">
              {ALL_FLOW_TYPES.map((ft) => (
                <button
                  key={ft.id}
                  type="button"
                  onClick={() => patch({ flowTypes: toggleItem(draft.flowTypes, ft.id) })}
                  className={chipClass(draft.flowTypes.includes(ft.id))}
                >
                  {ft.label}
                </button>
              ))}
            </div>
          </div>

          {/* Émetteur / Récepteur */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                Acteurs émetteurs
              </label>
              <div className="flex flex-wrap gap-1">
                {ALL_ACTOR_KINDS.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() =>
                      patch({
                        sourceActorTypes: toggleItem(draft.sourceActorTypes, kind),
                      })
                    }
                    className={chipClass(draft.sourceActorTypes.includes(kind))}
                  >
                    {kind}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                Acteurs récepteurs
              </label>
              <div className="flex flex-wrap gap-1">
                {ALL_ACTOR_KINDS.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() =>
                      patch({
                        targetActorTypes: toggleItem(draft.targetActorTypes, kind),
                      })
                    }
                    className={chipClass(draft.targetActorTypes.includes(kind))}
                  >
                    {kind}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Type de calcul + Destination + Option fiscale */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                Type de calcul
              </label>
              <select
                value={draft.calculationType}
                onChange={(e) =>
                  patch({ calculationType: e.target.value as CalculationType })
                }
                className={inputClass}
              >
                <option value="FIXED_RATE">Taux fixe</option>
                <option value="PROGRESSIVE_BRACKETS">Barème progressif</option>
                <option value="MERE_FILLE_QPFC">Mère-Fille (QPFC)</option>
                <option value="PUBLICODES">Publicodes</option>
                <option value="CUSTOM_FORMULA">Formule libre</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                Destination
              </label>
              <select
                value={draft.taxDestination}
                onChange={(e) =>
                  patch({ taxDestination: e.target.value as TaxDestination })
                }
                className={inputClass}
              >
                <option value="ETAT_FISC">État / Fisc</option>
                <option value="URSSAF">URSSAF</option>
                <option value="NONE">Neutre</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                Option fiscale
              </label>
              <select
                value={draft.taxOption}
                onChange={(e) =>
                  patch({ taxOption: e.target.value as '' | 'PFU' | 'BAREME' })
                }
                className={inputClass}
              >
                <option value="">Toutes</option>
                <option value="PFU">PFU</option>
                <option value="BAREME">Barème IR</option>
              </select>
            </div>
          </div>

          {/* Paramètres dynamiques selon calculationType */}
          {draft.calculationType === 'FIXED_RATE' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                  Taux (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={draft.ratePercent}
                  onChange={(e) => patch({ ratePercent: e.target.value })}
                  placeholder="Ex : 31.4"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                  Abattement (%) — optionnel
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={draft.abatementPercent}
                  onChange={(e) => patch({ abatementPercent: e.target.value })}
                  placeholder="0"
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {draft.calculationType === 'MERE_FILLE_QPFC' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                  Détention minimum (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={draft.minHoldingPercent}
                  onChange={(e) => patch({ minHoldingPercent: e.target.value })}
                  placeholder="5"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                  Durée minimum (ans)
                </label>
                <input
                  type="number"
                  step="1"
                  value={draft.minHoldingYears}
                  onChange={(e) => patch({ minHoldingYears: e.target.value })}
                  placeholder="2"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                  QPFC imposable (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={draft.qpfPercent}
                  onChange={(e) => patch({ qpfPercent: e.target.value })}
                  placeholder="5"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                  Taux IS de référence (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={draft.isRatePercent}
                  onChange={(e) => patch({ isRatePercent: e.target.value })}
                  placeholder="25"
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {draft.calculationType === 'PROGRESSIVE_BRACKETS' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                    Abattement (%)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={draft.abatementPercent}
                    onChange={(e) => patch({ abatementPercent: e.target.value })}
                    placeholder="Ex : 10 ou 40"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                    PS (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={draft.socialLeviesPercent}
                    onChange={(e) => patch({ socialLeviesPercent: e.target.value })}
                    placeholder="Ex : 18.6"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                    CSG déduct. (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={draft.deductibleCsgPercent}
                    onChange={(e) => patch({ deductibleCsgPercent: e.target.value })}
                    placeholder="Ex : 6.8"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-slate-400">
                    Tranches (plafond € vide = illimité)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        brackets: [...draft.brackets, { upTo: '', ratePercent: '25' }],
                      })
                    }
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-500 hover:underline cursor-pointer"
                  >
                    <Plus size={11} />
                    Tranche
                  </button>
                </div>
                {draft.brackets.map((b, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-1.5 items-center">
                    <input
                      type="number"
                      value={b.upTo}
                      onChange={(e) =>
                        patch({
                          brackets: draft.brackets.map((row, i) =>
                            i === idx ? { ...row, upTo: e.target.value } : row,
                          ),
                        })
                      }
                      placeholder="Illimité"
                      className={inputClass}
                    />
                    <input
                      type="number"
                      step="0.1"
                      value={b.ratePercent}
                      onChange={(e) =>
                        patch({
                          brackets: draft.brackets.map((row, i) =>
                            i === idx ? { ...row, ratePercent: e.target.value } : row,
                          ),
                        })
                      }
                      placeholder="Taux %"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        patch({
                          brackets: draft.brackets.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                      aria-label="Supprimer la tranche"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {draft.calculationType === 'PUBLICODES' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                  Clé Publicodes
                </label>
                <input
                  type="text"
                  value={draft.publicodesRule}
                  onChange={(e) => patch({ publicodesRule: e.target.value })}
                  placeholder="sas_president_salary"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                  Taux repli (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={draft.ratePercent}
                  onChange={(e) => patch({ ratePercent: e.target.value })}
                  placeholder="45"
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {draft.calculationType === 'CUSTOM_FORMULA' && (
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                Formule sécurisée (variables : base, holdingPercent, holdingYears)
              </label>
              <input
                type="text"
                value={draft.formula}
                onChange={(e) => patch({ formula: e.target.value })}
                placeholder="Ex : base * 0.05 * 0.25"
                className={inputClass}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
