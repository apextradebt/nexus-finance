import React from 'react'
import { motion } from 'framer-motion'
import { Bell, Check, Globe, Moon, RotateCcw, Sliders, Sun } from 'lucide-react'
import type { UpdateStatus } from '../../hooks/useAppUpdater'
import { SegmentedToggle } from '../common'
import { LocalApiInstallerCard } from './LocalApiInstallerCard'
import { UpdatesSection } from './UpdatesSection'
import {
  APP_VERSION,
  useSettingsController,
  type AppSettings,
} from './useSettingsController'

export { APP_VERSION, type AppSettings }

interface SettingsViewProps {
  theme: 'light' | 'dark'
  onThemeChange: (theme: 'light' | 'dark') => void
  updateStatus: UpdateStatus
  updateVersion?: string
  onCheckUpdates: () => void
  onInstallUpdate: () => void
}

const THEME_OPTIONS = [
  { value: 'light' as const, label: 'Clair', icon: <Sun size={16} /> },
  { value: 'dark' as const, label: 'Sombre', icon: <Moon size={16} /> },
]

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  onThemeChange,
  updateStatus,
  updateVersion,
  onCheckUpdates,
  onInstallUpdate,
}) => {
  const isDark = theme === 'dark'
  const {
    settings,
    savedNotice,
    themeAwareVersion,
    apiUrlInput,
    setApiUrlInput,
    activeApiUrl,
    connectionState,
    connectionMessage,
    connectionLatency,
    handleSaveAndReconnect,
    handleResetApiUrl,
    handleApplyLocalApiUrl,
    updateField,
    handleReset,
  } = useSettingsController(onThemeChange)

  const cardClass = `rounded-[28px] p-6 backdrop-blur-xl transition-colors duration-300 ${
    isDark
      ? 'bg-slate-900/80 border border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.45)] text-slate-100'
      : 'bg-white/85 border border-white/80 shadow-[0_8px_32px_rgba(15,23,42,0.07)] text-slate-900'
  }`

  const subtleText = isDark ? 'text-slate-400' : 'text-slate-500'
  const selectClass = `w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition ${
    isDark
      ? 'border-slate-700 bg-slate-800/80 text-white focus:border-indigo-400'
      : 'border-slate-200 bg-white text-slate-900 focus:border-indigo-500'
  }`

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
                className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                  isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-500/10 text-indigo-600'
                }`}
              >
                <Sliders size={20} />
              </div>
              <h1
                className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}
              >
                Paramètres de l'application
              </h1>
            </div>
            <p className={`mt-1 text-sm ${subtleText}`}>
              Personnalisez l'apparence, les préférences régionales, les notifications et les mises
              à jour.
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
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                isDark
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
                <SegmentedToggle
                  options={THEME_OPTIONS}
                  value={theme}
                  onChange={onThemeChange}
                  isDark={isDark}
                  size="sm"
                />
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
                <label
                  htmlFor="settings-language"
                  className={`mb-1.5 block text-xs font-medium ${subtleText}`}
                >
                  Langue de l'interface
                </label>
                <select
                  id="settings-language"
                  value={settings.language}
                  onChange={(e) =>
                    updateField('language', e.target.value as AppSettings['language'])
                  }
                  className={selectClass}
                >
                  <option value="fr">Français (FR)</option>
                  <option value="en">English (US)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="settings-currency"
                    className={`mb-1.5 block text-xs font-medium ${subtleText}`}
                  >
                    Devise principale
                  </label>
                  <select
                    id="settings-currency"
                    value={settings.currency}
                    onChange={(e) =>
                      updateField('currency', e.target.value as AppSettings['currency'])
                    }
                    className={selectClass}
                  >
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="CHF">CHF (Fr.)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="settings-date"
                    className={`mb-1.5 block text-xs font-medium ${subtleText}`}
                  >
                    Format de date
                  </label>
                  <select
                    id="settings-date"
                    value={settings.dateFormat}
                    onChange={(e) =>
                      updateField('dateFormat', e.target.value as AppSettings['dateFormat'])
                    }
                    className={selectClass}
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
          <UpdatesSection
            isDark={isDark}
            cardClass={cardClass}
            subtleText={subtleText}
            themeAwareVersion={themeAwareVersion}
            updateStatus={updateStatus}
            updateVersion={updateVersion}
            onCheckUpdates={onCheckUpdates}
            onInstallUpdate={onInstallUpdate}
            apiUrlInput={apiUrlInput}
            activeApiUrl={activeApiUrl}
            connectionState={connectionState}
            connectionMessage={connectionMessage}
            connectionLatency={connectionLatency}
            onApiUrlChange={setApiUrlInput}
            onSaveAndReconnect={handleSaveAndReconnect}
            onResetApiUrl={handleResetApiUrl}
          />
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
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
      checked ? 'bg-emerald-500' : isDark ? 'bg-slate-700' : 'bg-slate-300'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
)
