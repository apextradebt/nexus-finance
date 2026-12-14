import { invoke } from '@tauri-apps/api/core'

function isTauriEnvironment(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

/**
 * Enregistre un Blob sur le disque :
 * - En build desktop Tauri : écrit directement dans le dossier Téléchargements via la commande Rust native `save_downloaded_file` et renvoie le chemin complet.
 * - Dans un navigateur web : déclenche un téléchargement HTML5 standard et renvoie `null`.
 */
export async function saveBlobToDisk(
  blob: Blob,
  filename: string
): Promise<string | null> {
  if (isTauriEnvironment()) {
    const buffer = await blob.arrayBuffer()
    const bytes = Array.from(new Uint8Array(buffer))
    return invoke<string>('save_downloaded_file', {
      filename,
      data: bytes,
    })
  }

  const blobUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = blobUrl
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
  return null
}
