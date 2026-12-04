import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  ChevronDown,
  Check,
  FolderKanban,
  GanttChart,
  Upload,
  FilePlus,
  Trash2,
} from 'lucide-react'
import { useRoadmap } from '../../context/RoadmapContext'
import { ConfirmDialog } from '../common/ConfirmDialog'

interface ProjectControlBarProps {
  theme?: 'light' | 'dark'
}

export const ProjectControlBar: React.FC<ProjectControlBarProps> = ({
  theme = 'light',
}) => {
  const {
    activeTab,
    setActiveTab,
    projects,
    activeProject,
    setActiveProjectId,
    deleteProject,
    setIsNewProjectModalOpen,
    setIsNewTaskModalOpen,
    uploadFiles,
    createNote,
    isLoadingProjects,
  } = useRoadmap()

  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [projectToDelete, setProjectToDelete] = useState<{ id: string; name: string } | null>(null)
  const [isDeletingProject, setIsDeletingProject] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isDark = theme === 'dark'

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Handle contextual + action
  const handleContextAction = () => {
    if (!activeProject) {
      setIsNewProjectModalOpen(true)
      return
    }
    if (activeTab === 'roadmap' || activeTab === 'gantt') {
      setIsNewTaskModalOpen(true)
    } else if (activeTab === 'files') {
      fileInputRef.current?.click()
    } else if (activeTab === 'notes') {
      void createNote(
        'Nouvelle Note de Projet',
        'Rédigez vos notes ici en Markdown...'
      )
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void uploadFiles(e.target.files)
      e.target.value = ''
    }
  }

  const tabs: {
    id: 'roadmap' | 'gantt' | 'files' | 'notes'
    label: string
    icon: React.ReactNode
  }[] = [
      { id: 'roadmap', label: 'Task Roadmap', icon: <FolderKanban size={14} className="opacity-70" /> },
      { id: 'gantt', label: 'Gantt', icon: <GanttChart size={14} className="opacity-70" /> },
      { id: 'files', label: 'Files', icon: <Upload size={14} className="opacity-70" /> },
      { id: 'notes', label: 'Notes/Autres', icon: <FilePlus size={14} className="opacity-70" /> },
    ]

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      {/* Hidden file input for context action in Files tab */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Left: View Tabs */}
      <nav
        className={`inline-flex items-center gap-1.5 p-1 rounded-full backdrop-blur-md transition-colors duration-200 ${isDark
            ? 'bg-slate-900/80 border border-slate-700/60 shadow-[0_4px_20px_rgba(0,0,0,0.4)]'
            : 'bg-white/95 border border-slate-200/60 shadow-[0_2px_12px_rgba(0,0,0,0.04)]'
          }`}
        role="tablist"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <motion.button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`flex items-center gap-2 px-5 py-2 rounded-full text-[13px] font-medium transition-all duration-200 cursor-pointer ${isActive
                  ? 'bg-[#111827] text-white shadow-sm font-semibold'
                  : isDark
                    ? 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                    : 'text-[#4B5563] hover:text-[#111827] hover:bg-slate-100/70'
                }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </motion.button>
          )
        })}
      </nav>

      {/* Right: Project Selector Dropdown + Contextual '+' Button */}
      <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
        {/* Project Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <motion.button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-[13px] font-medium backdrop-blur-md transition-all cursor-pointer ${isDark
                ? 'bg-slate-900/80 border border-slate-700/60 text-slate-100 hover:bg-slate-800'
                : 'bg-white/95 border border-slate-200/70 text-[#1E293B] hover:bg-white shadow-[0_2px_12px_rgba(0,0,0,0.04)]'
              }`}
          >

            <span className="max-w-[200px] truncate">
              {isLoadingProjects && !activeProject
                ? 'Chargement...'
                : activeProject?.name ?? 'Aucun projet'}
            </span>
            <ChevronDown
              size={14}
              className={`transition-transform duration-200 text-slate-400 ${isDropdownOpen ? 'rotate-180' : ''
                }`}
            />
          </motion.button>

          {/* Dropdown Menu */}
          <AnimatePresence>
            {isDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className={`absolute right-0 mt-2 w-72 rounded-2xl p-2 z-50 backdrop-blur-xl shadow-2xl ${isDark
                    ? 'bg-slate-900/95 border border-slate-700/70 text-slate-100 shadow-[0_12px_40px_rgba(0,0,0,0.6)]'
                    : 'bg-white/95 border border-slate-100 text-slate-800 shadow-[0_12px_40px_rgba(0,0,0,0.12)]'
                  }`}
              >
                <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Projets Actifs ({projects.length})
                </div>

                <div className="space-y-1 max-h-60 overflow-y-auto custom-scrollbar">
                  {projects.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-slate-400 italic">
                      Aucun projet sur Nextcloud
                    </p>
                  ) : (
                    projects.map((proj) => {
                      const isCurrent = proj.id === activeProject?.id
                      return (
                        <div
                          key={proj.id}
                          className={`group flex items-center justify-between rounded-xl transition-colors ${isCurrent
                              ? isDark
                                ? 'bg-slate-800 text-white font-medium'
                                : 'bg-slate-100 text-[#111827] font-semibold'
                              : isDark
                                ? 'text-slate-300 hover:bg-slate-800/60'
                                : 'text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveProjectId(proj.id)
                              setIsDropdownOpen(false)
                            }}
                            className="flex-1 flex items-center justify-between px-3 py-2 text-[13px] text-left cursor-pointer min-w-0"
                          >
                            <span className="truncate pr-2">{proj.name}</span>
                            {isCurrent && (
                              <Check size={14} className="text-emerald-500 flex-shrink-0" />
                            )}
                          </button>
                          <button
                            type="button"
                            title="Supprimer ce projet"
                            onClick={(e) => {
                              e.stopPropagation()
                              setIsDropdownOpen(false)
                              setProjectToDelete({ id: proj.id, name: proj.name })
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1.5 mr-1 rounded-lg text-slate-400 hover:text-rose-500 transition-opacity cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )
                    })
                  )}
                </div>

                <div
                  className={`mt-2 pt-2 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'
                    }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false)
                      setIsNewProjectModalOpen(true)
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
                  >
                    <Plus size={15} />
                    <span>Nouveau projet</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Circular dark action button '+' */}
        <motion.button
          type="button"
          onClick={handleContextAction}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          title={
            !activeProject
              ? 'Nouveau projet'
              : activeTab === 'roadmap' || activeTab === 'gantt'
                ? 'Ajouter une tâche'
                : activeTab === 'files'
                  ? 'Importer un fichier'
                  : 'Créer une note'
          }
          className="flex items-center justify-center w-10 h-10 rounded-full bg-[#111827] text-white shadow-md hover:bg-black transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827]/40"
        >
          <Plus size={18} strokeWidth={2.5} />
        </motion.button>
      </div>

      <ConfirmDialog
        isOpen={Boolean(projectToDelete)}
        theme={theme}
        title="Supprimer ce projet ?"
        message={`Êtes-vous sûr de vouloir supprimer le projet « ${projectToDelete?.name ?? ''} » ? Toutes les tâches associées sur le tableau Deck seront supprimées. Cette action est irréversible.`}
        confirmLabel="Supprimer le projet"
        isLoading={isDeletingProject}
        onCancel={() => setProjectToDelete(null)}
        onConfirm={async () => {
          if (!projectToDelete) return
          setIsDeletingProject(true)
          await deleteProject(projectToDelete.id)
          setIsDeletingProject(false)
          setProjectToDelete(null)
        }}
      />
    </div>
  )
}
