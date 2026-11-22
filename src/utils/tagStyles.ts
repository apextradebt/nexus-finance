import type React from 'react'
import type { PastelColor } from '../types/roadmap'

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '')
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    if (isNaN(r) || isNaN(g) || isNaN(b)) return null
    return { r, g, b }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.substring(0, 2), 16)
    const g = parseInt(clean.substring(2, 4), 16)
    const b = parseInt(clean.substring(4, 6), 16)
    if (isNaN(r) || isNaN(g) || isNaN(b)) return null
    return { r, g, b }
  }
  return null
}

export const getPastelTagStyles = (color: PastelColor | string, isDark: boolean = false) => {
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
      if (color && color.startsWith('#')) {
        return ''
      }
      return 'bg-slate-100 text-slate-700 border-slate-200'
  }
}

export const getTagCustomStyles = (
  color: PastelColor | string,
  isDark: boolean = false
): React.CSSProperties | undefined => {
  if (!color || !color.startsWith('#')) return undefined

  const rgb = hexToRgb(color)
  if (!rgb) return undefined

  const { r, g, b } = rgb

  if (isDark) {
    // Lighten text slightly for dark mode contrast & vibrancy
    const tr = Math.min(255, Math.floor(r + (255 - r) * 0.35))
    const tg = Math.min(255, Math.floor(g + (255 - g) * 0.35))
    const tb = Math.min(255, Math.floor(b + (255 - b) * 0.35))
    return {
      backgroundColor: `rgba(${r}, ${g}, ${b}, 0.22)`,
      borderColor: `rgba(${r}, ${g}, ${b}, 0.45)`,
      color: `rgb(${tr}, ${tg}, ${tb})`,
    }
  } else {
    // Darken text for high-contrast readability against soft pastel tint
    const tr = Math.max(0, Math.floor(r * 0.55))
    const tg = Math.max(0, Math.floor(g * 0.55))
    const tb = Math.max(0, Math.floor(b * 0.55))
    return {
      backgroundColor: `rgba(${r}, ${g}, ${b}, 0.15)`,
      borderColor: `rgba(${r}, ${g}, ${b}, 0.35)`,
      color: `rgb(${tr}, ${tg}, ${tb})`,
    }
  }
}
