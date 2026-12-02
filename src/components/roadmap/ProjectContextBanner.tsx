import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Building2,
  Calendar,
  Edit3,
  Check,
  ExternalLink,
  Euro,
  X,
  UserPlus,
  Users,
} from 'lucide-react'
import { useRoadmap } from '../../context/RoadmapContext'
import { useCompany } from '../../context/CompanyContext'
import { PROJECT_CATEGORY_META } from '../../types/roadmap'
import { openExternalUrl } from '../../utils/openExternalUrl'

interface ProjectContextBannerProps {
  theme?: 'light' | 'dark'
}

export const ProjectContextBanner: React.FC<ProjectContextBannerProps> = ({
  theme = 'light',
}) => {
  const {
    activeProject,
    updateProject,
    activeProjectTasks,
    teamMembers,
    setIsManageMembersOpen,
  } = useRoadmap()
  const { entities } = useCompany()

  const [currentProjId, setCurrentProjId] = useState(activeProject?.id ?? '')
  const [isEditingDesc, setIsEditingDesc] = useState(false)
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [titleText, setTitleText] = useState(activeProject?.name ?? '')
  const [descText, setDescText] = useState(activeProject?.description ?? '')

  const isDark = theme === 'dark'

  if (!activeProject) return null

  // Sync state when project changes during render
  if (currentProjId !== activeProject.id) {
    setCurrentProjId(activeProject.id)
    setTitleText(activeProject.name)
    setDescText(activeProject.description)
    setIsEditingDesc(false)
    setIsEditingTitle(false)
  }

  const handleSaveDesc = () => {
    void updateProject(activeProject.id, { description: descText })
    setIsEditingDesc(false)
  }

  const handleSaveTitle = () => {
    const trimmed = titleText.trim()
    if (trimmed && trimmed !== activeProject.name) {
      void updateProject(activeProject.id, { title: trimmed })
    } else {
      setTitleText(activeProject.name)
    }
    setIsEditingTitle(false)
  }

  // Calculate progress metric: ratio of tasks in "done" column (or API progress before board loads)
  const totalTasks = activeProjectTasks.length
  const doneTasks = activeProjectTasks.filter((t) => t.columnId === 'done').length
  const progressPercent =
    totalTasks > 0
      ? Math.round((doneTasks / totalTasks) * 100)
      : activeProject.progress ?? 0

  // Filter team members working on this project
  const assignedMembers = teamMembers.filter((m) =>
    activeProject.teamMemberIds.includes(m.id)
  )

  return (
    <div
      className={`rounded-3xl p-6 transition-all duration-300 backdrop-blur-md ${
        isDark
          ? 'bg-slate-900/85 border border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-white'
          : 'bg-white/95 border border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)] text-slate-800'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Project Title & Editable Description */}
        <div className="flex-1 max-w-2xl">
          <div className="flex items-center gap-3 mb-2">
            {isEditingTitle ? (
              <div className="flex items-center gap-2 flex-1 max-w-md">
                <input
                  type="text"
                  value={titleText}
                  onChange={(e) => setTitleText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveTitle()
                    if (e.key === 'Escape') {
                      setTitleText(activeProject.name)
                      setIsEditingTitle(false)
                    }
                  }}
                  className={`flex-1 px-3 py-1 rounded-xl text-xl font-bold border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    isDark
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSaveTitle}
                  className="p-1.5 rounded-lg bg-[#111827] text-white hover:bg-black cursor-pointer"
                >
                  <Check size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTitleText(activeProject.name)
                    setIsEditingTitle(false)
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div
                onClick={() => {
                  setTitleText(activeProject.name)
                  setIsEditingTitle(true)
                }}
                className="group flex items-center gap-2 cursor-pointer"
                title="Cliquer pour renommer le projet"
              >
                <h1 className="text-2xl font-bold tracking-tight">
                  {activeProject.name}
                </h1>
                <Edit3
                  size={13}
                  className="opacity-0 group-hover:opacity-60 text-slate-400 transition-opacity"
                />
              </div>
            )}
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100/80 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40">
              En cours
            </span>
          </div>

          {/* Badges Entreprise / Type / Budget / Lien externe */}
          {(activeProject.companyId ||
            activeProject.category ||
            activeProject.budget !== undefined ||
            activeProject.externalUrl) && (
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              {activeProject.companyId && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    isDark
                      ? 'border-slate-700 bg-slate-800/80 text-slate-200'
                      : 'border-slate-200 bg-slate-100 text-slate-700'
                  }`}
                >
                  <Building2 size={11} className="text-indigo-500" />
                  {entities.find((e) => e.id === activeProject.companyId)?.name ??
                    activeProject.companyId}
                </span>
              )}

              {activeProject.category && PROJECT_CATEGORY_META[activeProject.category] && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    PROJECT_CATEGORY_META[activeProject.category].badgeClass
                  }`}
                >
                  {PROJECT_CATEGORY_META[activeProject.category].label}
                </span>
              )}

              {activeProject.budget !== undefined && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    isDark
                      ? 'bg-slate-800 text-slate-200'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Euro size={11} className="text-emerald-500" />
                  {activeProject.budget.toLocaleString('fr-FR')} €
                </span>
              )}

              {activeProject.externalUrl && (
                <button
                  type="button"
                  onClick={() => void openExternalUrl(activeProject.externalUrl!)}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 transition hover:bg-indigo-500/25 dark:text-indigo-300 cursor-pointer"
                  title={activeProject.externalUrl}
                >
                  <ExternalLink size={11} />
                  Ouvrir le lien / l'annonce
                </button>
              )}
            </div>
          )}

          {/* Editable description */}
          {isEditingDesc ? (
            <div className="mt-2 space-y-2">
              <textarea
                value={descText}
                onChange={(e) => setDescText(e.target.value)}
                rows={2}
                className={`w-full p-2.5 rounded-xl text-sm border focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
                placeholder="Ajouter une description..."
                autoFocus
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveDesc}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-[#111827] text-white text-xs font-medium rounded-lg hover:bg-black transition-colors cursor-pointer"
                >
                  <Check size={12} />
                  <span>Enregistrer</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDescText(activeProject.description)
                    setIsEditingDesc(false)
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  <X size={12} />
                  <span>Annuler</span>
                </button>
              </div>
            </div>
          ) : (
            <div
              onClick={() => {
                setDescText(activeProject.description)
                setIsEditingDesc(true)
              }}
              className="group flex items-start gap-2 cursor-pointer mt-1"
              title="Cliquer pour modifier la description"
            >
              <p
                className={`text-sm leading-relaxed transition-colors ${
                  isDark ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {activeProject.description || (
                  <span className="italic text-slate-400">
                    Aucune description. Cliquez pour en ajouter une.
                  </span>
                )}
              </p>
              <Edit3
                size={13}
                className="opacity-0 group-hover:opacity-60 text-slate-400 mt-1 flex-shrink-0 transition-opacity"
              />
            </div>
          )}
        </div>

        {/* Right: Team members + Project Metrics (Dates & Progress bar) */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          {/* Team Members Stack */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Users size={12} />
              Équipe ({assignedMembers.length})
            </span>
            <div className="flex items-center -space-x-2">
              {assignedMembers.map((member) => (
                <div key={member.id} className="relative group/avatar">
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-white dark:ring-slate-900 transition-transform group-hover/avatar:scale-110 group-hover/avatar:z-10"
                  />
                  {/* Tooltip on hover */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/avatar:flex flex-col items-center z-50 pointer-events-none">
                    <div className="bg-slate-900 text-white text-[11px] py-1 px-2.5 rounded-lg whitespace-nowrap shadow-xl">
                      <p className="font-semibold">{member.name}</p>
                      <p className="text-[10px] text-slate-400">{member.role}</p>
                    </div>
                    <div className="w-2 h-2 bg-slate-900 rotate-45 -mt-1" />
                  </div>
                </div>
              ))}

              {/* Add member button */}
              <button
                type="button"
                onClick={() => setIsManageMembersOpen(true)}
                title="Gérer l'équipe du projet"
                className={`flex items-center justify-center w-9 h-9 rounded-full border-2 border-dashed transition-all hover:scale-105 cursor-pointer ${
                  isDark
                    ? 'border-slate-600 text-slate-400 hover:text-white hover:border-slate-400 bg-slate-800/50'
                    : 'border-slate-300 text-slate-500 hover:text-[#111827] hover:border-slate-400 bg-white/70'
                }`}
              >
                <UserPlus size={14} />
              </button>
            </div>
          </div>

          {/* Dates & Progress */}
          <div className="flex flex-col gap-2 min-w-[200px]">
            {/* Timeline Dates */}
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Calendar size={12} />
                {activeProject.startDate}
              </span>
              <span>→</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {activeProject.dueDate}
              </span>
            </div>

            {/* Progress bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-[11px] font-semibold text-slate-400">
                  Progression
                </span>
                <span className="font-bold text-[#111827] dark:text-white">
                  {progressPercent}%
                </span>
              </div>
              <div
                className={`w-full h-2 rounded-full overflow-hidden ${
                  isDark ? 'bg-slate-800' : 'bg-slate-100'
                }`}
              >
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                <span>
                  {doneTasks} terminée{doneTasks > 1 ? 's' : ''}
                </span>
                <span>{totalTasks} total</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
