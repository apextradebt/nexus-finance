import React, { useEffect, useState } from 'react'
import { Building2, Check, Copy, KeyRound, Loader2, Plus, RefreshCw, Shield, X } from 'lucide-react'
import type { CompanyEntity } from '../../types/company'
import {
  USER_ROLES,
  USER_ROLE_META,
  type CreateUserPayload,
  type UpdateUserPayload,
  type User,
  type UserRole,
} from '../../types/user'

interface UserFormModalProps {
  isOpen: boolean
  theme: 'light' | 'dark'
  editingUser: User | null
  companies: CompanyEntity[]
  onClose: () => void
  onSubmit: (payload: CreateUserPayload | UpdateUserPayload) => Promise<void>
}

function generateStrongPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const lower = 'abcdefghijkmnopqrstuvwxyz'
  const digits = '23456789'
  const symbols = '!@#$%&*'
  const all = upper + lower + digits + symbols
  const pick = (pool: string) => pool[Math.floor(Math.random() * pool.length)]
  const chars = [
    pick(upper),
    pick(upper),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(symbols),
    pick(symbols),
    ...Array.from({ length: 4 }, () => pick(all)),
  ]
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

function suggestIdentifiant(prenom: string, nom: string): string {
  const clean = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
  const p = clean(prenom)
  const n = clean(nom)
  if (p && n) return `${p}.${n}`
  return p || n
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

  const [identifiant, setIdentifiant] = useState('')
  const [identifiantTouched, setIdentifiantTouched] = useState(false)
  const [motDePasseProvisoire, setMotDePasseProvisoire] = useState('')
  const [copiedCreds, setCopiedCreds] = useState(false)

  const [prenom, setPrenom] = useState('')
  const [nom, setNom] = useState('')
  const [email, setEmail] = useState('')
  const [numero, setNumero] = useState('')
  const [role, setRole] = useState<UserRole>('user')
  const [entreprises, setEntreprises] = useState<string[]>([])
  const [customCompany, setCustomCompany] = useState('')
  const [actif, setActif] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    if (editingUser) {
      setIdentifiant(editingUser.identifiant)
      setIdentifiantTouched(true)
      setMotDePasseProvisoire('')
      setPrenom(editingUser.prenom)
      setNom(editingUser.nom)
      setEmail(editingUser.email)
      setNumero(editingUser.numero ?? '')
      setRole(editingUser.role)
      setEntreprises(editingUser.entreprises ?? [])
      setActif(editingUser.actif)
    } else {
      setIdentifiant('')
      setIdentifiantTouched(false)
      setMotDePasseProvisoire(generateStrongPassword())
      setPrenom('')
      setNom('')
      setEmail('')
      setNumero('')
      setRole('user')
      setEntreprises([])
      setActif(true)
    }
    setCopiedCreds(false)
    setCustomCompany('')
    setError(null)
  }, [isOpen, editingUser])

  if (!isOpen) return null

  const handlePrenomChange = (value: string) => {
    setPrenom(value)
    if (!editingUser && !identifiantTouched) {
      setIdentifiant(suggestIdentifiant(value, nom))
    }
  }

  const handleNomChange = (value: string) => {
    setNom(value)
    if (!editingUser && !identifiantTouched) {
      setIdentifiant(suggestIdentifiant(prenom, value))
    }
  }

  const handleCopyCredentials = async () => {
    const text = `Identifiant : ${identifiant.trim()}\nMot de passe provisoire : ${motDePasseProvisoire}`
    try {
      await navigator.clipboard.writeText(text)
      setCopiedCreds(true)
      window.setTimeout(() => setCopiedCreds(false), 2000)
    } catch {
      // Clipboard indisponible
    }
  }

  const toggleCompany = (idOrName: string) => {
    setEntreprises((prev) =>
      prev.includes(idOrName)
        ? prev.filter((item) => item !== idOrName)
        : [...prev, idOrName]
    )
  }

  const handleAddCustomCompany = () => {
    const trimmed = customCompany.trim()
    if (!trimmed) return
    if (!entreprises.includes(trimmed)) {
      setEntreprises((prev) => [...prev, trimmed])
    }
    setCustomCompany('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!prenom.trim() || !nom.trim() || !email.trim()) {
      setError('Veuillez renseigner le prénom, le nom et une adresse email valide.')
      return
    }
    if (!editingUser && (!identifiant.trim() || motDePasseProvisoire.length < 8)) {
      setError(
        "Renseignez un identifiant et un mot de passe provisoire d'au moins 8 caractères."
      )
      return
    }
    if (editingUser && motDePasseProvisoire && motDePasseProvisoire.length < 8) {
      setError('Le nouveau mot de passe provisoire doit contenir au moins 8 caractères.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      if (editingUser) {
        const payload: UpdateUserPayload = {
          role,
          nom: nom.trim(),
          prenom: prenom.trim(),
          email: email.trim(),
          numero: numero.trim(),
          entreprises,
          actif,
          ...(motDePasseProvisoire ? { motDePasseProvisoire } : {}),
        }
        await onSubmit(payload)
      } else {
        const payload: CreateUserPayload = {
          identifiant: identifiant.trim(),
          motDePasseProvisoire,
          role,
          nom: nom.trim(),
          prenom: prenom.trim(),
          email: email.trim(),
          numero: numero.trim(),
          entreprises,
          actif,
        }
        await onSubmit(payload)
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'enregistrer l'utilisateur.")
    } finally {
      setSubmitting(false)
    }
  }

  const inputCls = `w-full rounded-xl border px-3.5 py-2 text-xs outline-none transition ${
    isDark
      ? 'border-slate-700 bg-slate-900/90 text-white placeholder:text-slate-500 focus:border-indigo-400'
      : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-indigo-500'
  }`

  const knownCompanyIds = new Set(companies.map((c) => c.id))
  const extraCompanies = entreprises.filter((id) => !knownCompanyIds.has(id))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div
        className={`w-full max-w-xl overflow-hidden rounded-3xl border shadow-2xl ${
          isDark
            ? 'border-slate-800 bg-slate-900 text-slate-100'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b px-6 py-4 ${
            isDark ? 'border-slate-800' : 'border-slate-100'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
              <Shield size={17} />
            </div>
            <div>
              <h3 className="text-sm font-bold">
                {editingUser ? "Modifier l'utilisateur" : 'Ajouter un utilisateur'}
              </h3>
              <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Compte Nextcloud, accès provisoire et périmètre d'entreprises
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl p-1.5 transition cursor-pointer ${
              isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
            }`}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="max-h-[78vh] space-y-4 overflow-y-auto px-6 py-5">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Prénom *</label>
              <input
                type="text"
                required
                value={prenom}
                onChange={(e) => handlePrenomChange(e.target.value)}
                placeholder="Alice"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Nom *</label>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => handleNomChange(e.target.value)}
                placeholder="Dupont"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Adresse email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alice.dupont@entreprise.fr"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Numéro de téléphone</label>
              <input
                type="tel"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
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
              {motDePasseProvisoire && (
                <button
                  type="button"
                  onClick={() => void handleCopyCredentials()}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/15 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 transition hover:bg-indigo-600/25 dark:text-indigo-300 cursor-pointer"
                >
                  {copiedCreds ? <Check size={12} /> : <Copy size={12} />}
                  {copiedCreds ? 'Copié !' : 'Copier les accès'}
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
                  value={identifiant}
                  onChange={(e) => {
                    setIdentifiantTouched(true)
                    setIdentifiant(e.target.value)
                  }}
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
                    value={motDePasseProvisoire}
                    onChange={(e) => setMotDePasseProvisoire(e.target.value)}
                    placeholder={editingUser ? 'Laisser vide pour conserver' : 'Min. 8 caractères'}
                    spellCheck={false}
                    className={`${inputCls} font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => setMotDePasseProvisoire(generateStrongPassword())}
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
              L'utilisateur pourra se connecter immédiatement avec cet identifiant et sera invité à définir son mot de passe personnel dès sa première connexion.
            </p>
          </div>

          {/* Rôle */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Rôle et droits</label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {USER_ROLES.map((r) => {
                const meta = USER_ROLE_META[r]
                const selected = role === r
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition cursor-pointer ${
                      selected
                        ? 'border-indigo-500 bg-indigo-500/10'
                        : isDark
                          ? 'border-slate-800 bg-slate-800/40 hover:border-slate-700'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xs font-semibold">{meta.label}</span>
                    <span className={`mt-0.5 text-[10px] leading-snug ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {meta.description}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Liste d'entreprises */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
              <Building2 size={13} className="text-indigo-500" />
              Entreprises rattachées ({entreprises.length})
            </label>

            {companies.length > 0 && (
              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {companies.map((company) => {
                  const selected = entreprises.includes(company.id)
                  return (
                    <button
                      key={company.id}
                      type="button"
                      onClick={() => toggleCompany(company.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                        selected
                          ? 'border-indigo-500 bg-indigo-600 text-white'
                          : isDark
                            ? 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-600'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {selected && <Check size={12} />}
                      <span>{company.name}</span>
                      <span className="opacity-70 text-[10px]">({company.type})</span>
                    </button>
                  )
                })}
              </div>
            )}

            {extraCompanies.length > 0 && (
              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {extraCompanies.map((name, idx) => (
                  <span
                    key={`${name}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-500"
                  >
                    {name}
                    <button
                      type="button"
                      onClick={() => toggleCompany(name)}
                      className="ml-0.5 hover:text-rose-500 cursor-pointer"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={customCompany}
                onChange={(e) => setCustomCompany(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddCustomCompany()
                  }
                }}
                placeholder="Ajouter une autre entreprise (optionnel)..."
                className={inputCls}
              />
              <button
                type="button"
                onClick={handleAddCustomCompany}
                className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                  isDark
                    ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Plus size={13} />
                Ajouter
              </button>
            </div>
          </div>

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
              checked={actif}
              onChange={(e) => setActif(e.target.checked)}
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
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              {submitting && <Loader2 size={13} className="animate-spin" />}
              {editingUser ? 'Enregistrer les modifications' : "Créer l'utilisateur"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
