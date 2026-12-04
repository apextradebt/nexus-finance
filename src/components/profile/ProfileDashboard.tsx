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
      </div>
    </motion.div>
  )
}
