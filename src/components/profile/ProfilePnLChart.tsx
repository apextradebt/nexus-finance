import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getCardClass, getSubtleText } from './StyleClass'

export interface MonthlyPnLPoint {
  month: string
  gains: number
  pertes: number
}

interface ProfilePnLChartProps {
  theme: 'light' | 'dark'
  data: MonthlyPnLPoint[]
  range: '6m' | '12m'
  onRangeChange: (range: '6m' | '12m') => void
}

export default function ProfilePnLChart({
  theme,
  data,
  range,
  onRangeChange,
}: ProfilePnLChartProps) {
  const isDark = theme === 'dark'
  const cardClass = getCardClass(isDark)
  const subtleText = getSubtleText(isDark)

  return (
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
            onClick={() => onRangeChange('6m')}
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
            onClick={() => onRangeChange('12m')}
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
          <BarChart data={data} barGap={6}>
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
  )
}
