import React, { useState } from 'react'
import { ChevronDown } from 'lucide-react'

/** Champ numérique qui n'écrit la valeur qu'à la sortie du champ (pas de sauvegarde à chaque touche). */
export const ChampNombre: React.FC<{
  label: string
  valeur: number
  onChange: (v: number) => void
  suffixe?: string
  min?: number
  max?: number
  pas?: number
  aide?: string
}> = ({ label, valeur, onChange, suffixe = '€', min = 0, max, pas = 1, aide }) => {
  const [texte, setTexte] = useState(String(valeur ?? 0))
  // Resynchronise le texte quand la valeur change ailleurs (optimiseur, rechargement)
  const [valeurVue, setValeurVue] = useState(valeur)
  if (valeur !== valeurVue) {
    setValeurVue(valeur)
    setTexte(String(valeur ?? 0))
  }
  const valider = () => {
    const n = Number(texte.replace(/\s/g, '').replace(',', '.'))
    if (!Number.isFinite(n)) return setTexte(String(valeur ?? 0))
    const borne = Math.max(min, max !== undefined ? Math.min(max, n) : n)
    if (borne !== valeur) onChange(borne)
    else setTexte(String(valeur))
  }
  return (
    <label className="block">
      <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">{label}</span>
      <div className="relative">
        <input
          type="number"
          inputMode="decimal"
          value={texte}
          step={pas}
          onChange={(e) => setTexte(e.target.value)}
          onBlur={valider}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          className="w-full pl-3 pr-12 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">{suffixe}</span>
      </div>
      {aide && <span className="block text-[10px] text-slate-400 mt-1">{aide}</span>}
    </label>
  )
}

export const Carte: React.FC<{
  titre: string
  icone?: React.ReactNode
  isDark: boolean
  repliable?: boolean
  ouvertParDefaut?: boolean
  droite?: React.ReactNode
  children: React.ReactNode
}> = ({ titre, icone, isDark, repliable = false, ouvertParDefaut = true, droite, children }) => {
  const [ouvert, setOuvert] = useState(ouvertParDefaut)
  return (
    <section
      className={`rounded-2xl border p-4 ${isDark ? 'bg-slate-900/80 border-slate-700/60' : 'bg-white border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)]'}`}
    >
      <header
        className={`flex items-center justify-between gap-2 ${repliable ? 'cursor-pointer select-none' : ''} ${ouvert ? 'mb-3' : ''}`}
        onClick={repliable ? () => setOuvert((o) => !o) : undefined}
      >
        <div className="flex items-center gap-2 min-w-0">
          {icone}
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">{titre}</h4>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {droite}
          {repliable && (
            <ChevronDown size={14} className={`text-slate-400 transition-transform ${ouvert ? 'rotate-180' : ''}`} />
          )}
        </div>
      </header>
      {ouvert && children}
    </section>
  )
}

export const Kpi: React.FC<{ label: string; valeur: string; detail?: string; ton?: 'neutre' | 'bon' | 'impot' }> = ({
  label,
  valeur,
  detail,
  ton = 'neutre',
}) => (
  <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3">
    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
    <p
      className={`text-base font-extrabold font-mono mt-0.5 ${ton === 'bon' ? 'text-emerald-600 dark:text-emerald-400' : ton === 'impot' ? 'text-rose-600 dark:text-rose-400' : ''}`}
    >
      {valeur}
    </p>
    {detail && <p className="text-[10px] text-slate-400 mt-0.5">{detail}</p>}
  </div>
)
