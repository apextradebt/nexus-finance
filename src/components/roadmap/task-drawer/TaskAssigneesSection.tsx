import React, { useMemo } from 'react'
import { AlertTriangle, CheckCircle2, Info, Users } from 'lucide-react'
import type { Task, TimelineColumnId } from '../../../types/roadmap'
import type { CompanyMember } from '../../../types/user'
import { getAvatarUrl } from '../../../services/session'
import { computeMemberWorkload } from '../../../utils/workloadCalculator'

interface TaskAssigneesSectionProps {
  taskId: string
  columnId: TimelineColumnId
  startDate: string
  endDate: string
  estimatedHours?: number
  allProjectTasks: Task[]
  selectableMembers: CompanyMember[]
  selectedAssigneeIds: string[]
  loadingMembers: boolean
  onToggleAssignee: (memberIdentifiant: string) => void
  isDark: boolean
}

export const TaskAssigneesSection: React.FC<TaskAssigneesSectionProps> = ({
  taskId,
  columnId,
  startDate,
  endDate,
  estimatedHours,
  allProjectTasks,
  selectableMembers,
  selectedAssigneeIds,
  loadingMembers,
  onToggleAssignee,
  isDark,
}) => {
  const workloadByMemberId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeMemberWorkload>>()
    for (const member of selectableMembers) {
      map.set(
        member.id,
        computeMemberWorkload(member, allProjectTasks, {
          id: taskId,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          estimatedHours,
          assigneeIds: selectedAssigneeIds,
          columnId,
        }),
      )
    }
    return map
  }, [
    allProjectTasks,
    columnId,
    endDate,
    estimatedHours,
    selectableMembers,
    selectedAssigneeIds,
    startDate,
    taskId,
  ])

  const assignedAlerts = selectableMembers
    .filter((m) =>
      selectedAssigneeIds.some(
        (id) => id.toLowerCase() === m.identifiant.toLowerCase() || id === m.id,
      ),
    )
    .map((m) => ({ member: m, report: workloadByMemberId.get(m.id)! }))
    .filter((x) => x.report && x.report.status !== 'balanced')

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <Users size={13} />
          Équipe de l&apos;entreprise &amp; charge de travail
        </label>
        {loadingMembers && <span className="text-[11px] text-slate-400">Chargement...</span>}
      </div>

      {assignedAlerts.map(({ member, report }, idx) => (
        <div
          key={`alert-${member.id}-${idx}`}
          className={`flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-xs ${
            report.status === 'overload'
              ? 'border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-300'
              : 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300'
          }`}
        >
          {report.status === 'overload' ? (
            <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          ) : (
            <Info size={15} className="mt-0.5 shrink-0" />
          )}
          <div>
            <p className="font-bold">
              {report.status === 'overload'
                ? `Surcharge détectée pour ${member.name}`
                : `Sous-charge / disponibilité pour ${member.name}`}
            </p>
            <p className="text-[11px] opacity-90">
              {report.reasons.join(' · ')} (Préférences : {member.heuresParSemaine}h/sem, max{' '}
              {member.maxTachesParalleles} tâches parallèles).
            </p>
          </div>
        </div>
      ))}

      <div
        className={`overflow-x-auto rounded-2xl border ${
          isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'
        }`}
      >
        <table className="w-full text-left text-xs">
          <thead>
            <tr
              className={`border-b text-[10px] font-bold uppercase tracking-wider text-slate-400 ${
                isDark ? 'border-slate-800 bg-slate-800/50' : 'border-slate-100 bg-slate-50'
              }`}
            >
              <th className="py-2 pl-3 pr-2 w-8"></th>
              <th className="py-2 px-2">Collaborateur</th>
              <th className="py-2 px-2">Parallèle</th>
              <th className="py-2 px-2">Heures/sem</th>
              <th className="py-2 pl-2 pr-3 text-right">État</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {selectableMembers.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-4 text-center text-slate-400 text-xs">
                  Aucun utilisateur attribué à l&apos;entreprise de ce projet.
                </td>
              </tr>
            ) : (
              selectableMembers.map((member, idx) => {
                const isAssigned = selectedAssigneeIds.some(
                  (id) =>
                    id.toLowerCase() === member.identifiant.toLowerCase() || id === member.id,
                )
                const report = workloadByMemberId.get(member.id)
                const avatarUrl = getAvatarUrl(member.photoProfil)
                const initials =
                  member.name
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p) => p[0])
                    .join('')
                    .toUpperCase() || 'U'

                return (
                  <tr
                    key={`${member.id}-${idx}`}
                    onClick={() => onToggleAssignee(member.identifiant)}
                    className={`transition-colors cursor-pointer ${
                      isAssigned
                        ? isDark
                          ? 'bg-indigo-950/40'
                          : 'bg-indigo-50/70'
                        : isDark
                          ? 'hover:bg-slate-800/40'
                          : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 pl-3 pr-2">
                      <input
                        type="checkbox"
                        checked={isAssigned}
                        onChange={() => onToggleAssignee(member.identifiant)}
                        onClick={(e) => e.stopPropagation()}
                        className="h-3.5 w-3.5 accent-indigo-600 cursor-pointer"
                      />
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-2">
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={member.name}
                            className="h-7 w-7 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-[10px] font-bold text-indigo-500">
                            {initials}
                          </span>
                        )}
                        <div>
                          <p className="font-semibold">{member.name}</p>
                          <p className="text-[10px] text-slate-400">{member.horairesTravail}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[11px]">
                      {report
                        ? `${report.parallelTasks}/${report.maxParallelTasks}`
                        : `0/${member.maxTachesParalleles}`}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[11px]">
                      {report
                        ? `${report.weeklyHours}h/${report.capacityWeeklyHours}h`
                        : `0h/${member.heuresParSemaine}h`}
                    </td>
                    <td className="py-2.5 pl-2 pr-3 text-right">
                      {report?.status === 'overload' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-500">
                          <AlertTriangle size={10} />
                          Surcharge
                        </span>
                      ) : report?.status === 'underload' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                          Disponible
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 size={10} />
                          Équilibré
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
