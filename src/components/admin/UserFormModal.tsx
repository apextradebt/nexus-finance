import React from 'react'
import { Check, Copy, KeyRound, Loader2, RefreshCw } from 'lucide-react'
import type { CompanyEntity } from '../../types/company'
import {
  USER_ROLES,
  USER_ROLE_META,
  type CreateUserPayload,
  type UpdateUserPayload,
  type User,
} from '../../types/user'
import { ModalShell } from '../common'
import { useUserForm } from './useUserForm'
import { UserCompaniesSection } from './UserCompaniesSection'

interface UserFormModalProps {
  isOpen: boolean
  theme: 'light' | 'dark'
  editingUser: User | null
  companies: CompanyEntity[]
  onClose: () => void
  onSubmit: (payload: CreateUserPayload | UpdateUserPayload) => Promise<void>
}

export const UserFormModal: React.FC<UserFormModalProps> = ({
  isOpen,
  theme,
  editingUser,
  companies,
  onClose,
  onSubmit,
}) => {
  const isDark = theme === 'dark'
  const form = useUserForm({ isOpen, editingUser, companies, onClose, onSubmit })

  if (!isOpen) return null

  const inputCls = `w-full rounded-xl border px-3.5 py-2 text-xs outline-none transition ${
    isDark
      ? 'border-slate-700 bg-slate-900/90 text-white placeholder:text-slate-500 focus:border-indigo-400'
      : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-indigo-500'
  }`

  return (
    <ModalShell
      title={editingUser ? "Modifier l'utilisateur" : 'Ajouter un utilisateur'}
      subtitle="Compte Nextcloud, accès provisoire et périmètre d'entreprises"
      isDark={isDark}
      maxWidth="2xl"
      positioning="fixed"
      onClose={onClose}
      onSubmit={(e) => void form.handleSubmit(e)}
    >
      <div className="space-y-4">
        {form.error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
            {form.error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Prénom *</label>
            <input
              type="text"
              required
              value={form.prenom}
              onChange={(e) => form.handlePrenomChange(e.target.value)}
              placeholder="Alice"
              className={inputCls}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Nom *</label>
            <input
              type="text"
              required
              value={form.nom}
              onChange={(e) => form.handleNomChange(e.target.value)}
              placeholder="Dupont"
              className={inputCls}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Adresse email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => form.setEmail(e.target.value)}
              placeholder="alice.dupont@entreprise.fr"
              className={inputCls}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Numéro de téléphone</label>
            <input
              type="tel"
              value={form.numero}
              onChange={(e) => form.setNumero(e.target.value)}
              placeholder="+33 6 12 34 56 78"
              className={inputCls}
            />
          </div>
        </div>

        {/* Identifiants de première connexion */}
        <div
          className={`space-y-3 rounded-2xl border p-4 ${
            isDark ? 'border-slate-800 bg-slate-800/40' : 'border-indigo-100 bg-indigo-50/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <KeyRound size={14} className="text-indigo-500" />
              <span>
                {editingUser
                  ? 'Identifiant & réinitialisation du mot de passe'
                  : 'Accès de première connexion (compte Nextcloud)'}
              </span>
            </div>
            {form.motDePasseProvisoire && (
              <button
                type="button"
                onClick={() => void form.handleCopyCredentials()}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/15 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 transition hover:bg-indigo-600/25 dark:text-indigo-300 cursor-pointer"
              >
                {form.copiedCreds ? <Check size={12} /> : <Copy size={12} />}
                {form.copiedCreds ? 'Copié !' : 'Copier les accès'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Identifiant de connexion *
              </label>
              <input
                type="text"
                required={!editingUser}
                disabled={Boolean(editingUser)}
                value={form.identifiant}
                onChange={(e) => form.handleIdentifiantChange(e.target.value)}
                placeholder="alice.dupont"
                spellCheck={false}
                className={`${inputCls} font-mono ${editingUser ? 'opacity-65 cursor-not-allowed' : ''}`}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                {editingUser
                  ? 'Nouveau mot de passe provisoire (optionnel)'
                  : 'Mot de passe provisoire *'}
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  required={!editingUser}
                  value={form.motDePasseProvisoire}
                  onChange={(e) => form.setMotDePasseProvisoire(e.target.value)}
                  placeholder={editingUser ? 'Laisser vide pour conserver' : 'Min. 8 caractères'}
                  spellCheck={false}
                  className={`${inputCls} font-mono`}
                />
                <button
                  type="button"
                  onClick={form.regeneratePassword}
                  title="Générer un mot de passe robuste"
                  className={`inline-flex shrink-0 items-center justify-center rounded-xl border px-2.5 transition cursor-pointer ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <RefreshCw size={13} />
                </button>
              </div>
            </div>
          </div>

          <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            L'utilisateur pourra se connecter immédiatement avec cet identifiant et sera invité à
            définir son mot de passe personnel dès sa première connexion.
          </p>
        </div>

        {/* Rôle */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold">Rôle et droits</label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {USER_ROLES.map((r) => {
              const meta = USER_ROLE_META[r]
              const selected = form.role === r
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => form.setRole(r)}
                  className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition cursor-pointer ${
                    selected
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : isDark
                        ? 'border-slate-800 bg-slate-800/40 hover:border-slate-700'
                        : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
                >
                  <span className="text-xs font-semibold">{meta.label}</span>
                  <span
                    className={`mt-0.5 text-[10px] leading-snug ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
                  >
                    {meta.description}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Liste d'entreprises */}
        <UserCompaniesSection
          companies={companies}
          selectedCompanies={form.entreprises}
          extraCompanies={form.extraCompanies}
          customCompany={form.customCompany}
          isDark={isDark}
          inputCls={inputCls}
          onToggleCompany={form.toggleCompany}
          onCustomCompanyChange={form.setCustomCompany}
          onAddCustomCompany={form.handleAddCustomCompany}
        />

        {/* Statut actif */}
        <label className="flex items-center justify-between rounded-2xl border border-slate-200/70 px-3.5 py-2.5 text-xs dark:border-slate-800">
          <div>
            <p className="font-semibold">Compte actif</p>
            <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Un compte désactivé est également désactivé dans Nextcloud.
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.actif}
            onChange={(e) => form.setActif(e.target.checked)}
            className="h-4 w-4 accent-indigo-600 cursor-pointer"
          />
        </label>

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
            disabled={form.submitting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
          >
            {form.submitting && <Loader2 size={13} className="animate-spin" />}
            {editingUser ? 'Enregistrer les modifications' : "Créer l'utilisateur"}
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
