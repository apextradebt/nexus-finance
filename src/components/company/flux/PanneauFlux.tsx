import React, { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  Eye,
  Landmark,
  Loader2,
  PieChart,
  Plus,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  User,
  Waves,
} from 'lucide-react'
import { useCompany } from '../../../context/CompanyContext'
import { leviersNeutres, objectifDe, simuler, societeDeBase, situationDe } from '../../../fiscal/moteur'
import { optimiser } from '../../../fiscal/optimiseur'
import { ANNEE_BAREMES } from '../../../fiscal/baremes'
import type { ActeurFlux, FlowModel, Leviers, ParametresSociete } from '../../../fiscal/types'
import { Carte, ChampNombre, Kpi } from './ui'
import { euros, pourcent } from './format'

const ROLE_LABEL: Record<string, string> = {
  personne: 'Associé',
  holding: 'Holding',
  societe: 'Société',
  sci: 'SCI',
}

export const PanneauFlux: React.FC<{ theme?: 'light' | 'dark' }> = ({ theme = 'light' }) => {
  const isDark = theme === 'dark'
  const {
    flowModel,
    updateFlowModel,
    acteursFlux,
    simulationFlux,
    simulationNeutre,
    vueFlux,
    setVueFlux,
    setFicheAssocieId,
  } = useCompany()
  const [optimisation, setOptimisation] = useState(false)

  const base = societeDeBase(acteursFlux, flowModel)
  const personnes = acteursFlux.filter((a) => a.role === 'personne')
  const entreprises = acteursFlux.filter((a) => a.role !== 'personne')
  const holdings = acteursFlux.filter((a) => a.role === 'holding' && a.id !== base?.id)
  const t = simulationFlux.totaux
  const n = simulationNeutre.totaux
  const economie = n.totalPrelevements - t.totalPrelevements
  const objectif = objectifDe(flowModel)
  const distribuer = objectif === 'distribuer'
  const sciAIr = (id: string) => (flowModel.societes[id]?.regimeSci ?? 'IR') === 'IR'

  const maj = (patch: Partial<FlowModel>, immediate = false) => updateFlowModel({ ...flowModel, ...patch }, immediate)
  const majSociete = (id: string, patch: Partial<ParametresSociete>) =>
    maj({ societes: { ...flowModel.societes, [id]: { ...flowModel.societes[id], ...patch } } })
  const majParts = (societe: string, detenteur: string, pct: number | null) => {
    const actuelles = { ...(flowModel.parts[societe] ?? {}) }
    if (pct === null) delete actuelles[detenteur]
    else actuelles[detenteur] = pct
    maj({ parts: { ...flowModel.parts, [societe]: actuelles } })
  }

  // Chaque remplacement des leviers (optimiser, réinitialiser) garde les réglages d'avant
  const historique = flowModel.historiqueLeviers ?? []
  const precedent = historique[historique.length - 1]
  const remplacerLeviers = (leviers: Leviers, label: string) =>
    updateFlowModel(
      {
        ...flowModel,
        leviers,
        historiqueLeviers: [
          ...historique,
          { leviers: flowModel.leviers, label, date: new Date().toISOString() },
        ].slice(-10),
      },
      true
    )
  const revenirEnArriere = () => {
    if (!precedent) return
    updateFlowModel({ ...flowModel, leviers: precedent.leviers, historiqueLeviers: historique.slice(0, -1) }, true)
  }
  const impotsPrecedents = useMemo(
    () => (precedent ? simuler(acteursFlux, { ...flowModel, leviers: precedent.leviers }).totaux.totalPrelevements : 0),
    [acteursFlux, flowModel, precedent]
  )

  const lancerOptimisation = () => {
    setOptimisation(true)
    // Laisse le temps d'afficher le chargement avant le calcul
    setTimeout(() => {
      remplacerLeviers(optimiser(acteursFlux, flowModel), "avant l'optimisation")
      setOptimisation(false)
      setVueFlux('simulee')
    }, 30)
  }

  const repartition = useMemo(() => {
    const total = Math.max(1, t.netEntreprises + Math.max(0, t.netPersonnes) + t.totalPrelevements)
    return [
      { label: 'Gardé dans les sociétés', v: t.netEntreprises, couleur: 'bg-indigo-500' },
      { label: 'Net pour les associés', v: Math.max(0, t.netPersonnes), couleur: 'bg-emerald-500' },
      { label: 'Impôts et cotisations', v: t.totalPrelevements, couleur: 'bg-rose-500' },
    ].map((x) => ({ ...x, pct: x.v / total }))
  }, [t])

  const nomDe = (id: string) => acteursFlux.find((a) => a.id === id)?.nom ?? id

  return (
    <div className={`flex flex-col gap-3 ${isDark ? 'text-white' : 'text-slate-800'}`}>
      {/* En-tête + bascule de vue */}
      <div
        className={`rounded-3xl p-4 border ${isDark ? 'bg-slate-900/90 border-slate-700/60' : 'bg-white/95 border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)]'}`}
      >
        <div className="flex items-center gap-2.5 mb-3">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Waves size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold">Gestion des flux</h3>
            <p className="text-[11px] text-slate-400">Sur une année • barèmes {ANNEE_BAREMES}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
          {(
            [
              ['neutre', 'Vue neutre', Eye],
              ['simulee', 'Vue simulée', Waves],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setVueFlux(id)}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                vueFlux === id
                  ? 'bg-white dark:bg-slate-900 shadow text-indigo-600 dark:text-indigo-300'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-slate-400 mt-2">
          {vueFlux === 'neutre'
            ? 'Structure seule : sociétés, parts et liens que tu as dessinés.'
            : "L'argent qui circule sur une année : l'épaisseur des flèches suit les montants."}
        </p>
      </div>

      {/* Point de départ */}
      <Carte titre="Point de départ" icone={<Building2 size={14} className="text-indigo-500" />} isDark={isDark}>
        <label className="block mb-3">
          <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">Société de base</span>
          <select
            value={base?.id ?? ''}
            onChange={(e) => maj({ baseNodeId: e.target.value }, true)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {entreprises
              .filter((a) => a.role === 'societe' || a.role === 'holding')
              .map((a) => (
                <option key={a.id} value={a.id} className="text-slate-800">
                  {a.nom}
                </option>
              ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <ChampNombre
            label="Chiffre d'affaires brut (HT/an)"
            valeur={flowModel.chiffreAffaires}
            onChange={(v) => maj({ chiffreAffaires: v })}
          />
          <ChampNombre
            label="Charges externes (/an)"
            valeur={flowModel.chargesExternes}
            onChange={(v) => maj({ chargesExternes: v })}
            aide="Achats, sous-traitance, logiciels…"
          />
        </div>

        <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-4 mb-1">Objectif</span>
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
          {(
            [
              ['distribuer', 'Tout distribuer sauf une réserve'],
              ['garder', 'Garder le max dans les sociétés'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => maj({ objectif: id }, true)}
              className={`py-2 px-2 rounded-xl text-[11px] font-bold leading-tight cursor-pointer ${
                objectif === id
                  ? 'bg-white dark:bg-slate-900 shadow text-indigo-600 dark:text-indigo-300'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {distribuer ? (
          <div className="mt-3">
            <ChampNombre
              label="Argent à garder dans les sociétés (/an, après IS)"
              valeur={flowModel.reserveGroupe ?? 0}
              onChange={(v) => maj({ reserveGroupe: v })}
              aide="Tout le reste remonte jusqu'aux associés. L'optimiseur choisit dans quelle société garder cette réserve."
            />
          </div>
        ) : (
          <p className="text-[10px] text-slate-400 mt-2">
            Seul le besoin net de chaque associé est versé ; le reste reste dans les sociétés.
          </p>
        )}
      </Carte>

      {/* Résultat */}
      <Carte
        titre="Résultat"
        icone={<PieChart size={14} className="text-emerald-500" />}
        isDark={isDark}
        droite={
          economie > 1 ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              −{euros(economie)} d'impôts
            </span>
          ) : undefined
        }
      >
        <div className="grid grid-cols-2 gap-2 mb-3">
          <Kpi
            label="Impôts + cotisations"
            valeur={euros(t.totalPrelevements)}
            detail={`Sans optimisation : ${euros(n.totalPrelevements)}`}
            ton="impot"
          />
          <Kpi label="Taux global" valeur={pourcent(t.tauxGlobal)} detail={`Sans optimisation : ${pourcent(n.tauxGlobal)}`} />
          <Kpi
            label="Gardé dans les sociétés"
            valeur={euros(t.netEntreprises)}
            detail={distribuer ? `Réserve visée : ${euros(t.reserveVisee)}` : `Sans optimisation : ${euros(n.netEntreprises)}`}
            ton="bon"
          />
          <Kpi label="Net des associés" valeur={euros(t.netPersonnes)} detail="Avantages compris" ton="bon" />
        </div>

        <div className="flex h-3 rounded-full overflow-hidden mb-2">
          {repartition.map((r) => (
            <div key={r.label} className={r.couleur} style={{ width: `${r.pct * 100}%` }} title={`${r.label} : ${euros(r.v)}`} />
          ))}
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 mb-3">
          {repartition.map((r) => (
            <span key={r.label} className="flex items-center gap-1 text-[10px] text-slate-500">
              <span className={`w-2 h-2 rounded-full ${r.couleur}`} />
              {r.label} {pourcent(r.pct, 0)}
            </span>
          ))}
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 grid grid-cols-2 gap-x-3 gap-y-0.5 mb-3 font-mono">
          <span>IS</span>
          <span className="text-right">{euros(t.is)}</span>
          <span>IR</span>
          <span className="text-right">{euros(t.ir)}</span>
          <span>Prélèvements sociaux</span>
          <span className="text-right">{euros(t.prelevementsSociaux)}</span>
          <span>Cotisations (retraite, santé)</span>
          <span className="text-right">{euros(t.cotisations)}</span>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={lancerOptimisation}
            disabled={optimisation || !base}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-bold shadow-lg shadow-indigo-500/25 cursor-pointer"
          >
            {optimisation ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            Optimiser : le moins d'impôts
          </button>
          <button
            type="button"
            title="Revenir à « sans optimisation » : ni salaire, ni prestations, tout est distribué"
            onClick={() => remplacerLeviers(leviersNeutres(acteursFlux), 'avant la réinitialisation')}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            <RotateCcw size={14} />
          </button>
        </div>
        {precedent && (
          <button
            type="button"
            onClick={revenirEnArriere}
            className="w-full mt-2 flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-xs hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 cursor-pointer"
          >
            <span className="flex items-center gap-2 font-bold">
              <Undo2 size={14} className="text-indigo-500" />
              Revenir en arrière
            </span>
            <span className="text-[10px] text-slate-400 text-right">
              Réglages {precedent.label} (
              {new Date(precedent.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}) •
              impôts {euros(impotsPrecedents)}
              {historique.length > 1 && ` • ${historique.length} retours possibles`}
            </span>
          </button>
        )}
        <p className="text-[10px] text-slate-400 mt-2">
          {distribuer
            ? "L'optimiseur respecte les salaires de base, garde la réserve là où elle coûte le moins, puis verse le reste aux associés par le chemin le moins imposé (salaire, management fees, dividendes)."
            : "L'optimiseur respecte les salaires de base et le besoin net de chaque associé, puis garde le reste dans les sociétés en payant le moins possible."}
        </p>
      </Carte>

      {/* Associés */}
      <Carte titre="Associés" icone={<User size={14} className="text-purple-500" />} isDark={isDark}>
        {personnes.length === 0 && (
          <p className="text-xs text-slate-400">Ajoute des personnes (Tom, Rémy…) dans l'arborescence.</p>
        )}
        <div className="space-y-2">
          {personnes.map((p) => {
            const r = simulationFlux.personnes[p.id]
            const s = situationDe(flowModel, p.id)
            const nbAvantages = Object.values(s.avantages).filter((a) => a.actif).length
            const couvert = !r || r.besoinNetAnnuel <= 0 ? 1 : Math.min(1, r.netDisponible / r.besoinNetAnnuel)
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setFicheAssocieId(p.id)}
                className="w-full text-left p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold truncate">{p.nom}</span>
                  <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {euros(r?.netDisponible ?? 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 mt-0.5">
                  <span>
                    {(s.salaireBaseNetMensuel ?? 0) > 0
                      ? `Salaire de base ${euros(s.salaireBaseNetMensuel ?? 0)} net/mois`
                      : 'Pas de salaire de base'}
                    {s.besoinNetAnnuel > 0 && ` • besoin ${euros(s.besoinNetAnnuel)}/an`}
                    {nbAvantages > 0 && ` • ${nbAvantages} avantage${nbAvantages > 1 ? 's' : ''}`}
                  </span>
                  <span className="text-purple-500 font-semibold">Situation & avantages →</span>
                </div>
                {s.besoinNetAnnuel > 0 && (
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
                    <div
                      className={`h-full ${couvert >= 0.999 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                      style={{ width: `${couvert * 100}%` }}
                    />
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </Carte>

      {/* Parts */}
      <Carte
        titre="Parts des sociétés"
        icone={<PieChart size={14} className="text-amber-500" />}
        isDark={isDark}
        repliable
        ouvertParDefaut={Object.keys(flowModel.parts).length === 0}
      >
        <p className="text-[10px] text-slate-400 mb-3">
          Qui détient quoi. Les dividendes sont répartis selon ces pourcentages (régime mère-fille dès 5 %).
        </p>
        <div className="space-y-3">
          {entreprises.map((e) => (
            <EditeurParts
              key={e.id}
              societe={e}
              parts={flowModel.parts[e.id] ?? {}}
              candidats={acteursFlux.filter((a) => a.id !== e.id && a.role !== 'sci')}
              nomDe={nomDe}
              onChange={(h, pct) => majParts(e.id, h, pct)}
            />
          ))}
        </div>
      </Carte>

      {/* Leviers */}
      <Carte
        titre="Leviers (réglés par l'optimiseur)"
        icone={<SlidersHorizontal size={14} className="text-indigo-500" />}
        isDark={isDark}
        repliable
        ouvertParDefaut={false}
      >
        <div className="space-y-3">
          {personnes
            .filter((p) => situationDe(flowModel, p.id).dirigeantDe)
            .map((p) => (
              <ChampNombre
                key={p.id}
                label={`Salaire brut de ${p.nom} (versé par ${nomDe(situationDe(flowModel, p.id).dirigeantDe!)})`}
                valeur={flowModel.leviers.salaires[p.id] ?? 0}
                onChange={(v) => maj({ leviers: { ...flowModel.leviers, salaires: { ...flowModel.leviers.salaires, [p.id]: v } } })}
                aide="Brut annuel. Coût pour la société ≈ +42 % ; net ≈ 78 % du brut."
              />
            ))}
          {holdings
            .filter((h) => flowModel.societes[h.id]?.facturePrestations !== false)
            .map((h) => (
              <ChampNombre
                key={h.id}
                label={`Management fees ${h.nom} → ${base?.nom ?? 'société de base'}`}
                valeur={flowModel.leviers.prestations[h.id] ?? 0}
                onChange={(v) =>
                  maj({ leviers: { ...flowModel.leviers, prestations: { ...flowModel.leviers.prestations, [h.id]: v } } })
                }
                aide="HT par an, pour des prestations réelles (direction, stratégie…)."
              />
            ))}
          {distribuer &&
            entreprises
              .filter((e) => !(e.role === 'sci' && sciAIr(e.id)))
              .map((e) => (
                <ChampNombre
                  key={e.id}
                  label={`Gardé par ${e.nom} (après IS)`}
                  valeur={flowModel.leviers.reserves?.[e.id] ?? 0}
                  onChange={(v) =>
                    maj({ leviers: { ...flowModel.leviers, reserves: { ...flowModel.leviers.reserves, [e.id]: v } } })
                  }
                  aide="Le reste de son bénéfice est distribué à ses associés."
                />
              ))}
          {!distribuer && entreprises
            .filter((e) => !(e.role === 'sci' && sciAIr(e.id)))
            .map((e) => {
              const taux = flowModel.leviers.distribution[e.id] ?? 0
              return (
                <label key={e.id} className="block">
                  <span className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    <span>Dividendes distribués par {e.nom}</span>
                    <span className="font-mono">{pourcent(taux, 0)}</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(taux * 100)}
                    onChange={(ev) =>
                      maj({
                        leviers: {
                          ...flowModel.leviers,
                          distribution: { ...flowModel.leviers.distribution, [e.id]: Number(ev.target.value) / 100 },
                        },
                      })
                    }
                    className="w-full accent-indigo-600"
                  />
                </label>
              )
            })}
        </div>
      </Carte>

      {/* Paramètres des sociétés */}
      <Carte
        titre="Paramètres des sociétés"
        icone={<Settings2 size={14} className="text-slate-500" />}
        isDark={isDark}
        repliable
        ouvertParDefaut={false}
      >
        <div className="space-y-4">
          {entreprises
            .map((e) => {
              const p = flowModel.societes[e.id] ?? {}
              return (
                <div key={e.id} className="space-y-2">
                  <p className="text-xs font-bold">
                    {e.nom}{' '}
                    <span className="text-[10px] font-semibold text-slate-400">
                      {e.id === base?.id ? 'Société de base' : ROLE_LABEL[e.role]}
                    </span>
                  </p>
                  {distribuer && !(e.role === 'sci' && sciAIr(e.id)) && (
                    <ChampNombre
                      label="Minimum à garder chaque année (après IS)"
                      valeur={p.reserveMinimum ?? 0}
                      onChange={(v) => majSociete(e.id, { reserveMinimum: v })}
                      aide="Imposé à l'optimiseur, en plus de sa propre répartition de la réserve."
                    />
                  )}
                  {e.role === 'holding' && (
                    <>
                      <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          className="accent-indigo-600"
                          checked={p.facturePrestations !== false}
                          onChange={(ev) => majSociete(e.id, { facturePrestations: ev.target.checked })}
                        />
                        Facture des prestations réelles à {base?.nom ?? 'la société de base'}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <ChampNombre
                          label="Plafond de management fees"
                          valeur={p.plafondPrestations ?? 0}
                          onChange={(v) => majSociete(e.id, { plafondPrestations: v || undefined })}
                          aide="0 = sans plafond"
                        />
                        <ChampNombre
                          label="Charges propres"
                          valeur={p.chargesPropres ?? 0}
                          onChange={(v) => majSociete(e.id, { chargesPropres: v })}
                        />
                      </div>
                    </>
                  )}
                  {e.role === 'sci' && (
                    <>
                      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                        {(['IR', 'IS'] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => majSociete(e.id, { regimeSci: r })}
                            className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${(p.regimeSci ?? 'IR') === r ? 'bg-white dark:bg-slate-900 shadow text-indigo-600' : 'text-slate-500'}`}
                          >
                            SCI à l'{r}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <ChampNombre
                          label={`Loyer payé par ${base?.nom ?? 'la société de base'}`}
                          valeur={p.loyerAnnuel ?? 0}
                          onChange={(v) => majSociete(e.id, { loyerAnnuel: v })}
                          aide="Annuel, au prix du marché"
                        />
                        <ChampNombre
                          label="Charges (intérêts, taxe foncière…)"
                          valeur={p.chargesPropres ?? 0}
                          onChange={(v) => majSociete(e.id, { chargesPropres: v })}
                        />
                        {(p.regimeSci ?? 'IR') === 'IS' && (
                          <ChampNombre
                            label="Amortissement annuel"
                            valeur={p.amortissement ?? 0}
                            onChange={(v) => majSociete(e.id, { amortissement: v })}
                          />
                        )}
                      </div>
                    </>
                  )}
                  {e.role === 'societe' && e.id !== base?.id && (
                    <ChampNombre
                      label="Résultat avant IS estimé (/an)"
                      valeur={p.resultatAvantIs ?? 0}
                      onChange={(v) => majSociete(e.id, { resultatAvantIs: v })}
                      aide="Bénéfice propre de cette société, hors flux venant de la société de base."
                    />
                  )}
                </div>
              )
            })}
        </div>
      </Carte>

      {/* Détail par société */}
      <Carte
        titre="Détail par société"
        icone={<Landmark size={14} className="text-slate-500" />}
        isDark={isDark}
        repliable
        ouvertParDefaut={false}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] font-mono">
            <thead>
              <tr className="text-slate-400 text-left">
                <th className="font-semibold pb-1 font-sans">Société</th>
                <th className="font-semibold pb-1 text-right">Résultat</th>
                <th className="font-semibold pb-1 text-right">IS</th>
                <th className="font-semibold pb-1 text-right">Versé</th>
                <th className="font-semibold pb-1 text-right">Gardé</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(simulationFlux.societes).map((s) => (
                <tr key={s.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="py-1 pr-2 font-sans truncate max-w-[110px]">{s.nom}</td>
                  <td className="py-1 text-right">{euros(s.resultatAvantIs)}</td>
                  <td className="py-1 text-right text-rose-500">{euros(s.is)}</td>
                  <td className="py-1 text-right">{euros(s.dividendesVerses)}</td>
                  <td className="py-1 text-right text-emerald-600">{euros(s.tresorerieConservee)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Carte>

      {/* Alertes */}
      <Carte
        titre="Points de vigilance"
        icone={<AlertTriangle size={14} className="text-amber-500" />}
        isDark={isDark}
        repliable
        ouvertParDefaut={simulationFlux.alertes.length > 0}
      >
        <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 list-disc pl-4">
          {simulationFlux.alertes.map((a) => (
            <li key={a}>{a}</li>
          ))}
          <li>
            Estimations annuelles (IS, PFU 31,4 %, barème IR, cotisations du président ≈ 42 % + 22 % du brut) : à
            valider avec l'expert-comptable avant d'appliquer.
          </li>
          <li>Les cotisations comptent comme prélèvement, mais elles ouvrent des droits à la retraite.</li>
        </ul>
      </Carte>
    </div>
  )
}

const EditeurParts: React.FC<{
  societe: ActeurFlux
  parts: Record<string, number>
  candidats: ActeurFlux[]
  nomDe: (id: string) => string
  onChange: (detenteur: string, pct: number | null) => void
}> = ({ societe, parts, candidats, nomDe, onChange }) => {
  const total = Object.values(parts).reduce((t, v) => t + v, 0)
  const disponibles = candidats.filter((c) => !(c.id in parts))
  return (
    <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold truncate">{societe.nom}</span>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
            Math.abs(total - 100) < 0.01
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              : total === 0
                ? 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
          }`}
        >
          {total.toLocaleString('fr-FR')} %
        </span>
      </div>
      <div className="space-y-1.5">
        {Object.entries(parts).map(([h, pct]) => (
          <div key={h} className="flex items-center gap-2">
            <span className="flex-1 text-[11px] truncate">{nomDe(h)}</span>
            <input
              type="number"
              min={0}
              max={100}
              defaultValue={pct}
              key={`${h}-${pct}`}
              onBlur={(e) => {
                const v = Math.min(100, Math.max(0, Number(e.target.value) || 0))
                if (v !== pct) onChange(h, v)
              }}
              className="w-16 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-xs font-mono text-right"
            />
            <span className="text-[11px] text-slate-400">%</span>
            <button
              type="button"
              onClick={() => onChange(h, null)}
              className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
              title="Retirer"
            >
              <Trash2 size={12} />
            </button>
          </div>
        ))}
      </div>
      {disponibles.length > 0 && (
        <div className="flex items-center gap-1.5 mt-2">
          <Plus size={12} className="text-slate-400" />
          <select
            value=""
            onChange={(e) => e.target.value && onChange(e.target.value, Math.max(0, 100 - total))}
            className="flex-1 px-2 py-1 rounded-lg border border-dashed border-slate-200 dark:border-slate-700 bg-transparent text-[11px] text-slate-500"
          >
            <option value="">Ajouter un associé…</option>
            {disponibles.map((c) => (
              <option key={c.id} value={c.id} className="text-slate-800">
                {c.nom} ({ROLE_LABEL[c.role]})
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}
