import { motion } from 'framer-motion'
import { Trash2 } from 'lucide-react'
import { RULE_STATUS_META, type FiscalRuleItem } from '../../../data/fiscalRulesCatalog'

interface RuleCardProps {
  rule: FiscalRuleItem
  isDark: boolean
  onDelete: (id: string) => void
}

export function RuleCard({ rule, isDark, onDelete }: RuleCardProps) {
  const meta = RULE_STATUS_META[rule.status]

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
          {rule.isCustom && (
            <button
              type="button"
              onClick={() => onDelete(rule.id)}
              title="Supprimer cette règle"
              className="p-1 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      <p
        className={`mt-2 text-xs leading-relaxed ${
          isDark ? 'text-slate-300' : 'text-slate-600'
        }`}
      >
        {rule.description}
      </p>
    </motion.div>
  )
}
