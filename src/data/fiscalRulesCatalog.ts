import type { EntityType } from '../types/company'
import type {
  ActorKind,
  CalculationType,
  ExecutableFiscalRule,
  FlowType,
  PublicodesValidationStatus,
  RuleCondition,
  RuleParameters,
  TaxDestination,
} from '../engine/types'

export type RuleStatus = 'ok' | 'cond' | 'no' | 'later'

export const ACTIVITY_TYPES = [
  'Toutes activités',
  'Tech / SaaS',
  'Conseil / Services',
  'Immobilier',
  'Commerce / Horlogerie',
  'Holding / Gestion',
] as const

export type ActivityType = (typeof ACTIVITY_TYPES)[number] | (string & {})

export const ALL_ENTITY_TYPES: EntityType[] = [
  'SAS',
  'Holding',
  'SCI',
  'SARL',
  'EURL',
  'Compte perso',
]

export interface FiscalRuleItem extends ExecutableFiscalRule {
  id: string
  title: string
  status: RuleStatus
  description: string
  entityTypes: EntityType[]
  activityTypes: string[]
  sourceLabel?: string
  sourceUrl?: string
  legiArticleId?: string
  /** Date ISO YYYY-MM-DD de fin de validité / révision annuelle (optionnelle : vide = permanente) */
  validUntil?: string
  isCustom?: boolean
  isBossRule?: boolean
  // Champs d'exécution mathématique
  executable?: boolean
  flowTypes?: FlowType[]
  sourceActorTypes?: ActorKind[]
  targetActorTypes?: ActorKind[]
  conditions?: RuleCondition[]
  calculationType?: CalculationType
  parameters?: RuleParameters
  executionPriority?: number
  taxDestination?: TaxDestination
  validationStatus?: PublicodesValidationStatus
}

export interface RuleValidityInfo {
  label: string
  detail: string
  tone: 'ok' | 'warn' | 'expired' | 'permanent'
}

export function getRuleValidityInfo(validUntil?: string): RuleValidityInfo {
  if (!validUntil) {
    return {
      label: 'Permanente',
      detail: 'Sans date de fin définie (vérification annuelle recommandée)',
      tone: 'permanent',
    }
  }

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const parts = validUntil.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return {
      label: 'Permanente',
      detail: 'Sans date de fin définie',
      tone: 'permanent',
    }
  }
  const target = new Date(parts[0], parts[1] - 1, parts[2])
  const diffDays = Math.ceil(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  )
  const formattedDate = `${String(parts[2]).padStart(2, '0')}/${String(
    parts[1],
  ).padStart(2, '0')}/${parts[0]}`

  if (diffDays < 0) {
    const absDays = Math.abs(diffDays)
    return {
      label: `Expirée (${absDays} j)`,
      detail: `Fin de validité dépassée depuis le ${formattedDate}`,
      tone: 'expired',
    }
  }

  if (diffDays === 0) {
    return {
      label: "Expire aujourd'hui",
      detail: `Valide jusqu'au ${formattedDate}`,
      tone: 'warn',
    }
  }

  if (diffDays <= 90) {
    return {
      label: `${diffDays} j restants`,
      detail: `Valide jusqu'au ${formattedDate}`,
      tone: 'warn',
    }
  }

  const months = Math.floor(diffDays / 30)
  return {
    label: months >= 12 ? `${Math.floor(months / 12)} an(s) restant(s)` : `${months} mois restants`,
    detail: `Valide jusqu'au ${formattedDate}`,
    tone: 'ok',
  }
}

export const RULE_STATUS_META: Record<
  RuleStatus,
  { label: string; lightClass: string; darkClass: string }
> = {
  ok: {
    label: 'Légal',
    lightClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    darkClass: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60',
  },
  cond: {
    label: 'Sous conditions',
    lightClass: 'bg-amber-100 text-amber-800 border-amber-200',
    darkClass: 'bg-amber-950/70 text-amber-300 border-amber-800/60',
  },
  no: {
    label: 'Interdit',
    lightClass: 'bg-rose-100 text-rose-800 border-rose-200',
    darkClass: 'bg-rose-950/70 text-rose-300 border-rose-800/60',
  },
  later: {
    label: 'Plus tard',
    lightClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    darkClass: 'bg-indigo-950/70 text-indigo-300 border-indigo-800/60',
  },
}

export { DEFAULT_FISCAL_RULES } from './fiscalRulesDefaults'
export {
  loadCustomFiscalRules,
  saveCustomFiscalRules,
  loadHiddenDefaultRuleIds,
  saveHiddenDefaultRuleIds,
} from './fiscalRulesStorage'
