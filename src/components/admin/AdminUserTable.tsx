import React from 'react'
import { Building2, Loader2, Mail, Pencil, Phone, Trash2, Users } from 'lucide-react'
import { getAvatarUrl } from '../../services/session'
import { USER_ROLES, USER_ROLE_META, type User, type UserRole } from '../../types/user'

interface AdminUserTableProps {
  users: User[]
  totalUsersCount: number
  loading: boolean
  isDark: boolean
  cardBg: string
  subtleText: string
  companyNameById: Map<string, string>
  busyUserId: string | null
  confirmDeleteId: string | null
  onToggleActive: (user: User) => Promise<void>
  onQuickRoleChange: (user: User, nextRole: UserRole) => Promise<void>
  onEditUser: (user: User) => void
  onRequestDelete: (userId: string | null) => void
  onConfirmDelete: (user: User) => Promise<void>
}

export const AdminUserTable: React.FC<AdminUserTableProps> = ({
  users,
  totalUsersCount,
  loading,
  isDark,
  cardBg,
  subtleText,
  companyNameById,
  busyUserId,
  confirmDeleteId,
  onToggleActive,
  onQuickRoleChange,
  onEditUser,
  onRequestDelete,
  onConfirmDelete,
}) => {
  return (
    <div className={`overflow-hidden rounded-3xl border shadow-sm backdrop-blur-xl ${cardBg}`}>
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-xs">
          <Loader2 size={16} className="animate-spin text-indigo-500" />
          Chargement des utilisateurs...
        </div>
      ) : users.length === 0 ? (
        <div className="py-16 text-center">
          <Users size={28} className={`mx-auto mb-2 ${subtleText}`} />
          <p className="text-sm font-semibold">Aucun utilisateur trouvé</p>
          <p className={`mt-1 text-xs ${subtleText}`}>
            {totalUsersCount === 0
              ? 'Cliquez sur « Ajouter un utilisateur » pour créer le premier profil.'
              : 'Essayez de modifier vos filtres de recherche.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
          {users.map((u) => {
            const initials = `${u.prenom.charAt(0)}${u.nom.charAt(0)}`.toUpperCase() || 'U'
            const isBusy = busyUserId === u.id
            const avatarUrl = getAvatarUrl(u.photoProfil)

            return (
              <div
                key={u.id}
                className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition ${
                  !u.actif ? 'opacity-65' : ''
                } ${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/80'}`}
              >
                {/* Identité & contact */}
                <div className="flex min-w-[230px] items-center gap-3.5">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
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
                        onClick={() => void onToggleActive(u)}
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
                    onChange={(e) => void onQuickRoleChange(u, e.target.value as UserRole)}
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
                    onClick={() => onEditUser(u)}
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
                        onClick={() => void onConfirmDelete(u)}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-500 cursor-pointer"
                      >
                        Confirmer
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(null)}
                        className={`rounded-lg px-2 py-1 text-[11px] cursor-pointer ${subtleText}`}
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRequestDelete(u.id)}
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
  )
}
