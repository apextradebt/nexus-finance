import { API_URL_CHANGED_EVENT, getApiBaseUrl } from './apiConfig'

/*
 * Session de l'utilisateur : connexion avec un compte Nextcloud via l'API (POST /auth/login),
 * qui renvoie un jeton envoyé ensuite en « Authorization: Bearer … » sur chaque appel.
 * Le jeton est lié à l'adresse de l'API : changer d'adresse déconnecte.
 */

export interface UtilisateurConnecte {
  sub: string
  nom: string
  admin: boolean
  doitChangerMotDePasse?: boolean
  role?: 'admin' | 'manager' | 'user' | 'viewer' | string
  prenom?: string
  nomFamille?: string
  email?: string
  numero?: string
  entreprises?: string[]
  heuresParSemaine?: number
  maxTachesParalleles?: number
  horairesTravail?: string
  joursTravail?: number
  photoProfil?: string
}

interface SessionEnregistree {
  jeton: string
  utilisateur: UtilisateurConnecte
  expireLe: number
  apiUrl: string
}

const SESSION_STORAGE_KEY = 'nexus_finance_session_v1'
export const SESSION_CHANGED_EVENT = 'nexus:session-changed'

const notifier = () => window.dispatchEvent(new CustomEvent(SESSION_CHANGED_EVENT))

export function getSession(): SessionEnregistree | null {
  try {
    const brut = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!brut) return null
    const s = JSON.parse(brut) as SessionEnregistree
    if (!s?.jeton || s.expireLe < Date.now() || s.apiUrl !== getApiBaseUrl()) return null
    return s
  } catch {
    return null
  }
}

export function getUtilisateur(): UtilisateurConnecte | null {
  return getSession()?.utilisateur ?? null
}

export function deconnecter(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
  notifier()
}

// Changer d'adresse d'API ferme la session (le jeton ne vaut que pour un serveur)
window.addEventListener(API_URL_CHANGED_EVENT, () => notifier())

/** En-tête d'authentification à joindre aux appels de l'API. */
export function authHeaders(): Record<string, string> {
  const s = getSession()
  return s ? { Authorization: `Bearer ${s.jeton}` } : {}
}

/** fetch vers l'API avec le jeton de session ; une réponse 401 ferme la session. */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = { ...authHeaders(), ...(init.headers as Record<string, string> | undefined) }
  const response = await fetch(input, { ...init, headers })
  if (response.status === 401 && getSession()) deconnecter()
  return response
}

export interface ApiUploadResult {
  status: number
  responseText: string
}

/** Envoie un FormData via XHR avec suivi de progression et jeton de session ; une réponse 401 ferme la session. */
export function apiUploadFormData(
  url: string,
  formData: FormData,
  onProgress?: (percent: number) => void,
): Promise<ApiUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', url)

    const headers = authHeaders()
    for (const [key, value] of Object.entries(headers)) {
      xhr.setRequestHeader(key, value)
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100))
        onProgress(pct)
      }
    }

    xhr.onload = () => {
      if (xhr.status === 401 && getSession()) deconnecter()
      resolve({ status: xhr.status, responseText: xhr.responseText })
    }

    xhr.onerror = () => {
      reject(new Error("Erreur réseau lors de l'envoi des fichiers vers le serveur."))
    }

    xhr.send(formData)
  })
}

export class ConnexionError extends Error {}

export async function connecter(identifiant: string, motDePasse: string): Promise<UtilisateurConnecte> {
  const apiUrl = getApiBaseUrl()
  let response: Response
  try {
    response = await fetch(`${apiUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifiant, motDePasse }),
    })
  } catch {
    throw new ConnexionError(`Serveur injoignable (${apiUrl}). Vérifiez l'adresse du serveur.`)
  }

  if (!response.ok) {
    let message = `Connexion impossible (erreur ${response.status}).`
    try {
      const corps = (await response.json()) as { message?: string | string[] }
      if (corps?.message) message = Array.isArray(corps.message) ? corps.message.join(', ') : corps.message
    } catch {
      // Réponse non JSON
    }
    if (response.status === 404)
      message = "Ce serveur ne gère pas encore la connexion : mettez à jour l'API (ERP-API)."
    throw new ConnexionError(message)
  }

  const data = (await response.json()) as { jeton: string; expireDans: number; utilisateur: UtilisateurConnecte }
  const session: SessionEnregistree = {
    jeton: data.jeton,
    utilisateur: data.utilisateur,
    expireLe: Date.now() + data.expireDans * 1000,
    apiUrl,
  }
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    throw new ConnexionError("Impossible d'enregistrer la session sur cet appareil.")
  }
  notifier()
  return data.utilisateur
}

export async function changerMotDePasse(nouveauMotDePasse: string): Promise<UtilisateurConnecte> {
  const apiUrl = getApiBaseUrl()
  let response: Response
  try {
    response = await apiFetch(`${apiUrl}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nouveauMotDePasse }),
    })
  } catch {
    throw new ConnexionError(`Serveur injoignable (${apiUrl}).`)
  }

  if (!response.ok) {
    let message = `Impossible de modifier le mot de passe (erreur ${response.status}).`
    try {
      const corps = (await response.json()) as { message?: string | string[] }
      if (corps?.message) {
        message = Array.isArray(corps.message) ? corps.message.join(', ') : corps.message
      }
    } catch {
      // Non JSON
    }
    throw new ConnexionError(message)
  }

  const data = (await response.json()) as {
    jeton: string
    expireDans: number
    utilisateur: UtilisateurConnecte
  }
  const session: SessionEnregistree = {
    jeton: data.jeton,
    utilisateur: data.utilisateur,
    expireLe: Date.now() + data.expireDans * 1000,
    apiUrl,
  }
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  notifier()
  return data.utilisateur
}

export async function mettreAJourMonProfil(payload: {
  prenom?: string
  nom?: string
  email?: string
  numero?: string
  heuresParSemaine?: number
  maxTachesParalleles?: number
  horairesTravail?: string
  joursTravail?: number
  photoProfil?: string
}): Promise<UtilisateurConnecte> {
  const apiUrl = getApiBaseUrl()
  let response: Response
  try {
    response = await apiFetch(`${apiUrl}/auth/me`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new ConnexionError(`Serveur injoignable (${apiUrl}).`)
  }

  if (!response.ok) {
    let message = `Impossible de mettre à jour le profil (erreur ${response.status}).`
    try {
      const corps = (await response.json()) as { message?: string | string[] }
      if (corps?.message) {
        message = Array.isArray(corps.message) ? corps.message.join(', ') : corps.message
      }
    } catch {
      // Non JSON
    }
    throw new ConnexionError(message)
  }

  const data = (await response.json()) as {
    jeton: string
    expireDans: number
    utilisateur: UtilisateurConnecte
  }
  const session: SessionEnregistree = {
    jeton: data.jeton,
    utilisateur: data.utilisateur,
    expireLe: Date.now() + data.expireDans * 1000,
    apiUrl,
  }
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  notifier()
  return data.utilisateur
}

/** Construit l'URL publique d'affichage d'une photo de profil stockée sur Nextcloud. */
export function getAvatarUrl(photoProfil?: string | null): string | null {
  const trimmed = (photoProfil ?? '').trim()
  if (!trimmed) return null
  return `${getApiBaseUrl()}/auth/avatar/${encodeURIComponent(trimmed)}`
}

/** Téléverse une nouvelle photo de profil sur Nextcloud (/NEXUS-ERP/PhotosProfil/). */
export async function uploaderMaPhotoProfil(file: File): Promise<UtilisateurConnecte> {
  const apiUrl = getApiBaseUrl()
  const formData = new FormData()
  formData.append('file', file)

  let response: Response
  try {
    response = await apiFetch(`${apiUrl}/auth/me/avatar`, {
      method: 'POST',
      body: formData,
    })
  } catch {
    throw new ConnexionError(`Serveur injoignable (${apiUrl}).`)
  }

  if (!response.ok) {
    let message = `Impossible d'enregistrer la photo de profil (erreur ${response.status}).`
    try {
      const corps = (await response.json()) as { message?: string | string[] }
      if (corps?.message) {
        message = Array.isArray(corps.message) ? corps.message.join(', ') : corps.message
      }
    } catch {
      // Non JSON
    }
    throw new ConnexionError(message)
  }

  const data = (await response.json()) as {
    jeton: string
    expireDans: number
    utilisateur: UtilisateurConnecte
  }
  const session: SessionEnregistree = {
    jeton: data.jeton,
    utilisateur: data.utilisateur,
    expireLe: Date.now() + data.expireDans * 1000,
    apiUrl,
  }
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  notifier()
  return data.utilisateur
}

/** Rafraîchit le profil connecté depuis GET /auth/me (rôle, entreprises, coordonnées). */
export async function rafraichirProfilSession(): Promise<UtilisateurConnecte | null> {
  const courante = getSession()
  if (!courante) return null
  try {
    const response = await apiFetch(`${getApiBaseUrl()}/auth/me`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return courante.utilisateur
    const profil = (await response.json()) as UtilisateurConnecte
    const miseAJour: SessionEnregistree = {
      ...courante,
      utilisateur: {
        ...courante.utilisateur,
        ...profil,
      },
    }
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(miseAJour))
    notifier()
    return miseAJour.utilisateur
  } catch {
    return courante.utilisateur
  }
}
