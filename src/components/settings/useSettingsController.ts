import React, { useEffect, useState } from 'react'
import {
  getApiBaseUrl,
  resetApiBaseUrl,
  setApiBaseUrl,
  testApiConnection,
} from '../../services/apiConfig'
import { useRoadmap } from '../../context/RoadmapContext'
import { useCompany } from '../../context/CompanyContext'

export interface AppSettings {
  language: 'fr' | 'en'
  currency: 'EUR' | 'USD' | 'GBP' | 'CHF'
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD'
  autoCheckUpdates: boolean
  desktopNotifications: boolean
  fiscalAlerts: boolean
  compactMode: boolean
}

export type ApiConnectionState = 'idle' | 'connecting' | 'connected' | 'error'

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

export function useSettingsController(onThemeChange: (theme: 'light' | 'dark') => void) {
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
  const [connectionState, setConnectionState] = useState<ApiConnectionState>(() =>
    roadmapApiError || companyApiError ? 'error' : 'idle',
  )
  const [connectionMessage, setConnectionMessage] = useState<string | null>(
    () => roadmapApiError || companyApiError || null,
  )
  const [connectionLatency, setConnectionLatency] = useState<number | null>(null)

  const flashSavedNotice = (durationMs = 1800) => {
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), durationMs)
  }

  const handleSaveAndReconnect = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setConnectionState('connecting')
    setConnectionMessage(null)

    let normalized: string
    try {
      normalized = setApiBaseUrl(apiUrlInput)
    } catch (err) {
      setConnectionState('error')
      setConnectionMessage(err instanceof Error ? err.message : "Adresse de l'API invalide")
      return
    }

    setApiUrlInput(normalized)
    setActiveApiUrl(normalized)

    const result = await testApiConnection(normalized)
    setConnectionLatency(result.latencyMs)

    if (result.ok) {
      setConnectionState('connected')
      setConnectionMessage(
        `Connexion établie (${result.latencyMs} ms). Données Nextcloud synchronisées.`,
      )
      await Promise.all([refreshProjects(), refreshCompanies()])
      flashSavedNotice(2200)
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
      setConnectionMessage(`Adresse par défaut restaurée et connectée (${result.latencyMs} ms).`)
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
      setConnectionMessage(`API locale connectée (${result.latencyMs} ms). Données synchronisées.`)
      flashSavedNotice(2200)
    } else {
      setConnectionState('error')
      setConnectionMessage(
        result.error ??
          'Adresse locale enregistrée — démarrez ERP-API puis cliquez sur « Enregistrer et reconnecter ».',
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
    flashSavedNotice(1800)
  }

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS)
    onThemeChange('light')
    flashSavedNotice(1800)
  }

  return {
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
  }
}
