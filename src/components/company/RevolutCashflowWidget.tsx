import React from 'react'
import { motion } from 'framer-motion'
import {
  TrendingUp,
  CreditCard,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  Clock,
  RefreshCw
} from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'

interface RevolutCashflowWidgetProps {
  theme?: 'light' | 'dark'
}

export const RevolutCashflowWidget: React.FC<RevolutCashflowWidgetProps> = ({ theme = 'light' }) => {
  const {
    activeEntityTransactions,
    cashflowTimeframe,
    setCashflowTimeframe,
    cashflowPoints
  } = useCompany()

  const isDark = theme === 'dark'

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(val)
  }

  // Find max value to scale chart bars nicely
  const maxBarValue = Math.max(...cashflowPoints.map((p) => Math.max(p.incomes, p.expenses)), 100000)

  return (
    <div
      className={`rounded-3xl p-6 transition-all duration-300 backdrop-blur-md flex flex-col border ${
        isDark
          ? 'bg-slate-900/85 border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-white'
          : 'bg-white/95 border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)] text-slate-800'
      }`}
    >
      {/* Header & Timeframe Filters */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
            <TrendingUp size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold">Trésorerie & Flux Revolut Pro</h2>
            <p className="text-[11px] text-slate-400">Encaissements vs Décaissements & Rapprochements</p>
          </div>
        </div>

        {/* Quick filters 3M / 6M / 1A */}
        <div
          className={`inline-flex items-center p-0.5 rounded-full border text-xs font-semibold ${
            isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
          }`}
        >
          {(['3M', '6M', '1A'] as ('3M' | '6M' | '1A')[]).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setCashflowTimeframe(tf)}
              className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                cashflowTimeframe === tf
                  ? 'bg-[#111827] text-white shadow-xs dark:bg-white dark:text-slate-900'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Cashflow Comparative Bar Chart */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-3 font-medium">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />
              <span>Encaissements</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-400" />
              <span>Décaissements</span>
            </span>
          </div>
          <span className="text-[11px] italic">Résultat net en direct</span>
        </div>

        {/* Chart Bars */}
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 gap-3 pt-2">
          {cashflowPoints.slice(0, 3).map((pt, i) => {
            const incomeHeight = Math.max(12, Math.round((pt.incomes / maxBarValue) * 80))
            const expenseHeight = Math.max(12, Math.round((pt.expenses / maxBarValue) * 80))

            return (
              <div
                key={i}
                className={`p-3 rounded-2xl border flex flex-col justify-between transition-all ${
                  isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50/70 border-slate-150'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mb-2">
                  <span>{pt.period}</span>
                  <span className={`text-[11px] font-bold ${pt.net >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {pt.net >= 0 ? '+' : ''}{formatCurrency(pt.net)}
                  </span>
                </div>

                <div className="h-20 flex items-end justify-center gap-2.5 py-1">
                  {/* Income bar */}
                  <div className="w-5 flex flex-col items-center">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: incomeHeight }}
                      transition={{ duration: 0.5, delay: i * 0.1 }}
                      className="w-full rounded-t-md bg-emerald-400/80 shadow-xs"
                      title={`Encaissement: ${formatCurrency(pt.incomes)}`}
                    />
                  </div>
                  {/* Expense bar */}
                  <div className="w-5 flex flex-col items-center">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: expenseHeight }}
                      transition={{ duration: 0.5, delay: i * 0.1 }}
                      className="w-full rounded-t-md bg-rose-400/80 shadow-xs"
                      title={`Décaissement: ${formatCurrency(pt.expenses)}`}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200/50 dark:border-slate-700/50 mt-1">
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{formatCurrency(pt.incomes)}</span>
                  <span className="text-rose-500 dark:text-rose-400 font-semibold">{formatCurrency(pt.expenses)}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 2. Revolut Business API Live Feed */}
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <CreditCard size={13} />
            Derniers mouvements synchronisés (API Revolut)
          </span>
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <RefreshCw size={11} className="animate-spin text-indigo-400" />
            Temps réel
          </span>
        </div>

        {/* Transactions list */}
        <div className="space-y-2 overflow-y-auto max-h-[220px] pr-1 custom-scrollbar">
          {activeEntityTransactions.length > 0 ? (
            activeEntityTransactions.map((tx) => {
              const isCredit = tx.type === 'credit'
              return (
                <div
                  key={tx.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between transition-colors ${
                    isDark
                      ? 'bg-slate-800/40 border-slate-700/60 hover:bg-slate-800/70'
                      : 'bg-white border-slate-100 hover:border-slate-200 shadow-2xs'
                  }`}
                >
                  {/* Left: Icon & details */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        isCredit
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400'
                      }`}
                    >
                      {isCredit ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {tx.counterparty}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                        <span>{tx.date}</span>
                        <span>•</span>
                        <span>{tx.category}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Amount & Reconciliation badge */}
                  <div className="flex flex-col items-end gap-1 flex-shrink-0 pl-3">
                    <span
                      className={`text-xs font-bold font-mono ${
                        isCredit
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isCredit ? '+' : ''}{formatCurrency(tx.amount)}
                    </span>

                    {/* Reconciliation Badge */}
                    {tx.status === 'Rapproché' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#D1FAE5] text-[#065F46] dark:bg-emerald-950/70 dark:text-emerald-300 border border-[#A7F3D0] dark:border-emerald-800/60">
                        <CheckCircle2 size={10} />
                        Rapproché
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/70 dark:text-amber-300 border border-[#FDE68A] dark:border-amber-800/60">
                        <Clock size={10} />
                        En attente
                      </span>
                    )}
                  </div>
                </div>
              )
            })
          ) : (
            <div className="text-center py-6 text-xs text-slate-400">
              Aucun mouvement bancaire pour cette entité.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
