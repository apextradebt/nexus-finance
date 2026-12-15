import { motion } from 'framer-motion'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import {
  getRuleValidityInfo,
  RULE_STATUS_META,
  type FiscalRuleItem,
} from '../../../data/fiscalRulesCatalog'
import { openExternalUrl } from '../../../utils/openExternalUrl'

interface RuleCardProps {
  rule: FiscalRuleItem
  isDark: boolean
  isModifiedDefault?: boolean
  onEdit: (rule: FiscalRuleItem) => void
  onResetDefault?: (rule: FiscalRuleItem) => void
  onDelete: (rule: FiscalRuleItem) => void
}

export function RuleCard({
  rule,
  isDark,
  isModifiedDefault = false,
  onEdit,
  onResetDefault,
  onDelete,
}: RuleCardProps) {
  const meta = RULE_STATUS_META[rule.status]
  const validity = getRuleValidityInfo(rule.validUntil)

  const validityStyle = {
    ok: isDark
      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60'
      : 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warn: isDark
      ? 'bg-amber-950/60 text-amber-300 border-amber-800/60'
      : 'bg-amber-50 text-amber-700 border-amber-200',
    expired: isDark
      ? 'bg-rose-950/70 text-rose-300 border-rose-800/60'
      : 'bg-rose-50 text-rose-700 border-rose-200',
    permanent: isDark
      ? 'bg-slate-800 text-slate-300 border-slate-700'
      : 'bg-slate-100 text-slate-600 border-slate-200',
  }[validity.tone]

  return (
    <motion.div
      layout
      className={`p-4 rounded-2xl border transition ${
        isDark
          ? 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800/90'
          : 'bg-white border-slate-100 hover:border-slate-200 shadow-2xs'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xs font-bold">{rule.title}</h3>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
              isDark ? meta.darkClass : meta.lightClass
            }`}
          >
            {meta.label}
          </span>
          {rule.isCustom && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/15 text-purple-500">
              Personnalisée
            </span>
          )}
          {isModifiedDefault && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400">
              Modifiée
            </span>
          )}
          {rule.isBossRule && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/15 text-indigo-500">
              Légifrance · API
            </span>
          )}
          {rule.executable && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Cpu size={10} />
              Exécutable
            </span>
          )}
          {rule.validationStatus?.status === 'concordant' && (
            <span
              title={rule.validationStatus.detail || 'Concordant avec Publicodes'}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
            >
              <CheckCircle2 size={10} />
              Concordant Publicodes
            </span>
          )}
          {rule.validationStatus?.status === 'ecart' && (
            <span
              title={rule.validationStatus.detail || 'Écart détecté vs Publicodes'}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
            >
              <AlertTriangle size={10} />
              Écart Publicodes ({rule.validationStatus.deltaPercent ?? 0} %)
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {rule.entityTypes.map((et) => (
            <span
              key={et}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-medium ${
                isDark
                  ? 'bg-slate-700/80 text-slate-300'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {et}
            </span>
          ))}
          {rule.activityTypes
            .filter((a) => a !== 'Toutes activités')
            .map((act) => (
              <span
                key={act}
                className="px-2 py-0.5 rounded-lg text-[10px] font-medium bg-sky-500/10 text-sky-500"
              >
                {act}
              </span>
            ))}
          {isModifiedDefault && onResetDefault && (
            <button
              type="button"
              onClick={() => onResetDefault(rule)}
              title="Réinitialiser aux valeurs par défaut"
              aria-label={`Réinitialiser ${rule.title}`}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Réinitialiser</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onEdit(rule)}
            title="Modifier cette règle et ses paramètres"
            aria-label={`Modifier ${rule.title}`}
            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-indigo-500/10 transition-colors cursor-pointer"
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(rule)}
            title="Supprimer cette règle"
            aria-label={`Supprimer ${rule.title}`}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <p
        className={`mt-2 text-xs leading-relaxed ${
          isDark ? 'text-slate-300' : 'text-slate-600'
        }`}
      >
        {rule.description}
      </p>

      {/* Source officielle & Validité restante */}
      <div
        className={`mt-3 pt-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] ${
          isDark ? 'border-slate-700/60' : 'border-slate-100'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {rule.sourceUrl ? (
            <a
              href={rule.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.preventDefault()
                void openExternalUrl(rule.sourceUrl!)
              }}
              className="inline-flex items-center gap-1.5 font-medium text-indigo-500 hover:text-indigo-400 hover:underline truncate cursor-pointer"
            >
              <ExternalLink size={11} className="shrink-0" />
              <span className="truncate">
                {rule.sourceLabel || rule.sourceUrl}
              </span>
            </a>
          ) : (
            <span className="text-slate-400">Source non renseignée</span>
          )}
        </div>

        <span
          title={validity.detail}
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${validityStyle}`}
        >
          <CalendarClock size={11} />
          <span>{validity.label}</span>
          {rule.validUntil && (
            <span className="opacity-75 font-normal">
              ({rule.validUntil.split('-').reverse().join('/')})
            </span>
          )}
        </span>
      </div>
    </motion.div>
  )
}
