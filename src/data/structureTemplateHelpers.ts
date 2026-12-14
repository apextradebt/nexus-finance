import type { EntityType } from '../types/company'

/*
 * Constantes, types et utilitaires pour les modèles de structure (barèmes 2026).
 *  - IS : 15 % jusqu'à 42 500 € de bénéfice (PME), 25 % au-delà ;
 *  - PFU sur dividendes : 31,4 % (12,8 % d'IR + 18,6 % de prélèvements sociaux) ;
 *  - régime mère-fille : 95 % des dividendes exonérés, quote-part de frais et charges de 5 % imposée à l'IS ;
 *  - revenus fonciers : barème de l'IR + 17,2 % de prélèvements sociaux.
 */

export const TAUX = {
  isReduit: 0.15,
  plafondIsReduit: 42500,
  isNormal: 0.25,
  pfu: 0.314,
  pfuIr: 0.128,
  psCapital: 0.186,
  psFoncier: 0.172,
  quotePartMereFille: 0.05,
  abattementBareme: 0.4,
  cotisationsTnsDividendes: 0.32, // hypothèse : cotisations TNS (assiette unique 2026) sur la part des dividendes > 10 % du capital
} as const

export const impotSocietes = (benefice: number) => {
  const b = Math.max(0, benefice)
  return Math.min(b, TAUX.plafondIsReduit) * TAUX.isReduit + Math.max(0, b - TAUX.plafondIsReduit) * TAUX.isNormal
}

export interface RegleModele {
  title: string
  category: 'legal' | 'custom'
  type: string
  value: string
  description: string
}

export interface LigneImpact {
  label: string
  montant: number
  ton?: 'impot' | 'net' | 'gain' | 'info'
}

export interface ImpactFinancier {
  lignes: LigneImpact[]
  resume: string
  vigilance?: string
}

export interface ParametresImpact {
  montant: number
  tmi: number // taux marginal d'imposition du foyer (0,11 ; 0,30 ; 0,41 ; 0,45)
  capital: number
}

export interface ModeleStructure {
  id: string
  label: string
  accroche: string
  type: EntityType
  taxRegime: string
  /** Taux affiché dans la fiche (convention de l'appli : taux effectif en %). */
  taxRate: (p: ParametresImpact) => number
  capitalParDefaut: number
  libelleMontant: string
  montantParDefaut: number
  avecTmi: boolean
  avecMere: boolean
  regles: RegleModele[]
  impact: (p: ParametresImpact) => ImpactFinancier
}

export const formatTemplatePct = (x: number) =>
  `${(x * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`

export const PFU_REGLE: RegleModele = {
  title: 'Dividendes versés aux associés personnes physiques',
  category: 'legal',
  type: 'Fiscalité des dividendes',
  value: 'PFU 31,4 % (12,8 % IR + 18,6 % PS)',
  description:
    "CGI art. 200 A. Option globale possible pour le barème de l'IR avec abattement de 40 % (art. 158-3-2°), intéressante si la tranche marginale est de 11 % ou moins.",
}

export const IS_REGLE: RegleModele = {
  title: 'Impôt sur les sociétés',
  category: 'legal',
  type: 'IS',
  value: '15 % jusqu’à 42 500 €, puis 25 %',
  description:
    'CGI art. 219. Taux réduit si CA < 10 M€, capital entièrement libéré et détenu à 75 % au moins par des personnes physiques (ou par une société remplissant ces conditions).',
}

export const CONVENTION_REGLE: RegleModele = {
  title: 'Conventions avec les associés et dirigeants',
  category: 'legal',
  type: 'Conventions réglementées',
  value: 'Approbation des associés',
  description:
    'C. com. art. L. 227-10 (SAS) / L. 223-19 (SARL). Baux, prêts, management fees : prix de marché et prestations réelles, sinon acte anormal de gestion.',
}

/** Options passées à createEntity pour un modèle : taux affiché et règles retenues (non décochées). */
export function optionsDeCreation(
  modele: ModeleStructure | undefined,
  exclues: Set<string>,
  p: ParametresImpact,
  parentEntityId?: string,
) {
  return {
    parentEntityId: parentEntityId || undefined,
    taxRate: modele ? Math.round(modele.taxRate(p) * 100) / 100 : undefined,
    rules: (modele?.regles ?? [])
      .filter((r) => !exclues.has(r.title))
      .map(({ title, category, type, value, description }) => ({ title, category, type, value, description })),
  }
}
