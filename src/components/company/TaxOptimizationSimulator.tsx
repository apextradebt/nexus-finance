import React from 'react'
import { Calculator, Sparkles, AlertTriangle, ShieldCheck } from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import { CompanyService } from '../../services/companyService'

interface TaxOptimizationSimulatorProps {
  theme?: 'light' | 'dark'
}

export const TaxOptimizationSimulator: React.FC<TaxOptimizationSimulatorProps> = ({ theme = 'light' }) => {
  const { simulationAmount, setSimulationAmount } = useCompany()
  const isDark = theme === 'dark'

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(val)
  }

  // Calculate optimization results
  const simulation = CompanyService.calculateTaxOptimization(simulationAmount)

  const quickAmounts = [50000, 100000, 250000, 500000]

  return (
    <div
      className={`rounded-3xl p-6 transition-all duration-300 backdrop-blur-md flex flex-col justify-between border ${
        isDark
          ? 'bg-slate-900/90 border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-white'
          : 'bg-white/95 border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)] text-slate-800'
      }`}
    >
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Calculator size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold">Simulateur d'Optimisation Fiscale</h3>
              <p className="text-[11px] text-slate-400">Régime Mère-Fille vs Sortie Directe</p>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#D1FAE5] text-[#065F46] dark:bg-emerald-950 dark:text-emerald-300 border border-[#A7F3D0]">
            CGI Art. 145 / 216
          </span>
        </div>

        {/* Input Amount Slider / Field */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            Montant du flux encaissé par la SAS (€)
          </label>
          <div className="relative mb-2">
            <input
              id="simulation-amount-input"
              type="number"
              value={simulationAmount}
              onChange={(e) => setSimulationAmount(Math.max(1000, parseFloat(e.target.value) || 0))}
              step={10000}
              className={`w-full px-4 py-2.5 rounded-2xl text-base font-extrabold font-mono border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-[#111827]'
              }`}
            />
          </div>

          {/* Quick Buttons */}
          <div className="flex items-center gap-2">
            {quickAmounts.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setSimulationAmount(amt)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer border ${
                  simulationAmount === amt
                    ? 'bg-[#111827] text-white border-[#111827] dark:bg-white dark:text-black'
                    : isDark
                    ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {amt / 1000}k €
              </button>
            ))}
          </div>
        </div>

        {/* Highlight Tax Savings Badge */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-indigo-500/15 border border-emerald-300/60 dark:border-emerald-700/60 mb-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <Sparkles size={14} className="text-emerald-600 animate-spin" />
              Économie fiscale réalisée
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-emerald-500 text-white shadow-xs">
              +{simulation.withHolding.taxSavingsPercent}% préservé
            </span>
          </div>

          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 my-1 font-mono">
            +{formatCurrency(simulation.withHolding.taxSavingsAmount)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Conservés au sein du groupe pour investissement (SCI / R&D) au lieu d'être imposés à titre individuel.
          </p>
        </div>

        {/* Side by Side Comparison Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          {/* Scenario 1: Sans Holding */}
          <div className={`p-3.5 rounded-2xl border ${
            isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-rose-50/20 border-rose-100'
          }`}>
            <div className="flex items-center gap-1.5 font-bold text-rose-600 dark:text-rose-400 mb-2">
              <AlertTriangle size={13} />
              <h4>Sans Holding (Sortie directe)</h4>
            </div>

            <div className="space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex justify-between">
                <span>IS 25% (Société) :</span>
                <span className="font-mono text-rose-500">-{formatCurrency(simulation.withoutHolding.corporateTax)}</span>
              </div>
              <div className="flex justify-between">
                <span>Flat Tax 30% (Dividende) :</span>
                <span className="font-mono text-rose-500">-{formatCurrency(simulation.withoutHolding.flatTax)}</span>
              </div>
              <div className="flex justify-between font-bold pt-1.5 border-t border-slate-200 dark:border-slate-700">
                <span>Impôts & taxes totaux :</span>
                <span className="font-mono text-rose-600">{formatCurrency(simulation.withoutHolding.totalTaxes)}</span>
              </div>
              <div className="flex justify-between font-extrabold text-[#111827] dark:text-white pt-1">
                <span>Net en poche :</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{formatCurrency(simulation.withoutHolding.netReceived)}</span>
              </div>
            </div>
          </div>

          {/* Scenario 2: Avec Holding */}
          <div className={`p-3.5 rounded-2xl border ${
            isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-emerald-50/40 border-emerald-200'
          }`}>
            <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400 mb-2">
              <ShieldCheck size={13} />
              <h4>Via Holding (Mère-Fille)</h4>
            </div>

            <div className="space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Frais de gestion déductibles :</span>
                <span className="font-mono text-indigo-600">+{formatCurrency(simulation.withHolding.managementFeeDeduction)}</span>
              </div>
              <div className="flex justify-between">
                <span>Dividende exonéré 95% :</span>
                <span className="font-mono text-emerald-600 font-semibold">{formatCurrency(simulation.withHolding.taxExemptQuota)}</span>
              </div>
              <div className="flex justify-between font-bold pt-1.5 border-t border-slate-200 dark:border-slate-700">
                <span>Impôts totaux groupe :</span>
                <span className="font-mono text-emerald-600">{formatCurrency(simulation.withHolding.totalTaxes)}</span>
              </div>
              <div className="flex justify-between font-extrabold text-emerald-700 dark:text-emerald-300 pt-1">
                <span>Trésorerie groupe préservée :</span>
                <span className="font-mono font-bold">{formatCurrency(simulation.withHolding.holdingTreasuryKept)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
