import { simuler, situationDe, leviersNeutres } from './moteur'
import type { ActeurFlux, FlowModel, Leviers, ResultatSimulation } from './types'

/*
 * Optimiseur : cherche les leviers (salaires, management fees, taux de distribution) qui
 * paient le moins de prélèvements (IS + IR + prélèvements sociaux + cotisations), donc qui
 * laissent le plus de net dans les sociétés, tout en couvrant le besoin net de chaque personne.
 * Recherche par coordonnées avec pas décroissants, depuis plusieurs points de départ.
 */

interface Variable {
  lire: (l: Leviers) => number
  ecrire: (l: Leviers, v: number) => Leviers
  min: number
  max: number
  pas: number[]
}

/** Un euro de besoin non couvert coûte plus cher que n'importe quelle combinaison d'impôts. */
const PENALITE_MANQUE = 10

export const score = (r: ResultatSimulation) =>
  r.totaux.totalPrelevements + PENALITE_MANQUE * Object.values(r.personnes).reduce((t, p) => t + p.manque, 0)

const variables = (acteurs: ActeurFlux[], model: FlowModel): Variable[] => {
  const vars: Variable[] = []
  const plafondMontant = Math.max(10_000, model.chiffreAffaires)
  const pasMontant = [20_000, 5_000, 1_000, 250]

  for (const p of acteurs.filter((a) => a.role === 'personne')) {
    const s = situationDe(model, p.id)
    if (!s.dirigeantDe) continue
    vars.push({
      lire: (l) => l.salaires[p.id] ?? 0,
      ecrire: (l, v) => ({ ...l, salaires: { ...l.salaires, [p.id]: v } }),
      min: 0,
      max: Math.min(plafondMontant, 300_000),
      pas: pasMontant,
    })
  }
  for (const h of acteurs.filter((a) => a.role === 'holding')) {
    const p = model.societes[h.id] ?? {}
    if (p.facturePrestations === false) continue
    if (h.id === model.baseNodeId) continue
    vars.push({
      lire: (l) => l.prestations[h.id] ?? 0,
      ecrire: (l, v) => ({ ...l, prestations: { ...l.prestations, [h.id]: v } }),
      min: 0,
      max: Math.min(plafondMontant, p.plafondPrestations ?? plafondMontant),
      pas: pasMontant,
    })
  }
  for (const e of acteurs.filter((a) => a.role === 'societe' || a.role === 'holding' || a.role === 'sci')) {
    if (e.role === 'sci' && (model.societes[e.id]?.regimeSci ?? 'IR') === 'IR') continue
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
  let leviers = depart
  let meilleur = score(simuler(acteurs, { ...model, leviers }))
  let evaluations = 0
  for (let niveau = 0; niveau < 4; niveau++) {
    let ameliore = true
    while (ameliore && evaluations < 6000) {
      ameliore = false
      for (const v of vars) {
        const pas = v.pas[niveau]
        for (const sens of [1, -1]) {
          const actuel = v.lire(leviers)
          const candidat = Math.min(v.max, Math.max(v.min, actuel + sens * pas))
          if (candidat === actuel) continue
          const essai = v.ecrire(leviers, candidat)
          const s = score(simuler(acteurs, { ...model, leviers: essai }))
          evaluations++
          if (s < meilleur - 0.5) {
            meilleur = s
            leviers = essai
            ameliore = true
          }
        }
      }
    }
  }
  return { leviers, score: meilleur }
}

export function optimiser(acteurs: ActeurFlux[], model: FlowModel): Leviers {
  const vars = variables(acteurs, model)
  const tout = (valeur: number): Leviers => {
    let l: Leviers = { salaires: {}, prestations: {}, distribution: {} }
    for (const v of vars) l = v.ecrire(l, v.max <= 1 ? valeur : 0)
    return l
  }
  const departs: Leviers[] = [tout(0), tout(1), model.leviers, leviersNeutres(acteurs)]
  let meilleur = { leviers: model.leviers, score: Infinity }
  for (const d of departs) {
    const r = descente(acteurs, model, d, vars)
    if (r.score < meilleur.score) meilleur = r
  }
  // Arrondis lisibles
  const arrondi = (o: Record<string, number>, pas: number) =>
    Object.fromEntries(Object.entries(o).filter(([, v]) => v > 0).map(([k, v]) => [k, Math.round(v / pas) * pas]))
  return {
    salaires: arrondi(meilleur.leviers.salaires, 100),
    prestations: arrondi(meilleur.leviers.prestations, 100),
    distribution: Object.fromEntries(
      Object.entries(meilleur.leviers.distribution).map(([k, v]) => [k, Math.round(v * 1000) / 1000])
    ),
  }
}
