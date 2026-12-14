import React from 'react'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import type { FluxResult } from '../../../../engine'

interface MereFilleCardProps {
  isDark: boolean
  flow: FluxResult
  onUpsertOwnership: (
    ownerId: string,
    targetId: string,
    holdingPercent: number,
    holdingYears: number,
  ) => void
}

export const MereFilleCard: React.FC<MereFilleCardProps> = ({
  isDark,
  flow,
  onUpsertOwnership,
}) => {
  const status = flow.mereFilleStatus
  if (!status) return null

  return (
    <div
      className={`rounded-2xl p-3.5 border space-y-2.5 ${
        status.applicable
          ? isDark
            ? 'bg-emerald-950/30 border-emerald-800/60'
            : 'bg-emerald-50/80 border-emerald-200'
          : isDark
            ? 'bg-amber-950/30 border-amber-800/60'
            : 'bg-amber-50/80 border-amber-200'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
            status.applicable
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-amber-600 dark:text-amber-400'
          }`}
        >
          {status.applicable ? (
            <>
              <CheckCircle2 size={14} />
              Régime Mère-Fille actif (QPFC {status.taxableSharePercent} %)
            </>
          ) : (
            <>
              <AlertTriangle size={14} />
              Hors régime Mère-Fille (100 % imposable IS)
            </>
          )}
        </span>
      </div>

      <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
        {status.reason}
      </p>

      <div className="flex items-center gap-2 pt-1">
        <label className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Détention :</span>
          <input
            type="number"
            min={0}
            max={100}
            step={1}
            value={status.holdingPercent}
            onChange={(e) =>
              onUpsertOwnership(
                flow.targetId,
                flow.sourceId,
                Number(e.target.value) || 0,
                status.holdingYears || 2,
              )
            }
            className={`w-16 px-2 py-1 rounded-lg border text-xs font-semibold tabular-nums ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          />
          <span>%</span>
        </label>
        <label className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <input
            type="number"
            min={0}
            max={99}
            step={1}
            value={status.holdingYears}
            onChange={(e) =>
              onUpsertOwnership(
                flow.targetId,
                flow.sourceId,
                status.holdingPercent ?? 0,
                Number(e.target.value) || 0,
              )
            }
            className={`w-14 px-2 py-1 rounded-lg border text-xs font-semibold tabular-nums ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          />
          <span>an(s)</span>
        </label>
      </div>
    </div>
  )
}
