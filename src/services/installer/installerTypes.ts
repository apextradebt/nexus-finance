export type HostOs = 'windows' | 'linux' | 'macos'

export interface LocalApiInstallConfig {
  installDir: string
  localZipPath: string
  apiPort: number
  frontendUrl: string
  nextcloudUrl: string
  nextcloudUser: string
  nextcloudPassword: string
  nextcloudRootFolder: string
  pisteClientId: string
  pisteClientSecret: string
  pisteEnv: 'production' | 'sandbox'
  autoStartApi: boolean
}

export const getDefaultInstallConfig = (os: HostOs): LocalApiInstallConfig => ({
  installDir: os === 'windows' ? '%USERPROFILE%\\nexus-erp-api' : '~/nexus-erp-api',
  localZipPath: '',
  apiPort: 3001,
  frontendUrl: 'http://localhost:5173,http://tauri.localhost,https://tauri.localhost',
  nextcloudUrl: 'http://localhost:8080',
  nextcloudUser: 'nextcloud',
  nextcloudPassword: '%AdminAdmin24!%',
  nextcloudRootFolder: '/NEXUS-ERP/Projects',
  pisteClientId: '',
  pisteClientSecret: '',
  pisteEnv: 'production',
  autoStartApi: true,
})

export const safeTrim = (value: string | undefined | null, fallback = ''): string =>
  (value ?? '').trim() || fallback

/** Échappe une valeur pour une chaîne littérale PowerShell entre apostrophes ('...') */
export const psSingleQuote = (value: string): string => `'${(value ?? '').replace(/'/g, "''")}'`

/** Échappe une valeur pour une chaîne littérale Bash entre apostrophes ('...') */
export const shSingleQuote = (value: string): string =>
  `'${(value ?? '').replace(/'/g, `'\\''`)}'`
