import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListChecks,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import { getCardClass, getSubtleText } from './StyleClass'
import { useHomeProjects } from './useHomeProjects'
import { HomeTaskList } from './HomeTaskList'
import { HomePseudoGantt } from './HomePseudoGantt'

interface HomeProjectSectionProps {
  theme: 'light' | 'dark'
  onOpenProject?: (projectId: string, tab: 'roadmap' | 'gantt') => void
}

export default function HomeProjectSection({
  theme,
  onOpenProject,
}: HomeProjectSectionProps) {
  const isDark = theme === 'dark'
  const {
    projects,
    boards,
    today,
    isLoading,
    scope,
    setScope,
    showDone,
    setShowDone,
    horizonDays,
    setHorizonDays,
    hoveredTaskId,
    setHoveredTaskId,
    myTasksCount,
    allOpenCount,
    visibleTasks,
    summaryStats,
    ganttWindow,
    handleOpenTaskProject,
    refresh,
  } = useHomeProjects(onOpenProject)

  return (
    <div className="space-y-4">
      {/* Barre de résumé & filtres */}
      <div className={getCardClass(isDark)}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-2xl border border-indigo-500/20 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-500 dark:text-indigo-300">
              <ListChecks size={14} />
              <span>{summaryStats.totalActive} tâche(s) à faire</span>
            </div>

            {summaryStats.inProgress > 0 && (
              <div className="flex items-center gap-1.5 rounded-2xl border border-sky-500/20 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-600 dark:text-sky-300">
                <FolderKanban size={13} />
                <span>{summaryStats.inProgress} en cours</span>
              </div>
            )}

            {summaryStats.overdue > 0 && (
              <div className="flex items-center gap-1.5 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
                <AlertTriangle size={13} />
                <span>{summaryStats.overdue} en retard</span>
              </div>
            )}

            {summaryStats.totalHours > 0 && (
              <div
                className={`flex items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-medium ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/70 text-slate-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                <Clock size={13} />
                <span>{summaryStats.totalHours} h estimées</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex items-center rounded-xl border p-0.5 text-xs font-medium ${
                isDark ? 'border-slate-700 bg-slate-800/80' : 'border-slate-200 bg-slate-100'
              }`}
            >
              <button
                type="button"
                onClick={() => setScope('mine')}
                className={`rounded-lg px-3 py-1 transition cursor-pointer ${
                  scope === 'mine'
                    ? isDark
                      ? 'bg-slate-900 text-indigo-300 shadow-xs font-semibold'
                      : 'bg-white text-indigo-600 shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                Mes tâches ({myTasksCount})
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`rounded-lg px-3 py-1 transition cursor-pointer ${
                  scope === 'all'
                    ? isDark
                      ? 'bg-slate-900 text-indigo-300 shadow-xs font-semibold'
                      : 'bg-white text-indigo-600 shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                Toutes ({allOpenCount})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowDone((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                showDone
                  ? isDark
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : isDark
                    ? 'border-slate-700 text-slate-400 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 size={13} />
              <span>Terminées</span>
            </button>

            <button
              type="button"
              onClick={refresh}
              title="Rafraîchir les tâches"
              className={`inline-flex items-center justify-center rounded-xl border p-1.5 transition cursor-pointer ${
                isDark
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Corps principal : Liste ordonnée + Pseudo-Gantt */}
      {isLoading && boards.length === 0 ? (
        <div className={`${getCardClass(isDark)} flex flex-col items-center justify-center py-14`}>
          <Loader2 size={26} className="animate-spin text-indigo-500 mb-3" />
          <p className="text-sm font-semibold">Chargement de vos tâches projet...</p>
          <p className={`text-xs mt-1 ${getSubtleText(isDark)}`}>
            Synchronisation des tableaux Nextcloud Deck
          </p>
        </div>
      ) : visibleTasks.length === 0 ? (
        <div
          className={`${getCardClass(isDark)} flex flex-col items-center justify-center py-12 text-center`}
        >
          <CheckCircle2 size={36} className="text-emerald-500/70 mb-3" />
          <p className="text-sm font-bold">
            {scope === 'mine'
              ? 'Aucune tâche ne vous est assignée pour le moment'
              : 'Aucune tâche active dans vos projets'}
          </p>
          <p className={`text-xs mt-1 max-w-md ${getSubtleText(isDark)}`}>
            {scope === 'mine' && allOpenCount > 0
              ? `${allOpenCount} tâche(s) existent sur vos projets mais ne sont pas encore assignées à votre compte.`
              : 'Créez ou planifiez des tâches dans l’onglet Projet pour les voir apparaître ici dans l’ordre.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {scope === 'mine' && allOpenCount > 0 && (
              <button
                type="button"
                onClick={() => setScope('all')}
                className="rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
              >
                Voir toutes les tâches ({allOpenCount})
              </button>
            )}
            {projects[0] && (
              <button
                type="button"
                onClick={() => handleOpenTaskProject(projects[0].id, 'roadmap')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  isDark
                    ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>Ouvrir l’espace Projet</span>
                <ArrowUpRight size={13} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <HomeTaskList
            tasks={visibleTasks}
            scope={scope}
            isDark={isDark}
            hoveredTaskId={hoveredTaskId}
            onHoverTask={setHoveredTaskId}
            onOpenProject={handleOpenTaskProject}
          />
          <HomePseudoGantt
            tasks={visibleTasks}
            scope={scope}
            isDark={isDark}
            today={today}
            horizonDays={horizonDays}
            onHorizonChange={setHorizonDays}
            ganttWindow={ganttWindow}
            hoveredTaskId={hoveredTaskId}
            onHoverTask={setHoveredTaskId}
            onOpenProject={handleOpenTaskProject}
          />
        </div>
      )}
    </div>
  )
}
