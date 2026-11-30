import React, { useEffect, useState } from 'react'
import { Briefcase, Check, Edit3, LogOut, Mail, Phone, X } from 'lucide-react'
import { DEFAULT_PROFILE, PROFILE_STORAGE_KEY, type UserProfileData } from './presets'
import { getCardClass, getSubtleText } from './StyleClass'
import ProfilForm from './ProfilForm'

interface TopProfilCardProps {
  theme: 'light' | 'dark'
  onLogout?: () => void
  setIsLoggedOut: (loggedOut: boolean) => void
}

function loadProfile(): UserProfileData {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY)
    if (!raw) return DEFAULT_PROFILE
    return { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as Partial<UserProfileData>) }
  } catch {
    return DEFAULT_PROFILE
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

  const [profile, setProfile] = useState<UserProfileData>(loadProfile)
  const [savedFeedback, setSavedFeedback] = useState(false)
  const [draft, setDraft] = useState<UserProfileData>(profile)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
    } catch {
      // ignore
    }
  }, [profile])

  const handleLogout = () => {
    if (onLogout) {
      onLogout()
    } else {
      setIsLoggedOut(true)
    }
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    setProfile(draft)
    setIsEditing(false)
    setSavedFeedback(true)
    window.setTimeout(() => setSavedFeedback(false), 2000)
  }

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative">
            <img
              src={isEditing ? draft.avatar : profile.avatar}
              alt={profile.fullName}
              className="h-20 w-20 rounded-full object-cover ring-4 ring-indigo-500/25"
            />
            <span
              title="Connecté"
              className="absolute bottom-0.5 right-0.5 h-4 w-4 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight">{profile.fullName}</h1>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
                Session active
              </span>
              {savedFeedback && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold text-indigo-500">
                  <Check size={12} /> Profil mis à jour
                </span>
              )}
            </div>
            <p className={`mt-0.5 text-sm font-medium ${subtleText}`}>{profile.role}</p>
            <div className={`mt-2 flex flex-wrap items-center gap-4 text-xs ${subtleText}`}>
              <span className="inline-flex items-center gap-1.5">
                <Mail size={13} /> {profile.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone size={13} /> {profile.phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Briefcase size={13} /> {profile.company}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setDraft(profile)
              setIsEditing((prev) => !prev)
            }}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold transition ${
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
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-2xl bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-500 hover:text-white"
          >
            <LogOut size={14} />
            Se déconnecter
          </button>
        </div>
      </div>

      {!isEditing && profile.bio && (
        <p className={`mt-4 text-sm ${subtleText}`}>{profile.bio}</p>
      )}

      {isEditing && (
        <ProfilForm
          handleSaveProfile={handleSaveProfile}
          setDraft={setDraft}
          draft={draft}
          theme={theme}
        />
      )}
    </section>
  )
}
