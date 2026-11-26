/*
 * Modèle de gestion des flux, enregistré avec l'arborescence dans Nextcloud (champ flowModel).
 * Les identifiants sont ceux des blocs de l'arborescence (personnes, holdings, sociétés, SCI).
 */

export interface AvantageChoisi {
  actif: boolean
  /** Paramètres propres à l'avantage (coût annuel, nombre de jours, km…). */
  valeurs?: Record<string, number>
}

export interface SituationPersonnelle {
  /** Parts fiscales du foyer (1 = célibataire, 2 = couple, +0,5 par enfant…). */
  partsFiscales: number
  /** Revenu net imposable du foyer hors groupe (salaire du conjoint, autres revenus…). */
  autresRevenus: number
  /** Net annuel minimum que la personne veut toucher (0 = tout laisser dans les sociétés). */
  besoinNetAnnuel: number
  /** Dividendes imposés au barème (abattement 40 %) au lieu du PFU. */
  optionBareme: boolean
  /** Salaire de base garanti, en net mensuel (l'optimiseur peut verser plus, jamais moins). */
  salaireBaseNetMensuel?: number
  /** Société qui peut rémunérer la personne (président / dirigeant). Vide = aucune. */
  dirigeantDe?: string
  avantages: Record<string, AvantageChoisi>
}

export interface ParametresSociete {
  /** Société opérationnelle autre que la société de base : résultat avant IS (estimation annuelle). */
  resultatAvantIs?: number
  /** Charges propres (holding, SCI) : comptable, banque, frais divers. */
  chargesPropres?: number
  /** Holding : facture des prestations réelles (management fees) à la société de base. */
  facturePrestations?: boolean
  /** Holding : plafond de management fees jugé défendable (€/an HT). */
  plafondPrestations?: number
  /** SCI : loyer annuel payé par la société de base. */
  loyerAnnuel?: number
  regimeSci?: 'IR' | 'IS'
  /** SCI à l'IS : amortissement annuel du bien. */
  amortissement?: number
  /** Montant minimum que cette société garde chaque année (après IS). */
  reserveMinimum?: number
}

/** Décisions que l'optimiseur peut ajuster (ou que l'utilisateur règle à la main). */
export interface Leviers {
  /** Salaire brut annuel versé par la société dont la personne est dirigeante. */
  salaires: Record<string, number>
  /** Management fees annuels HT facturés par chaque holding à la société de base. */
  prestations: Record<string, number>
  /** Part du résultat net distribuée en dividendes (0 à 1), par société (objectif « garder »). */
  distribution: Record<string, number>
  /** Montant gardé par chaque société après IS (objectif « distribuer ») ; le reste est distribué. */
  reserves?: Record<string, number>
}

/**
 * distribuer : les associés ne touchent que leur salaire ; la société de base garde sa réserve
 *              et tout le reste remonte dans les holdings, qui le gardent ;
 * garder     : on garde le maximum dans les sociétés, en ne versant que le besoin des associés.
 */
export type ObjectifFlux = 'distribuer' | 'garder'

export interface FlowModel {
  version: 1
  baseNodeId?: string
  chiffreAffaires: number
  chargesExternes: number
  objectif?: ObjectifFlux
  /** Objectif « distribuer » : argent que la société de base garde chaque année (après IS). */
  reserveGroupe?: number
  /** parts[societe][detenteur] = pourcentage (0–100). */
  parts: Record<string, Record<string, number>>
  societes: Record<string, ParametresSociete>
  personnes: Record<string, SituationPersonnelle>
  leviers: Leviers
  /** Réglages précédents, pour revenir en arrière après « Optimiser » (le plus récent en dernier). */
  historiqueLeviers?: { leviers: Leviers; label: string; date: string }[]
}

export type RoleActeur = 'personne' | 'holding' | 'societe' | 'sci' | 'autre'

export interface ActeurFlux {
  id: string
  nom: string
  role: RoleActeur
}

export type TypeFlux =
  | 'ca'
  | 'salaire'
  | 'prestations'
  | 'loyer'
  | 'dividende'
  | 'foncier'
  | 'avantage'
  | 'impot'

export interface FluxCalcule {
  id: string
  source: string
  target: string
  type: TypeFlux
  montant: number
  label: string
}

export interface ResultatSociete {
  id: string
  nom: string
  role: RoleActeur
  produits: number
  charges: number
  resultatAvantIs: number
  is: number
  dividendesVerses: number
  tresorerieConservee: number
}

export interface ResultatPersonne {
  id: string
  nom: string
  salaireNet: number
  dividendesNets: number
  revenusFonciersNets: number
  avantagesValeur: number
  ir: number
  prelevementsSociaux: number
  cotisations: number
  netDisponible: number
  besoinNetAnnuel: number
  manque: number
}

export interface TotauxSimulation {
  /** Réserve que la société de base doit garder (objectif « distribuer », 0 sinon). */
  reserveVisee: number
  /** Part de cette réserve que la société de base n'arrive pas à garder. */
  reserveManquante: number
  /** Ce que la société de base garde au-delà de sa réserve (devrait remonter aux holdings). */
  reserveExcedent: number
  /** Trésorerie gardée dans les holdings. */
  holdings: number
  is: number
  ir: number
  prelevementsSociaux: number
  cotisations: number
  totalPrelevements: number
  netEntreprises: number
  netPersonnes: number
  netGroupe: number
  /** Prélèvements / richesse créée (CA − charges externes). */
  tauxGlobal: number
}

export interface ResultatSimulation {
  flux: FluxCalcule[]
  societes: Record<string, ResultatSociete>
  personnes: Record<string, ResultatPersonne>
  totaux: TotauxSimulation
  alertes: string[]
}

export const ETAT_NODE_ID = '__etat__'
