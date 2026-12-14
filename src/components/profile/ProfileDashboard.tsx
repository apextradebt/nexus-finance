import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, FolderKanban, LayoutGrid, Wallet } from 'lucide-react'
import {
  DEFAULT_ENTRIES,
  MONTHLY_HISTORY,
  PNL_STORAGE_KEY,
  type PersonalPnLEntry,
} from './presets'
import TopProfilCard from './TopProfileCard'
import ProfileKpiGrid from './ProfileKpiGrid'
import ProfilePnLChart from './ProfilePnLChart'
import ProfileOperationsCard from './ProfileOperationsCard'
import HomeProjectSection from './HomeProjectSection'
import { getSubtleText } from './StyleClass'

function loadEntries(): PersonalPnLEntry[] {
  try {
    const raw = localStorage.getItem(PNL_STORAGE_KEY)
    if (raw === null) return DEFAULT_ENTRIES
    const parsed = JSON.parse(raw) as PersonalPnLEntry[]
    return Array.isArray(parsed) ? parsed : DEFAULT_ENTRIES
  } catch {
    return DEFAULT_ENTRIES
  }
}

interface ProfileDashboardProps {
  theme: 'light' | 'dark'
  onLogout?: () => void
  setIsLoggedOut: (loggedOut: boolean) => void
  onNavigateScreen?: (screen: 'roadmap' | 'company') => void
}

export default function ProfileDashboard({
  theme,
  onLogout,
  setIsLoggedOut,
  onNavigateScreen,
}: ProfileDashboardProps) {
  const [entries, setEntries] = useState<PersonalPnLEntry[]>(loadEntries)
  const [range, setRange] = useState<'6m' | '12m'>('6m')
  const [activeSection, setActiveSection] = useState<'all' | 'finance' | 'projet'>('all')
  const isDark = theme === 'dark'

  useEffect(() => {
    try {
      localStorage.setItem(PNL_STORAGE_KEY, JSON.stringify(entries))
    } catch {
      // ignore
    }
  }, [entries])

  const { deltaGains, deltaPertes } = useMemo(() => {
    const defaultGains = DEFAULT_ENTRIES.filter((e) => e.amount > 0).reduce(
      (sum, e) => sum + e.amount,
      0,
    )
    const defaultPertes = DEFAULT_ENTRIES.filter((e) => e.amount < 0).reduce(
      (sum, e) => sum + Math.abs(e.amount),
      0,
    )
    const currentGains = entries
      .filter((e) => e.amount > 0)
      .reduce((sum, e) => sum + e.amount, 0)
    const currentPertes = entries
      .filter((e) => e.amount < 0)
      .reduce((sum, e) => sum + Math.abs(e.amount), 0)

    return {
      deltaGains: currentGains - defaultGains,
      deltaPertes: currentPertes - defaultPertes,
    }
  }, [entries])

  const stats = useMemo(() => {
    const baseGains = MONTHLY_HISTORY.reduce((sum, m) => sum + m.gains, 0)
    const basePertes = MONTHLY_HISTORY.reduce((sum, m) => sum + m.pertes, 0)

    const totalGains = Math.max(0, baseGains + deltaGains)
    const totalPertes = Math.max(0, basePertes + deltaPertes)
    const netPnL = totalGains - totalPertes

    const winningCount = entries.filter((e) => e.amount > 0).length
    const winRate = entries.length > 0 ? Math.round((winningCount / entries.length) * 100) : 0

    return { totalGains, totalPertes, netPnL, winRate, entriesCount: entries.length }
  }, [entries, deltaGains, deltaPertes])

  const chartData = useMemo(() => {
    const slice = range === '6m' ? MONTHLY_HISTORY.slice(-6) : MONTHLY_HISTORY

    return slice.map((item, idx) =>
      idx === slice.length - 1
        ? {
            ...item,
            gains: Math.max(0, item.gains + deltaGains),
            pertes: Math.max(0, item.pertes + deltaPertes),
          }
        : item,
    )
  }, [range, deltaGains, deltaPertes])

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex-1 overflow-y-auto px-6 pb-8 pt-2"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <TopProfilCard
          theme={theme}
          onLogout={onLogout}
          setIsLoggedOut={setIsLoggedOut}
        />

        {/* Sélecteur de sections Home : Vue complète / Finance / Projet */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className={`inline-flex items-center rounded-2xl border p-1 text-xs font-semibold backdrop-blur-md ${
              isDark
                ? 'border-slate-700/70 bg-slate-900/75'
                : 'border-white/80 bg-white/80 shadow-xs'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveSection('all')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 transition cursor-pointer ${
                activeSection === 'all'
                  ? 'bg-[#111827] text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid size={13} />
              <span>Tout afficher</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('finance')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 transition cursor-pointer ${
                activeSection === 'finance'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Wallet size={13} />
              <span>Finance</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('projet')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 transition cursor-pointer ${
                activeSection === 'projet'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FolderKanban size={13} />
              <span>Projet</span>
            </button>
          </div>
        </div>

        {/* SECTION 1 : FINANCE */}
        {(activeSection === 'all' || activeSection === 'finance') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <Wallet size={18} />
                </div>
                <div>
                  <h2
                    className={`text-base font-bold ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    Section Finance
                  </h2>
                  <p className={`text-xs ${getSubtleText(isDark)}`}>
                    Indicateurs personnels, évolution PnL et dernières opérations
                  </p>
                </div>
              </div>
              {onNavigateScreen && (
                <button
                  type="button"
                  onClick={() => onNavigateScreen('company')}
                  className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    isDark
                      ? 'border-slate-700 bg-slate-900/70 text-slate-200 hover:bg-slate-800'
                      : 'border-slate-200 bg-white/80 text-slate-700 hover:bg-white'
                  }`}
                >
                  <span>Ouvrir Company</span>
                  <ArrowUpRight size={13} />
                </button>
              )}
            </div>

            <ProfileKpiGrid theme={theme} stats={stats} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <ProfilePnLChart
                theme={theme}
                data={chartData}
                range={range}
                onRangeChange={setRange}
              />
              <ProfileOperationsCard
                theme={theme}
                entries={entries}
                onAddEntry={(entry) => setEntries((prev) => [entry, ...prev])}
                onDeleteEntry={(id) =>
                  setEntries((prev) => prev.filter((entry) => entry.id !== id))
                }
              />
            </div>
          </section>
        )}

        {/* SECTION 2 : PROJET */}
        {(activeSection === 'all' || activeSection === 'projet') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                  <FolderKanban size={18} />
                </div>
                <div>
                  <h2
                    className={`text-base font-bold ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    Section Projet
                  </h2>
                  <p className={`text-xs ${getSubtleText(isDark)}`}>
                    Liste ordonnée de vos tâches à réaliser et pseudo-Gantt personnel
                  </p>
                </div>
              </div>
              {onNavigateScreen && (
                <button
                  type="button"
                  onClick={() => onNavigateScreen('roadmap')}
                  className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    isDark
                      ? 'border-slate-700 bg-slate-900/70 text-slate-200 hover:bg-slate-800'
                      : 'border-slate-200 bg-white/80 text-slate-700 hover:bg-white'
                  }`}
                >
                  <span>Ouvrir Projets</span>
                  <ArrowUpRight size={13} />
                </button>
              )}
            </div>

            <HomeProjectSection
              theme={theme}
              onOpenProject={
                onNavigateScreen ? () => onNavigateScreen('roadmap') : undefined
              }
            />
          </section>
        )}
      </div>
    </motion.div>
  )
}
