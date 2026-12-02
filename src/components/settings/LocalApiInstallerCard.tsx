import React, { useEffect, useState } from 'react'
import {
  Terminal,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  FolderGit2,
  Container,
  KeyRound,
  Link2,
} from 'lucide-react'
import {
  detectBundledApiZipPath,
  detectHostOs,
  downloadLocalApiInstallScript,
  getDefaultInstallConfig,
  isTauriDesktop,
  launchLocalApiInstallerInTerminal,
  type HostOs,
  type LocalApiInstallConfig,
} from '../../services/localApiInstaller'

interface LocalApiInstallerCardProps {
  theme: 'light' | 'dark'
  onApplyLocalApiUrl: (localApiUrl: string) => void
}

export const LocalApiInstallerCard: React.FC<LocalApiInstallerCardProps> = ({
  theme,
  onApplyLocalApiUrl,
}) => {
  const isDark = theme === 'dark'
  const tauri = isTauriDesktop()

  const [hostOs, setHostOs] = useState<HostOs>('windows')
  const [config, setConfig] = useState<LocalApiInstallConfig>(() =>
    getDefaultInstallConfig('windows')
  )
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [launching, setLaunching] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info'
    text: string
  } | null>(null)

  useEffect(() => {
    void Promise.all([detectHostOs(), detectBundledApiZipPath()]).then(
      ([detectedOs, bundledZip]) => {
        setHostOs(detectedOs)
        setConfig((prev) => ({
          ...prev,
          installDir:
            detectedOs === 'windows' ? '%USERPROFILE%\\nexus-erp-api' : '~/nexus-erp-api',
          localZipPath: bundledZip ?? prev.localZipPath,
        }))
      }
    )
  }, [])

  const cardBg = isDark
    ? 'bg-slate-900/75 border-slate-800/80 text-slate-100'
    : 'bg-white/85 border-slate-200/80 text-slate-900'
  const subtleText = isDark ? 'text-slate-400' : 'text-slate-500'
  const innerBg = isDark ? 'bg-slate-800/60 border-slate-700/70' : 'bg-slate-50 border-slate-200/80'
  const inputCls = `w-full rounded-xl border px-3 py-2 font-mono text-xs outline-none transition ${
    isDark
      ? 'border-slate-700 bg-slate-900/90 text-white placeholder:text-slate-500 focus:border-indigo-400'
      : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-indigo-500'
  }`

  const updateField = <K extends keyof LocalApiInstallConfig>(
    key: K,
    value: LocalApiInstallConfig[K]
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }))
  }

  const handleLaunchTerminal = async () => {
    setLaunching(true)
    setStatusMessage(null)
    try {
      if (!tauri) {
        const target = hostOs === 'windows' ? 'windows' : 'linux'
        downloadLocalApiInstallScript(config, target)
        setStatusMessage({
          type: 'info',
          text:
            target === 'windows'
              ? 'Mode navigateur : script PowerShell téléchargé. Lancez-le avec un clic droit → « Exécuter avec PowerShell » (ou utilisez l’application Desktop Tauri pour l’ouverture automatique).'
              : 'Mode navigateur : script Bash téléchargé. Exécutez « bash install-nexus-erp-api.sh » dans votre terminal.',
        })
        return
      }

      const scriptPath = await launchLocalApiInstallerInTerminal(config, hostOs)
      const localApiUrl = `http://localhost:${config.apiPort || 3001}/api`
      setStatusMessage({
        type: 'success',
        text: `Terminal ouvert et installation lancée (${scriptPath}). Une fois l'API démarrée, utilisez ${localApiUrl}.`,
      })
    } catch (error) {
      setStatusMessage({
        type: 'error',
        text: error instanceof Error ? error.message : String(error),
      })
    } finally {
      setLaunching(false)
    }
  }

  const localApiUrl = `http://localhost:${config.apiPort || 3001}/api`

  return (
    <section
      className={`rounded-3xl border p-6 shadow-sm backdrop-blur-xl ${cardBg}`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-500">
            <Terminal size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold">
              Installation locale de l'API (ERP-API + Docker / Nextcloud)
            </h2>
            <p className={`text-xs ${subtleText}`}>
              Décompresse l'archive ZIP <span className="font-mono">ERP-API</span> intégrée, installe Node.js / Docker &amp; Docker Compose, configure Nextcloud + <span className="font-mono">.env</span> et lance l'API dans un terminal.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {config.localZipPath && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={12} />
              Archive ZIP intégrée (sans token)
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Container size={12} className="text-violet-500" />
            OS : {hostOs === 'windows' ? 'Windows (PowerShell)' : hostOs === 'macos' ? 'macOS (Bash)' : 'Linux (Bash)'}
          </span>
        </div>
      </div>

      {/* Résumé des étapes automatisées */}
      <div className={`mb-4 grid grid-cols-1 gap-2 rounded-2xl border p-3.5 text-xs sm:grid-cols-3 ${innerBg}`}>
        <div className="flex items-start gap-2">
          <FolderGit2 size={14} className="mt-0.5 shrink-0 text-indigo-500" />
          <div>
            <p className="font-semibold">1. Archive ZIP &amp; Dépendances</p>
            <p className={`text-[11px] ${subtleText}`}>
              Extraction du ZIP local + <span className="font-mono">npm install</span>
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Container size={14} className="mt-0.5 shrink-0 text-sky-500" />
          <div>
            <p className="font-semibold">2. Docker &amp; Nextcloud</p>
            <p className={`text-[11px] ${subtleText}`}>
              Install Docker, Compose, extensions (deck, notes, groupfolders)
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <KeyRound size={14} className="mt-0.5 shrink-0 text-emerald-500" />
          <div>
            <p className="font-semibold">3. Fichier .env &amp; Démarrage</p>
            <p className={`text-[11px] ${subtleText}`}>
              Génère <span className="font-mono">.env</span> et lance <span className="font-mono">ERP-API</span>
            </p>
          </div>
        </div>
      </div>

      {/* Champs principaux */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold">
            Dossier d'installation local
          </label>
          <input
            type="text"
            value={config.installDir}
            onChange={(e) => updateField('installDir', e.target.value)}
            placeholder={hostOs === 'windows' ? '%USERPROFILE%\\nexus-erp-api' : '~/nexus-erp-api'}
            spellCheck={false}
            className={inputCls}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">
            Port de l'API locale
          </label>
          <input
            type="number"
            min={1024}
            max={65535}
            value={config.apiPort}
            onChange={(e) => updateField('apiPort', Number(e.target.value) || 3001)}
            className={inputCls}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">
            Utilisateur Nextcloud
          </label>
          <input
            type="text"
            value={config.nextcloudUser}
            onChange={(e) => updateField('nextcloudUser', e.target.value)}
            placeholder="nextcloud"
            spellCheck={false}
            className={inputCls}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">
            Mot de passe Nextcloud / Postgres
          </label>
          <input
            type="password"
            value={config.nextcloudPassword}
            onChange={(e) => updateField('nextcloudPassword', e.target.value)}
            placeholder="%AdminAdmin24!%"
            className={inputCls}
          />
        </div>
      </div>

      {/* Options avancées (Git, Nextcloud URL, PISTE Légifrance) */}
      <div className="mt-3">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className={`inline-flex items-center gap-1.5 text-xs font-semibold transition cursor-pointer ${
            isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          Variables avancées (.env : archive ZIP, Nextcloud, PISTE Légifrance)
        </button>

        {showAdvanced && (
          <div className={`mt-3 grid grid-cols-1 gap-3 rounded-2xl border p-4 sm:grid-cols-2 ${innerBg}`}>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">
                Chemin de l'archive ZIP locale (détecté automatiquement)
              </label>
              <input
                type="text"
                value={config.localZipPath ?? ''}
                onChange={(e) => updateField('localZipPath', e.target.value)}
                placeholder="Détecté automatiquement dans les ressources de l'application"
                spellCheck={false}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                NEXTCLOUD_URL
              </label>
              <input
                type="text"
                value={config.nextcloudUrl}
                onChange={(e) => updateField('nextcloudUrl', e.target.value)}
                spellCheck={false}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                NEXTCLOUD_ROOT_FOLDER
              </label>
              <input
                type="text"
                value={config.nextcloudRootFolder}
                onChange={(e) => updateField('nextcloudRootFolder', e.target.value)}
                spellCheck={false}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                PISTE_CLIENT_ID (Légifrance — optionnel)
              </label>
              <input
                type="text"
                value={config.pisteClientId}
                onChange={(e) => updateField('pisteClientId', e.target.value)}
                placeholder="Client ID OAuth PISTE"
                spellCheck={false}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                PISTE_CLIENT_SECRET (Légifrance — optionnel)
              </label>
              <input
                type="password"
                value={config.pisteClientSecret}
                onChange={(e) => updateField('pisteClientSecret', e.target.value)}
                placeholder="Secret Key OAuth PISTE"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-between pt-1">
              <span className="text-xs font-medium">
                Démarrer automatiquement l'API à la fin de l'installation
              </span>
              <input
                type="checkbox"
                checked={config.autoStartApi}
                onChange={(e) => updateField('autoStartApi', e.target.checked)}
                className="h-4 w-4 accent-indigo-600 cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>

      {statusMessage && (
        <div
          className={`mt-4 flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-xs ${
            statusMessage.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : statusMessage.type === 'error'
                ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                : 'border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          ) : (
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
          )}
          <span className="leading-relaxed break-all">{statusMessage.text}</span>
        </div>
      )}

      {/* Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadLocalApiInstallScript(config, 'windows')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
              isDark
                ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-800'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Download size={13} />
            Script Windows (.ps1)
          </button>

          <button
            type="button"
            onClick={() => downloadLocalApiInstallScript(config, 'linux')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
              isDark
                ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-800'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Download size={13} />
            Script Linux (.sh)
          </button>

          <button
            type="button"
            onClick={() => onApplyLocalApiUrl(localApiUrl)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
              isDark
                ? 'text-indigo-300 hover:bg-indigo-500/15'
                : 'text-indigo-600 hover:bg-indigo-50'
            }`}
            title={`Pointer l'application vers ${localApiUrl}`}
          >
            <Link2 size={13} />
            Utiliser {localApiUrl}
          </button>
        </div>

        <button
          type="button"
          onClick={() => void handleLaunchTerminal()}
          disabled={launching}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-violet-500 disabled:opacity-50 cursor-pointer"
        >
          {launching ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Terminal size={14} />
          )}
          {launching ? 'Ouverture du terminal...' : 'Lancer dans le terminal'}
        </button>
      </div>
    </section>
  )
}
