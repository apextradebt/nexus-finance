import React from 'react'
import { Check } from 'lucide-react'
import { AVATAR_PRESETS, type UserProfileData } from './presets'
import { getInputClass, getSubtleText } from './StyleClass'

interface ProfilFormProps {
  handleSaveProfile: (e: React.FormEvent) => void
  setDraft: React.Dispatch<React.SetStateAction<UserProfileData>>
  draft: UserProfileData
  theme: 'light' | 'dark'
}

export default function ProfilForm({
  handleSaveProfile,
  setDraft,
  draft,
  theme,
}: ProfilFormProps) {
  const isDark = theme === 'dark'
  const subtleText = getSubtleText(isDark)
  const inputClass = getInputClass(isDark)

  return (
    <form
      onSubmit={handleSaveProfile}
      className={`mt-6 space-y-4 border-t pt-5 ${
        isDark ? 'border-slate-700/60' : 'border-slate-200/80'
      }`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className={`text-xs font-medium ${subtleText}`}>Choisir un avatar :</span>
        {AVATAR_PRESETS.map((url) => (
          <button
            key={url}
            type="button"
            onClick={() => setDraft((prev) => ({ ...prev, avatar: url }))}
            className={`h-10 w-10 overflow-hidden rounded-full ring-2 transition ${
              draft.avatar === url
                ? 'scale-105 ring-indigo-500'
                : 'ring-transparent opacity-70 hover:opacity-100'
            }`}
          >
            <img src={url} alt="Avatar preset" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>
            Nom complet
          </label>
          <input
            type="text"
            value={draft.fullName}
            onChange={(e) => setDraft((prev) => ({ ...prev, fullName: e.target.value }))}
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Poste / Rôle</label>
          <input
            type="text"
            value={draft.role}
            onChange={(e) => setDraft((prev) => ({ ...prev, role: e.target.value }))}
            className={inputClass}
          />
        </div>
        <div>
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Email</label>
          <input
            type="email"
            value={draft.email}
            onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Téléphone</label>
          <input
            type="text"
            value={draft.phone}
            onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
            className={inputClass}
          />
        </div>
        <div>
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Société</label>
          <input
            type="text"
            value={draft.company}
            onChange={(e) => setDraft((prev) => ({ ...prev, company: e.target.value }))}
            className={inputClass}
          />
        </div>
        <div>
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Bio</label>
          <input
            type="text"
            value={draft.bio}
            onChange={(e) => setDraft((prev) => ({ ...prev, bio: e.target.value }))}
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-600"
        >
          <Check size={14} />
          Enregistrer les modifications
        </button>
      </div>
    </form>
  )
}
