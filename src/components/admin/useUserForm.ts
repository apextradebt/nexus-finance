import React, { useEffect, useMemo, useState } from 'react'
import type { CompanyEntity } from '../../types/company'
import type { CreateUserPayload, UpdateUserPayload, User, UserRole } from '../../types/user'

export function generateStrongPassword(): string {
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

interface UseUserFormOptions {
  isOpen: boolean
  editingUser: User | null
  companies: CompanyEntity[]
  onClose: () => void
  onSubmit: (payload: CreateUserPayload | UpdateUserPayload) => Promise<void>
}

export function useUserForm({
  isOpen,
  editingUser,
  companies,
  onClose,
  onSubmit,
}: UseUserFormOptions) {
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

  const handleIdentifiantChange = (value: string) => {
    setIdentifiantTouched(true)
    setIdentifiant(value)
  }

  const regeneratePassword = () => {
    setMotDePasseProvisoire(generateStrongPassword())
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
        : [...prev, idOrName],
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
        "Renseignez un identifiant et un mot de passe provisoire d'au moins 8 caractères.",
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

  const extraCompanies = useMemo(() => {
    const knownCompanyIds = new Set(companies.map((c) => c.id))
    return entreprises.filter((id) => !knownCompanyIds.has(id))
  }, [companies, entreprises])

  return {
    identifiant,
    handleIdentifiantChange,
    motDePasseProvisoire,
    setMotDePasseProvisoire,
    regeneratePassword,
    copiedCreds,
    handleCopyCredentials,
    prenom,
    handlePrenomChange,
    nom,
    handleNomChange,
    email,
    setEmail,
    numero,
    setNumero,
    role,
    setRole,
    entreprises,
    extraCompanies,
    toggleCompany,
    customCompany,
    setCustomCompany,
    handleAddCustomCompany,
    actif,
    setActif,
    submitting,
    error,
    handleSubmit,
  }
}
