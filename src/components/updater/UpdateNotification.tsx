import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowDownToLine,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'
import type { UpdateInfo, UpdateStatus } from '../../hooks/useAppUpdater'

interface UpdateNotificationProps {
  theme?: 'light' | 'dark'
  status: UpdateStatus
  updateInfo: UpdateInfo | null
  progress: number
  error: string | null
  isVisible: boolean
  onInstall: () => void
  onRetry: () => void
  onDismiss: () => void
}

/**
 * UpdateNotification — notification flottante qui affiche une icône et un message
 * lorsque une mise à jour Tauri (via GitHub Releases) est détectée ou en cours.
 */
export const UpdateNotification: React.FC<UpdateNotificationProps> = ({
  theme = 'light',
  status,
  updateInfo,
  progress,
  error,
  isVisible,
  onInstall,
  onRetry,
  onDismiss,
}) => {
  const isDark = theme === 'dark'
  const canDismiss = status !== 'downloading' && status !== 'installing'

  const renderIcon = () => {
    switch (status) {
      case 'available':
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30">
            <Sparkles size={20} strokeWidth={2} />
          </div>
        )
      case 'checking':
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500 ring-1 ring-sky-500/30">
            <RefreshCw size={19} strokeWidth={2} className="animate-spin" />
          </div>
        )
      case 'downloading':
      case 'installing':
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500 ring-1 ring-indigo-500/30">
            <ArrowDownToLine size={20} strokeWidth={2} className="animate-bounce" />
          </div>
        )
      case 'up-to-date':
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30">
            <CheckCircle2 size={20} strokeWidth={2} />
          </div>
        )
      case 'error':
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500 ring-1 ring-rose-500/30">
            <AlertCircle size={20} strokeWidth={2} />
          </div>
        )
      default:
        return null
    }
  }

  return (
    <AnimatePresence>
      {isVisible && status !== 'idle' && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          className={`fixed right-6 top-6 z-50 w-[360px] max-w-[calc(100vw-3rem)] rounded-2xl p-4 backdrop-blur-xl transition-colors ${
            isDark
              ? 'border border-slate-700/70 bg-slate-900/90 text-slate-100 shadow-[0_12px_40px_rgba(0,0,0,0.55)]'
              : 'border border-white/80 bg-white/90 text-slate-900 shadow-[0_12px_40px_rgba(15,23,42,0.14)]'
          }`}
        >
          <div className="flex items-start gap-3">
            {renderIcon()}

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold leading-tight">
                  {status === 'available' && 'Mise à jour disponible'}
                  {status === 'checking' && 'Recherche de mise à jour...'}
                  {status === 'downloading' && 'Téléchargement en cours...'}
                  {status === 'installing' && 'Installation de la mise à jour...'}
                  {status === 'up-to-date' && 'Application à jour'}
                  {status === 'error' && 'Mise à jour indisponible'}
                </h3>

                {canDismiss && (
                  <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="Fermer la notification"
                    className={`rounded-lg p-1 transition-colors ${
                      isDark
                        ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                    }`}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {status === 'available' && updateInfo && (
                <>
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      isDark ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    La version{' '}
                    <span className="font-semibold text-emerald-500">v{updateInfo.version}</span>{' '}
                    est prête à être installée (actuelle : v{updateInfo.currentVersion}).
                  </p>
                  {updateInfo.body && (
                    <p
                      className={`mt-1.5 line-clamp-3 rounded-lg px-2.5 py-1.5 text-xs ${
                        isDark ? 'bg-slate-800/80 text-slate-300' : 'bg-slate-100/90 text-slate-600'
                      }`}
                    >
                      {updateInfo.body}
                    </p>
                  )}
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onInstall}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-600 active:scale-[0.98]"
                    >
                      <ArrowDownToLine size={14} />
                      Installer et redémarrer
                    </button>
                    <button
                      type="button"
                      onClick={onDismiss}
                      className={`rounded-xl px-3 py-2 text-xs font-medium transition ${
                        isDark
                          ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Plus tard
                    </button>
                  </div>
                </>
              )}

              {status === 'checking' && (
                <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Vérification des dernières releases GitHub...
                </p>
              )}

              {(status === 'downloading' || status === 'installing') && (
                <div className="mt-2">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                      {status === 'installing'
                        ? "Redémarrage de l'application..."
                        : `Version v${updateInfo?.version ?? ''}`}
                    </span>
                    <span className="font-semibold tabular-nums">{progress}%</span>
                  </div>
                  <div
                    className={`h-2 w-full overflow-hidden rounded-full ${
                      isDark ? 'bg-slate-800' : 'bg-slate-200'
                    }`}
                  >
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ ease: 'easeOut', duration: 0.25 }}
                    />
                  </div>
                </div>
              )}

              {status === 'up-to-date' && (
                <p className={`mt-1 text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  Vous utilisez déjà la dernière version de Nexus Finance.
                </p>
              )}

              {status === 'error' && (
                <>
                  <p className={`mt-1 text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    {error || 'Impossible de vérifier les mises à jour pour le moment.'}
                  </p>
                  <button
                    type="button"
                    onClick={onRetry}
                    className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      isDark
                        ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <RotateCcw size={13} />
                    Réessayer
                  </button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
