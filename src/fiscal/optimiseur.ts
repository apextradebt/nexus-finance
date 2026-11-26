import { leviersNeutres, objectifDe, salaireBaseBrut, simuler, situationDe } from './moteur'
import type { ActeurFlux, FlowModel, Leviers, ResultatSimulation } from './types'

/*
 * Optimiseur, selon l'objectif choisi :
 *  - « distribuer » : les associés ne touchent que leur salaire, la société de base garde sa
 *    réserve et tout le reste remonte dans les holdings. L'optimiseur choisit le salaire (au moins
 *    le salaire de base) et la part qui remonte par management fees plutôt que par dividendes,
 *    pour payer le moins d'impôts ;
 *  - « garder » : il couvre le besoin net de chaque associé et garde le reste dans les sociétés
 *    en payant le moins possible.
 * Dans les deux cas : salaire de base de chaque associé respecté, besoin net couvert en priorité.
 * Recherche par coordonnées avec pas décroissants, depuis plusieurs points de départ.
 */

interface Variable {
  lire: (l: Leviers) => number
  ecrire: (l: Leviers, v: number) => Leviers
  min: number
  max: number
  pas: number[]
  nom?: string
}

/** Un euro manquant (besoin d'un associé, réserve du groupe) coûte plus cher que n'importe quel impôt. */
const PENALITE = 10

export const score = (r: ResultatSimulation) => {
  const manque = Object.values(r.personnes).reduce((t, p) => t + p.manque, 0)
  // Objectif « distribuer » : la société de base garde sa réserve, ni plus ni moins
  return r.totaux.totalPrelevements + PENALITE * (manque + r.totaux.reserveManquante + r.totaux.reserveExcedent)
}

const variables = (acteurs: ActeurFlux[], model: FlowModel): Variable[] => {
  const vars: Variable[] = []
  const plafondMontant = Math.max(10_000, model.chiffreAffaires)
  const pasMontant = [20_000, 5_000, 1_000, 250]
  const distribuer = objectifDe(model) === 'distribuer'

  // Management fees : un seul montant total, réparti entre les holdings selon leurs parts dans la
  // société de base, pour rester équitable entre associés (à parts égales si aucune part n'est saisie)
  const baseId = model.baseNodeId
  const holdings = acteurs.filter(
    (a) => a.role === 'holding' && a.id !== baseId && model.societes[a.id]?.facturePrestations !== false
  )
  if (holdings.length) {
    // Poids d'une holding : ses parts dans la société de base, ou celles de ses propres associés
    const partsBase = (baseId && model.parts[baseId]) || {}
    const poids = holdings.map(
      (h) =>
        (partsBase[h.id] ?? 0) +
        Object.entries(model.parts[h.id] ?? {}).reduce((t, [assoc, pct]) => t + ((partsBase[assoc] ?? 0) * pct) / 100, 0)
    )
    const totalPoids = poids.reduce((t, x) => t + x, 0)
    const cles = holdings.map((h, i) => ({ h, cle: totalPoids > 0 ? poids[i] / totalPoids : 1 / holdings.length }))
    const plafondTotal = Math.min(
      plafondMontant,
      ...cles.filter((c) => c.cle > 0).map((c) => (model.societes[c.h.id]?.plafondPrestations || Infinity) / c.cle)
    )
    vars.push({
      lire: (l) => holdings.reduce((t, h) => t + (l.prestations[h.id] ?? 0), 0),
      ecrire: (l, v) => ({
        ...l,
        prestations: { ...l.prestations, ...Object.fromEntries(cles.map((c) => [c.h.id, v * c.cle])) },
      }),
      min: 0,
      max: plafondTotal,
      pas: pasMontant,
      nom: 'fees',
    })
  }
  // Salaires ensuite : au moins le salaire de base, plus seulement si le besoin net l'exige
  for (const p of acteurs.filter((a) => a.role === 'personne')) {
    const s = situationDe(model, p.id)
    if (!s.dirigeantDe) continue
    const base = salaireBaseBrut(s)
    vars.push({
      lire: (l) => Math.max(base, l.salaires[p.id] ?? 0),
      ecrire: (l, v) => ({ ...l, salaires: { ...l.salaires, [p.id]: v } }),
      min: base,
      max: Math.max(base, Math.min(plafondMontant, 300_000)),
      pas: pasMontant,
    })
  }
  const entreprises = acteurs.filter(
    (a) =>
      (a.role === 'societe' || a.role === 'holding' || a.role === 'sci') &&
      !(a.role === 'sci' && (model.societes[a.id]?.regimeSci ?? 'IR') === 'IR')
  )
  // Objectif « distribuer » : les dividendes sont fixés par la règle (tout remonte aux holdings)
  if (!distribuer) {
    for (const e of entreprises)
      vars.push({
        lire: (l) => l.distribution[e.id] ?? 0,
        ecrire: (l, v) => ({ ...l, distribution: { ...l.distribution, [e.id]: v } }),
        min: 0,
        max: 1,
        pas: [0.25, 0.05, 0.01, 0.002],
      })
  }
  return vars
}

const descente = (acteurs: ActeurFlux[], model: FlowModel, depart: Leviers, vars: Variable[]) => {
  const evaluer = (l: Leviers) => score(simuler(acteurs, { ...model, leviers: l }))
  let leviers = depart
  let meilleur = evaluer(leviers)
  let evaluations = 0
  for (let niveau = 0; niveau < 4; niveau++) {
    let ameliore = true
    while (ameliore && evaluations < 8000) {
      ameliore = false
      const essayer = (candidat: Leviers) => {
        const s = evaluer(candidat)
        evaluations++
        if (s < meilleur - 0.5) {
          meilleur = s
          leviers = candidat
          ameliore = true
        }
      }
      for (const v of vars) {
        for (const sens of [1, -1]) {
          const actuel = v.lire(leviers)
          const candidat = Math.min(v.max, Math.max(v.min, actuel + sens * v.pas[niveau]))
          if (candidat !== actuel) essayer(v.ecrire(leviers, candidat))
        }
      }
    }
  }
  return { leviers, score: meilleur }
}

export function optimiser(acteurs: ActeurFlux[], model: FlowModel): Leviers {
  const vars = variables(acteurs, model)
  const vide: Leviers = { salaires: {}, prestations: {}, distribution: {}, reserves: {} }
  const departs: Leviers[] = [vide, model.leviers, leviersNeutres(acteurs)]
  // Point de départ avec les management fees au maximum (tout remonte aux holdings)
  const fees = vars.find((v) => v.nom === 'fees')
  if (fees && fees.max > 1) departs.push(fees.ecrire(vide, fees.max))
  if (objectifDe(model) === 'garder') {
    let tout1 = vide
    for (const v of vars) tout1 = v.ecrire(tout1, v.max <= 1 ? 1 : 0)
    departs.push(tout1)
  }
  let meilleur = { leviers: model.leviers, score: Infinity }
  for (const d of departs) {
    const r = descente(acteurs, model, d, vars)
    if (r.score < meilleur.score) meilleur = r
  }
  const arrondi = (o: Record<string, number> | undefined, pas: number) =>
    Object.fromEntries(
      Object.entries(o ?? {})
        .filter(([, v]) => v > 0)
        .map(([k, v]) => [k, Math.round(v / pas) * pas])
    )
  return {
    salaires: arrondi(meilleur.leviers.salaires, 100),
    prestations: arrondi(meilleur.leviers.prestations, 100),
    reserves: arrondi(meilleur.leviers.reserves, 100),
    distribution: Object.fromEntries(
      Object.entries(meilleur.leviers.distribution).map(([k, v]) => [k, Math.round(v * 1000) / 1000])
    ),
  }
}
