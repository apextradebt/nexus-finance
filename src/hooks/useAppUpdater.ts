import { useCallback, useEffect, useRef, useState } from 'react'
import type { Update } from '@tauri-apps/plugin-updater'

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'installing'
  | 'up-to-date'
  | 'error'

export interface UpdateInfo {
  version: string
  currentVersion: string
  date?: string
  body?: string
}

export interface UseAppUpdaterReturn {
  isDesktop: boolean
  status: UpdateStatus
  updateInfo: UpdateInfo | null
  progress: number
  error: string | null
  isBannerVisible: boolean
  checkForUpdates: (options?: { manual?: boolean }) => Promise<void>
  installUpdate: () => Promise<void>
  dismissBanner: () => void
  openBanner: () => void
}

function formatUpdaterError(err: unknown, fallback: string): string {
  if (typeof err === 'string' && err.trim().length > 0) return err
  if (err instanceof Error && err.message) return err.message
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    return err.message
  }
  return fallback
}

function detectTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

function isWindowsPlatform(): boolean {
  if (typeof navigator === 'undefined') return false
  return /Windows/i.test(navigator.userAgent)
}

function isAutoCheckUpdatesEnabled(): boolean {
  try {
    const raw = localStorage.getItem('nexus_finance_settings_v1')
    if (!raw) return true
    const parsed = JSON.parse(raw) as { autoCheckUpdates?: unknown }
    return parsed.autoCheckUpdates !== false
  } catch {
    return true
  }
}

const AUTO_CHECK_DELAY_MS = 2500
const PERIODIC_CHECK_INTERVAL_MS = 30 * 60 * 1000

export function useAppUpdater(): UseAppUpdaterReturn {
  const isDesktop = detectTauriRuntime()

  const [status, setStatus] = useState<UpdateStatus>('idle')
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [isBannerVisible, setIsBannerVisible] = useState(false)

  const pendingUpdateRef = useRef<Update | null>(null)
  const isCheckingRef = useRef(false)
  const hideTimerRef = useRef<number | null>(null)

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }, [])

  const checkForUpdates = useCallback(
    async ({ manual = false }: { manual?: boolean } = {}) => {
      if (isCheckingRef.current) return

      clearHideTimer()

      if (!isDesktop) {
        if (manual) {
          setStatus('error')
          setError("Les mises à jour automatiques sont disponibles uniquement dans l'application desktop.")
          setIsBannerVisible(true)
          hideTimerRef.current = window.setTimeout(() => {
            setIsBannerVisible(false)
            setStatus('idle')
          }, 4500)
        }
        return
      }

      isCheckingRef.current = true
      setStatus('checking')
      setError(null)
      if (manual) {
        setIsBannerVisible(true)
      }

      try {
        if (pendingUpdateRef.current) {
          await pendingUpdateRef.current.close().catch(() => {})
          pendingUpdateRef.current = null
        }

        const { check } = await import('@tauri-apps/plugin-updater')
        const update = await check()

        if (update) {
          pendingUpdateRef.current = update
          setUpdateInfo({
            version: update.version,
            currentVersion: update.currentVersion,
            date: update.date,
            body: update.body,
          })
          setStatus('available')
          setIsBannerVisible(true)
        } else {
          pendingUpdateRef.current = null
          setUpdateInfo(null)
          if (manual) {
            setStatus('up-to-date')
            setIsBannerVisible(true)
            hideTimerRef.current = window.setTimeout(() => {
              setIsBannerVisible(false)
              setStatus('idle')
            }, 4000)
          } else {
            setStatus('idle')
          }
        }
      } catch (err) {
        const message = formatUpdaterError(err, 'Erreur inconnue lors de la vérification.')
        setError(message)
        if (manual) {
          setStatus('error')
          setIsBannerVisible(true)
        } else {
          setStatus('idle')
        }
      } finally {
        isCheckingRef.current = false
      }
    },
    [clearHideTimer, isDesktop],
  )

  const installUpdate = useCallback(async () => {
    const update = pendingUpdateRef.current
    if (!update) return

    clearHideTimer()
    setStatus('downloading')
    setProgress(0)
    setError(null)
    setIsBannerVisible(true)

    let downloadedBytes = 0
    let totalBytes = 0
    const isWindows = isWindowsPlatform()

    try {
      await update.downloadAndInstall(
        (event) => {
          if (event.event === 'Started') {
            totalBytes = event.data.contentLength ?? 0
            downloadedBytes = 0
            setProgress(0)
          } else if (event.event === 'Progress') {
            downloadedBytes += event.data.chunkLength
            if (totalBytes > 0) {
              const percent = Math.min(100, Math.round((downloadedBytes / totalBytes) * 100))
              setProgress(percent)
            }
          } else if (event.event === 'Finished') {
            setProgress(100)
            setStatus('installing')
          }
        },
        isWindows ? { restartAfterInstall: true } : undefined,
      )

      pendingUpdateRef.current = null
      setStatus('installing')

      // Sous Windows, downloadAndInstall lance l'installateur (NSIS/MSI) et quitte
      // l'application automatiquement pour libérer le binaire. Appeler relaunch() ici
      // relancerait l'ancien .exe avant la fin de l'installation et bloquerait le remplacement.
      if (!isWindows) {
        const { relaunch } = await import('@tauri-apps/plugin-process')
        await relaunch()
      }
    } catch (err) {
      const message = formatUpdaterError(err, "Échec du téléchargement ou de l'installation.")
      setError(message)
      setStatus('error')
    }
  }, [clearHideTimer])

  const dismissBanner = useCallback(() => {
    clearHideTimer()
    setIsBannerVisible(false)
  }, [clearHideTimer])

  const openBanner = useCallback(() => {
    clearHideTimer()
    setIsBannerVisible(true)
  }, [clearHideTimer])

  useEffect(() => {
    if (!isDesktop) return

    const startupTimer = window.setTimeout(() => {
      if (isAutoCheckUpdatesEnabled()) {
        void checkForUpdates({ manual: false })
      }
    }, AUTO_CHECK_DELAY_MS)

    const periodicTimer = window.setInterval(() => {
      if (isAutoCheckUpdatesEnabled()) {
        void checkForUpdates({ manual: false })
      }
    }, PERIODIC_CHECK_INTERVAL_MS)

    return () => {
      window.clearTimeout(startupTimer)
      window.clearInterval(periodicTimer)
      clearHideTimer()
      if (pendingUpdateRef.current) {
        void pendingUpdateRef.current.close().catch(() => {})
        pendingUpdateRef.current = null
      }
    }
  }, [checkForUpdates, clearHideTimer, isDesktop])

  return {
    isDesktop,
    status,
    updateInfo,
    progress,
    error,
    isBannerVisible,
    checkForUpdates,
    installUpdate,
    dismissBanner,
    openBanner,
  }
}
