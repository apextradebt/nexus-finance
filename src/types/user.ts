export const USER_ROLES = ['admin', 'manager', 'user', 'viewer'] as const
export type UserRole = (typeof USER_ROLES)[number]

export interface User {
  id: string
  identifiant: string
  role: UserRole
  nom: string
  prenom: string
  email: string
  numero: string
  entreprises: string[]
  actif: boolean
  doitChangerMotDePasse: boolean
  heuresParSemaine?: number
  maxTachesParalleles?: number
  horairesTravail?: string
  joursTravail?: number
  photoProfil?: string
  createdAt: string
  updatedAt: string
}

export interface CompanyMember {
  id: string
  userId: string
  identifiant: string
  name: string
  prenom: string
  nom: string
  role: UserRole | string
  email: string
  heuresParSemaine: number
  maxTachesParalleles: number
  horairesTravail: string
  joursTravail: number
  photoProfil?: string
}

export interface CreateUserPayload {
  identifiant: string
  motDePasseProvisoire: string
  role: UserRole
  nom: string
  prenom: string
  email: string
  numero?: string
  entreprises: string[]
  actif?: boolean
}

export interface UpdateUserPayload {
  role?: UserRole
  nom?: string
  prenom?: string
  email?: string
  numero?: string
  entreprises?: string[]
  actif?: boolean
  motDePasseProvisoire?: string
}

export const USER_ROLE_META: Record<
  UserRole,
  { label: string; description: string; badgeClass: string }
> = {
  admin: {
    label: 'Administrateur',
    description: 'Accès complet, gestion des utilisateurs et des droits',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
  },
  manager: {
    label: 'Manager',
    description: 'Pilotage des sociétés, factures et règles fiscales',
    badgeClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30',
  },
  user: {
    label: 'Utilisateur',
    description: 'Accès standard aux projets et entreprises assignés',
    badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
  },
  viewer: {
    label: 'Lecteur',
    description: 'Consultation seule des données et documents',
    badgeClass: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
  },
}
