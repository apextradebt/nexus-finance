import { leviersNeutres, objectifDe, salaireBaseBrut, simuler, situationDe } from './moteur'
import type { ActeurFlux, FlowModel, Leviers, ResultatSimulation } from './types'

/*
 * Optimiseur, selon l'objectif choisi :
 *  - « distribuer » : chaque société garde une réserve (au total, la réserve du groupe), tout le
 *    reste remonte jusqu'aux associés. L'optimiseur choisit dans quelle société garder la réserve
 *    et par quel chemin verser le reste (salaire, management fees, dividendes) pour que les
 *    associés touchent le plus de net possible, donc en payant le moins d'impôts ;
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
  reserve?: boolean
}

/** Un euro manquant (besoin d'un associé, réserve du groupe) coûte plus cher que n'importe quel impôt. */
const PENALITE = 10

export const score = (r: ResultatSimulation, model: FlowModel) => {
  const manque = Object.values(r.personnes).reduce((t, p) => t + p.manque, 0)
  if (objectifDe(model) === 'distribuer') {
    const reserveManquante = Math.max(0, r.totaux.reserveVisee - r.totaux.netEntreprises)
    return -r.totaux.netPersonnes + PENALITE * (manque + reserveManquante)
  }
  return r.totaux.totalPrelevements + PENALITE * manque
}

const variables = (acteurs: ActeurFlux[], model: FlowModel): Variable[] => {
  const vars: Variable[] = []
  const plafondMontant = Math.max(10_000, model.chiffreAffaires)
  const pasMontant = [20_000, 5_000, 1_000, 250]
  const distribuer = objectifDe(model) === 'distribuer'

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
  for (const h of acteurs.filter((a) => a.role === 'holding')) {
    const p = model.societes[h.id] ?? {}
    if (p.facturePrestations === false || h.id === model.baseNodeId) continue
    vars.push({
      lire: (l) => l.prestations[h.id] ?? 0,
      ecrire: (l, v) => ({ ...l, prestations: { ...l.prestations, [h.id]: v } }),
      min: 0,
      max: Math.min(plafondMontant, p.plafondPrestations || plafondMontant),
      pas: pasMontant,
    })
  }
  const entreprises = acteurs.filter(
    (a) =>
      (a.role === 'societe' || a.role === 'holding' || a.role === 'sci') &&
      !(a.role === 'sci' && (model.societes[a.id]?.regimeSci ?? 'IR') === 'IR')
  )
  if (distribuer) {
    const reserve = Math.max(0, model.reserveGroupe ?? 0)
    if (reserve > 0)
      for (const e of entreprises)
        vars.push({
          lire: (l) => l.reserves?.[e.id] ?? 0,
          ecrire: (l, v) => ({ ...l, reserves: { ...l.reserves, [e.id]: v } }),
          min: 0,
          max: reserve,
          pas: [20_000, 5_000, 1_000, 250],
          reserve: true,
        })
  } else {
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
  const evaluer = (l: Leviers) => score(simuler(acteurs, { ...model, leviers: l }), model)
  let leviers = depart
  let meilleur = evaluer(leviers)
  let evaluations = 0
  const reserves = vars.filter((v) => v.reserve)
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
      // Déplacer une partie de la réserve d'une société à une autre
      for (const a of reserves)
        for (const b of reserves) {
          if (a === b) continue
          const montant = Math.min(a.lire(leviers), a.pas[niveau])
          if (montant <= 0) continue
          essayer(b.ecrire(a.ecrire(leviers, a.lire(leviers) - montant), b.lire(leviers) + montant))
        }
    }
  }
  return { leviers, score: meilleur }
}

export function optimiser(acteurs: ActeurFlux[], model: FlowModel): Leviers {
  const vars = variables(acteurs, model)
  const reserve = Math.max(0, model.reserveGroupe ?? 0)
  const vide: Leviers = { salaires: {}, prestations: {}, distribution: {}, reserves: {} }
  const departs: Leviers[] = [vide, model.leviers, leviersNeutres(acteurs)]
  if (objectifDe(model) === 'garder') {
    let tout1 = vide
    for (const v of vars) tout1 = v.ecrire(tout1, v.max <= 1 ? 1 : 0)
    departs.push(tout1)
  } else if (reserve > 0) {
    // Toute la réserve dans une seule société, pour chaque société candidate
    for (const v of vars.filter((x) => x.reserve)) departs.push(v.ecrire(vide, reserve))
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
