import React from 'react'
import { User, Landmark, CreditCard, ArrowUpRight } from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'

interface EntityIdentityBannerProps {
  theme?: 'light' | 'dark'
}

export const EntityIdentityBanner: React.FC<EntityIdentityBannerProps> = ({ theme = 'light' }) => {
  const { activeEntity } = useCompany()
  const isDark = theme === 'dark'

  if (!activeEntity) return null

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(val)
  }

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'Holding':
        return isDark
          ? 'bg-amber-950/70 text-amber-300 border-amber-800/60'
          : 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
      case 'SAS':
        return isDark
          ? 'bg-indigo-950/70 text-indigo-300 border-indigo-800/60'
          : 'bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE]'
      case 'SCI':
        return isDark
          ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60'
          : 'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]'
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200'
    }
  }

  return (
    <div
      className={`rounded-3xl p-6 transition-all duration-300 backdrop-blur-md ${
        isDark
          ? 'bg-slate-900/85 border border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-white'
          : 'bg-white/95 border border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)] text-slate-800'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Entity Name, Badge, Manager, Regime */}
        <div className="flex-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5 mb-2">
            <h1 className="text-2xl font-bold tracking-tight">{activeEntity.name}</h1>
            <span
              className={`px-3 py-0.5 rounded-full text-xs font-semibold border ${getTypeBadgeColor(
                activeEntity.type
              )}`}
            >
              {activeEntity.type}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {activeEntity.taxRegime}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
            <span className="flex items-center gap-1.5">
              <User size={13} className="text-slate-400" />
              <span>Gérant : <strong>{activeEntity.manager}</strong></span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <Landmark size={13} className="text-slate-400" />
              <span>Capital social : <strong>{formatCurrency(activeEntity.capital)}</strong></span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5 font-mono text-[11px]">
              <CreditCard size={13} className="text-slate-400" />
              <span>{activeEntity.revolutIban}</span>
            </span>
          </div>

          {activeEntity.description && (
            <p className="text-xs text-slate-400 dark:text-slate-400 mt-2.5 line-clamp-2">
              {activeEntity.description}
            </p>
          )}
        </div>

        {/* Right: Live Revolut Pro Balance Card */}
        <div className="flex items-center gap-4">
          <div
            className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col justify-between min-w-[240px] ${
              isDark
                ? 'bg-slate-800/80 border-slate-700 shadow-lg'
                : 'bg-gradient-to-br from-slate-50 to-indigo-50/40 border-slate-200/80 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                Solde Revolut Business
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-black text-white dark:bg-white dark:text-black">
                PRO API
              </span>
            </div>

            <div className="text-2xl font-extrabold tracking-tight text-[#111827] dark:text-white my-1">
              {formatCurrency(activeEntity.revolutBalance)}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-0.5">
                <ArrowUpRight size={13} />
                +14.2% ce mois
              </span>
              <span>Sync en direct</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
