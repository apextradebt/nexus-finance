import {
  ArborescenceEdgeDto,
  ArborescenceNodeDto,
  CompanyRuleDto,
  CompanyTransactionDto,
  DocCategoryValue,
  EntityTypeValue,
} from './dto/company.dto';

export interface StoredDocumentMeta {
  category: DocCategoryValue;
  amountTTC: number;
  date: string;
  revolutMatched: boolean;
  matchedTransactionId?: string;
}

export interface StoredCompanyMetadata {
  id: string;
  name: string;
  slug: string;
  type: EntityTypeValue;
  manager: string;
  capital: number;
  taxRegime: string;
  revolutIban: string;
  revolutBalance: number;
  taxRate: number;
  parentEntityId?: string;
  description?: string;
  rules: CompanyRuleDto[];
  transactions: CompanyTransactionDto[];
  documentMeta: Record<string, StoredDocumentMeta>;
  createdAt: string;
  updatedAt: string;
}

export const INITIAL_COMPANIES_SEED: Omit<
  StoredCompanyMetadata,
  'createdAt' | 'updatedAt'
>[] = [
  {
    id: 'ent-holding',
    name: 'Holding Nexus',
    slug: 'holding-nexus',
    type: 'Holding',
    manager: 'Marc Delattre',
    capital: 500000,
    taxRegime: 'IS - Régime Mère-Fille',
    revolutIban: 'FR76 1005 7000 0123 4567 8901 234',
    revolutBalance: 485200,
    taxRate: 1.25,
    description:
      'Société mère animatrice du groupe, détenant les participations des filiales opérationnelles et immobilières.',
    rules: [
      {
        id: 'rule-h1',
        entityId: 'ent-holding',
        title: 'Quote-part de frais et charges Mère-Fille (5%)',
        category: 'legal',
        type: 'Fiscalité groupe',
        value: '1.25% IS effectif',
        active: true,
        description:
          'Exonération à 95% des dividendes reçus des filiales détenues à plus de 5% depuis au moins 2 ans.',
      },
      {
        id: 'rule-h2',
        entityId: 'ent-holding',
        title: 'Convention de trésorerie centralisée',
        category: 'custom',
        type: 'Cash pooling',
        value: 'Taux BCE + 1.5%',
        active: true,
        description:
          'Optimisation et avances de trésorerie rémunérées entre la Holding et les sociétés filles.',
      },
    ],
    transactions: [
      {
        id: 'tx-06',
        entityId: 'ent-holding',
        date: '20 Nov 2026',
        counterparty: 'Dividendes SAS Informatique (Mère-Fille)',
        amount: 100000,
        type: 'credit',
        category: 'Dividendes exonérés 95%',
        status: 'Rapproché',
        matchedDocumentName: 'Distribution_Dividendes_2026.pdf',
      },
      {
        id: 'tx-07',
        entityId: 'ent-holding',
        date: '18 Nov 2026',
        counterparty: "Apport SCI Patrimoine (Compte courant d'associé)",
        amount: -60000,
        type: 'debit',
        category: 'Réinvestissement immobilier',
        status: 'Rapproché',
        matchedDocumentName: 'Convention_Pret_SCI_Nexus.pdf',
      },
    ],
    documentMeta: {},
  },
  {
    id: 'ent-sas-info',
    name: 'SAS Informatique',
    slug: 'sas-informatique',
    type: 'SAS',
    manager: 'Sophie Martin',
    capital: 100000,
    taxRegime: 'IS Standard',
    revolutIban: 'FR76 1005 7000 0234 5678 9012 345',
    revolutBalance: 142850,
    taxRate: 25,
    parentEntityId: 'ent-holding',
    description:
      "Services d'ingénierie logicielle, intégration cloud et cybersécurité pour grands comptes.",
    rules: [
      {
        id: 'rule-l1',
        entityId: 'ent-sas-info',
        title: 'Exonération Régime Mère-Fille (95%)',
        category: 'legal',
        type: 'Fiscalité des dividendes',
        value: '95% exonéré (quote-part 5%)',
        active: true,
        description:
          "Art. 145 et 216 du CGI. Les dividendes versés à la Holding sont exonérés à 95% d'impôt sur les sociétés.",
      },
      {
        id: 'rule-l2',
        entityId: 'ent-sas-info',
        title: 'TVA 20% collectée et autoliquidation UE',
        category: 'legal',
        type: 'Taxes indirectes',
        value: '20% Normal / 0% Intra-UE',
        active: true,
        description:
          'Déclaration mensuelle CA3 avec rapprochement automatique des débits Revolut.',
      },
      {
        id: 'rule-l3',
        entityId: 'ent-sas-info',
        title: 'Plafond amortissement véhicule électrique',
        category: 'legal',
        type: 'Amortissement fiscal',
        value: '30 000 € / véhicule',
        active: true,
        description:
          'Déductibilité maximale fiscale pour les flottes professionnelles zéro émission.',
      },
      {
        id: 'rule-c1',
        entityId: 'ent-sas-info',
        title: 'Remontée management fees 15% vers Holding',
        category: 'custom',
        type: 'Convention intra-groupe',
        value: '15% du CA HT mensuel',
        active: true,
        description:
          'Rémunération des prestations stratégiques, juridiques et IT fournies par la société mère.',
      },
      {
        id: 'rule-c2',
        entityId: 'ent-sas-info',
        title: 'Alerte trésorerie basse < 15 000 €',
        category: 'custom',
        type: 'Sécurité de trésorerie',
        value: 'Seuil minimum 15 000 €',
        active: true,
        description:
          'Notification push et email aux gérants en cas de passage sous le seuil de sécurité opérationnel.',
      },
      {
        id: 'rule-c3',
        entityId: 'ent-sas-info',
        title: 'Validation double gérance dépenses > 10 000 €',
        category: 'custom',
        type: 'Gouvernance & Dépenses',
        value: 'Plafond 10 000 €',
        active: true,
        description:
          "Tout paiement sortant dépassant 10 000 € nécessite l'approbation conjointe du gérant et du trésorier.",
      },
    ],
    transactions: [
      {
        id: 'tx-01',
        entityId: 'ent-sas-info',
        date: '21 Nov 2026',
        counterparty: 'Client Apex Dynamics Corp',
        amount: 38400,
        type: 'credit',
        category: 'Virement commercial',
        status: 'Rapproché',
        matchedDocumentName: 'FAC-2026-118_ApexDynamics.pdf',
      },
      {
        id: 'tx-02',
        entityId: 'ent-sas-info',
        date: '19 Nov 2026',
        counterparty: 'AWS Cloud Services EMEA',
        amount: -4250,
        type: 'debit',
        category: 'Hébergement & Cloud',
        status: 'Rapproché',
        matchedDocumentName: 'AWS_Billing_Nov2026.pdf',
      },
      {
        id: 'tx-03',
        entityId: 'ent-sas-info',
        date: '16 Nov 2026',
        counterparty: 'Datadog France SAS',
        amount: -1890,
        type: 'debit',
        category: 'Monitoring & Observabilité',
        status: 'Rapproché',
        matchedDocumentName: 'Datadog_Invoice_Q4.pdf',
      },
      {
        id: 'tx-04',
        entityId: 'ent-sas-info',
        date: '14 Nov 2026',
        counterparty: 'Holding Nexus (Management Fees)',
        amount: -15000,
        type: 'debit',
        category: 'Frais de gestion intra-groupe',
        status: 'Rapproché',
        matchedDocumentName: 'Nexus_ManagementFees_Nov.pdf',
      },
      {
        id: 'tx-05',
        entityId: 'ent-sas-info',
        date: '10 Nov 2026',
        counterparty: 'Client Solaria Tech',
        amount: 24600,
        type: 'credit',
        category: 'Acompte projet',
        status: 'En attente',
      },
    ],
    documentMeta: {},
  },
  {
    id: 'ent-sas-horlogerie',
    name: 'SAS Horlogerie',
    slug: 'sas-horlogerie',
    type: 'SAS',
    manager: 'Alexandre Roux',
    capital: 150000,
    taxRegime: 'IS Standard',
    revolutIban: 'FR76 1005 7000 0345 6789 0123 456',
    revolutBalance: 98400,
    taxRate: 25,
    parentEntityId: 'ent-holding',
    description:
      'Conception et fabrication de composants horlogers de haute précision et mécanique de pointe.',
    rules: [
      {
        id: 'rule-hor-1',
        entityId: 'ent-sas-horlogerie',
        title: 'Crédit Impôt Recherche & Métiers d’Art',
        category: 'legal',
        type: 'Crédit fiscal',
        value: '30% dépenses R&D',
        active: true,
        description:
          'Déduction fiscale sur le prototypage micromécanique et horloger.',
      },
    ],
    transactions: [],
    documentMeta: {},
  },
  {
    id: 'ent-sci',
    name: 'SCI Patrimoine',
    slug: 'sci-patrimoine',
    type: 'SCI',
    manager: 'Marc Delattre',
    capital: 50000,
    taxRegime: 'IS Standard',
    revolutIban: 'FR76 1005 7000 0456 7890 1234 567',
    revolutBalance: 260000,
    taxRate: 15,
    parentEntityId: 'ent-holding',
    description:
      "Détention et gestion du patrimoine immobilier d'exploitation et foncier professionnel du groupe.",
    rules: [
      {
        id: 'rule-sci-1',
        entityId: 'ent-sci',
        title: 'Amortissement comptable des murs commerciaux',
        category: 'legal',
        type: 'Immobilier IS',
        value: 'Linéaire sur 25 ans',
        active: true,
        description:
          'Réduction du résultat imposable de la SCI par amortissement des locaux professionnels.',
      },
    ],
    transactions: [],
    documentMeta: {},
  },
];

export const INITIAL_ARBORESCENCE_NODES: ArborescenceNodeDto[] = [
  {
    id: 'client-input',
    position: { x: 40, y: 40 },
    label: "Flux d'entrée client",
    category: 'client',
    badge: 'Entrée',
    amount: 100000,
    subtitle: 'Simulation mensuelle',
  },
  {
    id: 'ent-holding',
    entityId: 'ent-holding',
    position: { x: 340, y: 30 },
    label: 'Holding Nexus',
    category: 'holding',
    badge: 'Mère',
    amount: 485200,
    subtitle: 'IS : 1.25% (Mère-Fille)',
  },
  {
    id: 'dirigeant',
    position: { x: 660, y: 40 },
    label: 'Marc Delattre',
    category: 'person',
    badge: 'Dirigeant',
    subtitle: 'Dirigeant Associé',
    tag: 'Dividendes + Salaire',
  },
  {
    id: 'ent-sas-info',
    entityId: 'ent-sas-info',
    position: { x: 60, y: 300 },
    label: 'SAS Informatique',
    category: 'company',
    badge: 'SAS',
    amount: 142850,
    subtitle: 'IS Standard : 25%',
    tag: 'Prestations IT',
  },
  {
    id: 'ent-sas-horlogerie',
    entityId: 'ent-sas-horlogerie',
    position: { x: 350, y: 300 },
    label: 'SAS Horlogerie',
    category: 'company',
    badge: 'SAS',
    amount: 98400,
    subtitle: 'IS Standard : 25%',
    tag: 'Horlogerie',
  },
  {
    id: 'ent-sci',
    entityId: 'ent-sci',
    position: { x: 640, y: 300 },
    label: 'SCI Patrimoine',
    category: 'asset',
    badge: 'SCI',
    amount: 260000,
    subtitle: "Immobilier d'exploitation",
    tag: 'Patrimoine',
  },
];

export const INITIAL_ARBORESCENCE_EDGES: ArborescenceEdgeDto[] = [
  {
    id: 'e-sasinfo-holding',
    source: 'ent-sas-info',
    target: 'ent-holding',
    sourceHandle: 'top',
    targetHandle: 'bottom',
    flowType: 'Dividendes 95% exo',
    color: '#6366F1',
    lineStyle: 'dashed',
    curveType: 'default',
    animated: true,
  },
  {
    id: 'e-sashorlo-holding',
    source: 'ent-sas-horlogerie',
    target: 'ent-holding',
    sourceHandle: 'top',
    targetHandle: 'bottom',
    flowType: 'Remontée dividendes',
    color: '#6366F1',
    lineStyle: 'dashed',
    curveType: 'default',
    animated: true,
  },
  {
    id: 'e-holding-sci',
    source: 'ent-holding',
    target: 'ent-sci',
    sourceHandle: 'bottom',
    targetHandle: 'top',
    flowType: 'Réinvestissement',
    color: '#10B981',
    lineStyle: 'dashed',
    curveType: 'default',
    animated: true,
  },
  {
    id: 'e-holding-dirigeant',
    source: 'ent-holding',
    target: 'dirigeant',
    sourceHandle: 'right',
    targetHandle: 'left',
    flowType: 'Rémunération',
    color: '#8B5CF6',
    lineStyle: 'dotted',
    curveType: 'default',
    animated: true,
  },
];

/*
 * Données de départ réelles (COMPANIES_SEED=nexus) : Nexus Intelligence détenue 50/50 par Tom et Rémy,
 * sans transactions ni soldes fictifs. Utilisé par le déploiement sur le Mac (deploy/mac).
 */
export const NEXUS_COMPANIES_SEED: Omit<
  StoredCompanyMetadata,
  'createdAt' | 'updatedAt'
>[] = [
  {
    id: 'ent-nexus',
    name: 'Nexus Intelligence',
    slug: 'nexus-intelligence',
    type: 'SAS',
    manager: 'Tom & Rémy',
    capital: 0,
    taxRegime: 'IS Standard',
    revolutIban: '',
    revolutBalance: 0,
    taxRate: 25,
    description:
      'Plateforme SaaS d’intelligence artificielle : pricing, analyse de marché et valorisation d’équipements électroniques. Capital et IBAN à compléter.',
    rules: [
      {
        id: 'rule-nexus-is',
        entityId: 'ent-nexus',
        title: 'Impôt sur les sociétés',
        category: 'legal',
        type: 'IS',
        value: '15 % jusqu’à 42 500 €, puis 25 %',
        active: true,
        description:
          'CGI art. 219. Taux réduit si CA < 10 M€, capital entièrement libéré et détenu à 75 % au moins par des personnes physiques.',
      },
      {
        id: 'rule-nexus-pfu',
        entityId: 'ent-nexus',
        title: 'Dividendes versés aux associés personnes physiques',
        category: 'legal',
        type: 'Fiscalité des dividendes',
        value: 'PFU 31,4 % (12,8 % IR + 18,6 % PS)',
        active: true,
        description:
          "CGI art. 200 A. Option globale possible pour le barème de l'IR avec abattement de 40 %.",
      },
    ],
    transactions: [],
    documentMeta: {},
  },
];

export const NEXUS_ARBORESCENCE_NODES: ArborescenceNodeDto[] = [
  {
    id: 'associe-tom',
    position: { x: 40, y: 40 },
    label: 'Tom',
    category: 'person',
    badge: 'Associé',
    subtitle: '50 % de Nexus Intelligence',
  },
  {
    id: 'associe-remy',
    position: { x: 440, y: 40 },
    label: 'Rémy',
    category: 'person',
    badge: 'Associé',
    subtitle: '50 % de Nexus Intelligence',
  },
  {
    id: 'ent-nexus',
    entityId: 'ent-nexus',
    position: { x: 240, y: 300 },
    label: 'Nexus Intelligence',
    category: 'company',
    badge: 'SAS',
    amount: 0,
    subtitle: 'IS Standard : 25%',
  },
];

export const NEXUS_ARBORESCENCE_EDGES: ArborescenceEdgeDto[] = [
  {
    id: 'e-tom-nexus',
    source: 'associe-tom',
    target: 'ent-nexus',
    sourceHandle: 'bottom',
    targetHandle: 'top',
    flowType: 'Détention',
    amount: '50 %',
    color: '#94A3B8',
    lineStyle: 'solid',
    curveType: 'default',
    animated: false,
  },
  {
    id: 'e-remy-nexus',
    source: 'associe-remy',
    target: 'ent-nexus',
    sourceHandle: 'bottom',
    targetHandle: 'top',
    flowType: 'Détention',
    amount: '50 %',
    color: '#94A3B8',
    lineStyle: 'solid',
    curveType: 'default',
    animated: false,
  },
];
