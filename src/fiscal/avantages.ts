import { BAREMES } from './baremes'

/*
 * Avantages qu'une société peut accorder à son dirigeant assimilé salarié (président de SAS).
 * Chaque avantage indique son coût pour la société, ce qui est soumis aux cotisations et à l'IR,
 * et la valeur que la personne en retire (dépense qu'elle n'a plus à payer elle-même).
 * Valeurs 2026 indicatives, à faire valider par l'expert-comptable.
 */

export interface ChampAvantage {
  cle: string
  label: string
  defaut: number
  unite: '€' | 'jours' | 'km' | 'CV' | '%'
}

export interface ImpactAvantage {
  /** Charge déductible pour la société (hors cotisations sur l'avantage en nature). */
  coutEntreprise: number
  /** Avantage en nature : ajouté au brut (cotisations) et au revenu imposable. */
  avantageEnNature: number
  /** Soumis à l'IR seulement (ex. part patronale de mutuelle). */
  imposableSeulement: number
  /** Assiette de la CSG/CRDS de 9,7 % (épargne salariale, mutuelle). */
  assietteCsg: number
  /** Revenus fonciers perçus par la personne (loyer de bureau à domicile). */
  revenusFonciers: number
  /** Dépense que la personne n'a plus à payer, ou somme qu'elle reçoit. */
  valeurPerso: number
}

export interface Avantage {
  id: string
  nom: string
  resume: string
  conditions: string[]
  incompatibleAvec?: string[]
  champs: ChampAvantage[]
  calcul: (v: Record<string, number>) => ImpactAvantage
}

const vide: ImpactAvantage = {
  coutEntreprise: 0,
  avantageEnNature: 0,
  imposableSeulement: 0,
  assietteCsg: 0,
  revenusFonciers: 0,
  valeurPerso: 0,
}

/** Barème kilométrique (voitures), CGI / BOFiP, majoré de 20 % pour un véhicule électrique. */
const indemnitesKm = (km: number, cv: number, electrique: boolean) => {
  const d = Math.max(0, km)
  const bareme: Record<number, [number, number, number, number]> = {
    3: [0.529, 0.316, 1065, 0.37],
    4: [0.606, 0.34, 1330, 0.407],
    5: [0.636, 0.357, 1395, 0.427],
    6: [0.665, 0.374, 1457, 0.447],
    7: [0.697, 0.394, 1515, 0.47],
  }
  const [a, b, c, e] = bareme[Math.min(7, Math.max(3, Math.round(cv)))]
  const montant = d <= 5000 ? d * a : d <= 20000 ? d * b + c : d * e
  return electrique ? montant * 1.2 : montant
}

export const AVANTAGES: Avantage[] = [
  {
    id: 'voiture-electrique',
    nom: 'Voiture de fonction électrique',
    resume:
      "La société paie la voiture (location longue durée). L'avantage en nature est réduit de 70 % pour un véhicule électrique.",
    conditions: [
      'Véhicule 100 % électrique, mis à disposition pour un usage pro et perso',
      'Avantage en nature : 50 % du coût annuel, abattement de 70 % plafonné à 4 582 €/an',
      "Amortissement ou loyers déductibles dans la limite d'un prix d'achat de 30 000 €",
    ],
    incompatibleAvec: ['indemnites-km'],
    champs: [
      { cle: 'coutAnnuel', label: 'Coût annuel (loyers, entretien, assurance)', defaut: 9000, unite: '€' },
      { cle: 'usagePerso', label: 'Part d’usage personnel', defaut: 50, unite: '%' },
    ],
    calcul: ({ coutAnnuel = 9000, usagePerso = 50 }) => {
      const base = 0.5 * coutAnnuel
      const aen = Math.max(0, base - Math.min(0.7 * base, 4582))
      return { ...vide, coutEntreprise: coutAnnuel, avantageEnNature: aen, valeurPerso: coutAnnuel * (usagePerso / 100) }
    },
  },
  {
    id: 'borne-recharge',
    nom: 'Borne de recharge à domicile',
    resume: "Installation payée par la société : pas d'avantage en nature jusqu'au 31/12/2027.",
    conditions: ['Pour recharger un véhicule électrique', 'Exonération valable jusqu’au 31 décembre 2027'],
    champs: [{ cle: 'cout', label: "Coût de la borne (année d'installation)", defaut: 1800, unite: '€' }],
    calcul: ({ cout = 1800 }) => ({ ...vide, coutEntreprise: cout, valeurPerso: cout }),
  },
  {
    id: 'indemnites-km',
    nom: 'Indemnités kilométriques',
    resume: 'Remboursement des trajets pro faits avec ta voiture personnelle, selon le barème fiscal.',
    conditions: [
      'Trajets professionnels réels, justifiés (agenda, carnet de bord)',
      'Pas cumulable avec une voiture de fonction',
      'Barème majoré de 20 % pour un véhicule électrique',
    ],
    incompatibleAvec: ['voiture-electrique'],
    champs: [
      { cle: 'km', label: 'Kilomètres pro par an', defaut: 8000, unite: 'km' },
      { cle: 'cv', label: 'Puissance fiscale', defaut: 5, unite: 'CV' },
      { cle: 'electrique', label: 'Véhicule électrique (1 = oui, 0 = non)', defaut: 0, unite: '%' },
    ],
    calcul: ({ km = 8000, cv = 5, electrique = 0 }) => {
      const m = indemnitesKm(km, cv, electrique >= 1)
      return { ...vide, coutEntreprise: m, valeurPerso: m }
    },
  },
  {
    id: 'titres-restaurant',
    nom: 'Titres-restaurant',
    resume: 'Part payée par la société exonérée de cotisations et d’impôt, jusqu’à 7,26 € par titre.',
    conditions: [
      'Dirigeant rémunéré par un salaire (mandat social rémunéré)',
      'Un titre par jour travaillé, part patronale entre 50 % et 60 %',
    ],
    champs: [
      { cle: 'jours', label: 'Jours travaillés par an', defaut: 218, unite: 'jours' },
      { cle: 'valeurTitre', label: 'Valeur d’un titre', defaut: 12.1, unite: '€' },
    ],
    calcul: ({ jours = 218, valeurTitre = 12.1 }) => {
      const partPatronale = Math.min(0.6 * valeurTitre, 7.26) * jours
      return { ...vide, coutEntreprise: partPatronale, valeurPerso: partPatronale }
    },
  },
  {
    id: 'mutuelle',
    nom: 'Mutuelle et prévoyance collectives',
    resume: 'Part patronale sans cotisations sociales, mais imposable à l’IR (mutuelle) et soumise à la CSG.',
    conditions: [
      'Contrat collectif et obligatoire, ouvert à tous les salariés',
      'Dans les limites d’exonération sociale (6 % PASS + 1,5 % de la rémunération)',
    ],
    champs: [{ cle: 'partPatronale', label: 'Part patronale annuelle', defaut: 1200, unite: '€' }],
    calcul: ({ partPatronale = 1200 }) => ({
      ...vide,
      coutEntreprise: partPatronale,
      imposableSeulement: partPatronale,
      assietteCsg: partPatronale,
      valeurPerso: partPatronale,
    }),
  },
  {
    id: 'pee-abondement',
    nom: 'Abondement PEE',
    resume:
      'La société complète tes versements sur un plan d’épargne entreprise : pas d’IR, seulement 9,7 % de CSG/CRDS. Bloqué 5 ans.',
    conditions: [
      'Société de 1 à 250 salariés : le dirigeant peut en bénéficier',
      'Plan ouvert à tous les salariés, abondement ≤ 3 fois ton propre versement',
      `Plafond : 8 % du PASS (${Math.round(BAREMES.pass * 0.08).toLocaleString('fr-FR')} €/an)`,
      'Pas de forfait social sous 50 salariés',
    ],
    champs: [{ cle: 'montant', label: 'Abondement annuel', defaut: 3000, unite: '€' }],
    calcul: ({ montant = 3000 }) => {
      const m = Math.min(montant, BAREMES.pass * 0.08)
      return { ...vide, coutEntreprise: m, assietteCsg: m, valeurPerso: m }
    },
  },
  {
    id: 'percol-abondement',
    nom: 'Abondement PER collectif (retraite)',
    resume: 'Comme le PEE, mais bloqué jusqu’à la retraite. Plafond plus élevé.',
    conditions: [
      'PER collectif ouvert à tous les salariés',
      `Plafond : 16 % du PASS (${Math.round(BAREMES.pass * 0.16).toLocaleString('fr-FR')} €/an)`,
      'Épargne disponible à la retraite (ou achat de la résidence principale)',
    ],
    champs: [{ cle: 'montant', label: 'Abondement annuel', defaut: 4000, unite: '€' }],
    calcul: ({ montant = 4000 }) => {
      const m = Math.min(montant, BAREMES.pass * 0.16)
      return { ...vide, coutEntreprise: m, assietteCsg: m, valeurPerso: m }
    },
  },
  {
    id: 'teletravail',
    nom: 'Allocation télétravail',
    resume: '2,70 € par jour de télétravail, exonérés (59,40 € par mois au plus).',
    conditions: ['Télétravail réel prévu par un accord ou une charte'],
    champs: [{ cle: 'jours', label: 'Jours de télétravail par an', defaut: 100, unite: 'jours' }],
    calcul: ({ jours = 100 }) => {
      const m = Math.min(jours * 2.7, 59.4 * 12)
      return { ...vide, coutEntreprise: m, valeurPerso: m }
    },
  },
  {
    id: 'bureau-domicile',
    nom: 'Loyer d’un bureau à domicile',
    resume:
      'La société loue une pièce de ton logement : charge déductible pour elle, revenu foncier pour toi (micro-foncier).',
    conditions: [
      'Bail écrit, loyer au prix du marché, pièce réellement dédiée',
      'Revenus fonciers : abattement de 30 % (micro-foncier), puis IR + 17,2 %',
    ],
    champs: [{ cle: 'loyer', label: 'Loyer annuel', defaut: 3600, unite: '€' }],
    calcul: ({ loyer = 3600 }) => ({ ...vide, coutEntreprise: loyer, revenusFonciers: loyer, valeurPerso: loyer }),
  },
]

export const avantageParId = (id: string) => AVANTAGES.find((a) => a.id === id)

/** Valeurs d'un avantage, complétées par les valeurs par défaut. */
export const valeursAvantage = (a: Avantage, valeurs?: Record<string, number>) =>
  Object.fromEntries(a.champs.map((c) => [c.cle, valeurs?.[c.cle] ?? c.defaut]))
