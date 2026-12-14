import type {
  PastelColor,
  Project,
  ProjectCategory,
  ProjectFile,
  ProjectNote,
  RoadmapColumnMeta,
  RoadmapToast,
  Tag,
  Task,
  TeamMember,
  TimelineColumnId,
} from '../../types/roadmap'

export type RoadmapTab = 'roadmap' | 'gantt' | 'files' | 'notes'

export interface ProjectExtraFields {
  category?: ProjectCategory
  externalUrl?: string
  budget?: number
}

export interface ProjectUpdateFields {
  title?: string
  description?: string
  members?: string[]
  color?: string
  companyId?: string
  category?: ProjectCategory
  externalUrl?: string
  budget?: number
}

export type PushToastFn = (type: RoadmapToast['type'], message: string) => void

export type MergeMembersFn = (
  incoming: Array<{ uid: string; displayName: string; isOwner?: boolean }>
) => void

export interface RoadmapContextType {
  projects: Project[]
  activeProject: Project | null
  setActiveProjectId: (id: string) => void
  createProject: (
    name: string,
    description: string,
    color?: string,
    members?: string[],
    companyId?: string,
    extra?: ProjectExtraFields
  ) => Promise<Project | null>
  updateProject: (
    projectId: string,
    updates: ProjectUpdateFields
  ) => Promise<void>
  updateProjectDescription: (projectId: string, description: string) => Promise<void>
  toggleProjectMember: (projectId: string, memberId: string) => Promise<void>
  deleteProject: (projectId: string, archive?: boolean) => Promise<void>

  columns: RoadmapColumnMeta[]
  tasks: Task[]
  activeProjectTasks: Task[]
  createTask: (
    title: string,
    columnId?: TimelineColumnId,
    description?: string,
    dueDate?: string,
    tagIds?: string[],
    assigneeIds?: string[],
    targetStackId?: number
  ) => Promise<Task | null>
  updateTask: (task: Task) => Promise<void>
  deleteTask: (taskId: string) => Promise<void>
  moveTask: (
    taskId: string,
    targetColumnId: TimelineColumnId,
    newIndex?: number,
    targetStackId?: number
  ) => Promise<void>

  tags: Tag[]
  createTag: (name: string, color: PastelColor) => Promise<Tag | null>
  assignTagToTask: (taskId: string, tagId: string) => Promise<void>
  removeTagFromTask: (taskId: string, tagId: string) => Promise<void>

  teamMembers: TeamMember[]

  files: ProjectFile[]
  activeProjectFiles: ProjectFile[]
  uploadFiles: (
    files: FileList | File[],
    onProgress?: (percent: number) => void
  ) => Promise<ProjectFile[]>
  uploadFile: (file: File) => Promise<ProjectFile | null>
  downloadFile: (filename: string) => Promise<void>
  deleteFile: (fileIdOrName: string) => Promise<void>

  notes: ProjectNote[]
  activeProjectNotes: ProjectNote[]
  createNote: (title: string, content: string) => Promise<ProjectNote | null>
  updateNote: (note: ProjectNote) => Promise<ProjectNote | null>
  deleteNote: (noteId: string) => Promise<void>

  // Loading & feedback states
  isLoadingProjects: boolean
  isLoadingBoard: boolean
  isLoadingFiles: boolean
  isLoadingNotes: boolean
  isSavingNote: boolean
  apiError: string | null
  toasts: RoadmapToast[]
  dismissToast: (id: string) => void
  refreshProjects: () => Promise<void>
  refreshBoard: (silent?: boolean) => Promise<void>

  // Drawer & Modals state
  editingTask: Task | null
  setEditingTask: (task: Task | null) => void
  isNewTaskModalOpen: boolean
  setIsNewTaskModalOpen: (open: boolean) => void
  isNewProjectModalOpen: boolean
  setIsNewProjectModalOpen: (open: boolean) => void
  isManageMembersOpen: boolean
  setIsManageMembersOpen: (open: boolean) => void

  // Active view tab in projet
  activeTab: RoadmapTab
  setActiveTab: (tab: RoadmapTab) => void
}
