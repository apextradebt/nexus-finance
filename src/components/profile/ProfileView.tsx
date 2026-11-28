import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Briefcase,
  Check,
  Edit3,
  LogOut,
  Mail,
  Phone,
  Plus,
  TrendingDown,
  TrendingUp,
  User,
  Wallet,
  X,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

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

const AVATAR_PRESETS = [
  'https://i.pravatar.cc/120?img=47',
  'https://i.pravatar.cc/120?img=12',
  'https://i.pravatar.cc/120?img=32',
  'https://i.pravatar.cc/120?img=68',
]

const DEFAULT_PROFILE: UserProfileData = {
  fullName: 'Romain Puig',
  role: 'Fondateur & Directeur Financier',
  email: 'romain@nexus-finance.io',
  phone: '+33 6 42 18 90 54',
  company: 'Nexus Finance',
  avatar: AVATAR_PRESETS[0],
  bio: 'Gestion de portefeuille, pilotage financier et suivi des performances personnelles.',
}

const DEFAULT_ENTRIES: PersonalPnLEntry[] = [
  { id: 'pnl-1', label: 'Dividendes Q4', category: 'Actions', date: '2026-11-24', amount: 3450 },
  { id: 'pnl-2', label: 'Position ETF S&P 500', category: 'ETF', date: '2026-11-18', amount: 4820 },
  { id: 'pnl-3', label: 'Stop-loss Tech US', category: 'Trading', date: '2026-11-12', amount: -1640 },
  { id: 'pnl-4', label: 'Mission conseil finance', category: 'Revenus', date: '2026-11-05', amount: 2900 },
  { id: 'pnl-5', label: 'Correction Crypto BTC', category: 'Crypto', date: '2026-10-28', amount: -2150 },
  { id: 'pnl-6', label: 'Plus-value PEA', category: 'Actions', date: '2026-10-14', amount: 5100 },
]

const MONTHLY_HISTORY = [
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

const PROFILE_STORAGE_KEY = 'nexus_finance_profile_v1'
const PNL_STORAGE_KEY = 'nexus_finance_personal_pnl_v1'

function loadProfile(): UserProfileData {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY)
    if (!raw) return DEFAULT_PROFILE
    return { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as Partial<UserProfileData>) }
  } catch {
    return DEFAULT_PROFILE
  }
}

function loadEntries(): PersonalPnLEntry[] {
  try {
    const raw = localStorage.getItem(PNL_STORAGE_KEY)
    if (!raw) return DEFAULT_ENTRIES
    const parsed = JSON.parse(raw) as PersonalPnLEntry[]
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ENTRIES
  } catch {
    return DEFAULT_ENTRIES
  }
}

function formatEur(value: number, showSign = false): string {
  const abs = Math.abs(value).toLocaleString('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
  if (value < 0) return `- ${abs} €`
  if (showSign && value > 0) return `+ ${abs} €`
  return `${abs} €`
}

interface ProfileViewProps {
  theme: 'light' | 'dark'
  onLogout: () => void
  onAvatarChange?: (avatarUrl: string) => void
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  theme,
  onLogout,
  onAvatarChange,
}) => {
  const isDark = theme === 'dark'

  const [profile, setProfile] = useState<UserProfileData>(loadProfile)
  const [draft, setDraft] = useState<UserProfileData>(profile)
  const [isEditing, setIsEditing] = useState(false)
  const [savedFeedback, setSavedFeedback] = useState(false)

  const [entries, setEntries] = useState<PersonalPnLEntry[]>(loadEntries)
  const [range, setRange] = useState<'6m' | '12m'>('6m')

  const [showAddForm, setShowAddForm] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [newCategory, setNewCategory] = useState('Actions')
  const [newType, setNewType] = useState<'gain' | 'perte'>('gain')
  const [newAmount, setNewAmount] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
    } catch {
      // ignore
    }
    onAvatarChange?.(profile.avatar)
  }, [profile, onAvatarChange])

  useEffect(() => {
    try {
      localStorage.setItem(PNL_STORAGE_KEY, JSON.stringify(entries))
    } catch {
      // ignore
    }
  }, [entries])

  const stats = useMemo(() => {
    const baseGains = MONTHLY_HISTORY.reduce((sum, m) => sum + m.gains, 0)
    const basePertes = MONTHLY_HISTORY.reduce((sum, m) => sum + m.pertes, 0)

    const extraEntries = entries.slice(0, Math.max(0, entries.length - DEFAULT_ENTRIES.length))
    const extraGains = extraEntries
      .filter((e) => e.amount > 0)
      .reduce((sum, e) => sum + e.amount, 0)
    const extraPertes = extraEntries
      .filter((e) => e.amount < 0)
      .reduce((sum, e) => sum + Math.abs(e.amount), 0)

    const totalGains = baseGains + extraGains
    const totalPertes = basePertes + extraPertes
    const netPnL = totalGains - totalPertes

    const winningCount = entries.filter((e) => e.amount > 0).length
    const winRate = entries.length > 0 ? Math.round((winningCount / entries.length) * 100) : 0

    return { totalGains, totalPertes, netPnL, winRate }
  }, [entries])

  const chartData = useMemo(() => {
    const slice = range === '6m' ? MONTHLY_HISTORY.slice(-6) : MONTHLY_HISTORY
    const extraEntries = entries.slice(0, Math.max(0, entries.length - DEFAULT_ENTRIES.length))
    const extraGains = extraEntries
      .filter((e) => e.amount > 0)
      .reduce((sum, e) => sum + e.amount, 0)
    const extraPertes = extraEntries
      .filter((e) => e.amount < 0)
      .reduce((sum, e) => sum + Math.abs(e.amount), 0)

    return slice.map((item, idx) =>
      idx === slice.length - 1
        ? { ...item, gains: item.gains + extraGains, pertes: item.pertes + extraPertes }
        : item,
    )
  }, [range, entries])

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    setProfile(draft)
    setIsEditing(false)
    setSavedFeedback(true)
    window.setTimeout(() => setSavedFeedback(false), 2000)
  }

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault()
    const numeric = Number.parseFloat(newAmount.replace(',', '.'))
    if (!newLabel.trim() || Number.isNaN(numeric) || numeric <= 0) return

    const signedAmount = newType === 'gain' ? Math.abs(numeric) : -Math.abs(numeric)
    const today = new Date().toISOString().slice(0, 10)
    const created: PersonalPnLEntry = {
      id: `pnl-${Date.now()}`,
      label: newLabel.trim(),
      category: newCategory,
      date: today,
      amount: signedAmount,
    }
    setEntries((prev) => [created, ...prev])
    setNewLabel('')
    setNewAmount('')
    setShowAddForm(false)
  }

  const cardClass = `rounded-[28px] p-6 backdrop-blur-xl transition-colors duration-300 ${
    isDark
      ? 'bg-slate-900/80 border border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.45)] text-slate-100'
      : 'bg-white/85 border border-white/80 shadow-[0_8px_32px_rgba(15,23,42,0.07)] text-slate-900'
  }`

  const subtleText = isDark ? 'text-slate-400' : 'text-slate-500'
  const inputClass = `w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition ${
    isDark
      ? 'border-slate-700 bg-slate-800/80 text-white focus:border-indigo-400'
      : 'border-slate-200 bg-white text-slate-900 focus:border-indigo-500'
  }`

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex-1 overflow-y-auto px-6 pb-8 pt-2"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top Profile Card */}
        <section className={cardClass}>
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex flex-wrap items-center gap-5">
              <div className="relative">
                <img
                  src={isEditing ? draft.avatar : profile.avatar}
                  alt={profile.fullName}
                  className="h-20 w-20 rounded-full object-cover ring-4 ring-indigo-500/25"
                />
                <span
                  title="Connecté"
                  className="absolute bottom-0.5 right-0.5 h-4 w-4 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-bold tracking-tight">{profile.fullName}</h1>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
                    Session active
                  </span>
                  {savedFeedback && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold text-indigo-500">
                      <Check size={12} /> Profil mis à jour
                    </span>
                  )}
                </div>
                <p className={`mt-0.5 text-sm font-medium ${subtleText}`}>{profile.role}</p>
                <div className={`mt-2 flex flex-wrap items-center gap-4 text-xs ${subtleText}`}>
                  <span className="inline-flex items-center gap-1.5">
                    <Mail size={13} /> {profile.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={13} /> {profile.phone}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase size={13} /> {profile.company}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setDraft(profile)
                  setIsEditing((prev) => !prev)
                }}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold transition ${
                  isDark
                    ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                }`}
              >
                {isEditing ? <X size={14} /> : <Edit3 size={14} />}
                {isEditing ? 'Annuler' : 'Modifier mes infos'}
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-2 rounded-2xl bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-500 hover:text-white"
              >
                <LogOut size={14} />
                Se déconnecter
              </button>
            </div>
          </div>

          {!isEditing && profile.bio && (
            <p className={`mt-4 text-sm ${subtleText}`}>{profile.bio}</p>
          )}

          {/* Inline Edit Profile Form */}
          {isEditing && (
            <form
              onSubmit={handleSaveProfile}
              className={`mt-6 space-y-4 border-t pt-5 ${
                isDark ? 'border-slate-700/60' : 'border-slate-200/80'
              }`}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className={`text-xs font-medium ${subtleText}`}>Choisir un avatar :</span>
                {AVATAR_PRESETS.map((url) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, avatar: url }))}
                    className={`h-10 w-10 overflow-hidden rounded-full ring-2 transition ${
                      draft.avatar === url
                        ? 'scale-105 ring-indigo-500'
                        : 'ring-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt="Avatar preset" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={`mb-1 block text-xs font-medium ${subtleText}`}>
                    Nom complet
                  </label>
                  <input
                    type="text"
                    value={draft.fullName}
                    onChange={(e) => setDraft((prev) => ({ ...prev, fullName: e.target.value }))}
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Poste / Rôle</label>
                  <input
                    type="text"
                    value={draft.role}
                    onChange={(e) => setDraft((prev) => ({ ...prev, role: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Email</label>
                  <input
                    type="email"
                    value={draft.email}
                    onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Téléphone</label>
                  <input
                    type="text"
                    value={draft.phone}
                    onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Société</label>
                  <input
                    type="text"
                    value={draft.company}
                    onChange={(e) => setDraft((prev) => ({ ...prev, company: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Bio</label>
                  <input
                    type="text"
                    value={draft.bio}
                    onChange={(e) => setDraft((prev) => ({ ...prev, bio: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-600"
                >
                  <Check size={14} />
                  Enregistrer les modifications
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Personal P&L KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            isDark={isDark}
            label="Résultat net (P&L)"
            value={formatEur(stats.netPnL, true)}
            subtext={stats.netPnL >= 0 ? 'Bilan positif sur la période' : 'Bilan négatif sur la période'}
            accent={stats.netPnL >= 0 ? 'emerald' : 'rose'}
            icon={<Wallet size={19} />}
          />
          <KpiCard
            isDark={isDark}
            label="Gains cumulés"
            value={formatEur(stats.totalGains, true)}
            subtext="Plus-values & revenus"
            accent="emerald"
            icon={<TrendingUp size={19} />}
          />
          <KpiCard
            isDark={isDark}
            label="Pertes cumulées"
            value={formatEur(-stats.totalPertes)}
            subtext="Moins-values & frais"
            accent="rose"
            icon={<TrendingDown size={19} />}
          />
          <KpiCard
            isDark={isDark}
            label="Taux de réussite"
            value={`${stats.winRate}%`}
            subtext={`${entries.length} opérations suivies`}
            accent="indigo"
            icon={<Award size={19} />}
          />
        </div>

        {/* Chart + Recent Personal Operations */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Gains vs Pertes Chart */}
          <section className={`${cardClass} lg:col-span-3`}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">Évolution de mes gains & pertes</h2>
                <p className={`text-xs ${subtleText}`}>
                  Comparatif mensuel des gains réalisés vs pertes enregistrées (€)
                </p>
              </div>
              <div
                className={`inline-flex rounded-xl p-1 text-xs font-medium ${
                  isDark ? 'bg-slate-800' : 'bg-slate-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setRange('6m')}
                  className={`rounded-lg px-3 py-1 transition ${
                    range === '6m'
                      ? isDark
                        ? 'bg-slate-700 text-white'
                        : 'bg-white text-slate-900 shadow-sm'
                      : subtleText
                  }`}
                >
                  6 mois
                </button>
                <button
                  type="button"
                  onClick={() => setRange('12m')}
                  className={`rounded-lg px-3 py-1 transition ${
                    range === '12m'
                      ? isDark
                        ? 'bg-slate-700 text-white'
                        : 'bg-white text-slate-900 shadow-sm'
                      : subtleText
                  }`}
                >
                  12 mois
                </button>
              </div>
            </div>

            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={6}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)'}
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 11 }}
                    tickFormatter={(v: number) => `${v / 1000}k`}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                    contentStyle={{
                      backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                      borderColor: isDark ? '#334155' : '#E2E8F0',
                      borderRadius: '14px',
                      fontSize: '12px',
                    }}
                    formatter={(value, name) => [
                      `${Number(value ?? 0).toLocaleString('fr-FR')} €`,
                      name === 'gains' ? 'Gains' : 'Pertes',
                    ]}
                  />
                  <Bar dataKey="gains" name="gains" fill="#10B981" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="pertes" name="pertes" fill="#F43F5E" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Personal Operations List */}
          <section className={`${cardClass} flex flex-col lg:col-span-2`}>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <User size={17} className="text-indigo-500" />
                <h2 className="text-base font-semibold">Mes opérations</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-500 transition hover:bg-indigo-500 hover:text-white"
              >
                <Plus size={14} />
                Ajouter
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleAddEntry}
                className={`mb-4 space-y-2.5 rounded-2xl p-3.5 ${
                  isDark ? 'bg-slate-800/80' : 'bg-slate-100/80'
                }`}
              >
                <input
                  type="text"
                  placeholder="Libellé (ex: Plus-value ETF)"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className={inputClass}
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as 'gain' | 'perte')}
                    className={inputClass}
                  >
                    <option value="gain">Gain (+)</option>
                    <option value="perte">Perte (-)</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="Montant (€)"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    className={inputClass}
                    required
                  />
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className={inputClass}
                  >
                    <option value="Actions">Actions</option>
                    <option value="ETF">ETF</option>
                    <option value="Crypto">Crypto</option>
                    <option value="Trading">Trading</option>
                    <option value="Revenus">Revenus</option>
                  </select>
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
                  >
                    Valider
                  </button>
                </div>
              </form>
            )}

            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
              {entries.map((entry) => {
                const isGain = entry.amount >= 0
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 transition ${
                      isDark ? 'bg-slate-800/60 hover:bg-slate-800' : 'bg-slate-50/90 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          isGain
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {isGain ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{entry.label}</p>
                        <p className={`text-[11px] ${subtleText}`}>
                          {entry.category} · {entry.date}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold tabular-nums ${
                        isGain ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {formatEur(entry.amount, true)}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      </div>
    </motion.div>
  )
}

interface KpiCardProps {
  isDark: boolean
  label: string
  value: string
  subtext: string
  accent: 'emerald' | 'rose' | 'indigo'
  icon: React.ReactNode
}

const KpiCard: React.FC<KpiCardProps> = ({ isDark, label, value, subtext, accent, icon }) => {
  const accentStyles = {
    emerald: 'bg-emerald-500/15 text-emerald-500',
    rose: 'bg-rose-500/15 text-rose-500',
    indigo: 'bg-indigo-500/15 text-indigo-500',
  }[accent]

  return (
    <div
      className={`rounded-[24px] p-5 backdrop-blur-xl transition-colors ${
        isDark
          ? 'bg-slate-900/80 border border-slate-700/60 text-slate-100'
          : 'bg-white/85 border border-white/80 text-slate-900 shadow-[0_8px_24px_rgba(15,23,42,0.06)]'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {label}
        </span>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${accentStyles}`}>
          {icon}
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums">{value}</p>
      <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{subtext}</p>
    </div>
  )
}
