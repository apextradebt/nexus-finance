export const AVATAR_PRESETS = [
    'https://i.pravatar.cc/120?img=47',
    'https://i.pravatar.cc/120?img=12',
    'https://i.pravatar.cc/120?img=32',
    'https://i.pravatar.cc/120?img=68',
]
export interface UserProfileData {
    fullName: string
    role: string
    email: string
    phone: string
    company: string
    avatar: string
    bio: string
}

export interface PersonalPnLEntry {
    id: string
    label: string
    category: string
    date: string
    amount: number // > 0 = gain, < 0 = perte
}

export const DEFAULT_ENTRIES: PersonalPnLEntry[] = [
]

export const MONTHLY_HISTORY = [
    { month: 'Jan', gains: 0, pertes: 0 },
    { month: 'Fév', gains: 0, pertes: 0 },
    { month: 'Mar', gains: 0, pertes: 0 },
    { month: 'Avr', gains: 0, pertes: 0 },
    { month: 'Mai', gains: 0, pertes: 0 },
    { month: 'Juin', gains: 0, pertes: 0 },
    { month: 'Juil', gains: 0, pertes: 0 },
    { month: 'Août', gains: 0, pertes: 0 },
    { month: 'Sep', gains: 0, pertes: 0 },
    { month: 'Oct', gains: 0, pertes: 0 },
    { month: 'Nov', gains: 0, pertes: 0 },
    { month: 'Déc', gains: 0, pertes: 0 },
]

export const PROFILE_STORAGE_KEY = 'nexus_finance_profile_v1'
export const PNL_STORAGE_KEY = 'nexus_finance_personal_pnl_v1'

export const DEFAULT_PROFILE: UserProfileData = {
    fullName: 'Romain Puig',
    role: 'Fondateur & Directeur Financier',
    email: 'romain@nexus-finance.io',
    phone: '+33 6 42 18 90 54',
    company: 'Nexus Finance',
    avatar: AVATAR_PRESETS[0],
    bio: 'Gestion de portefeuille, pilotage financier et suivi des performances personnelles.',
}

