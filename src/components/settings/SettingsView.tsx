import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  Globe,
  Loader2,
  Moon,
  Plug,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
} from 'lucide-react'
import type { UpdateStatus } from '../../hooks/useAppUpdater'
import {
  DEFAULT_API_BASE_URL,
  getApiBaseUrl,
  resetApiBaseUrl,
  setApiBaseUrl,
  testApiConnection,
} from '../../services/apiConfig'
import { useRoadmap } from '../../context/RoadmapContext'
import { useCompany } from '../../context/CompanyContext'
import { LocalApiInstallerCard } from './LocalApiInstallerCard'

export interface AppSettings {
  language: 'fr' | 'en'
  currency: 'EUR' | 'USD' | 'GBP' | 'CHF'
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD'
  autoCheckUpdates: boolean
  desktopNotifications: boolean
  fiscalAlerts: boolean
  compactMode: boolean
}

const DEFAULT_SETTINGS: AppSettings = {
  language: 'fr',
  currency: 'EUR',
  dateFormat: 'DD/MM/YYYY',
  autoCheckUpdates: true,
  desktopNotifications: true,
  fiscalAlerts: true,
  compactMode: false,
}

const SETTINGS_STORAGE_KEY = 'nexus_finance_settings_v1'
export const APP_VERSION = '1.3.0'

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

interface SettingsViewProps {
  theme: 'light' | 'dark'
  onThemeChange: (theme: 'light' | 'dark') => void
  updateStatus: UpdateStatus
  updateVersion?: string
  onCheckUpdates: () => void
  onInstallUpdate: () => void
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  onThemeChange,
  updateStatus,
  updateVersion,
  onCheckUpdates,
  onInstallUpdate,
}) => {
  const isDark = theme === 'dark'
  const [settings, setSettings] = useState<AppSettings>(loadSettings)
  const [savedNotice, setSavedNotice] = useState(false)

  const [themeAwareVersion, setThemeAwareVersion] = useState<string>(APP_VERSION)

  useEffect(() => {
    if (typeof window === 'undefined' || !('__TAURI_INTERNALS__' in window)) return
    import('@tauri-apps/api/app')
      .then(({ getVersion }) => getVersion())
      .then((ver) => {
        if (ver) setThemeAwareVersion(ver)
      })
      .catch(() => {})
  }, [])

  const { refreshProjects, apiError: roadmapApiError } = useRoadmap()
  const { refreshCompanies, apiError: companyApiError } = useCompany()

  const [apiUrlInput, setApiUrlInput] = useState<string>(() => getApiBaseUrl())
  const [activeApiUrl, setActiveApiUrl] = useState<string>(() => getApiBaseUrl())
  const [connectionState, setConnectionState] = useState<
    'idle' | 'connecting' | 'connected' | 'error'
  >(() => (roadmapApiError || companyApiError ? 'error' : 'idle'))
  const [connectionMessage, setConnectionMessage] = useState<string | null>(
    () => roadmapApiError || companyApiError || null
  )
  const [connectionLatency, setConnectionLatency] = useState<number | null>(null)

  const handleSaveAndReconnect = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setConnectionState('connecting')
    setConnectionMessage(null)

    let normalized: string
    try {
      normalized = setApiBaseUrl(apiUrlInput)
    } catch (err) {
      setConnectionState('error')
      setConnectionMessage(
        err instanceof Error ? err.message : "Adresse de l'API invalide"
      )
      return
    }

    setApiUrlInput(normalized)
    setActiveApiUrl(normalized)

    const result = await testApiConnection(normalized)
    setConnectionLatency(result.latencyMs)

    if (result.ok) {
      setConnectionState('connected')
      setConnectionMessage(
        `Connexion établie (${result.latencyMs} ms). Données Nextcloud synchronisées.`
      )
      await Promise.all([refreshProjects(), refreshCompanies()])
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 2200)
    } else {
      setConnectionState('error')
      setConnectionMessage(result.error ?? 'Impossible de joindre le serveur API.')
      await Promise.all([refreshProjects(), refreshCompanies()])
    }
  }

  const handleResetApiUrl = async () => {
    const defaultUrl = resetApiBaseUrl()
    setApiUrlInput(defaultUrl)
    setActiveApiUrl(defaultUrl)
    setConnectionState('connecting')
    setConnectionMessage(null)

    const result = await testApiConnection(defaultUrl)
    setConnectionLatency(result.latencyMs)

    if (result.ok) {
      setConnectionState('connected')
      setConnectionMessage(
        `Adresse par défaut restaurée et connectée (${result.latencyMs} ms).`
      )
    } else {
      setConnectionState('error')
      setConnectionMessage(result.error ?? 'Impossible de joindre le serveur API.')
    }

    await Promise.all([refreshProjects(), refreshCompanies()])
  }

  const handleApplyLocalApiUrl = async (localUrl: string) => {
    const normalized = setApiBaseUrl(localUrl)
    setApiUrlInput(normalized)
    setActiveApiUrl(normalized)
    setConnectionState('connecting')
    setConnectionMessage(null)

    const result = await testApiConnection(normalized)
    setConnectionLatency(result.latencyMs)

    if (result.ok) {
      setConnectionState('connected')
      setConnectionMessage(
        `API locale connectée (${result.latencyMs} ms). Données synchronisées.`
      )
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 2200)
    } else {
      setConnectionState('error')
      setConnectionMessage(
        result.error ??
          'Adresse locale enregistrée — démarrez ERP-API puis cliquez sur « Enregistrer et reconnecter ».'
      )
    }

    await Promise.all([refreshProjects(), refreshCompanies()])
  }

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // Ignore storage quota errors
    }
  }, [settings])

  const updateField = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 1800)
  }

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS)
    onThemeChange('light')
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 1800)
  }

  const cardClass = `rounded-[28px] p-6 backdrop-blur-xl transition-colors duration-300 ${isDark
      ? 'bg-slate-900/80 border border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.45)] text-slate-100'
      : 'bg-white/85 border border-white/80 shadow-[0_8px_32px_rgba(15,23,42,0.07)] text-slate-900'
    }`

  const subtleText = isDark ? 'text-slate-400' : 'text-slate-500'
  const isChecking =
    updateStatus === 'checking' ||
    updateStatus === 'downloading' ||
    updateStatus === 'installing'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex-1 overflow-y-auto px-6 pb-8 pt-2"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-2xl ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-500/10 text-indigo-600'
                  }`}
              >
                <Sliders size={20} />
              </div>
              <h1 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Paramètres de l'application
              </h1>
            </div>
            <p className={`mt-1 text-sm ${subtleText}`}>
              Personnalisez l'apparence, les préférences régionales, les notifications et les mises à jour.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-500">
                <Check size={14} />
                Préférences enregistrées
              </span>
            )}
            <button
              type="button"
              onClick={handleReset}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${isDark
                  ? 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                  : 'bg-white/90 text-slate-600 shadow-sm hover:bg-slate-100'
                }`}
            >
              <RotateCcw size={14} />
              Réinitialiser
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Apparence */}
          <section className={cardClass}>
            <div className="mb-5 flex items-center gap-2.5">
              <Sun size={18} className="text-amber-500" />
              <h2 className="text-base font-semibold">Apparence & Affichage</h2>
            </div>

            <div className="space-y-5">
              <div>
                <label className={`mb-2 block text-xs font-medium ${subtleText}`}>
                  Thème de l'interface
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onThemeChange('light')}
                    className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium transition ${theme === 'light'
                        ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600'
                        : isDark
                          ? 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                  >
                    <Sun size={16} />
                    Clair
                  </button>
                  <button
                    type="button"
                    onClick={() => onThemeChange('dark')}
                    className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium transition ${theme === 'dark'
                        ? 'border-indigo-400 bg-indigo-500/20 text-indigo-300'
                        : isDark
                          ? 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                  >
                    <Moon size={16} />
                    Sombre
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <div>
                  <p className="text-sm font-medium">Mode compact</p>
                  <p className={`text-xs ${subtleText}`}>
                    Réduit les marges pour afficher plus de données à l'écran.
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.compactMode}
                  onChange={(val) => updateField('compactMode', val)}
                  isDark={isDark}
                />
              </div>
            </div>
          </section>

          {/* Préférences régionales */}
          <section className={cardClass}>
            <div className="mb-5 flex items-center gap-2.5">
              <Globe size={18} className="text-sky-500" />
              <h2 className="text-base font-semibold">Langue & Devise</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="settings-language" className={`mb-1.5 block text-xs font-medium ${subtleText}`}>
                  Langue de l'interface
                </label>
                <select
                  id="settings-language"
                  value={settings.language}
                  onChange={(e) => updateField('language', e.target.value as AppSettings['language'])}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition ${isDark
                      ? 'border-slate-700 bg-slate-800/80 text-white focus:border-indigo-400'
                      : 'border-slate-200 bg-white text-slate-900 focus:border-indigo-500'
                    }`}
                >
                  <option value="fr">Français (FR)</option>
                  <option value="en">English (US)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="settings-currency" className={`mb-1.5 block text-xs font-medium ${subtleText}`}>
                    Devise principale
                  </label>
                  <select
                    id="settings-currency"
                    value={settings.currency}
                    onChange={(e) => updateField('currency', e.target.value as AppSettings['currency'])}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition ${isDark
                        ? 'border-slate-700 bg-slate-800/80 text-white focus:border-indigo-400'
                        : 'border-slate-200 bg-white text-slate-900 focus:border-indigo-500'
                      }`}
                  >
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="CHF">CHF (Fr.)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="settings-date" className={`mb-1.5 block text-xs font-medium ${subtleText}`}>
                    Format de date
                  </label>
                  <select
                    id="settings-date"
                    value={settings.dateFormat}
                    onChange={(e) => updateField('dateFormat', e.target.value as AppSettings['dateFormat'])}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition ${isDark
                        ? 'border-slate-700 bg-slate-800/80 text-white focus:border-indigo-400'
                        : 'border-slate-200 bg-white text-slate-900 focus:border-indigo-500'
                      }`}
                  >
                    <option value="DD/MM/YYYY">JJ/MM/AAAA</option>
                    <option value="YYYY-MM-DD">AAAA-MM-JJ</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* Notifications */}
          <section className={cardClass}>
            <div className="mb-5 flex items-center gap-2.5">
              <Bell size={18} className="text-rose-500" />
              <h2 className="text-base font-semibold">Notifications & Alertes</h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Notifications bureau</p>
                  <p className={`text-xs ${subtleText}`}>
                    Affiche les alertes importantes sur le bureau.
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.desktopNotifications}
                  onChange={(val) => updateField('desktopNotifications', val)}
                  isDark={isDark}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Rappels d'échéances fiscales</p>
                  <p className={`text-xs ${subtleText}`}>
                    Prévient avant les déclarations TVA, URSSAF et IS.
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.fiscalAlerts}
                  onChange={(val) => updateField('fiscalAlerts', val)}
                  isDark={isDark}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Vérification auto des mises à jour</p>
                  <p className={`text-xs ${subtleText}`}>
                    Contrôle GitHub Releases au démarrage de l'application.
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.autoCheckUpdates}
                  onChange={(val) => updateField('autoCheckUpdates', val)}
                  isDark={isDark}
                />
              </div>
            </div>
          </section>

          {/* Mises à jour & API */}
          <section className={cardClass}>
            <div className="mb-5 flex items-center gap-2.5">
              <ShieldCheck size={18} className="text-emerald-500" />
              <h2 className="text-base font-semibold">Application & Mises à jour</h2>
            </div>

            <div className="space-y-4">
              <div
                className={`flex items-center justify-between rounded-2xl p-3.5 ${isDark ? 'bg-slate-800/70' : 'bg-slate-100/80'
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
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${isDark
                        ? 'bg-slate-700 text-white hover:bg-slate-600 disabled:opacity-60'
                        : 'bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60'
                      }`}
                  >
                    <RefreshCw size={14} className={isChecking ? 'animate-spin' : ''} />
                    {isChecking ? 'Vérification...' : 'Vérifier les mises à jour'}
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => void handleSaveAndReconnect(e)}
                className={`space-y-3 rounded-2xl p-4 ${isDark ? 'bg-slate-800/60 border border-slate-700/60' : 'bg-slate-50 border border-slate-200/70'
                  }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Server size={16} className="text-indigo-500" />
                    <label
                      htmlFor="settings-api-url"
                      className="text-xs font-semibold"
                    >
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
                  onChange={(e) => setApiUrlInput(e.target.value)}
                  placeholder="http://localhost:3001/api"
                  spellCheck={false}
                  className={`w-full rounded-xl border px-3.5 py-2 font-mono text-xs outline-none transition ${isDark
                      ? 'border-slate-700 bg-slate-900/90 text-white placeholder:text-slate-500 focus:border-indigo-400'
                      : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-indigo-500'
                    }`}
                />

                {connectionMessage && (
                  <p
                    className={`text-[11px] leading-relaxed ${connectionState === 'error'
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
                    onClick={() => void handleResetApiUrl()}
                    disabled={connectionState === 'connecting'}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer disabled:opacity-50 ${isDark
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
                    {connectionState === 'connecting'
                      ? 'Reconnexion...'
                      : 'Enregistrer et reconnecter'}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>

        {/* Installation locale ERP-API + Docker / Nextcloud */}
        <LocalApiInstallerCard
          theme={theme}
          onApplyLocalApiUrl={(url) => void handleApplyLocalApiUrl(url)}
        />
      </div>
    </motion.div>
  )
}

interface ToggleSwitchProps {
  checked: boolean
  onChange: (value: boolean) => void
  isDark: boolean
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, isDark }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${checked ? 'bg-emerald-500' : isDark ? 'bg-slate-700' : 'bg-slate-300'
      }`}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-6' : 'translate-x-1'
        }`}
    />
  </button>
)
