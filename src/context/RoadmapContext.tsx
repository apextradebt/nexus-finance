import React, { createContext, useContext, useState, useEffect } from 'react'
import type { Project, Task, Tag, TeamMember, ProjectFile, ProjectNote, TimelineColumnId, PastelColor } from '../types/roadmap'
import { RoadmapService } from '../services/roadmapService'

interface RoadmapContextType {
  projects: Project[]
  activeProject: Project
  setActiveProjectId: (id: string) => void
  createProject: (name: string, description: string, startDate: string, dueDate: string) => Project
  updateProjectDescription: (projectId: string, description: string) => void
  toggleProjectMember: (projectId: string, memberId: string) => void

  tasks: Task[]
  activeProjectTasks: Task[]
  createTask: (title: string, columnId: TimelineColumnId, description?: string, dueDate?: string, tagIds?: string[], assigneeIds?: string[]) => Task
  updateTask: (task: Task) => void
  deleteTask: (taskId: string) => void
  moveTask: (taskId: string, targetColumnId: TimelineColumnId, newIndex?: number) => void

  tags: Tag[]
  createTag: (name: string, color: PastelColor) => Tag

  teamMembers: TeamMember[]

  files: ProjectFile[]
  activeProjectFiles: ProjectFile[]
  uploadFile: (file: File) => Promise<ProjectFile>
  deleteFile: (fileId: string) => void

  notes: ProjectNote[]
  activeProjectNotes: ProjectNote[]
  createNote: (title: string, content: string) => ProjectNote
  updateNote: (note: ProjectNote) => void
  deleteNote: (noteId: string) => void

  // Drawer & Modals state
  editingTask: Task | null
  setEditingTask: (task: Task | null) => void
  isNewTaskModalOpen: boolean
  setIsNewTaskModalOpen: (open: boolean) => void
  isNewProjectModalOpen: boolean
  setIsNewProjectModalOpen: (open: boolean) => void
  isManageMembersOpen: boolean
  setIsManageMembersOpen: (open: boolean) => void

  // Active view tab in roadmap
  activeTab: 'roadmap' | 'files' | 'notes'
  setActiveTab: (tab: 'roadmap' | 'files' | 'notes') => void
}

const RoadmapContext = createContext<RoadmapContextType | undefined>(undefined)

export const RoadmapProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>(() => RoadmapService.getProjects())
  const [activeProjectId, setActiveProjectIdState] = useState<string>(() => RoadmapService.getActiveProjectId())
  const [tasks, setTasks] = useState<Task[]>(() => RoadmapService.getTasks())
  const [tags, setTags] = useState<Tag[]>(() => RoadmapService.getTags())
  const [teamMembers] = useState<TeamMember[]>(() => RoadmapService.getTeamMembers())
  const [files, setFiles] = useState<ProjectFile[]>(() => RoadmapService.getFiles())
  const [notes, setNotes] = useState<ProjectNote[]>(() => RoadmapService.getNotes())

  const [activeTab, setActiveTab] = useState<'roadmap' | 'files' | 'notes'>('roadmap')
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false)
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false)
  const [isManageMembersOpen, setIsManageMembersOpen] = useState(false)

  // Sync to local storage
  useEffect(() => {
    RoadmapService.saveProjects(projects)
  }, [projects])

  useEffect(() => {
    RoadmapService.saveTasks(tasks)
  }, [tasks])

  useEffect(() => {
    RoadmapService.saveTags(tags)
  }, [tags])

  useEffect(() => {
    RoadmapService.saveFiles(files)
  }, [files])

  useEffect(() => {
    RoadmapService.saveNotes(notes)
  }, [notes])

  useEffect(() => {
    RoadmapService.saveTeamMembers(teamMembers)
  }, [teamMembers])

  useEffect(() => {
    RoadmapService.saveActiveProjectId(activeProjectId)
  }, [activeProjectId])

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0]
  const activeProjectTasks = tasks.filter((t) => t.projectId === activeProject.id)
  const activeProjectFiles = files.filter((f) => f.projectId === activeProject.id)
  const activeProjectNotes = notes.filter((n) => n.projectId === activeProject.id)

  const setActiveProjectId = (id: string) => {
    setActiveProjectIdState(id)
  }

  const createProject = (name: string, description: string, startDate: string, dueDate: string) => {
    const newProj: Project = {
      id: 'proj-' + Date.now(),
      name,
      description,
      startDate,
      dueDate,
      teamMemberIds: ['m1', 'm3']
    }
    const updated = [newProj, ...projects]
    setProjects(updated)
    setActiveProjectIdState(newProj.id)
    return newProj
  }

  const updateProjectDescription = (projectId: string, description: string) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, description } : p))
    )
  }

  const toggleProjectMember = (projectId: string, memberId: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p
        const has = p.teamMemberIds.includes(memberId)
        const updated = has
          ? p.teamMemberIds.filter((id) => id !== memberId)
          : [...p.teamMemberIds, memberId]
        return { ...p, teamMemberIds: updated }
      })
    )
  }

  const createTask = (
    title: string,
    columnId: TimelineColumnId = 'unplanned',
    description: string = '',
    dueDate: string = '',
    tagIds: string[] = [],
    assigneeIds: string[] = []
  ): Task => {
    const colTasks = activeProjectTasks.filter((t) => t.columnId === columnId)
    const newTask: Task = {
      id: 'task-' + Date.now(),
      projectId: activeProject.id,
      title,
      description,
      columnId,
      tagIds,
      dueDate: dueDate || 'Bientôt',
      assigneeIds: assigneeIds.length ? assigneeIds : [activeProject.teamMemberIds[0] || 'm1'],
      createdAt: new Date().toISOString(),
      order: colTasks.length
    }
    setTasks((prev) => [newTask, ...prev])
    return newTask
  }

  const updateTask = (updated: Task) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
  }

  const deleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId))
    if (editingTask?.id === taskId) {
      setEditingTask(null)
    }
  }

  const moveTask = (taskId: string, targetColumnId: TimelineColumnId, newIndex?: number) => {
    setTasks((prev) => {
      const task = prev.find((t) => t.id === taskId)
      if (!task) return prev

      const otherTasks = prev.filter((t) => t.id !== taskId)
      const targetColTasks = otherTasks.filter(
        (t) => t.projectId === task.projectId && t.columnId === targetColumnId
      )

      const updatedTask: Task = { ...task, columnId: targetColumnId }

      if (typeof newIndex === 'number') {
        targetColTasks.splice(newIndex, 0, updatedTask)
      } else {
        targetColTasks.push(updatedTask)
      }

      // Re-assign order for the target column
      targetColTasks.forEach((t, i) => {
        t.order = i
      })

      const remainingTasks = otherTasks.filter(
        (t) => !(t.projectId === task.projectId && t.columnId === targetColumnId)
      )

      return [...remainingTasks, ...targetColTasks]
    })
  }

  const createTag = (name: string, color: PastelColor): Tag => {
    const newTag: Tag = {
      id: 'tag-' + Date.now(),
      name,
      color
    }
    setTags((prev) => [...prev, newTag])
    return newTag
  }

  const uploadFile = async (file: File): Promise<ProjectFile> => {
    const newFile = await RoadmapService.uploadProjectFileToWebDAV(activeProject.id, file)
    setFiles((prev) => [newFile, ...prev])
    return newFile
  }

  const deleteFile = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId))
  }

  const createNote = (title: string, content: string): ProjectNote => {
    const newNote: ProjectNote = {
      id: 'note-' + Date.now(),
      projectId: activeProject.id,
      title,
      content,
      updatedAt: 'À l instant'
    }
    setNotes((prev) => [newNote, ...prev])
    return newNote
  }

  const updateNote = (note: ProjectNote) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === note.id ? { ...note, updatedAt: 'À l instant' } : n))
    )
  }

  const deleteNote = (noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId))
  }

  return (
    <RoadmapContext.Provider
      value={{
        projects,
        activeProject,
        setActiveProjectId,
        createProject,
        updateProjectDescription,
        toggleProjectMember,
        tasks,
        activeProjectTasks,
        createTask,
        updateTask,
        deleteTask,
        moveTask,
        tags,
        createTag,
        teamMembers,
        files,
        activeProjectFiles,
        uploadFile,
        deleteFile,
        notes,
        activeProjectNotes,
        createNote,
        updateNote,
        deleteNote,
        editingTask,
        setEditingTask,
        isNewTaskModalOpen,
        setIsNewTaskModalOpen,
        isNewProjectModalOpen,
        setIsNewProjectModalOpen,
        isManageMembersOpen,
        setIsManageMembersOpen,
        activeTab,
        setActiveTab
      }}
    >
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
