import { invoke } from '@tauri-apps/api/core'
import { saveBlobToDisk } from './fileDownload'
import {
  getDefaultInstallConfig,
  type HostOs,
  type LocalApiInstallConfig,
} from './installer/installerTypes'
import {
  buildBashInstallScript,
  buildPowerShellInstallScript,
} from './installer/installerSteps'

export {
  getDefaultInstallConfig,
  buildPowerShellInstallScript,
  buildBashInstallScript,
  type HostOs,
  type LocalApiInstallConfig,
}

export const isTauriDesktop = (): boolean =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

export const detectBundledApiZipPath = async (): Promise<string | null> => {
  if (!isTauriDesktop()) return null
  try {
    return await invoke<string | null>('get_bundled_api_zip_path')
  } catch {
    return null
  }
}

export const detectHostOs = async (): Promise<HostOs> => {
  if (isTauriDesktop()) {
    try {
      const os = await invoke<string>('get_host_os')
      if (os === 'windows') return 'windows'
      if (os === 'macos') return 'macos'
      return 'linux'
    } catch {
      // Fallback via userAgent
    }
  }
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : ''
  if (ua.includes('win')) return 'windows'
  if (ua.includes('mac')) return 'macos'
  return 'linux'
}

export const launchLocalApiInstallerInTerminal = async (
  config: LocalApiInstallConfig,
  os: HostOs,
): Promise<string> => {
  const isWin = os === 'windows'
  const extension = isWin ? 'ps1' : 'sh'
  const scriptContent = isWin
    ? buildPowerShellInstallScript(config)
    : buildBashInstallScript(config)

  return invoke<string>('launch_local_api_installer', {
    scriptContent,
    extension,
  })
}

export const downloadLocalApiInstallScript = (
  config: LocalApiInstallConfig,
  target: 'windows' | 'linux',
): void => {
  const isWin = target === 'windows'
  const content = isWin
    ? `\uFEFF${buildPowerShellInstallScript(config)}`
    : buildBashInstallScript(config)
  const filename = isWin ? 'install-nexus-erp-api.ps1' : 'install-nexus-erp-api.sh'
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  void saveBlobToDisk(blob, filename)
}
