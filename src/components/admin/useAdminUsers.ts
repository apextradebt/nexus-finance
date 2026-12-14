import { useCallback, useEffect, useMemo, useState } from 'react'
import { useCompany } from '../../context/CompanyContext'
import { getUtilisateur } from '../../services/session'
import { usersApi, UsersApiError } from '../../services/usersApi'
import {
  USER_ROLE_META,
  type CreateUserPayload,
  type UpdateUserPayload,
  type User,
  type UserRole,
} from '../../types/user'

export function useAdminUsers() {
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
        `${user.prenom} ${user.nom} est maintenant ${updated.actif ? 'actif' : 'désactivé'}.`,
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

  const openCreateModal = () => {
    setEditingUser(null)
    setIsModalOpen(true)
  }

  const openEditModal = (user: User) => {
    setEditingUser(user)
    setIsModalOpen(true)
  }

  return {
    entities,
    currentUser,
    users,
    filteredUsers,
    stats,
    companyNameById,
    loading,
    error,
    feedback,
    search,
    setSearch,
    roleFilter,
    setRoleFilter,
    companyFilter,
    setCompanyFilter,
    isModalOpen,
    setIsModalOpen,
    editingUser,
    openCreateModal,
    openEditModal,
    busyUserId,
    confirmDeleteId,
    setConfirmDeleteId,
    loadUsers,
    handleSaveUser,
    handleQuickRoleChange,
    handleToggleActive,
    handleDeleteUser,
  }
}
