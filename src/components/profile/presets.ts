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
    { id: 'pnl-1', label: 'Dividendes Q4', category: 'Actions', date: '2026-11-24', amount: 3450 },
    { id: 'pnl-2', label: 'Position ETF S&P 500', category: 'ETF', date: '2026-11-18', amount: 4820 },
    { id: 'pnl-3', label: 'Stop-loss Tech US', category: 'Trading', date: '2026-11-12', amount: -1640 },
    { id: 'pnl-4', label: 'Mission conseil finance', category: 'Revenus', date: '2026-11-05', amount: 2900 },
    { id: 'pnl-5', label: 'Correction Crypto BTC', category: 'Crypto', date: '2026-10-28', amount: -2150 },
    { id: 'pnl-6', label: 'Plus-value PEA', category: 'Actions', date: '2026-10-14', amount: 5100 },
]

export const MONTHLY_HISTORY = [
    { month: 'Jan', gains: 4200, pertes: 1350 },
    { month: 'Fév', gains: 3800, pertes: 2100 },
    { month: 'Mar', gains: 5600, pertes: 1400 },
    { month: 'Avr', gains: 4950, pertes: 2850 },
    { month: 'Mai', gains: 6100, pertes: 1900 },
    { month: 'Juin', gains: 5300, pertes: 2400 },
    { month: 'Juil', gains: 4400, pertes: 3100 },
    { month: 'Août', gains: 3900, pertes: 1650 },
    { month: 'Sep', gains: 5850, pertes: 2200 },
    { month: 'Oct', gains: 6400, pertes: 2150 },
    { month: 'Nov', gains: 7250, pertes: 1640 },
    { month: 'Déc', gains: 5900, pertes: 1800 },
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

