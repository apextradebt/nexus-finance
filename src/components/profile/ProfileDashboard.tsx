import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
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

interface ProfileDashboardProps {
  theme: 'light' | 'dark'
  onLogout?: () => void
  setIsLoggedOut: (loggedOut: boolean) => void
}

export default function ProfileDashboard({
  theme,
  onLogout,
  setIsLoggedOut,
}: ProfileDashboardProps) {
  const [entries, setEntries] = useState<PersonalPnLEntry[]>(loadEntries)
  const [range, setRange] = useState<'6m' | '12m'>('6m')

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

    return { totalGains, totalPertes, netPnL, winRate, entriesCount: entries.length }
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
          />
        </div>
      </div>
    </motion.div>
  )
}
