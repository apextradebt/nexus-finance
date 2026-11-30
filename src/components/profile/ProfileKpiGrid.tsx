import React from 'react'
import { Award, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { formatEur } from './StyleClass'

export interface ProfileStats {
  totalGains: number
  totalPertes: number
  netPnL: number
  winRate: number
  entriesCount: number
}

interface ProfileKpiGridProps {
  theme: 'light' | 'dark'
  stats: ProfileStats
}

export default function ProfileKpiGrid({ theme, stats }: ProfileKpiGridProps) {
  const isDark = theme === 'dark'

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        isDark={isDark}
        label="Résultat net (P&L)"
        value={formatEur(stats.netPnL, true)}
        subtext={stats.netPnL >= 0 ? 'Bilan positif sur la période' : 'Bilan négatif sur la période'}
        accent={stats.netPnL >= 0 ? 'emerald' : 'rose'}
        icon={<Wallet size={19} />}
      />
      <KpiCard
        isDark={isDark}
        label="Gains cumulés"
        value={formatEur(stats.totalGains, true)}
        subtext="Plus-values & revenus"
        accent="emerald"
        icon={<TrendingUp size={19} />}
      />
      <KpiCard
        isDark={isDark}
        label="Pertes cumulées"
        value={formatEur(-stats.totalPertes)}
        subtext="Moins-values & frais"
        accent="rose"
        icon={<TrendingDown size={19} />}
      />
      <KpiCard
        isDark={isDark}
        label="Taux de réussite"
        value={`${stats.winRate}%`}
        subtext={`${stats.entriesCount} opérations suivies`}
        accent="indigo"
        icon={<Award size={19} />}
      />
    </div>
  )
}

interface KpiCardProps {
  isDark: boolean
  label: string
  value: string
  subtext: string
  accent: 'emerald' | 'rose' | 'indigo'
  icon: React.ReactNode
}

const KpiCard: React.FC<KpiCardProps> = ({ isDark, label, value, subtext, accent, icon }) => {
  const accentStyles = {
    emerald: 'bg-emerald-500/15 text-emerald-500',
    rose: 'bg-rose-500/15 text-rose-500',
    indigo: 'bg-indigo-500/15 text-indigo-500',
  }[accent]

  return (
    <div
      className={`rounded-[24px] p-5 backdrop-blur-xl transition-colors ${
        isDark
          ? 'bg-slate-900/80 border border-slate-700/60 text-slate-100'
          : 'bg-white/85 border border-white/80 text-slate-900 shadow-[0_8px_24px_rgba(15,23,42,0.06)]'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {label}
        </span>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${accentStyles}`}>
          {icon}
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums">{value}</p>
      <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{subtext}</p>
    </div>
  )
}
