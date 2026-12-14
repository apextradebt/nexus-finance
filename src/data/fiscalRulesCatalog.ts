import type { EntityType } from '../types/company'
import type {
  ActorKind,
  CalculationType,
  ExecutableFiscalRule,
  FlowType,
  PublicodesValidationStatus,
  RuleCondition,
  RuleParameters,
  TaxDestination,
} from '../engine/types'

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

export interface FiscalRuleItem extends ExecutableFiscalRule {
  id: string
  title: string
  status: RuleStatus
  description: string
  entityTypes: EntityType[]
  activityTypes: string[]
  sourceLabel?: string
  sourceUrl?: string
  legiArticleId?: string
  /** Date ISO YYYY-MM-DD de fin de validité / révision annuelle (optionnelle : vide = permanente) */
  validUntil?: string
  isCustom?: boolean
  isBossRule?: boolean
  // Champs d'exécution mathématique
  executable?: boolean
  flowTypes?: FlowType[]
  sourceActorTypes?: ActorKind[]
  targetActorTypes?: ActorKind[]
  conditions?: RuleCondition[]
  calculationType?: CalculationType
  parameters?: RuleParameters
  executionPriority?: number
  taxDestination?: TaxDestination
  validationStatus?: PublicodesValidationStatus
}

export interface RuleValidityInfo {
  label: string
  detail: string
  tone: 'ok' | 'warn' | 'expired' | 'permanent'
}

export function getRuleValidityInfo(validUntil?: string): RuleValidityInfo {
  if (!validUntil) {
    return {
      label: 'Permanente',
      detail: 'Sans date de fin définie (vérification annuelle recommandée)',
      tone: 'permanent',
    }
  }

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const parts = validUntil.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return {
      label: 'Permanente',
      detail: 'Sans date de fin définie',
      tone: 'permanent',
    }
  }
  const target = new Date(parts[0], parts[1] - 1, parts[2])
  const diffDays = Math.ceil(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  )
  const formattedDate = `${String(parts[2]).padStart(2, '0')}/${String(
    parts[1]
  ).padStart(2, '0')}/${parts[0]}`

  if (diffDays < 0) {
    const absDays = Math.abs(diffDays)
    return {
      label: `Expirée (${absDays} j)`,
      detail: `Fin de validité dépassée depuis le ${formattedDate}`,
      tone: 'expired',
    }
  }

  if (diffDays === 0) {
    return {
      label: "Expire aujourd'hui",
      detail: `Valide jusqu'au ${formattedDate}`,
      tone: 'warn',
    }
  }

  if (diffDays <= 90) {
    return {
      label: `${diffDays} j restants`,
      detail: `Valide jusqu'au ${formattedDate}`,
      tone: 'warn',
    }
  }

  const months = Math.floor(diffDays / 30)
  return {
    label: months >= 12 ? `${Math.floor(months / 12)} an(s) restant(s)` : `${months} mois restants`,
    detail: `Valide jusqu'au ${formattedDate}`,
    tone: 'ok',
  }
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
 * Règles fiscales et juridiques de référence (barèmes 2026),
 * avec lien vers la source officielle et date de validité / révision.
 */
export const DEFAULT_FISCAL_RULES: FiscalRuleItem[] = [
  {
    id: 'regle-salaire-dirigeant',
    title: 'Salaire du dirigeant (Président SAS)',
    status: 'ok',
    description:
      'Assimilé salarié (président ou DG de SAS). Calculé via Publicodes (modele-social URSSAF). 600 h × SMIC brut par an valident 4 trimestres.',
    entityTypes: ['SAS', 'Holding'],
    activityTypes: ['Toutes activités'],
    sourceLabel: 'BOSS — Assiette générale & PASS',
    sourceUrl: 'https://boss.gouv.fr',
    validUntil: '2026-12-31',
    executable: true,
    flowTypes: ['SALAIRE'],
    sourceActorTypes: ['SAS', 'Holding', 'SARL', 'EURL'],
    targetActorTypes: ['Compte perso'],
    calculationType: 'PUBLICODES',
    parameters: {
      publicodesRule: 'sas_president_salary',
      rate: 0.45,
      passCeiling: 47100,
      smicAnnual: 21622,
    },
    executionPriority: 20,
    taxDestination: 'URSSAF',
  },
  {
    id: 'regle-dividendes',
    title: 'Dividendes — PFU (Flat Tax 31,4 %)',
    status: 'ok',
    description:
      "PFU 31,4 % depuis le 01/01/2026 (12,8 % IR + 18,6 % prélèvements sociaux) sur les dividendes versés à une personne physique.",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL', 'Compte perso'],
    activityTypes: ['Toutes activités'],
    sourceLabel: 'BOFiP — Revenus distribués (CGI art. 200 A)',
    sourceUrl: 'https://bofip.impots.gouv.fr',
    legiArticleId: 'CGI-200-A',
    validUntil: '2026-12-31',
    executable: true,
    flowTypes: ['DIVIDENDES'],
    sourceActorTypes: ['SAS', 'Holding', 'SARL', 'EURL', 'SCI'],
    targetActorTypes: ['Compte perso'],
    conditions: [{ taxOption: 'PFU' }],
    calculationType: 'FIXED_RATE',
    parameters: { rate: 0.314 },
    executionPriority: 50,
    taxDestination: 'ETAT_FISC',
  },
  {
    id: 'regle-dividendes-bareme',
    title: 'Dividendes — Option barème IR (abattement 40 %)',
    status: 'cond',
    description:
      "Option au barème progressif de l'impôt sur le revenu après abattement de 40 % sur les dividendes éligibles (CGI art. 158-3-2°).",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL', 'Compte perso'],
    activityTypes: ['Toutes activités'],
    sourceLabel: 'BOFiP — CGI art. 158-3-2°',
    sourceUrl: 'https://bofip.impots.gouv.fr',
    legiArticleId: 'CGI-158-3-2',
    validUntil: '2026-12-31',
    executable: true,
    flowTypes: ['DIVIDENDES'],
    sourceActorTypes: ['SAS', 'Holding', 'SARL', 'EURL', 'SCI'],
    targetActorTypes: ['Compte perso'],
    conditions: [{ taxOption: 'BAREME' }],
    calculationType: 'PROGRESSIVE_BRACKETS',
    parameters: {
      abatementRate: 0.4,
      brackets: [
        { upTo: 11497, rate: 0 },
        { upTo: 29315, rate: 0.11 },
        { upTo: 83823, rate: 0.3 },
        { upTo: 180294, rate: 0.41 },
        { upTo: null, rate: 0.45 },
      ],
    },
    executionPriority: 50,
    taxDestination: 'ETAT_FISC',
  },
  {
    id: 'regle-is-reduit',
    title: 'IS PME — Taux réduit 15 % puis 25 %',
    status: 'ok',
    description:
      "15 % jusqu'à 42 500 € de bénéfice puis 25 % au-delà (CA < 10 M€, capital libéré détenu ≥ 75 % par personnes physiques).",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL', 'SCI'],
    activityTypes: ['Toutes activités'],
    sourceLabel: 'Légifrance — CGI art. 219 I-b',
    sourceUrl: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000046860587',
    legiArticleId: 'LEGIARTI000046860587',
    validUntil: '2026-12-31',
    executable: true,
    flowTypes: ['IS'],
    sourceActorTypes: ['SAS', 'Holding', 'SARL', 'EURL', 'SCI'],
    calculationType: 'PROGRESSIVE_BRACKETS',
    parameters: {
      brackets: [
        { upTo: 42500, rate: 0.15 },
        { upTo: null, rate: 0.25 },
      ],
    },
    executionPriority: 30,
    taxDestination: 'ETAT_FISC',
  },
  {
    id: 'regle-associes-50-50',
    title: 'Deux associés à 50/50',
    status: 'ok',
    description:
      "Salaires fixés librement par décision des associés ; dividendes toujours au prorata du capital, sauf actions de préférence prévues dans les statuts. Toute convention réglementée est approuvée par l'autre associé.",
    entityTypes: ['SAS', 'SARL'],
    activityTypes: ['Toutes activités'],
    sourceLabel: 'Légifrance — Code de commerce art. L227-10',
    sourceUrl: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000038799640',
    legiArticleId: 'LEGIARTI000038799640',
  },
  {
    id: 'regle-mere-fille',
    title: 'Régime mère-fille (QPFC 5 %)',
    status: 'ok',
    description:
      "5 % du capital au moins, détenu pendant 2 ans : 95 % des dividendes remontés sont exonérés ; seule la quote-part de frais et charges de 5 % est taxée à l'IS (1,25 % effectif).",
    entityTypes: ['Holding'],
    activityTypes: ['Holding / Gestion', 'Toutes activités'],
    sourceLabel: 'BOFiP — CGI art. 145 & 216',
    sourceUrl: 'https://bofip.impots.gouv.fr/bofip/1970-PGP.html',
    legiArticleId: 'CGI-145-216',
    executable: true,
    flowTypes: ['DIVIDENDES'],
    sourceActorTypes: ['SAS', 'SARL', 'EURL', 'SCI'],
    targetActorTypes: ['Holding'],
    conditions: [{ minHoldingPercent: 5, minHoldingYears: 2 }],
    calculationType: 'MERE_FILLE_QPFC',
    parameters: { qpfRate: 0.05, isRate: 0.25 },
    executionPriority: 40,
    taxDestination: 'ETAT_FISC',
  },
  {
    id: 'regle-dividendes-hors-mere-fille',
    title: 'Dividendes société → Holding hors mère-fille (IS 25 %)',
    status: 'cond',
    description:
      "Si la détention capitalistique est inférieure à 5 %, le régime mère-fille ne s'applique pas : les dividendes remontés sont intégralement soumis à l'IS chez la société bénéficiaire.",
    entityTypes: ['Holding', 'SAS'],
    activityTypes: ['Holding / Gestion', 'Toutes activités'],
    sourceLabel: 'BOFiP — CGI art. 216 (droit commun)',
    sourceUrl: 'https://bofip.impots.gouv.fr/bofip/1970-PGP.html',
    legiArticleId: 'CGI-216',
    executable: true,
    flowTypes: ['DIVIDENDES'],
    sourceActorTypes: ['SAS', 'SARL', 'EURL', 'SCI'],
    targetActorTypes: ['Holding', 'SAS', 'SARL'],
    conditions: [{ maxHoldingPercent: 5 }],
    calculationType: 'FIXED_RATE',
    parameters: { rate: 0.25 },
    executionPriority: 40,
    taxDestination: 'ETAT_FISC',
  },
  {
    id: 'regle-integration-fiscale',
    title: 'Intégration fiscale',
    status: 'cond',
    description:
      "Détention d'au moins 95 % du capital. Permet de compenser bénéfices et déficits entre une holding et sa filiale détenue à 95 %+.",
    entityTypes: ['Holding', 'SAS'],
    activityTypes: ['Holding / Gestion', 'Commerce / Horlogerie'],
    sourceLabel: 'BOFiP — CGI art. 223 A',
    sourceUrl: 'https://bofip.impots.gouv.fr/bofip/2233-PGP.html',
  },
  {
    id: 'regle-apport-cession',
    title: 'Apport-cession (art. 150-0 B ter)',
    status: 'ok',
    description:
      "Report d'imposition de la plus-value d'apport des titres à la holding ; en cas de revente dans les 3 ans, obligation de réinvestir 60 % du produit sous 2 ans.",
    entityTypes: ['Holding', 'Compte perso'],
    activityTypes: ['Holding / Gestion'],
    sourceLabel: 'Légifrance — CGI art. 150-0 B ter',
    sourceUrl: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000048807867',
  },
  {
    id: 'regle-ik',
    title: 'Indemnités kilométriques (IK)',
    status: 'cond',
    description:
      "Voiture personnelle, trajets professionnels réels, journal de bord et barème fiscal. Non cumulable avec une voiture de fonction.",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL'],
    activityTypes: ['Toutes activités', 'Conseil / Services'],
    sourceLabel: 'impots.gouv.fr — Barème kilométrique',
    sourceUrl: 'https://www.impots.gouv.fr/particulier/frais-de-transport',
    validUntil: '2026-12-31',
  },
  {
    id: 'regle-voiture-fonction',
    title: 'Voiture de fonction',
    status: 'cond',
    description:
      "TVA non récupérable. Amortissement déductible plafonné (30 000 € pour un véhicule électrique). Usage privé = avantage en nature (abattement spécifique pour l'électrique).",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL'],
    activityTypes: ['Toutes activités'],
    sourceLabel: 'BOSS — Avantages en nature véhicule',
    sourceUrl: 'https://boss.gouv.fr/portail/accueil/avantages-en-nature-et-frais-pro/avantages-en-nature.html',
    validUntil: '2027-12-31',
  },
  {
    id: 'regle-repas-affaires',
    title: "Repas d'affaires",
    status: 'cond',
    description:
      "Client ou prospect nommément identifié et objet professionnel noté sur le justificatif. Les repas pris seul ne sont pas déductibles en frais d'affaires.",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL'],
    activityTypes: ['Tech / SaaS', 'Conseil / Services', 'Commerce / Horlogerie'],
    sourceLabel: 'BOFiP — Frais de réception et de repas',
    sourceUrl: 'https://bofip.impots.gouv.fr',
  },
  {
    id: 'regle-cadeaux-clients',
    title: 'Cadeaux clients',
    status: 'cond',
    description:
      "TVA récupérable jusqu'à 73 € TTC par bénéficiaire et par an. Conserver la liste nominative des bénéficiaires.",
    entityTypes: ['SAS', 'SARL', 'EURL'],
    activityTypes: ['Tech / SaaS', 'Conseil / Services', 'Commerce / Horlogerie'],
    sourceLabel: 'BOFiP — TVA cadeaux de faible valeur',
    sourceUrl: 'https://bofip.impots.gouv.fr/bofip/1129-PGP.html',
    validUntil: '2026-12-31',
  },
  {
    id: 'regle-materiel-it',
    title: 'Téléphone, ordinateur & matériel',
    status: 'ok',
    description:
      "Achetés par la société et inscrits à l'actif (ou en charge sous 500 € HT). Un usage privé raisonnable des outils numériques ne constitue pas un avantage en nature.",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL'],
    activityTypes: ['Tech / SaaS', 'Conseil / Services', 'Toutes activités'],
    sourceLabel: 'BOSS — Outils NTIC',
    sourceUrl: 'https://boss.gouv.fr/portail/accueil/avantages-en-nature-et-frais-pro/avantages-en-nature.html',
  },
  {
    id: 'regle-teletravail',
    title: 'Allocation télétravail',
    status: 'ok',
    description:
      "Allocation forfaitaire exonérée de cotisations et d'IR jusqu'à 2,70 € par jour télétravaillé (59,40 € par mois, barème URSSAF).",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL'],
    activityTypes: ['Tech / SaaS', 'Conseil / Services'],
    sourceLabel: 'BOSS — Frais professionnels télétravail',
    sourceUrl: 'https://boss.gouv.fr/portail/accueil/avantages-en-nature-et-frais-pro/frais-professionnels.html',
    validUntil: '2026-12-31',
  },
  {
    id: 'regle-loyer-sci',
    title: "Loyer d'une SCI à la société d'exploitation",
    status: 'cond',
    description:
      "Loyer fixé au prix du marché, bail écrit et convention réglementée approuvée par les associés.",
    entityTypes: ['SCI', 'SAS', 'Holding'],
    activityTypes: ['Immobilier'],
    sourceLabel: 'BOFiP — Acte anormal de gestion',
    sourceUrl: 'https://bofip.impots.gouv.fr',
  },
  {
    id: 'regle-logement-fonction',
    title: 'Logement de fonction',
    status: 'cond',
    description:
      "Avantage en nature évalué au loyer de marché (ou forfaitaire selon conditions), soumis à cotisations sociales et à l'impôt sur le revenu.",
    entityTypes: ['SAS', 'Holding', 'SARL'],
    activityTypes: ['Immobilier', 'Toutes activités'],
    sourceLabel: 'BOSS — Avantage en nature logement',
    sourceUrl: 'https://boss.gouv.fr/portail/accueil/avantages-en-nature-et-frais-pro/avantages-en-nature.html',
    validUntil: '2026-12-31',
  },
  {
    id: 'regle-logement-sci',
    title: 'Logement dans la SCI par un associé',
    status: 'cond',
    description:
      "Loyer de marché effectivement payé par l'associé. L'occupation gratuite par un associé d'une SCI à l'IS constitue un acte anormal de gestion.",
    entityTypes: ['SCI'],
    activityTypes: ['Immobilier'],
    sourceLabel: 'BOFiP — SCI à l’IS et mise à disposition',
    sourceUrl: 'https://bofip.impots.gouv.fr',
  },
  {
    id: 'regle-meuble-sci-ir',
    title: "Location meublée en SCI à l'IR",
    status: 'no',
    description:
      "Au-delà de 10 % de recettes commerciales (location meublée), la SCI à l'IR bascule automatiquement à l'IS.",
    entityTypes: ['SCI'],
    activityTypes: ['Immobilier'],
    sourceLabel: 'BOFiP — CGI art. 206-2 (seuil 10 %)',
    sourceUrl: 'https://bofip.impots.gouv.fr/bofip/2023-PGP.html',
  },
  {
    id: 'regle-epargne-salariale',
    title: 'Épargne salariale (Intéressement & PEE)',
    status: 'later',
    description:
      "Dès qu'il existe au moins un salarié : intéressement exonéré d'IR s'il est placé sur le PEE, et abondement employeur jusqu'à 8 % du PASS.",
    entityTypes: ['SAS', 'SARL'],
    activityTypes: ['Toutes activités'],
    sourceLabel: 'URSSAF — Épargne salariale',
    sourceUrl: 'https://www.urssaf.fr',
    validUntil: '2026-12-31',
  },
  {
    id: 'regle-cesu',
    title: 'CESU préfinancé',
    status: 'later',
    description:
      "Doit être ouvert à tous les salariés selon les mêmes critères, dans la limite du plafond annuel. Réservé au seul dirigeant, il devient un avantage en nature.",
    entityTypes: ['SAS', 'SARL', 'EURL'],
    activityTypes: ['Toutes activités'],
    sourceLabel: 'URSSAF — Titres CESU préfinancés',
    sourceUrl: 'https://www.urssaf.fr',
    validUntil: '2026-12-31',
  },
  {
    id: 'regle-management-fees',
    title: 'Management fees',
    status: 'cond',
    description:
      "Exige une prestation réelle distincte du mandat social, un contrat écrit et un prix de marché. Risque de requalification en cas de double emploi.",
    entityTypes: ['Holding', 'SAS'],
    activityTypes: ['Holding / Gestion'],
    sourceLabel: 'Légifrance — Jurisprudence conventions intragroupe',
    sourceUrl: 'https://www.legifrance.gouv.fr',
  },
  {
    id: 'regle-pret-intersocietes',
    title: 'Prêt entre sociétés (convention de trésorerie)',
    status: 'no',
    description:
      "Uniquement autorisé entre sociétés liées par le capital (groupe), avec convention écrite et intérêts au taux de marché. Interdit entre deux sociétés sans lien capitalistique.",
    entityTypes: ['Holding', 'SAS', 'SCI', 'SARL'],
    activityTypes: ['Holding / Gestion', 'Commerce / Horlogerie'],
    sourceLabel: 'Légifrance — CMF art. L511-7',
    sourceUrl: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000038798033',
  },
  {
    id: 'regle-facture-electronique',
    title: 'Facturation électronique obligatoire',
    status: 'ok',
    description:
      "Réception obligatoire depuis le 01/09/2026, émission obligatoire pour les PME et micro-entreprises au 01/09/2027 (formats Factur-X, UBL ou CII via plateforme agréée).",
    entityTypes: ['SAS', 'Holding', 'SARL', 'EURL', 'SCI'],
    activityTypes: ['Toutes activités', 'Tech / SaaS', 'Conseil / Services', 'Commerce / Horlogerie'],
    sourceLabel: 'impots.gouv.fr — Réforme e-invoicing',
    sourceUrl: 'https://www.impots.gouv.fr/professionnel/facturation-electronique',
    validUntil: '2027-09-01',
  },
]

const CUSTOM_RULES_STORAGE_KEY = 'nexus_fiscal_rules_custom_v1'
const HIDDEN_DEFAULT_RULES_KEY = 'nexus_fiscal_rules_hidden_v1'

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

export function loadHiddenDefaultRuleIds(): string[] {
  try {
    const raw = localStorage.getItem(HIDDEN_DEFAULT_RULES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as string[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveHiddenDefaultRuleIds(ids: string[]): void {
  try {
    localStorage.setItem(HIDDEN_DEFAULT_RULES_KEY, JSON.stringify(ids))
  } catch {
    // ignore
  }
}
