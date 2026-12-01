import { Check, CheckCheck, ExternalLink, Scale, X } from 'lucide-react'
import type { BossExtractedRule } from '../../../services/legalWatchApi'
import { RULE_STATUS_META } from '../../../data/fiscalRulesCatalog'
import { openExternalUrl } from '../../../utils/openExternalUrl'

interface BossReviewQueueProps {
  isDark: boolean
  pendingRules: BossExtractedRule[]
  onApprove: (id: string) => Promise<void>
  onReject: (id: string) => Promise<void>
  onApproveAll: () => Promise<void>
}

export function BossReviewQueue({
  isDark,
  pendingRules,
  onApprove,
  onReject,
  onApproveAll,
}: BossReviewQueueProps) {
  return (
    <div
      className={`mb-4 p-4 rounded-2xl border space-y-3 ${
        isDark
          ? 'bg-amber-950/20 border-amber-800/50'
          : 'bg-amber-50/60 border-amber-200/80'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale size={15} className="text-amber-500" />
          <span className="text-xs font-bold">
            File de validation BOSS ({pendingRules.length} en attente)
          </span>
        </div>

        {pendingRules.length > 1 && (
          <button
            type="button"
            onClick={() => void onApproveAll()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 cursor-pointer"
          >
            <CheckCheck size={13} />
            Tout valider
          </button>
        )}
      </div>

      {pendingRules.length === 0 ? (
        <p className="text-xs text-slate-400">
          Aucune nouvelle règle en attente de validation. Lancez l'agent BOSS
          pour détecter les articles de loi.
        </p>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
          {pendingRules.map((rule) => {
            const meta = RULE_STATUS_META[rule.status]
            return (
              <div
                key={rule.id}
                className={`p-3.5 rounded-2xl border flex flex-col gap-2 ${
                  isDark
                    ? 'bg-slate-900/85 border-slate-700/70'
                    : 'bg-white border-slate-200/80'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="text-xs font-bold">{rule.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        isDark ? meta.darkClass : meta.lightClass
                      }`}
                    >
                      {meta.label}
                    </span>
                    {rule.lawName && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/15 text-indigo-500">
                        {rule.lawName}
                      </span>
                    )}
                    {rule.matchType === 'enrichment' && rule.matchedRuleTitle ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/15 text-sky-600 dark:text-sky-400">
                        Source précise pour : {rule.matchedRuleTitle}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        Nouvelle règle
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void onApprove(rule.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white text-[11px] font-semibold transition cursor-pointer"
                    >
                      <Check size={12} />
                      Valider
                    </button>
                    <button
                      type="button"
                      onClick={() => void onReject(rule.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-500/15 text-rose-500 hover:bg-rose-500 hover:text-white text-[11px] font-semibold transition cursor-pointer"
                    >
                      <X size={12} />
                      Ignorer
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-300 line-clamp-2">
                  {rule.description}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <a
                    href={rule.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      e.preventDefault()
                      void openExternalUrl(rule.sourceUrl)
                    }}
                    className="inline-flex items-center gap-1 text-indigo-500 hover:underline cursor-pointer truncate"
                  >
                    <ExternalLink size={11} />
                    <span className="truncate">{rule.sourceLabel}</span>
                  </a>

                  <div className="flex items-center gap-1 flex-wrap">
                    {rule.entityTypes.map((et) => (
                      <span
                        key={et}
                        className={`px-1.5 py-0.5 rounded text-[10px] ${
                          isDark
                            ? 'bg-slate-800 text-slate-300'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {et}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
