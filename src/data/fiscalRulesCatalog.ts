import type { EntityType } from '../types/company'

export type RuleStatus = 'ok' | 'cond' | 'no' | 'later'

export const ACTIVITY_TYPES = [
  'Toutes activités',
  'Tech / SaaS',
  'Conseil / Services',
  'Immobilier',
  'Commerce / Horlogerie',
  'Holding / Gestion',
] as const

export type ActivityType = (typeof ACTIVITY_TYPES)[number] | (string & {})

export const ALL_ENTITY_TYPES: EntityType[] = [
  'SAS',
  'Holding',
  'SCI',
  'SARL',
  'EURL',
  'Compte perso',
]

export interface FiscalRuleItem {
  id: string
  title: string
  status: RuleStatus
  description: string
  entityTypes: EntityType[]
  activityTypes: string[]
  isCustom?: boolean
}

export const RULE_STATUS_META: Record<
  RuleStatus,
  { label: string; lightClass: string; darkClass: string }
> = {
  ok: {
    label: 'Légal',
    lightClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    darkClass: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60',
  },
  cond: {
    label: 'Sous conditions',
    lightClass: 'bg-amber-100 text-amber-800 border-amber-200',
    darkClass: 'bg-amber-950/70 text-amber-300 border-amber-800/60',
  },
  no: {
    label: 'Interdit',
    lightClass: 'bg-rose-100 text-rose-800 border-rose-200',
    darkClass: 'bg-rose-950/70 text-rose-300 border-rose-800/60',
  },
  later: {
    label: 'Plus tard',
    lightClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    darkClass: 'bg-indigo-950/70 text-indigo-300 border-indigo-800/60',
  },
}

/**
 * Règles fiscales et juridiques de référence issues de pilotage/src/views/Regles.jsx,
 * catégorisées par type d'entreprise et d'activité.
 */
export const DEFAULT_FISCAL_RULES: FiscalRuleItem[] = [
  {
    id: 'regle-salaire-dirigeant',
    title: 'Salaire du dirigeant',
    status: 'ok',
    description:
      'Assimilé salarié (président ou DG de SAS). 600 h × SMIC brut par an valident 4 trimestres. Retraite de base maximale à partir de 1 PASS.',
    entityTypes: ['SAS', 'Holding'],
    activityTypes: ['Toutes activités'],
  },
  {
    id: 'regle-dividendes',
    title: 'Dividendes',
    status: 'ok',
    description:
      "PFU 31,4 % depuis le 01/01/2026 (12,8 % IR + 18,6 % prélèvements sociaux), ou option au barème progressif avec abattement de 40 %.",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL', 'Compte perso'],
    activityTypes: ['Toutes activités'],
  },
  {
    id: 'regle-is-reduit',
    title: 'IS à taux réduit (15 %)',
    status: 'ok',
    description:
      "15 % jusqu'à 42 500 € de bénéfice si le CA est sous 10 M€ et le capital détenu à 75 % au moins par des personnes physiques (directement ou via holdings éligibles).",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL', 'SCI'],
    activityTypes: ['Toutes activités'],
  },
  {
    id: 'regle-associes-50-50',
    title: 'Deux associés à 50/50',
    status: 'ok',
    description:
      "Salaires fixés librement par décision des associés ; dividendes toujours au prorata du capital, sauf actions de préférence prévues dans les statuts. Toute convention réglementée est approuvée par l'autre associé.",
    entityTypes: ['SAS', 'SARL'],
    activityTypes: ['Toutes activités'],
  },
  {
    id: 'regle-mere-fille',
    title: 'Régime mère-fille',
    status: 'ok',
    description:
      "5 % du capital au moins, détenu pendant 2 ans : seuls 5 % des dividendes remontés (quote-part de frais et charges) sont taxés à l'IS de la holding.",
    entityTypes: ['Holding'],
    activityTypes: ['Holding / Gestion', 'Toutes activités'],
  },
  {
    id: 'regle-integration-fiscale',
    title: 'Intégration fiscale',
    status: 'cond',
    description:
      "Détention d'au moins 95 % du capital. Permet de compenser bénéfices et déficits entre une holding et sa filiale détenue à 95 %+.",
    entityTypes: ['Holding', 'SAS'],
    activityTypes: ['Holding / Gestion', 'Commerce / Horlogerie'],
  },
  {
    id: 'regle-apport-cession',
    title: 'Apport-cession (art. 150-0 B ter)',
    status: 'ok',
    description:
      "Report d'imposition de la plus-value d'apport des titres à la holding ; en cas de revente dans les 3 ans, obligation de réinvestir 60 % du produit sous 2 ans.",
    entityTypes: ['Holding', 'Compte perso'],
    activityTypes: ['Holding / Gestion'],
  },
  {
    id: 'regle-ik',
    title: 'Indemnités kilométriques (IK)',
    status: 'cond',
    description:
      "Voiture personnelle, trajets professionnels réels, journal de bord et barème fiscal. Non cumulable avec une voiture de fonction.",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL'],
    activityTypes: ['Toutes activités', 'Conseil / Services'],
  },
  {
    id: 'regle-voiture-fonction',
    title: 'Voiture de fonction',
    status: 'cond',
    description:
      "TVA non récupérable. Amortissement déductible plafonné (30 000 € pour un véhicule électrique). Usage privé = avantage en nature (abattement spécifique pour l'électrique).",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL'],
    activityTypes: ['Toutes activités'],
  },
  {
    id: 'regle-repas-affaires',
    title: "Repas d'affaires",
    status: 'cond',
    description:
      "Client ou prospect nommément identifié et objet professionnel noté sur le justificatif. Les repas pris seul ne sont pas déductibles en frais d'affaires.",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL'],
    activityTypes: ['Tech / SaaS', 'Conseil / Services', 'Commerce / Horlogerie'],
  },
  {
    id: 'regle-cadeaux-clients',
    title: 'Cadeaux clients',
    status: 'cond',
    description:
      "TVA récupérable jusqu'à 73 € TTC par bénéficiaire et par an. Conserver la liste nominative des bénéficiaires.",
    entityTypes: ['SAS', 'SARL', 'EURL'],
    activityTypes: ['Tech / SaaS', 'Conseil / Services', 'Commerce / Horlogerie'],
  },
  {
    id: 'regle-materiel-it',
    title: 'Téléphone, ordinateur & matériel',
    status: 'ok',
    description:
      "Achetés par la société et inscrits à l'actif (ou en charge sous 500 € HT). Un usage privé raisonnable des outils numériques ne constitue pas un avantage en nature.",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL'],
    activityTypes: ['Tech / SaaS', 'Conseil / Services', 'Toutes activités'],
  },
  {
    id: 'regle-teletravail',
    title: 'Allocation télétravail',
    status: 'ok',
    description:
      "Allocation forfaitaire exonérée de cotisations et d'IR jusqu'à 2,70 € par jour télétravaillé (59,40 € par mois, barème URSSAF).",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL'],
    activityTypes: ['Tech / SaaS', 'Conseil / Services'],
  },
  {
    id: 'regle-loyer-sci',
    title: "Loyer d'une SCI à la société d'exploitation",
    status: 'cond',
    description:
      "Loyer fixé au prix du marché, bail écrit et convention réglementée approuvée par les associés.",
    entityTypes: ['SCI', 'SAS', 'Holding'],
    activityTypes: ['Immobilier'],
  },
  {
    id: 'regle-logement-fonction',
    title: 'Logement de fonction',
    status: 'cond',
    description:
      "Avantage en nature évalué au loyer de marché (ou forfaitaire selon conditions), soumis à cotisations sociales et à l'impôt sur le revenu.",
    entityTypes: ['SAS', 'Holding', 'SARL'],
    activityTypes: ['Immobilier', 'Toutes activités'],
  },
  {
    id: 'regle-logement-sci',
    title: 'Logement dans la SCI par un associé',
    status: 'cond',
    description:
      "Loyer de marché effectivement payé par l'associé. L'occupation gratuite par un associé d'une SCI à l'IS constitue un acte anormal de gestion.",
    entityTypes: ['SCI'],
    activityTypes: ['Immobilier'],
  },
  {
    id: 'regle-meuble-sci-ir',
    title: "Location meublée en SCI à l'IR",
    status: 'no',
    description:
      "Au-delà de 10 % de recettes commerciales (location meublée), la SCI à l'IR bascule automatiquement à l'IS.",
    entityTypes: ['SCI'],
    activityTypes: ['Immobilier'],
  },
  {
    id: 'regle-epargne-salariale',
    title: 'Épargne salariale (Intéressement & PEE)',
    status: 'later',
    description:
      "Dès qu'il existe au moins un salarié : intéressement exonéré d'IR s'il est placé sur le PEE, et abondement employeur jusqu'à 8 % du PASS.",
    entityTypes: ['SAS', 'SARL'],
    activityTypes: ['Toutes activités'],
  },
  {
    id: 'regle-cesu',
    title: 'CESU préfinancé',
    status: 'later',
    description:
      "Doit être ouvert à tous les salariés selon les mêmes critères, dans la limite du plafond annuel. Réservé au seul dirigeant, il devient un avantage en nature.",
    entityTypes: ['SAS', 'SARL', 'EURL'],
    activityTypes: ['Toutes activités'],
  },
  {
    id: 'regle-management-fees',
    title: 'Management fees',
    status: 'cond',
    description:
      "Exige une prestation réelle distincte du mandat social, un contrat écrit et un prix de marché. Risque de requalification en cas de double emploi.",
    entityTypes: ['Holding', 'SAS'],
    activityTypes: ['Holding / Gestion'],
  },
  {
    id: 'regle-pret-intersocietes',
    title: 'Prêt entre sociétés (convention de trésorerie)',
    status: 'no',
    description:
      "Uniquement autorisé entre sociétés liées par le capital (groupe), avec convention écrite et intérêts au taux de marché. Interdit entre deux sociétés sans lien capitalistique.",
    entityTypes: ['Holding', 'SAS', 'SCI', 'SARL'],
    activityTypes: ['Holding / Gestion', 'Commerce / Horlogerie'],
  },
  {
    id: 'regle-facture-electronique',
    title: 'Facturation électronique obligatoire',
    status: 'ok',
    description:
      "Réception obligatoire depuis le 01/09/2026, émission obligatoire pour les PME et micro-entreprises au 01/09/2027 (formats Factur-X, UBL ou CII via plateforme agréée).",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL', 'SCI'],
    activityTypes: ['Toutes activités', 'Tech / SaaS', 'Conseil / Services', 'Commerce / Horlogerie'],
  },
]

const CUSTOM_RULES_STORAGE_KEY = 'nexus_fiscal_rules_custom_v1'

export function loadCustomFiscalRules(): FiscalRuleItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_RULES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as FiscalRuleItem[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCustomFiscalRules(rules: FiscalRuleItem[]): void {
  try {
    localStorage.setItem(CUSTOM_RULES_STORAGE_KEY, JSON.stringify(rules))
  } catch {
    // ignore
  }
}
