import type { PastelColor } from '../types/roadmap'

export const getPastelTagStyles = (color: PastelColor, isDark: boolean = false) => {
  switch (color) {
    case 'mint':
      return isDark
        ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60'
        : 'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]'
    case 'lavender':
      return isDark
        ? 'bg-indigo-950/70 text-indigo-300 border-indigo-800/60'
        : 'bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE]'
    case 'peach':
      return isDark
        ? 'bg-rose-950/70 text-rose-300 border-rose-800/60'
        : 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]'
    case 'amber':
      return isDark
        ? 'bg-amber-950/70 text-amber-300 border-amber-800/60'
        : 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
    case 'sky':
      return isDark
        ? 'bg-sky-950/70 text-sky-300 border-sky-800/60'
        : 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]'
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200'
  }
}
