import React from 'react'
import { AlertCircle, CheckCircle2, Loader2, Plug, RotateCcw, Server } from 'lucide-react'
import { DEFAULT_API_BASE_URL } from '../../services/apiConfig'
import type { ApiConnectionState } from './useSettingsController'

interface ApiConnectionSectionProps {
  isDark: boolean
  subtleText: string
  apiUrlInput: string
  activeApiUrl: string
  connectionState: ApiConnectionState
  connectionMessage: string | null
  connectionLatency: number | null
  onApiUrlChange: (value: string) => void
  onSaveAndReconnect: (e?: React.FormEvent) => Promise<void>
  onResetApiUrl: () => Promise<void>
}

export const ApiConnectionSection: React.FC<ApiConnectionSectionProps> = ({
  isDark,
  subtleText,
  apiUrlInput,
  activeApiUrl,
  connectionState,
  connectionMessage,
  connectionLatency,
  onApiUrlChange,
  onSaveAndReconnect,
  onResetApiUrl,
}) => {
  return (
    <form
      onSubmit={(e) => void onSaveAndReconnect(e)}
      className={`space-y-3 rounded-2xl p-4 ${
        isDark
          ? 'bg-slate-800/60 border border-slate-700/60'
          : 'bg-slate-50 border border-slate-200/70'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Server size={16} className="text-indigo-500" />
          <label htmlFor="settings-api-url" className="text-xs font-semibold">
            Adresse de l'API Nextcloud / ERP
          </label>
        </div>

        {connectionState === 'connecting' ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-500">
            <Loader2 size={11} className="animate-spin" />
            Connexion...
          </span>
        ) : connectionState === 'connected' ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-500">
            <CheckCircle2 size={11} />
            Connecté{connectionLatency !== null ? ` (${connectionLatency} ms)` : ''}
          </span>
        ) : connectionState === 'error' ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-500">
            <AlertCircle size={11} />
            Déconnecté
          </span>
        ) : (
          <span className={`font-mono text-[10px] ${subtleText}`}>
            {activeApiUrl === DEFAULT_API_BASE_URL ? 'Par défaut' : 'Personnalisée'}
          </span>
        )}
      </div>

      <input
        id="settings-api-url"
        type="text"
        value={apiUrlInput}
        onChange={(e) => onApiUrlChange(e.target.value)}
        placeholder="http://localhost:3001/api"
        spellCheck={false}
        className={`w-full rounded-xl border px-3.5 py-2 font-mono text-xs outline-none transition ${
          isDark
            ? 'border-slate-700 bg-slate-900/90 text-white placeholder:text-slate-500 focus:border-indigo-400'
            : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-indigo-500'
        }`}
      />

      {connectionMessage && (
        <p
          className={`text-[11px] leading-relaxed ${
            connectionState === 'error'
              ? 'text-rose-500'
              : connectionState === 'connected'
                ? 'text-emerald-600 dark:text-emerald-400'
                : subtleText
          }`}
        >
          {connectionMessage}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => void onResetApiUrl()}
          disabled={connectionState === 'connecting'}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer disabled:opacity-50 ${
            isDark
              ? 'text-slate-300 hover:bg-slate-700/70'
              : 'text-slate-600 hover:bg-slate-200/70'
          }`}
          title={`Restaurer ${DEFAULT_API_BASE_URL}`}
        >
          <RotateCcw size={13} />
          Par défaut
        </button>

        <button
          type="submit"
          disabled={connectionState === 'connecting' || !apiUrlInput.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
        >
          {connectionState === 'connecting' ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <Plug size={13} />
          )}
          {connectionState === 'connecting' ? 'Reconnexion...' : 'Enregistrer et reconnecter'}
        </button>
      </div>
    </form>
  )
}
