import React from 'react'
import { KeyRound, Loader2 } from 'lucide-react'
import { ModalShell } from '../common'
import { getInputClass, getSubtleText } from './StyleClass'

interface ProfilePasswordModalProps {
  isOpen: boolean
  isDark: boolean
  newPassword: string
  confirmPassword: string
  saving: boolean
  error: string | null
  onNewPasswordChange: (value: string) => void
  onConfirmPasswordChange: (value: string) => void
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
}

export const ProfilePasswordModal: React.FC<ProfilePasswordModalProps> = ({
  isOpen,
  isDark,
  newPassword,
  confirmPassword,
  saving,
  error,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onClose,
  onSubmit,
}) => {
  if (!isOpen) return null

  const subtleText = getSubtleText(isDark)
  const inputClass = getInputClass(isDark)

  return (
    <ModalShell
      title="Modifier le mot de passe"
      subtitle="Définissez un nouveau mot de passe personnel pour votre compte"
      isDark={isDark}
      maxWidth="md"
      positioning="fixed"
      onClose={onClose}
      onSubmit={onSubmit}
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
            {error}
          </div>
        )}

        <div>
          <label className={`mb-1 block text-xs font-medium ${subtleText}`}>
            Nouveau mot de passe (min. 8 caractères)
          </label>
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => onNewPasswordChange(e.target.value)}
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
            onChange={(e) => onConfirmPasswordChange(e.target.value)}
            className={inputClass}
            required
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl px-4 py-2 text-xs font-medium transition cursor-pointer ${
              isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-600 disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
            {saving ? 'Mise à jour...' : 'Mettre à jour le mot de passe'}
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
