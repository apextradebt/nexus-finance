import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  roadmapApi,
  RoadmapApiError,
  toIsoDateString,
  type ApiProject,
  type ApiProjectBoard,
  type ApiProjectFile,
  type ApiProjectNote,
} from '../services/roadmapApi'
import type {
  PastelColor,
  Project,
  ProjectFile,
  ProjectNote,
  RoadmapColumnMeta,
  RoadmapToast,
  Tag,
  Task,
  TeamMember,
  TimelineColumnId,
} from '../types/roadmap'

const DEFAULT_COLUMNS: RoadmapColumnMeta[] = [
  { id: 'unplanned', stackId: 0, title: 'À planifier', order: 0 },
  { id: 'this_week', stackId: 0, title: 'Cette semaine', order: 1 },
  { id: 'next_week', stackId: 0, title: 'Semaine prochaine', order: 2 },
  { id: 'this_month', stackId: 0, title: 'Ce mois-ci', order: 3 },
  { id: 'done', stackId: 0, title: 'Terminé', order: 4 },
]

const PRESET_HEX_MAP: Record<string, string> = {
  mint: '6EE7B7',
  lavender: 'A5B4FC',
  peach: 'FCA5A5',
  amber: 'FCD34D',
  sky: '7DD3FC',
}

const AVATAR_PALETTE = [
  ['#E0E7FF', '#3730A3'],
  ['#D1FAE5', '#065F46'],
  ['#FEE2E2', '#991B1B'],
  ['#FEF3C7', '#92400E'],
  ['#E0F2FE', '#075985'],
]

function createInitialsAvatar(name: string, seed: string): string {
  const parts = (name || seed || 'U').trim().split(/\s+/)
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : (parts[0].slice(0, 2) || 'U').toUpperCase()

  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  const [bg, fg] = AVATAR_PALETTE[hash % AVATAR_PALETTE.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="28" font-weight="700" fill="${fg}">${initials}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

function mapStackTitleToColumnId(title: string): TimelineColumnId {
  const normalized = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()

  if (
    normalized.includes('planifier') ||
    normalized.includes('unplanned') ||
    normalized.includes('backlog')
  ) {
    return 'unplanned'
  }
  if (
    normalized.includes('cette semaine') ||
    normalized.includes('this week') ||
    normalized.includes('a faire') ||
    normalized.includes('en cours') ||
    normalized === 'todo' ||
    normalized === 'to do' ||
    normalized === 'doing'
  ) {
    return 'this_week'
  }
  if (
    normalized.includes('semaine prochaine') ||
    normalized.includes('next week') ||
    normalized.includes('verifier') ||
    normalized.includes('reviser') ||
    normalized.includes('review')
  ) {
    return 'next_week'
  }
  if (normalized.includes('ce mois') || normalized.includes('this month')) {
    return 'this_month'
  }
  if (
    normalized.includes('termine') ||
    normalized.includes('done') ||
    normalized.includes('fini')
  ) {
    return 'done'
  }
  return 'unplanned'
}

function resolveHexWithoutHash(color: PastelColor): string {
  if (PRESET_HEX_MAP[color]) {
    return PRESET_HEX_MAP[color]
  }
  const clean = String(color).replace(/^#/, '').trim()
  if (/^[0-9A-Fa-f]{3}$/.test(clean)) {
    return clean
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase()
  }
  if (/^[0-9A-Fa-f]{6}$/.test(clean)) {
    return clean.toUpperCase()
  }
  return 'A5B4FC'
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
  }).format(date)
}

function resolveFileCategory(ext: string, mimeType: string): ProjectFile['type'] {
  const e = ext.toLowerCase()
  const m = mimeType.toLowerCase()
  if (e === 'pdf' || m.includes('pdf')) return 'pdf'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(e) || m.startsWith('image/')) {
    return 'image'
  }
  if (['xlsx', 'xls', 'csv', 'ods'].includes(e) || m.includes('spreadsheet')) {
    return 'spreadsheet'
  }
  if (['zip', 'tar', 'gz', 'rar', '7z'].includes(e) || m.includes('zip')) {
    return 'archive'
  }
  if (['doc', 'docx', 'txt', 'md', 'odt'].includes(e) || m.includes('text/')) {
    return 'document'
  }
  return 'other'
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof RoadmapApiError) return error.message
  if (error instanceof Error) return error.message
  return fallback
}

interface RoadmapContextType {
  projects: Project[]
  activeProject: Project | null
  setActiveProjectId: (id: string) => void
  createProject: (
    name: string,
    description: string,
    color?: string,
    members?: string[],
    companyId?: string,
    extra?: {
      category?: import('../types/roadmap').ProjectCategory
      externalUrl?: string
      budget?: number
    }
  ) => Promise<Project | null>
  updateProject: (
    projectId: string,
    updates: {
      title?: string
      description?: string
      members?: string[]
      color?: string
      companyId?: string
      category?: import('../types/roadmap').ProjectCategory
      externalUrl?: string
      budget?: number
    }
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
  updateNote: (note: ProjectNote, isUpdating: boolean) => void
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
  activeTab: 'roadmap' | 'gantt' | 'files' | 'notes'
  setActiveTab: (tab: 'roadmap' | 'gantt' | 'files' | 'notes') => void
}

const RoadmapContext = createContext<RoadmapContextType | undefined>(undefined)

export const RoadmapProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [projects, setProjects] = useState<Project[]>([])
  const [activeProjectId, setActiveProjectIdState] = useState<string>('')
  const [columns, setColumns] = useState<RoadmapColumnMeta[]>(DEFAULT_COLUMNS)
  const [tasks, setTasks] = useState<Task[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [files, setFiles] = useState<ProjectFile[]>([])
  const [notes, setNotes] = useState<ProjectNote[]>([])

  const [activeTab, setActiveTab] = useState<
    'roadmap' | 'gantt' | 'files' | 'notes'
  >('roadmap')
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false)
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false)
  const [isManageMembersOpen, setIsManageMembersOpen] = useState(false)

  const [isLoadingProjects, setIsLoadingProjects] = useState(true)
  const [isLoadingBoard, setIsLoadingBoard] = useState(false)
  const [isLoadingFiles, setIsLoadingFiles] = useState(false)
  const [isLoadingNotes, setIsLoadingNotes] = useState(false)
  const [isSavingNote, setIsSavingNote] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<RoadmapToast[]>([])

  const noteSaveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const isMutatingBoardRef = useRef(false)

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

  const mapApiProject = useCallback((p: ApiProject): Project => {
    return {
      id: String(p.id),
      name: p.title,
      description: p.description || '',
      color: p.color,
      startDate: 'Nextcloud Deck',
      dueDate: `${p.progress ?? 0}% terminé`,
      teamMemberIds: (p.members ?? []).map((m) => m.uid),
      progress: p.progress,
      folderPath: p.folderPath,
      companyId: p.companyId,
      category: p.category,
      externalUrl: p.externalUrl,
      budget: p.budget,
    }
  }, [])

  const mapBoardResponse = useCallback(
    (board: ApiProjectBoard) => {
      const mappedCols: RoadmapColumnMeta[] = (board.stacks ?? [])
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((s) => ({
          id: mapStackTitleToColumnId(s.title),
          stackId: s.id,
          title: s.title,
          order: s.order,
        }))

      const colByStackId = new Map<number, TimelineColumnId>()
      for (const col of mappedCols) {
        colByStackId.set(col.stackId, col.id)
      }

      const rawLabels = board.labels ?? board.tags ?? []
      const mappedTags: Tag[] = rawLabels.map((t) => ({
        id: String(t.id),
        name: t.title,
        color: `#${t.color.replace(/^#/, '')}`,
      }))

      const mappedTasks: Task[] = []
      const discoveredUsers: Array<{ uid: string; displayName: string }> = []

      for (const stack of board.stacks ?? []) {
        const colId = colByStackId.get(stack.id) ?? mapStackTitleToColumnId(stack.title)
        const sortedCards = [...(stack.cards ?? [])].sort((a, b) => a.order - b.order)

        for (const card of sortedCards) {
          for (const u of card.assignedUsers ?? []) {
            discoveredUsers.push(u)
          }
          mappedTasks.push({
            id: String(card.id),
            projectId: String(board.projectId),
            stackId: card.stackId || stack.id,
            title: card.title,
            description: card.description || '',
            columnId: colId,
            tagIds: (card.tags ?? []).map((l) => String(l.id)),
            dueDate: formatShortDate(card.duedate),
            dueDateIso: card.duedate,
            startDate: card.startDate,
            endDate: card.endDate ?? (card.duedate ? card.duedate.slice(0, 10) : undefined),
            estimatedHours: card.estimatedHours,
            dependencies: card.dependencies ?? [],
            subtasks: card.subtasks ?? [],
            assigneeIds: (card.assignedUsers ?? []).map((u) => u.uid),
            createdAt: card.createdAt
              ? new Date(card.createdAt * 1000).toISOString()
              : new Date().toISOString(),
            order: card.order,
          })
        }
      }

      mergeMembers(discoveredUsers)
      if (mappedCols.length > 0) {
        setColumns(mappedCols)
      } else {
        setColumns(DEFAULT_COLUMNS)
      }
      setTags(mappedTags)
      setTasks(mappedTasks)
    },
    [mergeMembers]
  )

  const mapApiFile = useCallback(
    (projectId: string, f: ApiProjectFile): ProjectFile => {
      const uploader = teamMembers[0] ?? {
        id: 'nextcloud',
        name: 'Nextcloud',
        role: 'Stockage Cloud',
        avatar: createInitialsAvatar('Nextcloud', 'nextcloud'),
      }
      return {
        id: f.name,
        projectId,
        name: f.name,
        path: f.path,
        size: f.size,
        mimeType: f.mimeType,
        extension: f.extension,
        type: resolveFileCategory(f.extension, f.mimeType),
        uploadedAt: formatShortDate(f.lastModified) || 'À l’instant',
        uploadedBy: uploader,
      }
    },
    [teamMembers]
  )

  const mapApiNote = useCallback((n: ApiProjectNote): ProjectNote => {
    return {
      id: n.id,
      projectId: String(n.projectId),
      title: n.title,
      content: n.content,
      preview: n.preview,
      filename: n.filename,
      updatedAt: formatShortDate(n.lastModified) || 'À l’instant',
    }
  }, [])

  const refreshProjects = useCallback(async () => {
    setIsLoadingProjects(true)
    setApiError(null)
    try {
      const apiProjects = await roadmapApi.fetchProjects()
      const allMembers = apiProjects.flatMap((p) => p.members ?? [])
      mergeMembers(allMembers)
      const mapped = apiProjects.map(mapApiProject)
      setProjects(mapped)
      setActiveProjectIdState((prev) => {
        if (prev && mapped.some((p) => p.id === prev)) return prev
        return mapped[0]?.id ?? ''
      })
    } catch (err) {
      const msg = getErrorMessage(err, 'Impossible de charger les projets Nextcloud')
      setApiError(msg)
      pushToast('error', msg)
    } finally {
      setIsLoadingProjects(false)
    }
  }, [mapApiProject, mergeMembers, pushToast])

  useEffect(() => {
    void refreshProjects()
  }, [refreshProjects])

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0] || null,
    [projects, activeProjectId]
  )
  const resolvedProjectId = activeProject?.id ?? ''

  const refreshBoard = useCallback(
    async (silent = false) => {
      if (!resolvedProjectId) return
      if (!silent) setIsLoadingBoard(true)
      try {
        const board = await roadmapApi.fetchProjectBoard(resolvedProjectId)
        mapBoardResponse(board)
      } catch (err) {
        if (!silent) {
          const msg = getErrorMessage(err, 'Impossible de charger le tableau Kanban')
          pushToast('error', msg)
        }
      } finally {
        if (!silent) setIsLoadingBoard(false)
      }
    },
    [resolvedProjectId, mapBoardResponse, pushToast]
  )

  const refreshFiles = useCallback(async () => {
    if (!resolvedProjectId) return
    setIsLoadingFiles(true)
    try {
      const apiFiles = await roadmapApi.fetchProjectFiles(resolvedProjectId)
      setFiles(apiFiles.map((f) => mapApiFile(resolvedProjectId, f)))
    } catch (err) {
      pushToast('error', getErrorMessage(err, 'Impossible de charger les fichiers WebDAV'))
    } finally {
      setIsLoadingFiles(false)
    }
  }, [resolvedProjectId, mapApiFile, pushToast])

  const refreshNotes = useCallback(async () => {
    if (!resolvedProjectId) return
    setIsLoadingNotes(true)
    try {
      const apiNotes = await roadmapApi.fetchProjectNotes(resolvedProjectId)
      setNotes(apiNotes.map(mapApiNote))
    } catch (err) {
      pushToast('error', getErrorMessage(err, 'Impossible de charger les notes Markdown'))
    } finally {
      setIsLoadingNotes(false)
    }
  }, [resolvedProjectId, mapApiNote, pushToast])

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
  }, [resolvedProjectId, activeTab, refreshBoard])

  const activeProjectTasks = useMemo(
    () =>
      activeProject
        ? tasks.filter((t) => t.projectId === activeProject.id)
        : [],
    [tasks, activeProject]
  )

  const activeProjectFiles = useMemo(
    () =>
      activeProject
        ? files.filter((f) => f.projectId === activeProject.id)
        : [],
    [files, activeProject]
  )

  const activeProjectNotes = useMemo(
    () =>
      activeProject
        ? notes.filter((n) => n.projectId === activeProject.id)
        : [],
    [notes, activeProject]
  )

  const setActiveProjectId = useCallback((id: string) => {
    setActiveProjectIdState(id)
    setEditingTask(null)
  }, [])

  const createProject = useCallback(
    async (
      name: string,
      description: string,
      color = '6366F1',
      members?: string[],
      companyId?: string,
      extra?: {
        category?: import('../types/roadmap').ProjectCategory
        externalUrl?: string
        budget?: number
      }
    ): Promise<Project | null> => {
      try {
        const created = await roadmapApi.createProject({
          title: name,
          description,
          color,
          members,
          companyId,
          category: extra?.category,
          externalUrl: extra?.externalUrl,
          budget: extra?.budget,
        })
        mergeMembers(created.members ?? [])
        const mapped = mapApiProject(created)
        setProjects((prev) => [mapped, ...prev])
        setActiveProjectIdState(mapped.id)
        pushToast('success', 'Projet créé sur Nextcloud')
        return mapped
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la création du projet'))
        return null
      }
    },
    [mapApiProject, mergeMembers, pushToast]
  )

  const updateProject = useCallback(
    async (
      projectId: string,
      updates: {
        title?: string
        description?: string
        members?: string[]
        color?: string
        companyId?: string
        category?: import('../types/roadmap').ProjectCategory
        externalUrl?: string
        budget?: number
      }
    ) => {
      try {
        const updated = await roadmapApi.updateProject(projectId, updates)
        mergeMembers(updated.members ?? [])
        const mapped = mapApiProject(updated)
        setProjects((prev) =>
          prev.map((p) => (p.id === projectId ? mapped : p))
        )
        pushToast('success', 'Projet mis à jour')
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la mise à jour du projet'))
      }
    },
    [mapApiProject, mergeMembers, pushToast]
  )

  const updateProjectDescription = useCallback(
    async (projectId: string, description: string) => {
      await updateProject(projectId, { description })
    },
    [updateProject]
  )

  const toggleProjectMember = useCallback(
    async (projectId: string, memberId: string) => {
      const target = projects.find((p) => p.id === projectId)
      if (!target) return
      const exists = target.teamMemberIds.includes(memberId)
      const nextMembers = exists
        ? target.teamMemberIds.filter((id) => id !== memberId)
        : [...target.teamMemberIds, memberId]

      await updateProject(projectId, { members: nextMembers })
    },
    [projects, updateProject]
  )

  const deleteProject = useCallback(
    async (projectId: string, archive = false) => {
      try {
        await roadmapApi.deleteProject(projectId, archive)
        setProjects((prev) => {
          const remaining = prev.filter((p) => p.id !== projectId)
          setActiveProjectIdState((curr) =>
            curr === projectId ? remaining[0]?.id ?? '' : curr
          )
          return remaining
        })
        pushToast(
          'success',
          archive ? 'Projet archivé sur Nextcloud' : 'Projet supprimé'
        )
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la suppression du projet'))
      }
    },
    [pushToast]
  )

  const resolveStackId = useCallback(
    (columnId: TimelineColumnId): number => {
      const found = columns.find((c) => c.id === columnId)
      return found?.stackId || columns[0]?.stackId || 0
    },
    [columns]
  )

  const createTask = useCallback(
    async (
      title: string,
      columnId: TimelineColumnId = 'unplanned',
      description: string = '',
      dueDate: string = '',
      tagIds: string[] = [],
      assigneeIds: string[] = [],
      targetStackId?: number
    ): Promise<Task | null> => {
      if (!activeProject) return null
      const stackId = targetStackId || resolveStackId(columnId)
      if (!stackId) {
        pushToast('error', 'Colonne timeline introuvable sur ce tableau Deck')
        return null
      }
      const matchedColumn = columns.find((c) => c.stackId === stackId)
      const resolvedColumnId = matchedColumn?.id ?? columnId

      const colTasks = tasks.filter(
        (t) =>
          t.projectId === activeProject.id &&
          (stackId > 0 && t.stackId ? t.stackId === stackId : t.columnId === resolvedColumnId)
      )

      try {
        const created = await roadmapApi.createTask(activeProject.id, {
          stackId,
          title,
          description,
          duedate: toIsoDateString(dueDate),
          order: colTasks.length,
          assignedUsers: assigneeIds.length ? assigneeIds : undefined,
          tagIds: tagIds.length ? tagIds.map(Number).filter(Boolean) : undefined,
        })

        const finalStackId = created.stackId || stackId
        const mapped: Task = {
          id: String(created.id),
          projectId: activeProject.id,
          stackId: finalStackId,
          title: created.title,
          description: created.description || '',
          columnId: resolvedColumnId,
          tagIds: (created.tags ?? []).map((t) => String(t.id)),
          dueDate: formatShortDate(created.duedate) || dueDate,
          dueDateIso: created.duedate,
          assigneeIds: (created.assignedUsers ?? []).map((u) => u.uid),
          createdAt: created.createdAt
            ? new Date(created.createdAt * 1000).toISOString()
            : new Date().toISOString(),
          order: created.order,
        }

        setTasks((prev) => [...prev, mapped])
        pushToast('success', 'Tâche créée sur Deck')
        return mapped
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la création de la tâche'))
        return null
      }
    },
    [activeProject, columns, pushToast, resolveStackId, tasks]
  )

  const moveTask = useCallback(
    async (
      taskId: string,
      targetColumnId: TimelineColumnId,
      newIndex?: number,
      explicitTargetStackId?: number
    ) => {
      if (!activeProject) return
      const targetStackId = explicitTargetStackId || resolveStackId(targetColumnId)
      if (!targetStackId) return
      const matchedColumn = columns.find((c) => c.stackId === targetStackId)
      const resolvedColumnId = matchedColumn?.id ?? targetColumnId

      const isSameTargetColumn = (t: Task) =>
        targetStackId > 0 && t.stackId
          ? t.stackId === targetStackId
          : t.columnId === resolvedColumnId

      const snapshot = tasks
      const movingTask = snapshot.find((t) => t.id === taskId)
      if (!movingTask) return

      const otherTasks = snapshot.filter((t) => t.id !== taskId)
      const targetColTasks = otherTasks
        .filter(
          (t) =>
            t.projectId === movingTask.projectId &&
            isSameTargetColumn(t)
        )
        .sort((a, b) => a.order - b.order)

      const computedOrder =
        typeof newIndex === 'number' ? newIndex : targetColTasks.length

      const optimisticMoved: Task = {
        ...movingTask,
        columnId: resolvedColumnId,
        stackId: targetStackId,
        order: computedOrder,
      }

      if (typeof newIndex === 'number') {
        targetColTasks.splice(newIndex, 0, optimisticMoved)
      } else {
        targetColTasks.push(optimisticMoved)
      }

      const reorderedTarget = targetColTasks.map((t, i) => ({ ...t, order: i }))
      const remaining = otherTasks.filter(
        (t) =>
          !(
            t.projectId === movingTask.projectId &&
            isSameTargetColumn(t)
          )
      )

      // Optimistic UI immédiat
      setTasks([...remaining, ...reorderedTarget])
      isMutatingBoardRef.current = true

      try {
        await roadmapApi.moveTask(activeProject.id, taskId, {
          targetStackId,
          newOrder: computedOrder,
        })
      } catch (err) {
        // Rollback en cas d'erreur serveur
        setTasks(snapshot)
        pushToast(
          'error',
          getErrorMessage(err, 'Erreur lors du déplacement de la tâche — annulation')
        )
      } finally {
        isMutatingBoardRef.current = false
      }
    },
    [activeProject, columns, pushToast, resolveStackId, tasks]
  )

  const updateTask = useCallback(
    async (updated: Task) => {
      if (!activeProject) return
      const previous = tasks.find((t) => t.id === updated.id)
      const targetStackId = updated.stackId || resolveStackId(updated.columnId)
      const matchedColumn = columns.find((c) => c.stackId === targetStackId)
      const resolvedColumnId = matchedColumn?.id ?? updated.columnId

      isMutatingBoardRef.current = true
      setTasks((prev) =>
        prev.map((t) =>
          t.id === updated.id
            ? { ...updated, columnId: resolvedColumnId, stackId: targetStackId }
            : t
        )
      )

      try {
        const parsedIso =
          updated.endDate
            ? `${updated.endDate.slice(0, 10)}T12:00:00.000Z`
            : updated.dueDateIso !== undefined
              ? updated.dueDateIso
              : toIsoDateString(updated.dueDate) ?? null

        const saved = await roadmapApi.updateTask(activeProject.id, updated.id, {
          title: updated.title,
          description: updated.description ?? '',
          duedate: parsedIso,
          assignedUsers: updated.assigneeIds,
          order: updated.order,
          startDate: updated.startDate ?? null,
          endDate: updated.endDate ?? null,
          estimatedHours: updated.estimatedHours ?? null,
          dependencies: updated.dependencies ?? [],
          subtasks: updated.subtasks ?? [],
        })

        const stackChanged =
          previous &&
          targetStackId > 0 &&
          ((previous.stackId && previous.stackId !== targetStackId) ||
            previous.columnId !== resolvedColumnId)

        if (stackChanged) {
          await roadmapApi.moveTask(activeProject.id, updated.id, {
            targetStackId,
            newOrder: updated.order,
          })
        }

        setTasks((prev) =>
          prev.map((t) =>
            t.id === updated.id
              ? {
                ...updated,
                columnId: resolvedColumnId,
                stackId: targetStackId || saved.stackId,
                dueDate: formatShortDate(saved.duedate) || updated.dueDate,
                dueDateIso: saved.duedate,
                startDate: saved.startDate ?? updated.startDate,
                endDate: saved.endDate ?? updated.endDate,
                estimatedHours: saved.estimatedHours ?? updated.estimatedHours,
                dependencies: saved.dependencies ?? updated.dependencies ?? [],
                subtasks: saved.subtasks ?? updated.subtasks ?? [],
              }
              : t
          )
        )
        pushToast('success', 'Tâche mise à jour')
      } catch (err) {
        if (previous) {
          setTasks((prev) =>
            prev.map((t) => (t.id === updated.id ? previous : t))
          )
        }
        pushToast('error', getErrorMessage(err, 'Échec de la mise à jour de la tâche'))
      } finally {
        isMutatingBoardRef.current = false
      }
    },
    [activeProject, columns, pushToast, resolveStackId, tasks]
  )

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!activeProject) return
      const snapshot = tasks
      setTasks((prev) => prev.filter((t) => t.id !== taskId))
      setEditingTask((prev) => (prev?.id === taskId ? null : prev))

      try {
        await roadmapApi.deleteTask(activeProject.id, taskId)
        pushToast('success', 'Tâche supprimée')
      } catch (err) {
        setTasks(snapshot)
        pushToast('error', getErrorMessage(err, 'Échec de la suppression de la tâche'))
      }
    },
    [activeProject, pushToast, tasks]
  )

  const createTag = useCallback(
    async (name: string, color: PastelColor): Promise<Tag | null> => {
      if (!activeProject) return null
      try {
        const hexNoHash = resolveHexWithoutHash(color)
        const apiTag = await roadmapApi.createTag(activeProject.id, {
          title: name,
          color: hexNoHash,
        })
        const mapped: Tag = {
          id: String(apiTag.id),
          name: apiTag.title,
          color: `#${apiTag.color.replace(/^#/, '')}`,
        }
        setTags((prev) => [...prev, mapped])
        pushToast('success', `Tag "${mapped.name}" créé`)
        return mapped
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la création du tag'))
        return null
      }
    },
    [activeProject, pushToast]
  )

  const assignTagToTask = useCallback(
    async (taskId: string, tagId: string) => {
      if (!activeProject) return
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId && !t.tagIds.includes(tagId)
            ? { ...t, tagIds: [...t.tagIds, tagId] }
            : t
        )
      )
      try {
        await roadmapApi.assignTagToTask(activeProject.id, taskId, tagId)
      } catch (err) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? { ...t, tagIds: t.tagIds.filter((id) => id !== tagId) }
              : t
          )
        )
        pushToast('error', getErrorMessage(err, "Impossible d'ajouter le tag"))
      }
    },
    [activeProject, pushToast]
  )

  const removeTagFromTask = useCallback(
    async (taskId: string, tagId: string) => {
      if (!activeProject) return
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, tagIds: t.tagIds.filter((id) => id !== tagId) }
            : t
        )
      )
      try {
        await roadmapApi.removeTagFromTask(activeProject.id, taskId, tagId)
      } catch (err) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId && !t.tagIds.includes(tagId)
              ? { ...t, tagIds: [...t.tagIds, tagId] }
              : t
          )
        )
        pushToast('error', getErrorMessage(err, 'Impossible de retirer le tag'))
      }
    },
    [activeProject, pushToast]
  )

  const uploadFiles = useCallback(
    async (
      fileList: FileList | File[],
      onProgress?: (percent: number) => void
    ): Promise<ProjectFile[]> => {
      if (!activeProject) return []
      try {
        const uploaded = await roadmapApi.uploadProjectFiles(
          activeProject.id,
          fileList,
          onProgress
        )
        const mapped = uploaded.map((f) => mapApiFile(activeProject.id, f))
        await refreshFiles()
        pushToast(
          'success',
          uploaded.length > 1
            ? `${uploaded.length} fichiers importés sur Nextcloud`
            : 'Fichier importé sur Nextcloud'
        )
        return mapped
      } catch (err) {
        pushToast('error', getErrorMessage(err, "Échec de l'import du fichier"))
        return []
      }
    },
    [activeProject, mapApiFile, pushToast, refreshFiles]
  )

  const uploadFile = useCallback(
    async (file: File): Promise<ProjectFile | null> => {
      const list = await uploadFiles([file])
      return list[0] ?? null
    },
    [uploadFiles]
  )

  const downloadFile = useCallback(
    async (filename: string) => {
      if (!activeProject) return
      try {
        await roadmapApi.downloadProjectFile(activeProject.id, filename)
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, `Échec du téléchargement de ${filename}`)
        )
      }
    },
    [activeProject, pushToast]
  )

  const deleteFile = useCallback(
    async (fileIdOrName: string) => {
      if (!activeProject) return
      const snapshot = files
      setFiles((prev) =>
        prev.filter((f) => f.id !== fileIdOrName && f.name !== fileIdOrName)
      )
      try {
        await roadmapApi.deleteProjectFile(activeProject.id, fileIdOrName)
        pushToast('success', 'Fichier supprimé de Nextcloud')
      } catch (err) {
        setFiles(snapshot)
        pushToast('error', getErrorMessage(err, 'Échec de la suppression du fichier'))
      }
    },
    [activeProject, files, pushToast]
  )

  const createNote = useCallback(
    async (title: string, content: string): Promise<ProjectNote | null> => {
      if (!activeProject) return null
      try {
        const created = await roadmapApi.createProjectNote(activeProject.id, {
          title,
          content,
        })
        const mapped = mapApiNote(created)
        setNotes((prev) => [mapped, ...prev])
        pushToast('success', 'Note Markdown créée sur Nextcloud')
        return mapped
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la création de la note'))
        return null
      }
    },
    [activeProject, mapApiNote, pushToast]
  )

  const updateNote = useCallback(
    async (note: ProjectNote, isUpdating: boolean) => {
      if (!activeProject) return
      setNotes((prev) =>
        prev.map((n) =>
          n.id === note.id ? { ...note, updatedAt: 'Enregistrement...' } : n
        )
      )

      if (isUpdating === true) {
        setIsSavingNote(true)
        try {
          const saved = await roadmapApi.saveProjectNote(
            activeProject.id,
            note.id,
            {
              title: note.title,
              content: note.content,
            }
          )
          const mapped = mapApiNote(saved)
          setNotes((prev) =>
            prev.map((n) => (n.id === note.id ? mapped : n))
          )
        } catch (err) {
          pushToast(
            'error',
            getErrorMessage(err, 'Échec de la sauvegarde de la note')
          )
        } finally {
          setIsSavingNote(false)
        }
      }
    },
    [activeProject, mapApiNote, pushToast]
  )

  const deleteNote = useCallback(
    async (noteId: string) => {
      if (!activeProject) return
      const existingTimer = noteSaveTimersRef.current[noteId]
      if (existingTimer) clearTimeout(existingTimer)

      const snapshot = notes
      setNotes((prev) => prev.filter((n) => n.id !== noteId))
      try {
        await roadmapApi.deleteProjectNote(activeProject.id, noteId)
        pushToast('success', 'Note supprimée')
      } catch (err) {
        setNotes(snapshot)
        pushToast('error', getErrorMessage(err, 'Échec de la suppression de la note'))
      }
    },
    [activeProject, notes, pushToast]
  )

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
