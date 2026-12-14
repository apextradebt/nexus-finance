import React, { useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_PROFILE, PROFILE_STORAGE_KEY, type UserProfileData } from './presets'
import type { ProfileEditDraft } from './ProfilForm'
import {
  changerMotDePasse,
  getAvatarUrl,
  getUtilisateur,
  mettreAJourMonProfil,
  SESSION_CHANGED_EVENT,
  uploaderMaPhotoProfil,
  type UtilisateurConnecte,
} from '../../services/session'
import { useCompany } from '../../context/CompanyContext'
import { USER_ROLE_META, type UserRole } from '../../types/user'

function getUserStorageKey(sub?: string): string {
  return sub ? `${PROFILE_STORAGE_KEY}_${sub}` : PROFILE_STORAGE_KEY
}

function splitName(fullName: string): { prenom: string; nomFamille: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length <= 1) return { prenom: parts[0] ?? '', nomFamille: '' }
  return { prenom: parts[0], nomFamille: parts.slice(1).join(' ') }
}

function buildProfileFromSession(
  user: UtilisateurConnecte | null,
  companyLabels: string[],
): ProfileEditDraft {
  const storageKey = getUserStorageKey(user?.sub)
  let saved: Partial<UserProfileData> = {}
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) saved = JSON.parse(raw) as Partial<UserProfileData>
  } catch {
    // ignore
  }

  const fallbackSplit = splitName(user?.nom || saved.fullName || '')
  const prenom = user?.prenom || fallbackSplit.prenom
  const nomFamille = user?.nomFamille || fallbackSplit.nomFamille
  const fullNameFromSession = `${prenom} ${nomFamille}`.trim() || user?.nom || ''

  const roleKey = (user?.role as UserRole | undefined) ?? (user?.admin ? 'admin' : 'user')
  const roleLabel =
    USER_ROLE_META[roleKey]?.label ?? (user?.admin ? 'Administrateur' : 'Utilisateur')

  const companyDisplay =
    companyLabels.length > 0
      ? companyLabels.join(' • ')
      : user?.admin
        ? 'Accès groupe complet'
        : 'Aucune entreprise attribuée'

  return {
    fullName: fullNameFromSession || saved.fullName || DEFAULT_PROFILE.fullName,
    prenom,
    nomFamille,
    role: roleLabel,
    email: user?.email || saved.email || '',
    phone: user?.numero || saved.phone || '',
    company: companyDisplay,
    avatar: saved.avatar || DEFAULT_PROFILE.avatar,
    bio: saved.bio ?? '',
    heuresParSemaine: user?.heuresParSemaine ?? 35,
    maxTachesParalleles: user?.maxTachesParalleles ?? 3,
    horairesTravail: user?.horairesTravail ?? '09:00 - 18:00',
    joursTravail: user?.joursTravail ?? 5,
  }
}

interface UseProfileEditorOptions {
  onLogout?: () => void
  setIsLoggedOut: (loggedOut: boolean) => void
}

export function useProfileEditor({ onLogout, setIsLoggedOut }: UseProfileEditorOptions) {
  const { entities } = useCompany()

  const [sessionUser, setSessionUser] = useState<UtilisateurConnecte | null>(getUtilisateur)
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)

  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const avatarInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const onSessionChange = () => setSessionUser(getUtilisateur())
    window.addEventListener(SESSION_CHANGED_EVENT, onSessionChange)
    return () => window.removeEventListener(SESSION_CHANGED_EVENT, onSessionChange)
  }, [])

  const assignedCompanyNames = useMemo(() => {
    const map = new Map(entities.map((e) => [e.id.toLowerCase(), e.name]))
    const list = sessionUser?.entreprises ?? []
    if (list.length > 0) {
      return Array.from(new Set(list.map((id) => map.get(id.toLowerCase()) ?? id)))
    }
    if (sessionUser?.admin) {
      return Array.from(new Set(entities.map((e) => e.name)))
    }
    return []
  }, [entities, sessionUser])

  const computedProfile = useMemo(
    () => buildProfileFromSession(sessionUser, assignedCompanyNames),
    [sessionUser, assignedCompanyNames],
  )
  const [draft, setDraft] = useState<ProfileEditDraft>(computedProfile)

  const showNotice = (msg: string) => {
    setSavedFeedback(msg)
    window.setTimeout(() => setSavedFeedback(null), 2600)
  }

  const handleLogout = () => {
    if (onLogout) {
      onLogout()
    } else {
      setIsLoggedOut(true)
    }
  }

  const toggleEditing = () => {
    setDraft(computedProfile)
    setProfileError(null)
    setIsChangingPassword(false)
    setIsEditing((prev) => !prev)
  }

  const openPasswordModal = () => {
    setPasswordError(null)
    setNewPassword('')
    setConfirmPassword('')
    setIsEditing(false)
    setIsChangingPassword(true)
  }

  const closePasswordModal = () => {
    setIsChangingPassword(false)
    setPasswordError(null)
    setNewPassword('')
    setConfirmPassword('')
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (savingProfile) return
    setSavingProfile(true)
    setProfileError(null)
    try {
      await mettreAJourMonProfil({
        prenom: draft.prenom.trim(),
        nom: draft.nomFamille.trim(),
        email: draft.email.trim(),
        numero: draft.phone.trim(),
        heuresParSemaine: draft.heuresParSemaine,
        maxTachesParalleles: draft.maxTachesParalleles,
        horairesTravail: draft.horairesTravail.trim(),
        joursTravail: draft.joursTravail,
      })
      try {
        localStorage.setItem(
          getUserStorageKey(sessionUser?.sub),
          JSON.stringify({
            ...draft,
            fullName: `${draft.prenom.trim()} ${draft.nomFamille.trim()}`.trim(),
          }),
        )
      } catch {
        // ignore
      }
      setIsEditing(false)
      showNotice('Profil synchronisé avec le serveur')
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Impossible de mettre à jour le profil.',
      )
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (savingPassword) return
    if (newPassword.length < 8) {
      setPasswordError('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Les deux mots de passe ne correspondent pas.')
      return
    }

    setSavingPassword(true)
    setPasswordError(null)
    try {
      await changerMotDePasse(newPassword)
      setNewPassword('')
      setConfirmPassword('')
      setIsChangingPassword(false)
      showNotice('Mot de passe modifié avec succès')
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Impossible de modifier le mot de passe.',
      )
    } finally {
      setSavingPassword(false)
    }
  }

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || uploadingAvatar) return
    setUploadingAvatar(true)
    setAvatarError(null)
    try {
      await uploaderMaPhotoProfil(file)
      showNotice('Photo de profil enregistrée sur Nextcloud')
    } catch (err) {
      setAvatarError(
        err instanceof Error ? err.message : "Impossible d'envoyer la photo de profil.",
      )
    } finally {
      setUploadingAvatar(false)
    }
  }

  const nextcloudAvatarUrl = getAvatarUrl(sessionUser?.photoProfil)

  const initials = useMemo(() => {
    const parts = computedProfile.fullName.trim().split(/\s+/).filter(Boolean)
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    return (computedProfile.fullName.slice(0, 2) || 'NF').toUpperCase()
  }, [computedProfile.fullName])

  return {
    sessionUser,
    savedFeedback,
    assignedCompanyNames,
    computedProfile,
    nextcloudAvatarUrl,
    initials,
    isEditing,
    toggleEditing,
    draft,
    setDraft,
    savingProfile,
    profileError,
    handleSaveProfile,
    isChangingPassword,
    openPasswordModal,
    closePasswordModal,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    savingPassword,
    passwordError,
    handleChangePassword,
    uploadingAvatar,
    avatarError,
    avatarInputRef,
    handleAvatarFileChange,
    handleLogout,
  }
}
