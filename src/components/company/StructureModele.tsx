import React from 'react'
import { Check, Scale, TrendingUp, AlertTriangle } from 'lucide-react'
import { MODELES_STRUCTURE, type ModeleStructure, type ParametresImpact } from '../../data/structureTemplates'

/*
 * Briques partagées par « Nouvelle entreprise » (fiche Company) et « Nouvel acteur » (graphe) :
 * choix d'un modèle de structure, règles pré-remplies et impact financier chiffré.
 */

const TRANCHES = [0, 0.11, 0.3, 0.41, 0.45]

const eur = (v: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
    .format(Math.round(v) || 0)
    .replace(/ /g, ' ')

const carteDe = (isDark: boolean) => (isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200')
const etiquette = 'block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1'

export const ModeleGrid: React.FC<{
  modeleId: string
  onChoisir: (m: ModeleStructure | null) => void
  isDark: boolean
  compact?: boolean
}> = ({ modeleId, onChoisir, isDark, compact = false }) => (
  <div>
    <label className={etiquette}>Modèle de structure</label>
    <div className={`grid gap-2 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'}`}>
      {MODELES_STRUCTURE.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onChoisir(m)}
          title={m.accroche}
          className={`text-left rounded-2xl border transition-all cursor-pointer ${compact ? 'p-2.5' : 'p-3'} ${
            modeleId === m.id
              ? `border-indigo-500 ring-2 ring-indigo-500/30 ${isDark ? 'bg-indigo-950/50' : 'bg-indigo-50'}`
              : `${carteDe(isDark)} hover:border-slate-400`
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{m.label}</span>
            {modeleId === m.id && <Check size={14} className="text-indigo-500 shrink-0" />}
          </div>
          {!compact && <p className="text-[11px] text-slate-400 mt-1 leading-snug">{m.accroche}</p>}
        </button>
      ))}
    </div>
    <button
      type="button"
      onClick={() => onChoisir(null)}
      className={`mt-2 text-[11px] font-semibold cursor-pointer ${modeleId ? 'text-slate-400 hover:text-indigo-500' : 'text-indigo-500'}`}
    >
      {modeleId ? 'Sans modèle (saisie libre)' : '✓ Saisie libre, sans règles pré-remplies'}
    </button>
  </div>
)

export const ReglesModele: React.FC<{
  modele: ModeleStructure
  exclues: Set<string>
  onBasculer: (titre: string) => void
  isDark: boolean
}> = ({ modele, exclues, onBasculer, isDark }) => (
  <div>
    <label className={`${etiquette} flex items-center gap-1.5`}>
      <Scale size={13} />
      Règles ajoutées à la fiche ({modele.regles.length - exclues.size}/{modele.regles.length})
    </label>
    <div className="space-y-1.5">
      {modele.regles.map((r) => {
        const coche = !exclues.has(r.title)
        return (
          <button
            key={r.title}
            type="button"
            onClick={() => onBasculer(r.title)}
            title={r.description}
            className={`w-full flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${carteDe(isDark)} ${coche ? '' : 'opacity-50'}`}
          >
            <span
              className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                coche ? 'bg-indigo-600 border-indigo-600 text-white' : isDark ? 'border-slate-600' : 'border-slate-300'
              }`}
            >
              {coche && <Check size={11} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-xs font-semibold">{r.title}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold border bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE]">
                  {r.value}
                </span>
              </span>
              <span className="block text-[11px] text-slate-400 mt-0.5 leading-snug">{r.description}</span>
            </span>
          </button>
        )
      })}
    </div>
  </div>
)

export const ImpactModele: React.FC<{
  modele: ModeleStructure
  parametres: ParametresImpact
  montant: string
  onMontant: (v: string) => void
  onTmi: (v: number) => void
  isDark: boolean
}> = ({ modele, parametres, montant, onMontant, onTmi, isDark }) => {
  const impact = modele.impact(parametres)
  const champ = `px-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
  }`
  return (
    <div className={`rounded-2xl border p-4 ${carteDe(isDark)}`}>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <h3 className="text-xs font-bold flex items-center gap-1.5">
          <TrendingUp size={14} className="text-indigo-500" />
          Impact financier
        </h3>
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">{modele.libelleMontant}</label>
            <input type="number" value={montant} onChange={(e) => onMontant(e.target.value)} className={`${champ} w-40 font-mono`} />
          </div>
          {modele.avecTmi && (
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">Tranche marginale</label>
              <select value={parametres.tmi} onChange={(e) => onTmi(Number(e.target.value))} className={`${champ} w-24 cursor-pointer`}>
                {TRANCHES.map((t) => (
                  <option key={t} value={t}>
                    {Math.round(t * 100)} %
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <div className={`divide-y ${isDark ? 'divide-slate-700/70' : 'divide-slate-200/70'}`}>
        {impact.lignes.map((l) => (
          <div key={l.label} className="flex items-center justify-between gap-3 py-1.5 text-xs">
            <span className={l.ton === 'net' || l.ton === 'gain' ? 'font-semibold' : isDark ? 'text-slate-400' : 'text-slate-500'}>{l.label}</span>
            <span
              className={`font-mono shrink-0 ${
                l.ton === 'impot'
                  ? 'text-red-500'
                  : l.ton === 'net'
                    ? 'font-extrabold'
                    : l.ton === 'gain'
                      ? l.montant >= 0
                        ? 'font-bold text-emerald-500'
                        : 'font-bold text-red-500'
                      : ''
              }`}
            >
              {l.ton === 'gain' && l.montant > 0 ? '+' : ''}
              {eur(l.montant)}
            </span>
          </div>
        ))}
      </div>

      <p className={`text-[11px] font-semibold mt-2 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>{impact.resume}</p>
      {impact.vigilance && (
        <p className="text-[11px] text-slate-400 mt-1 flex items-start gap-1.5">
          <AlertTriangle size={12} className="text-amber-500 mt-0.5 shrink-0" />
          {impact.vigilance}
        </p>
      )}
      <p className="text-[10px] text-slate-400 mt-2">Barèmes 2026, chiffres indicatifs à valider avec l'expert-comptable.</p>
    </div>
  )
}
