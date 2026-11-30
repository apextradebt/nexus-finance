export const getCardClass = (isDark: boolean) =>
  `rounded-[28px] p-6 backdrop-blur-xl transition-colors duration-300 ${
    isDark
      ? 'bg-slate-900/80 border border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.45)] text-slate-100'
      : 'bg-white/85 border border-white/80 shadow-[0_8px_32px_rgba(15,23,42,0.07)] text-slate-900'
  }`

export const getSubtleText = (isDark: boolean) =>
  isDark ? 'text-slate-400' : 'text-slate-500'

export const getInputClass = (isDark: boolean) =>
  `w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition ${
    isDark
      ? 'border-slate-700 bg-slate-800/80 text-white focus:border-indigo-400'
      : 'border-slate-200 bg-white text-slate-900 focus:border-indigo-500'
  }`

export function formatEur(value: number, showSign = false): string {
  const abs = Math.abs(value).toLocaleString('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
  if (value < 0) return `- ${abs} €`
  if (showSign && value > 0) return `+ ${abs} €`
  return `${abs} €`
}
