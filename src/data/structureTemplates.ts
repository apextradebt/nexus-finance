import type { EntityType } from '../types/company'

/*
 * Modèles de structure proposés à la création d'une société : type, régime fiscal, règles légales
 * pré-remplies et calcul des impacts financiers. Barèmes 2026 (vérifiés lors du Tax Optimizer) :
 *  - IS : 15 % jusqu'à 42 500 € de bénéfice (PME, capital libéré, détenu à 75 % par des personnes physiques), 25 % au-delà ;
 *  - PFU sur dividendes : 31,4 % (12,8 % d'IR + 18,6 % de prélèvements sociaux) ;
 *  - régime mère-fille : 95 % des dividendes exonérés, quote-part de frais et charges de 5 % imposée à l'IS ;
 *  - revenus fonciers : barème de l'IR + 17,2 % de prélèvements sociaux.
 * Chiffres indicatifs, à valider avec l'expert-comptable.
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

const pct = (x: number) => `${(x * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`

const PFU_REGLE: RegleModele = {
  title: 'Dividendes versés aux associés personnes physiques',
  category: 'legal',
  type: 'Fiscalité des dividendes',
  value: 'PFU 31,4 % (12,8 % IR + 18,6 % PS)',
  description:
    "CGI art. 200 A. Option globale possible pour le barème de l'IR avec abattement de 40 % (art. 158-3-2°), intéressante si la tranche marginale est de 11 % ou moins.",
}

const IS_REGLE: RegleModele = {
  title: 'Impôt sur les sociétés',
  category: 'legal',
  type: 'IS',
  value: '15 % jusqu’à 42 500 €, puis 25 %',
  description:
    'CGI art. 219. Taux réduit si CA < 10 M€, capital entièrement libéré et détenu à 75 % au moins par des personnes physiques (ou par une société remplissant ces conditions).',
}

const CONVENTION_REGLE: RegleModele = {
  title: 'Conventions avec les associés et dirigeants',
  category: 'legal',
  type: 'Conventions réglementées',
  value: 'Approbation des associés',
  description:
    'C. com. art. L. 227-10 (SAS) / L. 223-19 (SARL). Baux, prêts, management fees : prix de marché et prestations réelles, sinon acte anormal de gestion.',
}

export const MODELES_STRUCTURE: ModeleStructure[] = [
  {
    id: 'holding-mere-fille',
    label: 'Holding mère-fille',
    accroche: 'Fait remonter les dividendes des filiales quasiment sans impôt pour les réinvestir.',
    type: 'Holding',
    taxRegime: 'IS - Régime Mère-Fille',
    taxRate: () => TAUX.quotePartMereFille * TAUX.isNormal * 100,
    capitalParDefaut: 1000,
    libelleMontant: 'Dividendes reçus des filiales (€/an)',
    montantParDefaut: 100000,
    avecTmi: false,
    avecMere: false,
    regles: [
      {
        title: 'Régime mère-fille',
        category: 'legal',
        type: 'Fiscalité groupe',
        value: '95 % exonéré (quote-part 5 %)',
        description:
          "CGI art. 145 et 216. Participation d'au moins 5 % du capital de la filiale, conservée 2 ans, titres nominatifs. Seule une quote-part de frais et charges de 5 % est imposée à l'IS : 0,75 % à 1,25 % d'impôt effectif selon le taux d'IS.",
      },
      IS_REGLE,
      {
        title: 'Intégration fiscale',
        category: 'legal',
        type: 'Option groupe',
        value: 'Détention ≥ 95 %',
        description:
          'CGI art. 223 A. Compense les résultats du groupe et ramène la quote-part à 1 %. Impossible si la holding détient moins de 95 % de la filiale.',
      },
      {
        title: 'Création par apport de titres',
        category: 'legal',
        type: 'Plus-value d’apport',
        value: 'Report d’imposition (150-0 B ter)',
        description:
          'CGI art. 150-0 B ter. La plus-value d’apport est reportée tant que la holding conserve les titres ; si elle les revend dans les 3 ans, elle doit réinvestir une fraction minimale du prix dans une activité économique (seuil et délai à confirmer avec l’expert-comptable).',
      },
      {
        title: 'Substance économique',
        category: 'legal',
        type: 'Abus de droit',
        value: 'But non exclusivement fiscal',
        description:
          "LPF art. L. 64 et L. 64 A. La holding doit avoir un objectif réel : réinvestir, détenir plusieurs sociétés, préparer une cession. Prévoir environ 2 400 €/an de frais (comptable, juridique, banque).",
      },
      CONVENTION_REGLE,
    ],
    impact: ({ montant }) => {
      const quotePart = montant * TAUX.quotePartMereFille
      const is = impotSocietes(quotePart)
      const tresorerie = montant - is
      const netDirect = montant * (1 - TAUX.pfu)
      return {
        lignes: [
          { label: 'Dividendes reçus', montant },
          { label: `Quote-part imposable (5 %)`, montant: quotePart, ton: 'info' },
          { label: 'IS sur la quote-part', montant: -is, ton: 'impot' },
          { label: 'Trésorerie disponible dans la holding', montant: tresorerie, ton: 'net' },
          { label: 'Si versés directement aux associés (PFU 31,4 %)', montant: netDirect, ton: 'info' },
          { label: 'Capital en plus à réinvestir', montant: tresorerie - netDirect, ton: 'gain' },
        ],
        resume: `Impôt effectif ${pct(is / Math.max(montant, 1))} au lieu de 31,4 %.`,
        vigilance:
          "Gain de trésorerie, pas de revenu : pour toucher l'argent personnellement, la holding redistribue et le PFU de 31,4 % s'applique à ce moment-là.",
      }
    },
  },
  {
    id: 'sci-ir',
    label: "SCI à l'IR",
    accroche: 'Détient un bien immobilier ; les loyers sont imposés chez les associés.',
    type: 'SCI',
    taxRegime: 'IR',
    taxRate: ({ tmi }) => (tmi + TAUX.psFoncier) * 100,
    capitalParDefaut: 1000,
    libelleMontant: 'Revenu foncier net (loyers − charges − intérêts, €/an)',
    montantParDefaut: 10000,
    avecTmi: true,
    avecMere: true,
    regles: [
      {
        title: 'Transparence fiscale',
        category: 'legal',
        type: 'Revenus fonciers',
        value: 'Barème IR + 17,2 % PS',
        description:
          "CGI art. 8. Chaque associé déclare sa part du résultat, même non distribuée. Régime réel obligatoire : charges, travaux et intérêts d'emprunt déductibles.",
      },
      {
        title: 'Déficit foncier',
        category: 'legal',
        type: 'Imputation',
        value: "Jusqu'à 10 700 €/an sur le revenu global",
        description:
          'CGI art. 156-I-3°. Hors intérêts d’emprunt ; le surplus est reportable 10 ans sur les revenus fonciers. Location à conserver 3 ans.',
      },
      {
        title: 'Plus-value à la revente',
        category: 'legal',
        type: 'Plus-value des particuliers',
        value: '19 % IR + 17,2 % PS, abattement pour durée',
        description:
          "CGI art. 150 U et suivants. Exonération d'IR après 22 ans de détention et de prélèvements sociaux après 30 ans.",
      },
      {
        title: 'Loyer facturé à une société du groupe',
        category: 'custom',
        type: 'Bail commercial',
        value: 'Loyer de marché',
        description:
          'Bail écrit, loyer justifié par des références locales. Un loyer excessif est requalifié en distribution. Convention réglementée à approuver.',
      },
    ],
    impact: ({ montant, tmi }) => {
      const ir = Math.max(0, montant) * tmi
      const ps = Math.max(0, montant) * TAUX.psFoncier
      return {
        lignes: [
          { label: 'Revenu foncier net imposable', montant },
          { label: `IR à ${pct(tmi)} (tranche marginale)`, montant: -ir, ton: 'impot' },
          { label: 'Prélèvements sociaux 17,2 %', montant: -ps, ton: 'impot' },
          { label: 'Revenu net pour les associés', montant: montant - ir - ps, ton: 'net' },
        ],
        resume: `Taux global ${pct(tmi + TAUX.psFoncier)}, imposé chaque année même si rien n'est distribué.`,
        vigilance: "Intéressant si le bien est financé à crédit (intérêts et charges réduisent le revenu imposable) ou en déficit foncier.",
      }
    },
  },
  {
    id: 'sci-is',
    label: "SCI à l'IS",
    accroche: "Le bien s'amortit et les loyers sont taxés à l'IS ; impôt différé tant qu'on ne distribue pas.",
    type: 'SCI',
    taxRegime: 'IS Standard',
    taxRate: () => TAUX.isReduit * 100,
    capitalParDefaut: 1000,
    libelleMontant: 'Résultat de la SCI après amortissement (€/an)',
    montantParDefaut: 10000,
    avecTmi: false,
    avecMere: true,
    regles: [
      { ...IS_REGLE, description: IS_REGLE.description + ' Option pour l’IS (CGI art. 206-3) révocable seulement jusqu’à la fin du 5e exercice, définitive ensuite.' },
      {
        title: 'Amortissement du bien',
        category: 'legal',
        type: 'Comptabilité',
        value: 'Bâti sur 25 à 40 ans, terrain non amortissable',
        description: "L'amortissement réduit le résultat imposable mais aussi la valeur nette comptable : la plus-value de revente sera plus forte.",
      },
      {
        title: 'Plus-value à la revente',
        category: 'legal',
        type: 'Plus-value professionnelle',
        value: 'IS sur prix − valeur nette comptable',
        description: 'Aucun abattement pour durée de détention, puis PFU si le produit de la vente est distribué.',
      },
      PFU_REGLE,
    ],
    impact: ({ montant }) => {
      const is = impotSocietes(montant)
      const distribuable = montant - is
      const pfu = distribuable * TAUX.pfu
      return {
        lignes: [
          { label: 'Résultat imposable', montant },
          { label: 'IS (15 % / 25 %)', montant: -is, ton: 'impot' },
          { label: 'Trésorerie conservée dans la SCI', montant: distribuable, ton: 'net' },
          { label: 'PFU si tout est distribué', montant: -pfu, ton: 'impot' },
          { label: 'Net pour les associés après distribution', montant: distribuable - pfu, ton: 'info' },
        ],
        resume: `${pct(is / Math.max(montant, 1))} d'impôt tant que l'argent reste dans la SCI, ${pct((is + pfu) / Math.max(montant, 1))} une fois distribué.`,
        vigilance: "Adapté pour rembourser un emprunt ou réinvestir ; à la revente, l'amortissement pratiqué alourdit la plus-value.",
      }
    },
  },
  {
    id: 'sas-operationnelle',
    label: 'SAS opérationnelle',
    accroche: 'Société qui facture ; président assimilé salarié, dividendes sans cotisations sociales.',
    type: 'SAS',
    taxRegime: 'IS Standard',
    taxRate: () => TAUX.isNormal * 100,
    capitalParDefaut: 10000,
    libelleMontant: 'Bénéfice avant IS (€/an)',
    montantParDefaut: 100000,
    avecTmi: false,
    avecMere: true,
    regles: [
      IS_REGLE,
      PFU_REGLE,
      {
        title: 'Rémunération du président',
        category: 'legal',
        type: 'Statut social',
        value: 'Assimilé salarié (~75-80 % du net en charges)',
        description:
          "CSS art. L. 311-3. Cotisations élevées mais protection sociale complète (hors chômage). Sans rémunération : aucun trimestre de retraite.",
      },
      {
        title: 'Remontée vers une holding',
        category: 'legal',
        type: 'Fiscalité groupe',
        value: 'Mère-fille si détention ≥ 5 %',
        description: 'Les dividendes versés à une holding associée ne supportent que la quote-part de 5 % (≈ 1,25 % d’IS) au lieu du PFU.',
      },
      CONVENTION_REGLE,
    ],
    impact: ({ montant }) => {
      const is = impotSocietes(montant)
      const dividendes = montant - is
      const pfu = dividendes * TAUX.pfu
      const isHolding = impotSocietes(dividendes * TAUX.quotePartMereFille)
      return {
        lignes: [
          { label: 'Bénéfice avant IS', montant },
          { label: 'IS (15 % jusqu’à 42 500 €, 25 % au-delà)', montant: -is, ton: 'impot' },
          { label: 'Dividendes distribuables', montant: dividendes },
          { label: 'PFU 31,4 % si versés aux associés', montant: -pfu, ton: 'impot' },
          { label: 'Net en poche des associés', montant: dividendes - pfu, ton: 'net' },
          { label: 'Ou trésorerie si remontés en holding', montant: dividendes - isHolding, ton: 'gain' },
        ],
        resume: `Prélèvement total ${pct((is + pfu) / Math.max(montant, 1))} sur un bénéfice distribué en dividendes.`,
        vigilance: 'Le partage salaire / dividendes change fortement le résultat : voir le simulateur à droite de l’Arborescence.',
      }
    },
  },
  {
    id: 'sarl-tns',
    label: 'SARL / EURL (gérant TNS)',
    accroche: 'Cotisations plus faibles pour le gérant majoritaire, mais dividendes > 10 % du capital chargés.',
    type: 'SARL',
    taxRegime: 'IS Standard',
    taxRate: () => TAUX.isNormal * 100,
    capitalParDefaut: 10000,
    libelleMontant: 'Bénéfice avant IS (€/an)',
    montantParDefaut: 100000,
    avecTmi: false,
    avecMere: true,
    regles: [
      IS_REGLE,
      {
        title: 'Dividendes du gérant majoritaire',
        category: 'legal',
        type: 'Cotisations TNS',
        value: 'Part > 10 % du capital soumise',
        description:
          "CSS art. L. 131-6. La fraction des dividendes qui dépasse 10 % du capital, des primes d'émission et des comptes courants supporte les cotisations TNS au lieu des 18,6 % de prélèvements sociaux.",
      },
      {
        title: 'Statut du gérant majoritaire',
        category: 'legal',
        type: 'Statut social',
        value: 'TNS (~45 % du net en cotisations)',
        description: 'Moins cher qu’un assimilé salarié mais protection sociale plus faible (retraite, prévoyance), pas de chômage.',
      },
      PFU_REGLE,
      CONVENTION_REGLE,
    ],
    impact: ({ montant, capital }) => {
      const is = impotSocietes(montant)
      const dividendes = Math.max(0, montant - is)
      const franchise = Math.min(dividendes, capital * 0.1)
      const surplus = dividendes - franchise
      const pfuFranchise = franchise * TAUX.pfu
      const tns = surplus * TAUX.cotisationsTnsDividendes
      const irSurplus = surplus * TAUX.pfuIr
      const net = dividendes - pfuFranchise - tns - irSurplus
      return {
        lignes: [
          { label: 'Bénéfice avant IS', montant },
          { label: 'IS', montant: -is, ton: 'impot' },
          { label: `Dividendes jusqu'à 10 % du capital : PFU 31,4 %`, montant: -pfuFranchise, ton: 'impot' },
          { label: 'Au-delà : cotisations TNS (≈ 32 %, hypothèse)', montant: -tns, ton: 'impot' },
          { label: 'Au-delà : IR 12,8 %', montant: -irSurplus, ton: 'impot' },
          { label: 'Net en poche du gérant', montant: net, ton: 'net' },
        ],
        resume: `Avec ${capital.toLocaleString('fr-FR')} € de capital, seuls ${Math.round(franchise).toLocaleString('fr-FR')} € de dividendes échappent aux cotisations TNS.`,
        vigilance: 'En SARL, se rémunérer plutôt en salaire de gérant ; pour verser des dividendes, une SAS ou une holding est souvent préférable.',
      }
    },
  },
  {
    id: 'compte-perso',
    label: "Compte perso d'associé",
    accroche: 'Le patrimoine personnel d’un associé : reçoit salaires, dividendes et remboursements de compte courant.',
    type: 'Compte perso',
    taxRegime: 'IR',
    taxRate: () => TAUX.pfu * 100,
    capitalParDefaut: 0,
    libelleMontant: 'Dividendes perçus (€/an)',
    montantParDefaut: 50000,
    avecTmi: true,
    avecMere: false,
    regles: [
      PFU_REGLE,
      {
        title: "Compte courant d'associé",
        category: 'legal',
        type: 'Avances à la société',
        value: 'Remboursement non imposé',
        description:
          "Les sommes prêtées à la société reviennent sans impôt. Les intérêts sont imposés (PFU) et déductibles pour la société dans la limite du taux légal (CGI art. 39-1-3° et 212). Prévoir une convention écrite.",
      },
      {
        title: 'Salaire de dirigeant',
        category: 'legal',
        type: 'Revenus d’activité',
        value: 'Barème de l’IR après abattement 10 %',
        description: 'Le salaire net imposable s’ajoute aux revenus du foyer fiscal (conjoint inclus, quotient familial).',
      },
      {
        title: 'Contribution exceptionnelle hauts revenus',
        category: 'legal',
        type: 'CEHR',
        value: '3 % puis 4 % au-delà de 250 000 € / 500 000 €',
        description: 'CGI art. 223 sexies. Seuils doublés pour un couple. Dividendes et plus-values compris dans le revenu fiscal de référence.',
      },
    ],
    impact: ({ montant, tmi }) => {
      const pfu = montant * TAUX.pfu
      const bareme = montant * (1 - TAUX.abattementBareme) * tmi + montant * TAUX.psCapital
      const meilleur = Math.min(pfu, bareme)
      return {
        lignes: [
          { label: 'Dividendes bruts', montant },
          { label: 'PFU 31,4 %', montant: -pfu, ton: 'impot' },
          { label: `Ou barème : ${pct(tmi)} sur 60 % + PS 18,6 %`, montant: -bareme, ton: 'impot' },
          { label: `Net en poche (${bareme < pfu ? 'option barème' : 'PFU'})`, montant: montant - meilleur, ton: 'net' },
          { label: 'Remboursement de compte courant', montant: 0, ton: 'info' },
        ],
        resume: bareme < pfu ? `Avec une tranche à ${pct(tmi)}, l'option pour le barème coûte moins cher.` : 'Le PFU est le plus avantageux à cette tranche marginale.',
        vigilance: "L'option pour le barème vaut pour tous les revenus de capitaux de l'année du foyer.",
      }
    },
  },
]

/** Options passées à createEntity pour un modèle : taux affiché et règles retenues (non décochées). */
export function optionsDeCreation(
  modele: ModeleStructure | undefined,
  exclues: Set<string>,
  p: ParametresImpact,
  parentEntityId?: string
) {
  return {
    parentEntityId: parentEntityId || undefined,
    taxRate: modele ? Math.round(modele.taxRate(p) * 100) / 100 : undefined,
    rules: (modele?.regles ?? [])
      .filter((r) => !exclues.has(r.title))
      .map(({ title, category, type, value, description }) => ({ title, category, type, value, description })),
  }
}
