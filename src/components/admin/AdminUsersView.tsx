import React from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react'
import { USER_ROLES, USER_ROLE_META } from '../../types/user'
import { UserFormModal } from './UserFormModal'
import { AdminUserTable } from './AdminUserTable'
import { useAdminUsers } from './useAdminUsers'

interface AdminUsersViewProps {
  theme: 'light' | 'dark'
}

export const AdminUsersView: React.FC<AdminUsersViewProps> = ({ theme }) => {
  const isDark = theme === 'dark'
  const {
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
  } = useAdminUsers()

  const cardBg = isDark
    ? 'bg-slate-900/75 border-slate-800/80 text-slate-100'
    : 'bg-white/85 border-slate-200/80 text-slate-900'
  const subtleText = isDark ? 'text-slate-400' : 'text-slate-500'

  if (!currentUser?.admin) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div
          className={`max-w-md rounded-3xl border p-8 text-center shadow-sm backdrop-blur-xl ${cardBg}`}
        >
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-500">
            <ShieldAlert size={24} />
          </div>
          <h2 className="text-base font-bold">Accès réservé aux administrateurs</h2>
          <p className={`mt-2 text-xs leading-relaxed ${subtleText}`}>
            Votre compte ({currentUser?.nom ?? 'utilisateur'}) ne dispose pas des droits
            administrateur requis pour gérer les utilisateurs.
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
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-6 shadow-sm backdrop-blur-xl ${cardBg}`}
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                Administration des utilisateurs
              </h1>
              <p className={`text-xs ${subtleText}`}>
                Supervisez les comptes, gérez les rôles et assignez les entreprises (protégé côté
                API par <span className="font-mono">AdminGuard</span>).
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
              onClick={openCreateModal}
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
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-3xl border p-4 backdrop-blur-xl ${cardBg}`}
        >
          <div className="relative min-w-[220px] flex-1">
            <Search
              size={14}
              className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${subtleText}`}
            />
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
        <AdminUserTable
          users={filteredUsers}
          totalUsersCount={users.length}
          loading={loading}
          isDark={isDark}
          cardBg={cardBg}
          subtleText={subtleText}
          companyNameById={companyNameById}
          busyUserId={busyUserId}
          confirmDeleteId={confirmDeleteId}
          onToggleActive={handleToggleActive}
          onQuickRoleChange={handleQuickRoleChange}
          onEditUser={openEditModal}
          onRequestDelete={setConfirmDeleteId}
          onConfirmDelete={handleDeleteUser}
        />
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
