import React from 'react'
import { Scale, Plus, Trash2, Shield, Sparkles } from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'

interface EntityRulesWidgetProps {
  theme?: 'light' | 'dark'
}

export const EntityRulesWidget: React.FC<EntityRulesWidgetProps> = ({ theme = 'light' }) => {
  const { activeEntityRules, toggleRule, deleteRule, setIsNewRuleModalOpen } = useCompany()
  const isDark = theme === 'dark'

  const legalRules = activeEntityRules.filter((r) => r.category === 'legal')
  const customRules = activeEntityRules.filter((r) => r.category === 'custom')

  return (
    <div
      className={`rounded-3xl p-6 transition-all duration-300 backdrop-blur-md flex flex-col justify-between border ${
        isDark
          ? 'bg-slate-900/85 border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-white'
          : 'bg-white/95 border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)] text-slate-800'
      }`}
    >
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Scale size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold">Règles de l'Entreprise</h2>
              <p className="text-[11px] text-slate-400">Cadre Légal & Règles Personnalisées</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsNewRuleModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-black transition-colors cursor-pointer shadow-xs"
          >
            <Plus size={13} />
            <span>Ajouter une règle</span>
          </button>
        </div>

        {/* 1. Règles Légales */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Shield size={12} className="text-indigo-500" />
              Règles Légales & Fiscales ({legalRules.length})
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E0E7FF] text-[#3730A3] dark:bg-indigo-950/80 dark:text-indigo-300 font-semibold border border-[#C7D2FE] dark:border-indigo-800">
              Badge Lavande
            </span>
          </div>

          <div className="space-y-2">
            {legalRules.map((rule) => (
              <div
                key={rule.id}
                className={`p-3.5 rounded-2xl border transition-all ${
                  isDark
                    ? 'bg-slate-800/50 border-slate-700/60 hover:border-slate-600'
                    : 'bg-indigo-50/20 border-indigo-100 hover:border-indigo-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E0E7FF] text-[#3730A3] dark:bg-indigo-950 dark:text-indigo-300 border border-[#C7D2FE] dark:border-indigo-800">
                        {rule.type}
                      </span>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{rule.title}</h4>
                    </div>
                    {rule.description && (
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        {rule.description}
                      </p>
                    )}
                  </div>

                  <span className="px-2.5 py-1 rounded-xl text-xs font-mono font-bold bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-2xs border border-indigo-100 dark:border-slate-700">
                    {rule.value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Règles Personnalisées */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sparkles size={12} className="text-emerald-500" />
              Règles Personnalisées du Groupe ({customRules.length})
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#D1FAE5] text-[#065F46] dark:bg-emerald-950/80 dark:text-emerald-300 font-semibold border border-[#A7F3D0] dark:border-emerald-800">
              Badge Menthe / Ambre
            </span>
          </div>

          <div className="space-y-2">
            {customRules.map((rule) => (
              <div
                key={rule.id}
                className={`p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                  isDark
                    ? 'bg-slate-800/40 border-slate-700/60'
                    : 'bg-emerald-50/15 border-emerald-100'
                }`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#D1FAE5] text-[#065F46] dark:bg-emerald-950 dark:text-emerald-300 border border-[#A7F3D0] dark:border-emerald-800">
                      {rule.value}
                    </span>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{rule.title}</h4>
                  </div>
                  {rule.description && (
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      {rule.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Active toggle */}
                  <button
                    type="button"
                    onClick={() => toggleRule(rule.id)}
                    className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${
                      rule.active ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                        rule.active ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => deleteRule(rule.id)}
                    className="p-1 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                    title="Supprimer la règle"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
