import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Briefcase,
  Building2,
  Camera,
  Check,
  Clock,
  Edit3,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react'
import { DEFAULT_PROFILE, PROFILE_STORAGE_KEY, type UserProfileData } from './presets'
import { getCardClass, getInputClass, getSubtleText } from './StyleClass'
import ProfilForm, { type ProfileEditDraft } from './ProfilForm'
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

interface TopProfilCardProps {
  theme: 'light' | 'dark'
  onLogout?: () => void
  setIsLoggedOut: (loggedOut: boolean) => void
}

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

export default function TopProfilCard({
  theme,
  onLogout,
  setIsLoggedOut,
}: TopProfilCardProps) {
  const isDark = theme === 'dark'
  const cardClass = getCardClass(isDark)
  const subtleText = getSubtleText(isDark)
  const inputClass = getInputClass(isDark)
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

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative group">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => void handleAvatarFileChange(e)}
              className="hidden"
            />
            {nextcloudAvatarUrl ? (
              <img
                src={nextcloudAvatarUrl}
                alt={computedProfile.fullName}
                className="h-20 w-20 rounded-full object-cover ring-4 ring-indigo-500/25"
              />
            ) : computedProfile.avatar && computedProfile.avatar !== DEFAULT_PROFILE.avatar ? (
              <img
                src={isEditing ? draft.avatar : computedProfile.avatar}
                alt={computedProfile.fullName}
                className="h-20 w-20 rounded-full object-cover ring-4 ring-indigo-500/25"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-500/15 text-xl font-bold text-indigo-500 ring-4 ring-indigo-500/20">
                {initials}
              </div>
            )}
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploadingAvatar}
              title="Importer une photo de profil (stockée sur Nextcloud)"
              className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/50 text-white opacity-0 transition-opacity group-hover:opacity-100 cursor-pointer disabled:opacity-70"
            >
              {uploadingAvatar ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Camera size={20} />
              )}
            </button>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploadingAvatar}
              title="Changer la photo de profil"
              className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-indigo-600 text-white shadow-md transition hover:bg-indigo-500 dark:border-slate-900 cursor-pointer"
            >
              {uploadingAvatar ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Camera size={12} />
              )}
            </button>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight">{computedProfile.fullName}</h1>
              {sessionUser?.sub && (
                <span className={`font-mono text-xs ${subtleText}`}>
                  @{sessionUser.sub}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  sessionUser?.admin
                    ? 'bg-rose-500/15 text-rose-500'
                    : 'bg-indigo-500/15 text-indigo-500'
                }`}
              >
                <ShieldCheck size={12} />
                {computedProfile.role}
              </span>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
                Session active
              </span>
              {savedFeedback && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold text-indigo-500">
                  <Check size={12} /> {savedFeedback}
                </span>
              )}
            </div>

            <div className={`mt-2 flex flex-wrap items-center gap-4 text-xs ${subtleText}`}>
              {computedProfile.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail size={13} /> {computedProfile.email}
                </span>
              )}
              {computedProfile.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={13} /> {computedProfile.phone}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Briefcase size={13} /> {computedProfile.company}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={13} /> {computedProfile.heuresParSemaine}h/sem · {computedProfile.horairesTravail}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers size={13} /> Max {computedProfile.maxTachesParalleles} tâches parallèles
              </span>
            </div>

            {assignedCompanyNames.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {assignedCompanyNames.map((name, idx) => (
                  <span
                    key={`${name}-${idx}`}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      isDark
                        ? 'border-slate-700 bg-slate-800/80 text-slate-200'
                        : 'border-slate-200 bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Building2 size={11} className="text-indigo-500" />
                    {name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft(computedProfile)
              setProfileError(null)
              setIsChangingPassword(false)
              setIsEditing((prev) => !prev)
            }}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
              isDark
                ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            }`}
          >
            {isEditing ? <X size={14} /> : <Edit3 size={14} />}
            {isEditing ? 'Annuler' : 'Modifier mes infos'}
          </button>

          <button
            type="button"
            onClick={() => {
              setPasswordError(null)
              setNewPassword('')
              setConfirmPassword('')
              setIsEditing(false)
              setIsChangingPassword((prev) => !prev)
            }}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
              isDark
                ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            }`}
          >
            {isChangingPassword ? <X size={14} /> : <KeyRound size={14} />}
            {isChangingPassword ? 'Annuler' : 'Mot de passe'}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-2xl bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-500 hover:text-white cursor-pointer"
          >
            <LogOut size={14} />
            Se déconnecter
          </button>
        </div>
      </div>

      {avatarError && (
        <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-500">
          {avatarError}
        </div>
      )}

      {!isEditing && !isChangingPassword && computedProfile.bio && (
        <p className={`mt-4 text-sm ${subtleText}`}>{computedProfile.bio}</p>
      )}

      {isEditing && (
        <ProfilForm
          handleSaveProfile={(e) => void handleSaveProfile(e)}
          setDraft={setDraft}
          draft={draft}
          theme={theme}
          saving={savingProfile}
          error={profileError}
          onPickAvatar={() => avatarInputRef.current?.click()}
          uploadingAvatar={uploadingAvatar}
        />
      )}

      {isChangingPassword && (
        <form
          onSubmit={(e) => void handleChangePassword(e)}
          className={`mt-6 space-y-4 border-t pt-5 ${
            isDark ? 'border-slate-700/60' : 'border-slate-200/80'
          }`}
        >
          {passwordError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
              {passwordError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className={`mb-1 block text-xs font-medium ${subtleText}`}>
                Nouveau mot de passe (min. 8 caractères)
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Majuscule, chiffre et symbole recommandés"
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${subtleText}`}>
                Confirmer le nouveau mot de passe
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
                required
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-600 disabled:opacity-60 cursor-pointer"
            >
              {savingPassword ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <KeyRound size={14} />
              )}
              {savingPassword ? 'Mise à jour...' : 'Mettre à jour le mot de passe'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
