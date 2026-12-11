import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import { getAvatarUrl, getUtilisateur } from '../../services/session'
import { usersApi, UsersApiError } from '../../services/usersApi'
import {
  USER_ROLES,
  USER_ROLE_META,
  type CreateUserPayload,
  type UpdateUserPayload,
  type User,
  type UserRole,
} from '../../types/user'
import { UserFormModal } from './UserFormModal'

interface AdminUsersViewProps {
  theme: 'light' | 'dark'
}

export const AdminUsersView: React.FC<AdminUsersViewProps> = ({ theme }) => {
  const isDark = theme === 'dark'
  const { entities } = useCompany()
  const currentUser = getUtilisateur()

  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL')
  const [companyFilter, setCompanyFilter] = useState<string>('ALL')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [busyUserId, setBusyUserId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const companyNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const entity of entities) {
      map.set(entity.id, entity.name)
    }
    return map
  }, [entities])

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await usersApi.list()
      setUsers(data)
    } catch (err) {
      if (err instanceof UsersApiError) {
        setError(err.message)
      } else {
        setError('Impossible de charger la liste des utilisateurs.')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (currentUser?.admin) {
      void loadUsers()
    } else {
      setLoading(false)
    }
  }, [currentUser?.admin, loadUsers])

  const showToast = (msg: string) => {
    setFeedback(msg)
    window.setTimeout(() => setFeedback(null), 2600)
  }

  const handleSaveUser = async (payload: CreateUserPayload | UpdateUserPayload) => {
    if (editingUser) {
      const updated = await usersApi.update(editingUser.id, payload as UpdateUserPayload)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      showToast(`Utilisateur ${updated.prenom} ${updated.nom} mis à jour.`)
    } else {
      const created = await usersApi.create(payload as CreateUserPayload)
      setUsers((prev) => [...prev, created])
      showToast(`Utilisateur ${created.prenom} ${created.nom} ajouté.`)
    }
  }

  const handleQuickRoleChange = async (user: User, nextRole: UserRole) => {
    if (user.role === nextRole) return
    setBusyUserId(user.id)
    setError(null)
    try {
      const updated = await usersApi.update(user.id, { role: nextRole })
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      showToast(`Rôle de ${user.prenom} ${user.nom} passé en ${USER_ROLE_META[nextRole].label}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du changement de rôle.')
    } finally {
      setBusyUserId(null)
    }
  }

  const handleToggleActive = async (user: User) => {
    setBusyUserId(user.id)
    setError(null)
    try {
      const updated = await usersApi.update(user.id, { actif: !user.actif })
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      showToast(
        `${user.prenom} ${user.nom} est maintenant ${updated.actif ? 'actif' : 'désactivé'}.`
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de modifier le statut.')
    } finally {
      setBusyUserId(null)
    }
  }

  const handleDeleteUser = async (user: User) => {
    setBusyUserId(user.id)
    setError(null)
    try {
      await usersApi.remove(user.id)
      setUsers((prev) => prev.filter((u) => u.id !== user.id))
      setConfirmDeleteId(null)
      showToast(`Utilisateur ${user.prenom} ${user.nom} supprimé.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Suppression impossible.')
    } finally {
      setBusyUserId(null)
    }
  }

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false
      if (companyFilter !== 'ALL' && !u.entreprises.includes(companyFilter)) return false
      if (!q) return true
      return (
        u.nom.toLowerCase().includes(q) ||
        u.prenom.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.numero ?? '').toLowerCase().includes(q)
      )
    })
  }, [users, search, roleFilter, companyFilter])

  const stats = useMemo(() => {
    const total = users.length
    const admins = users.filter((u) => u.role === 'admin').length
    const active = users.filter((u) => u.actif).length
    const companiesLinked = new Set(users.flatMap((u) => u.entreprises)).size
    return { total, admins, active, companiesLinked }
  }, [users])

  const cardBg = isDark
    ? 'bg-slate-900/75 border-slate-800/80 text-slate-100'
    : 'bg-white/85 border-slate-200/80 text-slate-900'
  const subtleText = isDark ? 'text-slate-400' : 'text-slate-500'

  if (!currentUser?.admin) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className={`max-w-md rounded-3xl border p-8 text-center shadow-sm backdrop-blur-xl ${cardBg}`}>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-500">
            <ShieldAlert size={24} />
          </div>
          <h2 className="text-base font-bold">Accès réservé aux administrateurs</h2>
          <p className={`mt-2 text-xs leading-relaxed ${subtleText}`}>
            Votre compte ({currentUser?.nom ?? 'utilisateur'}) ne dispose pas des droits administrateur requis pour gérer les utilisateurs.
          </p>
        </div>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex-1 overflow-y-auto px-4 pb-10 pt-2 sm:px-8"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <div className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-6 shadow-sm backdrop-blur-xl ${cardBg}`}>
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                Administration des utilisateurs
              </h1>
              <p className={`text-xs ${subtleText}`}>
                Supervisez les comptes, gérez les rôles et assignez les entreprises (protégé côté API par <span className="font-mono">AdminGuard</span>).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadUsers()}
              disabled={loading}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition cursor-pointer disabled:opacity-50 ${
                isDark
                  ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-800'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              Actualiser
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingUser(null)
                setIsModalOpen(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 cursor-pointer"
            >
              <Plus size={14} />
              Ajouter un utilisateur
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className={`rounded-2xl border p-4 backdrop-blur-xl ${cardBg}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-medium ${subtleText}`}>Utilisateurs</span>
              <Users size={15} className="text-indigo-500" />
            </div>
            <p className="mt-2 text-2xl font-bold">{stats.total}</p>
          </div>

          <div className={`rounded-2xl border p-4 backdrop-blur-xl ${cardBg}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-medium ${subtleText}`}>Administrateurs</span>
              <ShieldCheck size={15} className="text-rose-500" />
            </div>
            <p className="mt-2 text-2xl font-bold">{stats.admins}</p>
          </div>

          <div className={`rounded-2xl border p-4 backdrop-blur-xl ${cardBg}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-medium ${subtleText}`}>Comptes actifs</span>
              <UserCheck size={15} className="text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-bold">{stats.active}</p>
          </div>

          <div className={`rounded-2xl border p-4 backdrop-blur-xl ${cardBg}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-medium ${subtleText}`}>Sociétés couvertes</span>
              <Building2 size={15} className="text-violet-500" />
            </div>
            <p className="mt-2 text-2xl font-bold">{stats.companiesLinked}</p>
          </div>
        </div>

        {/* Notifications */}
        {feedback && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={15} />
            {feedback}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            <AlertCircle size={15} />
            {error}
          </div>
        )}

        {/* Filtres */}
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-3xl border p-4 backdrop-blur-xl ${cardBg}`}>
          <div className="relative min-w-[220px] flex-1">
            <Search size={14} className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${subtleText}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, prénom, email ou numéro..."
              className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs outline-none transition ${
                isDark
                  ? 'border-slate-700 bg-slate-900/80 text-white placeholder:text-slate-500 focus:border-indigo-400'
                  : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-indigo-500'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRoleFilter('ALL')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                roleFilter === 'ALL'
                  ? 'bg-indigo-600 text-white'
                  : isDark
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tous
            </button>
            {USER_ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  roleFilter === r
                    ? 'bg-indigo-600 text-white'
                    : isDark
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {USER_ROLE_META[r].label}
              </button>
            ))}

            {entities.length > 0 && (
              <select
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                className={`ml-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none ${
                  isDark
                    ? 'border-slate-700 bg-slate-900 text-slate-200'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <option value="ALL">Toutes les entreprises</option>
                {entities.map((ent) => (
                  <option key={ent.id} value={ent.id}>
                    {ent.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Liste des utilisateurs */}
        <div className={`overflow-hidden rounded-3xl border shadow-sm backdrop-blur-xl ${cardBg}`}>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-xs">
              <Loader2 size={16} className="animate-spin text-indigo-500" />
              Chargement des utilisateurs...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-16 text-center">
              <Users size={28} className={`mx-auto mb-2 ${subtleText}`} />
              <p className="text-sm font-semibold">Aucun utilisateur trouvé</p>
              <p className={`mt-1 text-xs ${subtleText}`}>
                {users.length === 0
                  ? 'Cliquez sur « Ajouter un utilisateur » pour créer le premier profil.'
                  : 'Essayez de modifier vos filtres de recherche.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
              {filteredUsers.map((u) => {
                const initials = `${u.prenom.charAt(0)}${u.nom.charAt(0)}`.toUpperCase() || 'U'
                const isBusy = busyUserId === u.id
                return (
                  <div
                    key={u.id}
                    className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition ${
                      !u.actif ? 'opacity-65' : ''
                    } ${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/80'}`}
                  >
                    {/* Identité & contact */}
                    <div className="flex min-w-[230px] items-center gap-3.5">
                      {getAvatarUrl(u.photoProfil) ? (
                        <img
                          src={getAvatarUrl(u.photoProfil)!}
                          alt={`${u.prenom} ${u.nom}`}
                          className="h-10 w-10 shrink-0 rounded-2xl object-cover ring-2 ring-indigo-500/20"
                        />
                      ) : (
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-bold ${
                            u.role === 'admin'
                              ? 'bg-rose-500/15 text-rose-500'
                              : 'bg-indigo-500/15 text-indigo-500'
                          }`}
                        >
                          {initials}
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-bold">
                            {u.prenom} {u.nom}
                          </span>
                          <span className={`font-mono text-[11px] ${subtleText}`}>
                            @{u.identifiant}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(u)}
                            disabled={isBusy}
                            title="Basculer le statut actif/inactif"
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                              u.actif
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-slate-500/20 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {u.actif ? 'Actif' : 'Inactif'}
                          </button>
                          {u.doitChangerMotDePasse && (
                            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                              1re connexion en attente
                            </span>
                          )}
                        </div>

                        <div className={`mt-1 flex flex-wrap items-center gap-3 text-[11px] ${subtleText}`}>
                          <span className="inline-flex items-center gap-1">
                            <Mail size={11} />
                            {u.email}
                          </span>
                          {u.numero && (
                            <span className="inline-flex items-center gap-1">
                              <Phone size={11} />
                              {u.numero}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Entreprises */}
                    <div className="flex flex-1 flex-wrap items-center gap-1.5">
                      {u.entreprises.length === 0 ? (
                        <span className={`text-[11px] italic ${subtleText}`}>
                          Aucune entreprise assignée
                        </span>
                      ) : (
                        u.entreprises.map((companyId, idx) => (
                          <span
                            key={`${companyId}-${idx}`}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                              isDark
                                ? 'border-slate-700 bg-slate-800/80 text-slate-200'
                                : 'border-slate-200 bg-slate-100 text-slate-700'
                            }`}
                          >
                            <Building2 size={10} className="text-indigo-500" />
                            {companyNameById.get(companyId) ?? companyId}
                          </span>
                        ))
                      )}
                    </div>

                    {/* Rôle rapide + Actions */}
                    <div className="flex items-center gap-2">
                      <select
                        value={u.role}
                        disabled={isBusy}
                        onChange={(e) =>
                          void handleQuickRoleChange(u, e.target.value as UserRole)
                        }
                        aria-label={`Rôle de ${u.prenom} ${u.nom}`}
                        className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold outline-none cursor-pointer ${USER_ROLE_META[u.role].badgeClass} ${
                          isDark ? 'bg-slate-900' : 'bg-white'
                        }`}
                      >
                        {USER_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {USER_ROLE_META[r].label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingUser(u)
                          setIsModalOpen(true)
                        }}
                        disabled={isBusy}
                        title="Modifier l'utilisateur"
                        className={`rounded-xl p-2 transition cursor-pointer ${
                          isDark
                            ? 'text-slate-300 hover:bg-slate-800'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Pencil size={14} />
                      </button>

                      {confirmDeleteId === u.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteUser(u)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-500 cursor-pointer"
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className={`rounded-lg px-2 py-1 text-[11px] cursor-pointer ${subtleText}`}
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(u.id)}
                          disabled={isBusy}
                          title="Supprimer l'utilisateur"
                          className="rounded-xl p-2 text-rose-500 transition hover:bg-rose-500/15 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <UserFormModal
        isOpen={isModalOpen}
        theme={theme}
        editingUser={editingUser}
        companies={entities}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveUser}
      />
    </motion.div>
  )
}
