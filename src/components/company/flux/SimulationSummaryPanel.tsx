import React from 'react'
import { Landmark, Pencil, Play, Sliders, Sparkles } from 'lucide-react'
import { useCompany } from '../../../context/CompanyContext'
import { formatEuros, formatPercent } from '../../../engine'

export const SimulationSummaryPanel: React.FC<{ theme?: 'light' | 'dark' }> = ({
  theme = 'light',
}) => {
  const isDark = theme === 'dark'
  const {
    graphViewMode,
    setGraphViewMode,
    scenarioParams,
    updateScenarioParams,
    simulationResult,
  } = useCompany()

  const { kpis, etatNode } = simulationResult
  const isSim = graphViewMode === 'simulation'

  return (
    <aside
      className={`rounded-3xl border p-5 backdrop-blur-md space-y-5 ${
        isDark
          ? 'bg-slate-900/90 border-slate-700/60 text-slate-100'
          : 'bg-white/95 border-slate-100 text-slate-800 shadow-[0_4px_24px_rgba(0,0,0,0.04)]'
      }`}
    >
      {/* Sélecteur Édition / Simulation */}
      <div
        className={`grid grid-cols-2 p-1 rounded-2xl border text-xs font-semibold ${
          isDark
            ? 'bg-slate-950/70 border-slate-800'
            : 'bg-slate-100/90 border-slate-200/70'
        }`}
      >
        <button
          type="button"
          onClick={() => setGraphViewMode('edition')}
          className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl transition cursor-pointer ${
            !isSim
              ? isDark
                ? 'bg-slate-800 text-white shadow-xs'
                : 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          <Pencil size={13} />
          <span>Édition</span>
        </button>
        <button
          type="button"
          onClick={() => setGraphViewMode('simulation')}
          className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl transition cursor-pointer ${
            isSim
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          <Play size={13} />
          <span>Simulation</span>
        </button>
      </div>

      {/* 3 KPIs globaux essentiels */}
      <div className="space-y-2.5">
        <div
          className={`rounded-2xl p-3.5 border ${
            isDark
              ? 'bg-emerald-950/25 border-emerald-800/40'
              : 'bg-emerald-50/70 border-emerald-200/70'
          }`}
        >
          <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            Revenu net total
          </p>
          <p className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-300 mt-0.5">
            {formatEuros(kpis.revenuNetTotal)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div
            className={`rounded-2xl p-3 border ${
              isDark
                ? 'bg-slate-800/60 border-slate-700/60'
                : 'bg-slate-50 border-slate-200/70'
            }`}
          >
            <p className="text-[10px] font-medium text-slate-400 flex items-center gap-1">
              <Landmark size={11} className="text-rose-500" />
              Impôts &amp; Cotis.
            </p>
            <p className="text-sm font-bold tabular-nums text-rose-500 mt-1">
              {formatEuros(kpis.totalImpotsEtCotisations)}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5 truncate">
              IS/IR {formatEuros(etatNode.impots)} · URSSAF {formatEuros(etatNode.urssaf)}
            </p>
          </div>

          <div
            className={`rounded-2xl p-3 border ${
              isDark
                ? 'bg-slate-800/60 border-slate-700/60'
                : 'bg-slate-50 border-slate-200/70'
            }`}
          >
            <p className="text-[10px] font-medium text-slate-400">
              Taux effectif global
            </p>
            <p className="text-sm font-bold tabular-nums mt-1">
              {formatPercent(kpis.tauxEffectifGlobal)}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              CA : {formatEuros(kpis.chiffreAffairesTotal)}
            </p>
          </div>
        </div>
      </div>

      {/* Paramètres d'entrée compacts du scénario */}
      <div
        className={`pt-4 border-t space-y-3 ${
          isDark ? 'border-slate-800' : 'border-slate-100'
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <Sliders size={12} />
          <span>Scénario</span>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Chiffre d&apos;affaires par défaut (€/an)
          </label>
          <input
            type="number"
            min={0}
            step={5000}
            value={scenarioParams.globalRevenue ?? 100000}
            onChange={(e) =>
              updateScenarioParams({
                globalRevenue: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className={`w-full px-3 py-2 rounded-xl text-xs font-semibold tabular-nums border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Fiscalité dividendes perso
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {(['PFU', 'BAREME'] as const).map((opt) => {
              const active = scenarioParams.defaultTaxOption === opt
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => updateScenarioParams({ defaultTaxOption: opt })}
                  className={`py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : isDark
                        ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt === 'PFU' ? 'PFU (31,4 %)' : 'Barème IR'}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Indication discrète Progressive Disclosure */}
      <div
        className={`rounded-2xl p-3 text-[11px] flex items-start gap-2 ${
          isDark ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-50 text-slate-500'
        }`}
      >
        <Sparkles size={13} className="text-indigo-500 shrink-0 mt-0.5" />
        <span>
          {isSim
            ? 'Cliquez sur une flèche ou un acteur du graphe pour inspecter le détail des règles et prélèvements.'
            : 'Reliez deux acteurs pour créer un flux monétaire typé ou un lien de détention capitalistique.'}
        </span>
      </div>
    </aside>
  )
}
