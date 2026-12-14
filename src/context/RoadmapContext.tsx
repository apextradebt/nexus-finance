import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { RoadmapToast, Task, TeamMember } from '../types/roadmap'
import { createInitialsAvatar } from './roadmap/roadmapHelpers'
import type { RoadmapContextType, RoadmapTab } from './roadmap/roadmapTypes'
import { useRoadmapProjects } from './roadmap/useRoadmapProjects'
import { useRoadmapTasks } from './roadmap/useRoadmapTasks'
import { useRoadmapFilesNotes } from './roadmap/useRoadmapFilesNotes'

const RoadmapContext = createContext<RoadmapContextType | undefined>(undefined)

export const RoadmapProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [activeTab, setActiveTab] = useState<RoadmapTab>('roadmap')
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false)
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false)
  const [isManageMembersOpen, setIsManageMembersOpen] = useState(false)
  const [toasts, setToasts] = useState<RoadmapToast[]>([])

  const pushToast = useCallback(
    (type: RoadmapToast['type'], message: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => [...prev.slice(-3), { id, type, message }])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 4000)
    },
    []
  )

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const mergeMembers = useCallback(
    (incoming: Array<{ uid: string; displayName: string; isOwner?: boolean }>) => {
      if (!incoming.length) return
      setTeamMembers((prev) => {
        const map = new Map(prev.map((m) => [m.id, m]))
        let changed = false
        for (const member of incoming) {
          if (!member.uid) continue
          if (!map.has(member.uid)) {
            changed = true
            map.set(member.uid, {
              id: member.uid,
              name: member.displayName || member.uid,
              role: member.isOwner ? 'Propriétaire Nextcloud' : 'Collaborateur Nextcloud',
              avatar: createInitialsAvatar(
                member.displayName || member.uid,
                member.uid
              ),
            })
          }
        }
        return changed ? Array.from(map.values()) : prev
      })
    },
    []
  )

  const handleProjectSwitch = useCallback(() => {
    setEditingTask(null)
  }, [])

  const handleTaskDeleted = useCallback((taskId: string) => {
    setEditingTask((prev) => (prev?.id === taskId ? null : prev))
  }, [])

  const {
    projects,
    activeProject,
    setActiveProjectId,
    createProject,
    updateProject,
    updateProjectDescription,
    toggleProjectMember,
    deleteProject,
    isLoadingProjects,
    apiError,
    refreshProjects,
  } = useRoadmapProjects({
    mergeMembers,
    pushToast,
    onProjectSwitch: handleProjectSwitch,
  })

  const resolvedProjectId = activeProject?.id ?? ''

  const {
    columns,
    tasks,
    activeProjectTasks,
    tags,
    isLoadingBoard,
    isMutatingBoardRef,
    refreshBoard,
    createTask,
    moveTask,
    updateTask,
    deleteTask,
    createTag,
    assignTagToTask,
    removeTagFromTask,
  } = useRoadmapTasks({
    activeProject,
    resolvedProjectId,
    mergeMembers,
    pushToast,
    onTaskDeleted: handleTaskDeleted,
  })

  const {
    files,
    activeProjectFiles,
    notes,
    activeProjectNotes,
    isLoadingFiles,
    isLoadingNotes,
    isSavingNote,
    refreshFiles,
    refreshNotes,
    uploadFiles,
    uploadFile,
    downloadFile,
    deleteFile,
    createNote,
    updateNote,
    deleteNote,
  } = useRoadmapFilesNotes({
    activeProject,
    resolvedProjectId,
    teamMembers,
    pushToast,
  })

  // Charger les données de l'onglet actif lorsque le projet ou l'onglet change
  useEffect(() => {
    if (!resolvedProjectId) return

    if (activeTab === 'roadmap' || activeTab === 'gantt') {
      void refreshBoard(false)
    } else if (activeTab === 'files') {
      void refreshFiles()
    } else if (activeTab === 'notes') {
      void refreshNotes()
    }
  }, [resolvedProjectId, activeTab, refreshBoard, refreshFiles, refreshNotes])

  // Polling discret toutes les 10s sur le Kanban/Gantt lorsque l'onglet navigateur est actif
  useEffect(() => {
    if (!resolvedProjectId || (activeTab !== 'roadmap' && activeTab !== 'gantt')) return

    const tick = () => {
      if (
        document.visibilityState === 'visible' &&
        !isMutatingBoardRef.current
      ) {
        void refreshBoard(true)
      }
    }

    const interval = setInterval(tick, 10000)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !isMutatingBoardRef.current) {
        void refreshBoard(true)
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [resolvedProjectId, activeTab, refreshBoard, isMutatingBoardRef])

  const contextValue = useMemo<RoadmapContextType>(
    () => ({
      projects,
      activeProject,
      setActiveProjectId,
      createProject,
      updateProject,
      updateProjectDescription,
      toggleProjectMember,
      deleteProject,
      columns,
      tasks,
      activeProjectTasks,
      createTask,
      updateTask,
      deleteTask,
      moveTask,
      tags,
      createTag,
      assignTagToTask,
      removeTagFromTask,
      teamMembers,
      files,
      activeProjectFiles,
      uploadFiles,
      uploadFile,
      downloadFile,
      deleteFile,
      notes,
      activeProjectNotes,
      createNote,
      updateNote,
      deleteNote,
      isLoadingProjects,
      isLoadingBoard,
      isLoadingFiles,
      isLoadingNotes,
      isSavingNote,
      apiError,
      toasts,
      dismissToast,
      refreshProjects,
      refreshBoard,
      editingTask,
      setEditingTask,
      isNewTaskModalOpen,
      setIsNewTaskModalOpen,
      isNewProjectModalOpen,
      setIsNewProjectModalOpen,
      isManageMembersOpen,
      setIsManageMembersOpen,
      activeTab,
      setActiveTab,
    }),
    [
      projects,
      activeProject,
      setActiveProjectId,
      createProject,
      updateProject,
      updateProjectDescription,
      toggleProjectMember,
      deleteProject,
      columns,
      tasks,
      activeProjectTasks,
      createTask,
      updateTask,
      deleteTask,
      moveTask,
      tags,
      createTag,
      assignTagToTask,
      removeTagFromTask,
      teamMembers,
      files,
      activeProjectFiles,
      uploadFiles,
      uploadFile,
      downloadFile,
      deleteFile,
      notes,
      activeProjectNotes,
      createNote,
      updateNote,
      deleteNote,
      isLoadingProjects,
      isLoadingBoard,
      isLoadingFiles,
      isLoadingNotes,
      isSavingNote,
      apiError,
      toasts,
      dismissToast,
      refreshProjects,
      refreshBoard,
      editingTask,
      isNewTaskModalOpen,
      isNewProjectModalOpen,
      isManageMembersOpen,
      activeTab,
    ]
  )

  return (
    <RoadmapContext.Provider value={contextValue}>
      {children}
    </RoadmapContext.Provider>
  )
}

export const useRoadmap = () => {
  const context = useContext(RoadmapContext)
  if (!context) {
    throw new Error('useRoadmap must be used within a RoadmapProvider')
  }
  return context
}
