import React from 'react'
import { RefreshCw, ShieldCheck, Sparkles } from 'lucide-react'
import type { UpdateStatus } from '../../hooks/useAppUpdater'
import type { ApiConnectionState } from './useSettingsController'
import { ApiConnectionSection } from './ApiConnectionSection'

interface UpdatesSectionProps {
  isDark: boolean
  cardClass: string
  subtleText: string
  themeAwareVersion: string
  updateStatus: UpdateStatus
  updateVersion?: string
  onCheckUpdates: () => void
  onInstallUpdate: () => void
  apiUrlInput: string
  activeApiUrl: string
  connectionState: ApiConnectionState
  connectionMessage: string | null
  connectionLatency: number | null
  onApiUrlChange: (value: string) => void
  onSaveAndReconnect: (e?: React.FormEvent) => Promise<void>
  onResetApiUrl: () => Promise<void>
}

export const UpdatesSection: React.FC<UpdatesSectionProps> = ({
  isDark,
  cardClass,
  subtleText,
  themeAwareVersion,
  updateStatus,
  updateVersion,
  onCheckUpdates,
  onInstallUpdate,
  apiUrlInput,
  activeApiUrl,
  connectionState,
  connectionMessage,
  connectionLatency,
  onApiUrlChange,
  onSaveAndReconnect,
  onResetApiUrl,
}) => {
  const isChecking =
    updateStatus === 'checking' ||
    updateStatus === 'downloading' ||
    updateStatus === 'installing'

  return (
    <section className={cardClass}>
      <div className="mb-5 flex items-center gap-2.5">
        <ShieldCheck size={18} className="text-emerald-500" />
        <h2 className="text-base font-semibold">Application & Mises à jour</h2>
      </div>

      <div className="space-y-4">
        <div
          className={`flex items-center justify-between rounded-2xl p-3.5 ${
            isDark ? 'bg-slate-800/70' : 'bg-slate-100/80'
          }`}
        >
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-500">
              Version installée
            </p>
            <p className="mt-0.5 text-lg font-bold">Nexus Finance v{themeAwareVersion}</p>
          </div>

          {updateStatus === 'available' ? (
            <button
              type="button"
              onClick={onInstallUpdate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-600"
            >
              <Sparkles size={14} />
              Installer v{updateVersion}
            </button>
          ) : (
            <button
              type="button"
              onClick={onCheckUpdates}
              disabled={isChecking}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                isDark
                  ? 'bg-slate-700 text-white hover:bg-slate-600 disabled:opacity-60'
                  : 'bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60'
              }`}
            >
              <RefreshCw size={14} className={isChecking ? 'animate-spin' : ''} />
              {isChecking ? 'Vérification...' : 'Vérifier les mises à jour'}
            </button>
          )}
        </div>

        <ApiConnectionSection
          isDark={isDark}
          subtleText={subtleText}
          apiUrlInput={apiUrlInput}
          activeApiUrl={activeApiUrl}
          connectionState={connectionState}
          connectionMessage={connectionMessage}
          connectionLatency={connectionLatency}
          onApiUrlChange={onApiUrlChange}
          onSaveAndReconnect={onSaveAndReconnect}
          onResetApiUrl={onResetApiUrl}
        />
      </div>
    </section>
  )
}
