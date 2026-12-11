import React, { useMemo, useState } from 'react'
import { Loader2, Search, Tag as TagIcon, X, Check } from 'lucide-react'
import { useRoadmap } from '../../context/RoadmapContext'
import { TaskColumn } from './TaskColumn'
import { getPastelTagStyles, getTagCustomStyles } from '../../utils/tagStyles'
import type { TimelineColumnId, Task } from '../../types/roadmap'

interface TaskRoadmapViewProps {
  theme?: 'light' | 'dark'
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export const TaskRoadmapView: React.FC<TaskRoadmapViewProps> = ({
  theme = 'light',
}) => {
  const {
    activeProject,
    columns,
    activeProjectTasks,
    tags,
    teamMembers,
    isLoadingBoard,
    setEditingTask,
    moveTask,
    createTask,
  } = useRoadmap()

  const isDark = theme === 'dark'

  const [trackedProjectId, setTrackedProjectId] = useState(activeProject?.id ?? '')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])

  // Réinitialiser les filtres au changement de projet
  if ((activeProject?.id ?? '') !== trackedProjectId) {
    setTrackedProjectId(activeProject?.id ?? '')
    setSearchQuery('')
    setSelectedTagIds([])
  }

  // Tags réellement présents sur le projet actif (labels du tableau + tags utilisés sur les tâches)
  const projectTags = useMemo(() => {
    const map = new Map(tags.map((t) => [t.id, t]))
    return Array.from(map.values())
  }, [tags])

  const taskCountByTagId = useMemo(() => {
    const counts = new Map<string, number>()
    for (const task of activeProjectTasks) {
      for (const tagId of task.tagIds) {
        counts.set(tagId, (counts.get(tagId) ?? 0) + 1)
      }
    }
    return counts
  }, [activeProjectTasks])

  const normalizedQuery = normalizeSearchText(searchQuery)
  const hasActiveFilters = normalizedQuery.length > 0 || selectedTagIds.length > 0

  const filteredTasks = useMemo(() => {
    if (!hasActiveFilters) return activeProjectTasks

    return activeProjectTasks.filter((task) => {
      const matchesSearch =
        !normalizedQuery ||
        normalizeSearchText(task.title).includes(normalizedQuery) ||
        normalizeSearchText(task.description ?? '').includes(normalizedQuery)

      const matchesTags =
        selectedTagIds.length === 0 ||
        selectedTagIds.some((tagId) => task.tagIds.includes(tagId))

      return matchesSearch && matchesTags
    })
  }, [activeProjectTasks, hasActiveFilters, normalizedQuery, selectedTagIds])

  const toggleTagFilter = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    )
  }

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedTagIds([])
  }

  const handleTaskClick = (task: Task) => {
    setEditingTask(task)
  }

  const handleDropTask = (
    taskId: string,
    targetColId: TimelineColumnId,
    targetStackId?: number
  ) => {
    void moveTask(taskId, targetColId, undefined, targetStackId)
  }

  const handleQuickAddTask = async (
    colId: TimelineColumnId,
    stackId?: number
  ) => {
    const newTask = await createTask('Nouvelle tâche', colId, '', '', [], [], stackId)
    if (newTask) {
      setEditingTask(newTask)
    }
  }

  if (isLoadingBoard && activeProjectTasks.length === 0) {
    return (
      <div className="flex-1 overflow-x-auto pb-4 custom-scrollbar">
        <div className="flex gap-4 min-w-[1300px] h-full items-start">
          {columns.map((col) => (
            <div
              key={`${col.id}-${col.stackId}`}
              className={`flex flex-col flex-1 min-w-[260px] max-w-[320px] rounded-3xl p-4 border backdrop-blur-md ${
                isDark
                  ? 'bg-slate-900/60 border-slate-700/50 text-slate-300'
                  : 'bg-white/80 border-slate-150 text-slate-600 shadow-[0_4px_20px_rgba(0,0,0,0.03)]'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-[13px] font-bold">{col.title}</span>
                <Loader2 size={14} className="animate-spin text-indigo-500" />
              </div>
              <div className="space-y-2.5">
                <div
                  className={`h-20 rounded-2xl animate-pulse ${
                    isDark ? 'bg-slate-800/70' : 'bg-slate-100'
                  }`}
                />
                <div
                  className={`h-16 rounded-2xl animate-pulse ${
                    isDark ? 'bg-slate-800/40' : 'bg-slate-100/70'
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 gap-3">
      {/* Barre de recherche et filtre par tag */}
      <div
        className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border backdrop-blur-md transition-colors ${
          isDark
            ? 'bg-slate-900/75 border-slate-700/60 text-slate-200'
            : 'bg-white/90 border-slate-200/70 text-slate-700 shadow-[0_2px_12px_rgba(0,0,0,0.03)]'
        }`}
      >
        {/* Champ de recherche d'une tâche */}
        <div className="relative w-full lg:w-72 flex-shrink-0">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une tâche..."
            aria-label="Rechercher une tâche"
            className={`w-full pl-9 pr-8 py-1.5 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors ${
              isDark
                ? 'bg-slate-800/90 border-slate-700 text-white placeholder:text-slate-500'
                : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              title="Effacer la recherche"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Filtres par tags présents dans ce projet */}
        <div className="flex items-center gap-2 flex-1 min-w-0 overflow-x-auto py-0.5 custom-scrollbar">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex-shrink-0">
            <TagIcon size={12} />
            <span>Tags :</span>
          </span>

          <button
            type="button"
            onClick={() => setSelectedTagIds([])}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all flex-shrink-0 cursor-pointer ${
              selectedTagIds.length === 0
                ? 'bg-[#111827] text-white border-[#111827] dark:bg-white dark:text-slate-900 dark:border-white font-semibold shadow-2xs'
                : isDark
                  ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800'
                  : 'border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            Tous ({activeProjectTasks.length})
          </button>

          {projectTags.length === 0 ? (
            <span className="text-[11px] text-slate-400 italic">
              Aucun tag sur ce projet
            </span>
          ) : (
            projectTags.map((tag) => {
              const isSelected = selectedTagIds.includes(tag.id)
              const count = taskCountByTagId.get(tag.id) ?? 0
              const customStyles = getTagCustomStyles(tag.color, isDark)
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTagFilter(tag.id)}
                  style={customStyles}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all flex-shrink-0 cursor-pointer ${getPastelTagStyles(
                    tag.color,
                    isDark
                  )} ${
                    isSelected
                      ? 'ring-2 ring-indigo-500 shadow-xs font-semibold opacity-100'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <span>{tag.name}</span>
                  <span className="opacity-70 text-[10px]">({count})</span>
                  {isSelected && <Check size={11} />}
                </button>
              )
            })
          )}
        </div>

        {/* Compteur de résultats & bouton Réinitialiser */}
        {hasActiveFilters && (
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-[11px] font-medium text-slate-400">
              {filteredTasks.length} / {activeProjectTasks.length} tâche
              {filteredTasks.length > 1 ? 's' : ''}
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                isDark
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <X size={12} />
              <span>Réinitialiser</span>
            </button>
          </div>
        )}
      </div>

      {/* Colonnes Kanban */}
      <div className="flex-1 min-h-0 overflow-x-auto pb-4 custom-scrollbar">
        <div className="flex gap-4 min-w-[1300px] h-full items-start">
          {columns.map((col) => {
            const colTasks = filteredTasks
              .filter((t) =>
                col.stackId > 0 && t.stackId
                  ? t.stackId === col.stackId
                  : t.columnId === col.id
              )
              .sort((a, b) => a.order - b.order)

            return (
              <TaskColumn
                key={`${col.id}-${col.stackId}`}
                id={col.id}
                stackId={col.stackId}
                title={col.title}
                tasks={colTasks}
                tags={tags}
                teamMembers={teamMembers}
                onTaskClick={handleTaskClick}
                onDropTask={handleDropTask}
                onQuickAddTask={(colId, stackId) =>
                  void handleQuickAddTask(colId, stackId)
                }
                theme={theme}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}
