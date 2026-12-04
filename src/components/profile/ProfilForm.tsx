import React from 'react'
import { Check, Loader2, Upload } from 'lucide-react'
import { AVATAR_PRESETS, type UserProfileData } from './presets'
import { getInputClass, getSubtleText } from './StyleClass'

export interface ProfileEditDraft extends UserProfileData {
  prenom: string
  nomFamille: string
  heuresParSemaine: number
  maxTachesParalleles: number
  horairesTravail: string
  joursTravail: number
}

interface ProfilFormProps {
  handleSaveProfile: (e: React.FormEvent) => void
  setDraft: React.Dispatch<React.SetStateAction<ProfileEditDraft>>
  draft: ProfileEditDraft
  theme: 'light' | 'dark'
  saving?: boolean
  error?: string | null
  onPickAvatar?: () => void
  uploadingAvatar?: boolean
}

export default function ProfilForm({
  handleSaveProfile,
  setDraft,
  draft,
  theme,
  saving = false,
  error = null,
  onPickAvatar,
  uploadingAvatar = false,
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
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {onPickAvatar && (
          <button
            type="button"
            onClick={onPickAvatar}
            disabled={uploadingAvatar}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-500/25 dark:text-indigo-300 disabled:opacity-50 cursor-pointer"
          >
            {uploadingAvatar ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Upload size={13} />
            )}
            {uploadingAvatar ? 'Envoi sur Nextcloud...' : 'Importer ma photo (Nextcloud)'}
          </button>
        )}
        <span className={`text-xs font-medium ${subtleText}`}>ou choisir un avatar :</span>
        {AVATAR_PRESETS.map((url) => (
          <button
            key={url}
            type="button"
            onClick={() => setDraft((prev) => ({ ...prev, avatar: url }))}
            className={`h-10 w-10 overflow-hidden rounded-full ring-2 transition cursor-pointer ${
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
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Prénom *</label>
          <input
            type="text"
            value={draft.prenom}
            onChange={(e) => setDraft((prev) => ({ ...prev, prenom: e.target.value }))}
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Nom *</label>
          <input
            type="text"
            value={draft.nomFamille}
            onChange={(e) => setDraft((prev) => ({ ...prev, nomFamille: e.target.value }))}
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Email *</label>
          <input
            type="email"
            value={draft.email}
            onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Numéro de téléphone</label>
          <input
            type="tel"
            value={draft.phone}
            onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
            placeholder="+33 6 12 34 56 78"
            className={inputClass}
          />
        </div>
        <div className="md:col-span-2">
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>Bio (optionnel)</label>
          <input
            type="text"
            value={draft.bio}
            onChange={(e) => setDraft((prev) => ({ ...prev, bio: e.target.value }))}
            placeholder="Quelques mots sur votre rôle..."
            className={inputClass}
          />
        </div>
      </div>

      {/* Préférences de travail & charge */}
      <div
        className={`rounded-2xl border p-4 space-y-3 ${
          isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200/80 bg-slate-50/70'
        }`}
      >
        <p className="text-xs font-bold">Préférences de travail &amp; détection de charge</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={`mb-1 block text-[11px] font-medium ${subtleText}`}>
              Heures / semaine
            </label>
            <input
              type="number"
              min={1}
              max={80}
              value={draft.heuresParSemaine}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  heuresParSemaine: Number(e.target.value) || 35,
                }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className={`mb-1 block text-[11px] font-medium ${subtleText}`}>
              Jours / semaine
            </label>
            <input
              type="number"
              min={1}
              max={7}
              value={draft.joursTravail}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  joursTravail: Math.min(7, Math.max(1, Number(e.target.value) || 5)),
                }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className={`mb-1 block text-[11px] font-medium ${subtleText}`}>
              Tâches en parallèle max
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={draft.maxTachesParalleles}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  maxTachesParalleles: Math.max(1, Number(e.target.value) || 3),
                }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className={`mb-1 block text-[11px] font-medium ${subtleText}`}>
              Horaires habituels
            </label>
            <input
              type="text"
              value={draft.horairesTravail}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, horairesTravail: e.target.value }))
              }
              placeholder="09:00 - 18:00"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-600 disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
          {saving ? 'Enregistrement...' : 'Enregistrer sur le serveur'}
        </button>
      </div>
    </form>
  )
}
