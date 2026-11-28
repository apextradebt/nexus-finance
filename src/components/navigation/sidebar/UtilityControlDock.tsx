import React from 'react'
import { motion } from 'framer-motion'
import { Settings, Moon, Sun, ArrowDownToLine, RefreshCw } from 'lucide-react'
import type { UpdateStatus } from '../../../hooks/useAppUpdater'

interface UtilityControlDockProps {
  theme?: 'light' | 'dark'
  onThemeToggle?: (theme: 'light' | 'dark') => void
  updateStatus?: UpdateStatus
  updateVersion?: string
  onUpdateClick?: () => void
  isSettingsActive?: boolean
  onSettingsClick?: () => void
}

/**
 * UtilityControlDock — the lower vertical dock anchored at left-center
 * containing Update check, Settings, Moon (dark mode) and Sun (light mode) toggle buttons.
 */
export const UtilityControlDock: React.FC<UtilityControlDockProps> = ({
  theme = 'light',
  onThemeToggle,
  updateStatus = 'idle',
  updateVersion,
  onUpdateClick,
  isSettingsActive = false,
  onSettingsClick,
}) => {
  const isDark = theme === 'dark'
  const hasUpdate = updateStatus === 'available'
  const isBusy =
    updateStatus === 'checking' ||
    updateStatus === 'downloading' ||
    updateStatus === 'installing'

  const updateTooltip = hasUpdate
    ? `Mise à jour v${updateVersion ?? ''} disponible`
    : isBusy
      ? 'Mise à jour en cours...'
      : 'Vérifier les mises à jour'

  const iconButtonBase = `flex items-center justify-center w-10 h-10 rounded-full
    transition-all duration-200 cursor-pointer
    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2
    motion-reduce:transition-none`

  return (
    <div
      className={`flex flex-col items-center gap-2 p-2.5 rounded-full backdrop-blur-md transition-colors duration-300 ${isDark
          ? 'bg-slate-900/80 border border-slate-700/60 shadow-[0_4px_20px_rgba(0,0,0,0.5)]'
          : 'bg-white/80 shadow-[0_4px_20px_rgba(0,0,0,0.07)]'
        }`}
    >
      {/* Update check / available button */}
      <motion.button
        type="button"
        aria-label={updateTooltip}
        title={updateTooltip}
        onClick={onUpdateClick}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        className={`relative ${iconButtonBase} ${
          hasUpdate
            ? 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 focus-visible:ring-emerald-500'
            : isDark
              ? 'text-slate-400 hover:text-white hover:bg-white/10 focus-visible:ring-slate-400'
              : 'text-[#94A3B8] hover:text-[#1E293B] hover:bg-black/[0.05] focus-visible:ring-[#1E293B]/30'
        }`}
      >
        {isBusy ? (
          <RefreshCw size={18} strokeWidth={1.8} className="animate-spin" />
        ) : (
          <ArrowDownToLine size={18} strokeWidth={1.9} />
        )}
        {hasUpdate && (
          <span
            className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5"
            aria-hidden="true"
          >
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
          </span>
        )}
      </motion.button>

      {/* Settings button */}
      <motion.button
        type="button"
        aria-label="Paramètres"
        title="Paramètres"
        onClick={onSettingsClick}
        whileHover={{ scale: 1.1, rotate: 45 }}
        whileTap={{ scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        className={`${iconButtonBase} ${
          isSettingsActive
            ? 'bg-indigo-500 text-white shadow-[0_0_12px_rgba(99,102,241,0.45)]'
            : isDark
              ? 'text-slate-400 hover:text-white hover:bg-white/10 focus-visible:ring-slate-400'
              : 'text-[#94A3B8] hover:text-[#1E293B] hover:bg-black/[0.05] focus-visible:ring-[#1E293B]/30'
        }`}
      >
        <Settings size={19} strokeWidth={1.8} />
      </motion.button>

      {/* Divider */}
      <div className={`w-5 h-px transition-colors ${isDark ? 'bg-white/10' : 'bg-black/10'}`} />

      {/* Dark mode button */}
      <motion.button
        type="button"
        aria-label="Dark mode"
        onClick={() => onThemeToggle?.('dark')}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        className={`${iconButtonBase} ${theme === 'dark'
            ? 'bg-white text-slate-950 shadow-[0_0_12px_rgba(255,255,255,0.3)]'
            : isDark
              ? 'text-slate-400 hover:text-white hover:bg-white/10'
              : 'text-[#94A3B8] hover:text-[#1E293B] hover:bg-black/[0.05]'
          }`}
      >
        <Moon size={18} strokeWidth={1.8} />
      </motion.button>

      {/* Light mode button */}
      <motion.button
        type="button"
        aria-label="Light mode"
        onClick={() => onThemeToggle?.('light')}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        className={`${iconButtonBase} ${theme === 'light'
            ? 'bg-[#1E293B] text-white shadow-md'
            : isDark
              ? 'text-slate-400 hover:text-white hover:bg-white/10'
              : 'text-[#94A3B8] hover:text-[#1E293B] hover:bg-black/[0.05]'
          }`}
      >
        <Sun size={18} strokeWidth={1.8} />
      </motion.button>
    </div>
  )
}
