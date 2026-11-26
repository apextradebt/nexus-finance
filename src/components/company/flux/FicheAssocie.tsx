import React, { useMemo } from 'react'
import { Check, Info, Sparkles, User, X } from 'lucide-react'
import { useCompany } from '../../../context/CompanyContext'
import { simuler, situationDe } from '../../../fiscal/moteur'
import { AVANTAGES, valeursAvantage, type Avantage } from '../../../fiscal/avantages'
import { tauxMarginal } from '../../../fiscal/baremes'
import type { FlowModel, SituationPersonnelle } from '../../../fiscal/types'
import { ChampNombre } from './ui'
import { euros, pourcent } from './format'

/** Fiche d'un associé : situation personnelle et avantages possibles, avec leur impact chiffré. */
export const FicheAssocie: React.FC<{ theme?: 'light' | 'dark' }> = ({ theme = 'light' }) => {
  const isDark = theme === 'dark'
  const { ficheAssocieId, setFicheAssocieId, flowModel, updateFlowModel, acteursFlux, simulationFlux } = useCompany()
  const personne = acteursFlux.find((a) => a.id === ficheAssocieId && a.role === 'personne')

  const situation = personne ? situationDe(flowModel, personne.id) : null
  const resultat = personne ? simulationFlux.personnes[personne.id] : undefined
  const employeurs = acteursFlux.filter((a) => a.role === 'societe' || a.role === 'holding')

  const modeleAvec = (s: SituationPersonnelle): FlowModel => ({
    ...flowModel,
    personnes: { ...flowModel.personnes, [personne!.id]: s },
  })

  // Impact de chaque avantage : simulation avec et sans, à leviers égaux
  const impacts = useMemo(() => {
    if (!personne || !situation) return {}
    const sans = (id: string): SituationPersonnelle => ({
      ...situation,
      avantages: { ...situation.avantages, [id]: { ...situation.avantages[id], actif: false } },
    })
    const avec = (a: Avantage): SituationPersonnelle => {
      const av = { ...situation.avantages, [a.id]: { ...situation.avantages[a.id], actif: true } }
      for (const inc of a.incompatibleAvec ?? []) if (av[inc]) av[inc] = { ...av[inc], actif: false }
      return { ...situation, avantages: av }
    }
    return Object.fromEntries(
      AVANTAGES.map((a) => {
        const r0 = simuler(acteursFlux, modeleAvec(sans(a.id)))
        const r1 = simuler(acteursFlux, modeleAvec(avec(a)))
        const impact = a.calcul(valeursAvantage(a, situation.avantages[a.id]?.valeurs))
        return [
          a.id,
          {
            coutEntreprise: impact.coutEntreprise,
            netPersonne: r1.personnes[personne.id].netDisponible - r0.personnes[personne.id].netDisponible,
            netGroupe: r1.totaux.netGroupe - r0.totaux.netGroupe,
            prelevements: r1.totaux.totalPrelevements - r0.totaux.totalPrelevements,
          },
        ]
      })
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personne?.id, situation, flowModel, acteursFlux])

  if (!personne || !situation) return null

  const majSituation = (patch: Partial<SituationPersonnelle>, immediate = false) =>
    updateFlowModel(modeleAvec({ ...situation, ...patch }), immediate)

  const basculer = (a: Avantage) => {
    const actif = !situation.avantages[a.id]?.actif
    const av = { ...situation.avantages, [a.id]: { ...situation.avantages[a.id], actif } }
    if (actif) for (const inc of a.incompatibleAvec ?? []) if (av[inc]) av[inc] = { ...av[inc], actif: false }
    majSituation({ avantages: av }, true)
  }
  const majValeur = (a: Avantage, cle: string, v: number) =>
    majSituation({
      avantages: {
        ...situation.avantages,
        [a.id]: { ...situation.avantages[a.id], actif: situation.avantages[a.id]?.actif ?? false, valeurs: { ...situation.avantages[a.id]?.valeurs, [cle]: v } },
      },
    })

  const tmi = tauxMarginal(situation.autresRevenus, situation.partsFiscales)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      onClick={() => setFicheAssocieId(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-3xl max-h-[92vh] overflow-y-auto custom-scrollbar rounded-3xl p-6 shadow-2xl border ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'}`}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300">
              <User size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold">{personne.nom}</h3>
              <p className="text-[11px] text-slate-400">Situation personnelle et avantages possibles</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFicheAssocieId(null)}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Résumé */}
        {resultat && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
            {[
              ['Net disponible', euros(resultat.netDisponible), 'text-emerald-600 dark:text-emerald-400'],
              ['Salaire net', euros(resultat.salaireNet), ''],
              ['Dividendes', euros(resultat.dividendesNets), ''],
              ['Avantages', euros(resultat.avantagesValeur), 'text-pink-600 dark:text-pink-400'],
              ['IR', euros(resultat.ir), 'text-rose-500'],
              ['Prélèv. sociaux', euros(resultat.prelevementsSociaux), 'text-rose-500'],
              ['Cotisations', euros(resultat.cotisations), 'text-rose-500'],
              ['Revenus fonciers', euros(resultat.revenusFonciersNets), ''],
            ].map(([l, v, c]) => (
              <div key={l} className="rounded-xl border border-slate-100 dark:border-slate-800 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{l}</p>
                <p className={`text-sm font-extrabold font-mono ${c}`}>{v}</p>
              </div>
            ))}
          </div>
        )}

        {/* Situation personnelle */}
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Situation personnelle
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3">
          <ChampNombre
            label="Parts fiscales du foyer"
            valeur={situation.partsFiscales}
            onChange={(v) => majSituation({ partsFiscales: Math.max(1, v) })}
            suffixe="parts"
            min={1}
            pas={0.5}
            aide="1 seul, 2 en couple, +0,5 par enfant"
          />
          <ChampNombre
            label="Autres revenus imposables du foyer"
            valeur={situation.autresRevenus}
            onChange={(v) => majSituation({ autresRevenus: v })}
            aide={`Hors groupe (conjoint…). Tranche actuelle : ${pourcent(tmi, 0)}`}
          />
          <ChampNombre
            label="Besoin net par an"
            valeur={situation.besoinNetAnnuel}
            onChange={(v) => majSituation({ besoinNetAnnuel: v })}
            aide={`Soit ${euros(situation.besoinNetAnnuel / 12)} par mois. 0 = tout laisser dans les sociétés`}
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mb-3">
          <ChampNombre
            label="Salaire de base (net par mois)"
            valeur={situation.salaireBaseNetMensuel ?? 0}
            onChange={(v) => majSituation({ salaireBaseNetMensuel: v })}
            suffixe="€/mois"
            aide={
              situation.dirigeantDe
                ? `Garanti chaque mois ; l'optimiseur peut verser plus. ≈ ${euros(((situation.salaireBaseNetMensuel ?? 0) * 12) / 0.78)} brut/an`
                : 'Choisis ci-contre la société qui le verse.'
            }
          />
          <label className="block">
            <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Peut être rémunéré par (dirigeant de)
            </span>
            <select
              value={situation.dirigeantDe ?? ''}
              onChange={(e) => majSituation({ dirigeantDe: e.target.value || undefined }, true)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
            >
              <option value="" className="text-slate-800">
                Aucune société (pas de salaire ni d'avantages)
              </option>
              {employeurs.map((e) => (
                <option key={e.id} value={e.id} className="text-slate-800">
                  {e.nom}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mb-6">
          <label className="flex items-start gap-2 text-[11px] cursor-pointer">
            <input
              type="checkbox"
              className="accent-indigo-600 mt-0.5"
              checked={situation.optionBareme}
              onChange={(e) => majSituation({ optionBareme: e.target.checked }, true)}
            />
            <span>
              Dividendes au barème de l'IR (abattement de 40 %) au lieu du PFU 31,4 %.
              <span className="block text-slate-400">Intéressant si la tranche du foyer est à 0 % ou 11 %.</span>
            </span>
          </label>
        </div>

        {/* Avantages */}
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Avantages possibles
          </h4>
          <span className="text-[10px] text-slate-400">Impact calculé à leviers égaux, sur une année</span>
        </div>
        {!situation.dirigeantDe && (
          <p className="flex items-center gap-2 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-xl p-3 mb-3">
            <Info size={14} className="shrink-0" />
            Choisis la société qui peut rémunérer {personne.nom} : les avantages sont accordés par cette société.
          </p>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          {AVANTAGES.map((a) => {
            const actif = Boolean(situation.avantages[a.id]?.actif)
            const imp = impacts[a.id]
            const valeurs = valeursAvantage(a, situation.avantages[a.id]?.valeurs)
            return (
              <div
                key={a.id}
                className={`rounded-2xl border p-3 transition-colors ${actif ? 'border-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/30' : 'border-slate-200 dark:border-slate-700'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold">{a.nom}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{a.resume}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => basculer(a)}
                    disabled={!situation.dirigeantDe}
                    className={`shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer disabled:opacity-40 ${actif ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 dark:border-slate-600 text-slate-500'}`}
                  >
                    {actif && <Check size={11} />}
                    {actif ? 'Activé' : 'Activer'}
                  </button>
                </div>

                {imp && situation.dirigeantDe && (
                  <div className="grid grid-cols-3 gap-1 mt-2 text-[10px]">
                    <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1">
                      Coût société
                      <b className="block font-mono">{euros(imp.coutEntreprise)}</b>
                    </span>
                    <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1">
                      Ton net
                      <b className={`block font-mono ${imp.netPersonne >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                        {imp.netPersonne >= 0 ? '+' : ''}
                        {euros(imp.netPersonne)}
                      </b>
                    </span>
                    <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1">
                      Impôts groupe
                      <b className={`block font-mono ${imp.prelevements <= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                        {imp.prelevements > 0 ? '+' : ''}
                        {euros(imp.prelevements)}
                      </b>
                    </span>
                  </div>
                )}

                {actif && (
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    {a.champs.map((c) => (
                      <ChampNombre
                        key={c.cle}
                        label={c.label}
                        valeur={valeurs[c.cle]}
                        suffixe={c.unite}
                        onChange={(v) => majValeur(a, c.cle, v)}
                      />
                    ))}
                  </div>
                )}

                <ul className="mt-2 space-y-0.5 text-[10px] text-slate-400 list-disc pl-4">
                  {a.conditions.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>

        <p className="flex items-center gap-2 text-[11px] text-slate-500 mt-4">
          <Sparkles size={13} className="text-indigo-500 shrink-0" />
          Après avoir changé la situation ou les avantages, relance « Optimiser » pour recalculer la meilleure
          répartition.
        </p>
      </div>
    </div>
  )
}
