/**
 * Ouvre un lien externe dans le navigateur système sous Tauri,
 * ou dans un nouvel onglet en environnement web classique.
 */
export async function openExternalUrl(url: string): Promise<void> {
  if (!url) return

  const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
  if (isTauri) {
    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener')
      await openUrl(url)
      return
    } catch (err) {
      console.warn('[openExternalUrl] fallback window.open:', err)
    }
  }

  window.open(url, '_blank', 'noopener,noreferrer')
}
