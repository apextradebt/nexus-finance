import type { ProjectCategory, SubTask, TaskDependency } from '../types/roadmap'
import type { CompanyMember } from '../types/user'
import { apiFetch } from './session'
import { getApiBaseUrl } from './apiConfig'

export { getApiBaseUrl }
export const API_BASE_URL = getApiBaseUrl()

const FRENCH_MONTHS: Record<string, number> = {
  jan: 0,
  janv: 0,
  feb: 1,
  fev: 1,
  févr: 1,
  mar: 2,
  mars: 2,
  apr: 3,
  avr: 3,
  may: 4,
  mai: 4,
  jun: 5,
  juin: 5,
  jul: 6,
  juil: 6,
  aug: 7,
  aou: 7,
  août: 7,
  sep: 8,
  sept: 8,
  oct: 9,
  nov: 10,
  dec: 11,
  déc: 11,
}

export function toIsoDateString(input?: string | null): string | undefined {
  if (!input || !input.trim()) return undefined
  const trimmed = input.trim()

  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const parsed = new Date(trimmed)
    return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString()
  }

  const frMatch = trimmed
    .toLowerCase()
    .replace(/\./g, '')
    .match(/^(\d{1,2})\s+([a-zàâäéèêëîïôöùûüç]+)(?:\s+(\d{4}))?$/)
  if (frMatch) {
    const day = Number(frMatch[1])
    const monthKey = frMatch[2].slice(0, 4)
    const monthIndex = FRENCH_MONTHS[frMatch[2]] ?? FRENCH_MONTHS[monthKey]
    if (monthIndex !== undefined && day >= 1 && day <= 31) {
      const year = frMatch[3] ? Number(frMatch[3]) : new Date().getFullYear()
      const d = new Date(Date.UTC(year, monthIndex, day, 12, 0, 0))
      return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
    }
  }

  const fallback = new Date(trimmed)
  return Number.isNaN(fallback.getTime()) ? undefined : fallback.toISOString()
}

export class RoadmapApiError extends Error {
  readonly status: number
  readonly details: unknown

  constructor(message: string, status: number, details?: unknown) {
    super(message)
    this.name = 'RoadmapApiError'
    this.status = status
    this.details = details
  }
}

// ==========================================
// Types API alignés avec nexus-erp-api
// ==========================================

export interface ApiProjectMember {
  uid: string
  displayName: string
  isOwner?: boolean
}

export interface ApiProject {
  id: number
  title: string
  description: string
  color: string
  members: ApiProjectMember[]
  progress: number
  folderPath: string
  companyId?: string
  category?: ProjectCategory
  externalUrl?: string
  budget?: number
}

export interface CreateProjectPayload {
  title: string
  description?: string
  color?: string
  members?: string[]
  companyId?: string
  category?: ProjectCategory
  externalUrl?: string
  budget?: number
}

export interface UpdateProjectPayload {
  title?: string
  description?: string
  color?: string
  members?: string[]
  companyId?: string
  category?: ProjectCategory
  externalUrl?: string
  budget?: number
}

export interface ApiTag {
  id: number
  title: string
  color: string
}

export interface ApiAssignedUser {
  uid: string
  displayName: string
}

export interface ApiTask {
  id: number
  projectId: number
  stackId: number
  title: string
  description: string
  duedate: string | null
  order: number
  tags: ApiTag[]
  assignedUsers: ApiAssignedUser[]
  createdAt: number
  lastModified: number
  startDate?: string
  endDate?: string
  estimatedHours?: number
  dependencies?: TaskDependency[]
  subtasks?: SubTask[]
}

export interface ApiTaskColumn {
  id: number
  title: string
  order: number
  cards: ApiTask[]
}

export interface ApiProjectBoard {
  projectId: number
  title: string
  color: string
  tags: ApiTag[]
  labels?: ApiTag[]
  stacks: ApiTaskColumn[]
}

export interface CreateTaskPayload {
  stackId: number
  title: string
  description?: string
  duedate?: string
  order?: number
  assignedUsers?: string[]
  tagIds?: number[]
  startDate?: string
  endDate?: string
  estimatedHours?: number
  dependencies?: TaskDependency[]
  subtasks?: SubTask[]
}

export interface UpdateTaskPayload {
  title?: string
  description?: string
  duedate?: string | null
  assignedUsers?: string[]
  stackId?: number
  order?: number
  startDate?: string | null
  endDate?: string | null
  estimatedHours?: number | null
  dependencies?: TaskDependency[]
  subtasks?: SubTask[]
}

export interface MoveTaskPayload {
  targetStackId: number
  newOrder: number
}

export interface CreateTagPayload {
  title: string
  color: string
}

export interface ApiProjectFile {
  name: string
  path: string
  size: number
  mimeType: string
  lastModified: string
  extension: string
}

export interface ApiProjectNote {
  id: string
  projectId: number
  title: string
  content: string
  preview: string
  lastModified: string
  filename: string
}

export interface CreateNotePayload {
  title: string
  content?: string
}

export interface UpdateNotePayload {
  title?: string
  content?: string
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = init.body instanceof FormData
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(init.headers as Record<string, string> | undefined),
  }

  const baseUrl = getApiBaseUrl()
  let response: Response
  try {
    response = await apiFetch(`${baseUrl}${path}`, {
      ...init,
      headers,
    })
  } catch (err) {
    throw new RoadmapApiError(
      `Serveur API inaccessible (${baseUrl}). Vérifiez que l'API ERP/Nextcloud est démarrée.`,
      0,
      err
    )
  }

  if (!response.ok) {
    let errorBody: unknown = null
    try {
      errorBody = await response.json()
    } catch {
      errorBody = await response.text().catch(() => null)
    }

    const message =
      typeof errorBody === 'object' &&
      errorBody !== null &&
      'message' in errorBody
        ? Array.isArray((errorBody as { message: unknown }).message)
          ? (errorBody as { message: string[] }).message.join(', ')
          : String((errorBody as { message: unknown }).message)
        : `Erreur API (${response.status})`

    throw new RoadmapApiError(message, response.status, errorBody)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export const roadmapApi = {
  // 1. Projets
  fetchProjects(): Promise<ApiProject[]> {
    return requestJson<ApiProject[]>('/projects')
  },

  fetchCompanyMembers(companyId: string): Promise<CompanyMember[]> {
    return requestJson<CompanyMember[]>(
      `/companies/${encodeURIComponent(companyId)}/members`,
    )
  },

  createProject(payload: CreateProjectPayload): Promise<ApiProject> {
    return requestJson<ApiProject>('/projects', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        color: payload.color ? payload.color.replace(/^#/, '') : undefined,
      }),
    })
  },

  updateProject(
    projectId: number | string,
    payload: UpdateProjectPayload
  ): Promise<ApiProject> {
    return requestJson<ApiProject>(`/projects/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...payload,
        color: payload.color ? payload.color.replace(/^#/, '') : undefined,
      }),
    })
  },

  deleteProject(
    projectId: number | string,
    archive = false
  ): Promise<{ deleted: boolean; archived: boolean; id: number }> {
    const query = archive ? '?archive=true' : ''
    return requestJson(`/projects/${projectId}${query}`, {
      method: 'DELETE',
    })
  },

  // 2. Board, Kanban & Tâches
  fetchProjectBoard(projectId: number | string): Promise<ApiProjectBoard> {
    return requestJson<ApiProjectBoard>(`/projects/${projectId}/board`)
  },

  createTask(
    projectId: number | string,
    payload: CreateTaskPayload
  ): Promise<ApiTask> {
    return requestJson<ApiTask>(`/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  updateTask(
    projectId: number | string,
    taskId: number | string,
    payload: UpdateTaskPayload
  ): Promise<ApiTask> {
    return requestJson<ApiTask>(`/projects/${projectId}/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  moveTask(
    projectId: number | string,
    taskId: number | string,
    payload: MoveTaskPayload
  ): Promise<{ moved: boolean; task: ApiTask }> {
    return requestJson<{ moved: boolean; task: ApiTask }>(
      `/projects/${projectId}/tasks/${taskId}/move`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    )
  },

  deleteTask(
    projectId: number | string,
    taskId: number | string
  ): Promise<{ deleted: boolean; taskId: number }> {
    return requestJson(`/projects/${projectId}/tasks/${taskId}`, {
      method: 'DELETE',
    })
  },

  // 3. Tags
  createTag(
    projectId: number | string,
    payload: CreateTagPayload
  ): Promise<ApiTag> {
    return requestJson<ApiTag>(`/projects/${projectId}/tags`, {
      method: 'POST',
      body: JSON.stringify({
        title: payload.title,
        color: payload.color.replace(/^#/, ''),
      }),
    })
  },

  assignTagToTask(
    projectId: number | string,
    taskId: number | string,
    tagId: number | string
  ): Promise<{ assigned: boolean; taskId: number; tagId: number }> {
    return requestJson(
      `/projects/${projectId}/tasks/${taskId}/tags/${tagId}`,
      {
        method: 'POST',
      }
    )
  },

  removeTagFromTask(
    projectId: number | string,
    taskId: number | string,
    tagId: number | string
  ): Promise<{ removed: boolean; taskId: number; tagId: number }> {
    return requestJson(
      `/projects/${projectId}/tasks/${taskId}/tags/${tagId}`,
      {
        method: 'DELETE',
      }
    )
  },

  // 4. Fichiers WebDAV
  fetchProjectFiles(projectId: number | string): Promise<ApiProjectFile[]> {
    return requestJson<ApiProjectFile[]>(`/projects/${projectId}/files`)
  },

  uploadProjectFiles(
    projectId: number | string,
    files: FileList | File[],
    onProgress?: (percent: number) => void
  ): Promise<ApiProjectFile[]> {
    const formData = new FormData()
    Array.from(files).forEach((file) => {
      formData.append('files', file)
    })

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', `${getApiBaseUrl()}/projects/${projectId}/files/upload`)

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const pct = Math.min(99, Math.round((event.loaded / event.total) * 100))
          onProgress(pct)
        }
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100)
          try {
            resolve(JSON.parse(xhr.responseText) as ApiProjectFile[])
          } catch {
            resolve([])
          }
        } else {
          let message = `Erreur lors de l'import (${xhr.status})`
          try {
            const body = JSON.parse(xhr.responseText) as { message?: string | string[] }
            if (body?.message) {
              message = Array.isArray(body.message)
                ? body.message.join(', ')
                : body.message
            }
          } catch {
            // keep default message
          }
          reject(new RoadmapApiError(message, xhr.status))
        }
      }

      xhr.onerror = () => {
        reject(
          new RoadmapApiError(
            "Erreur réseau lors de l'envoi des fichiers vers le serveur.",
            0
          )
        )
      }

      xhr.send(formData)
    })
  },

  getProjectFileDownloadUrl(
    projectId: number | string,
    filename: string
  ): string {
    return `${getApiBaseUrl()}/projects/${projectId}/files/${encodeURIComponent(filename)}/download`
  },

  async downloadProjectFile(
    projectId: number | string,
    filename: string
  ): Promise<void> {
    const url = this.getProjectFileDownloadUrl(projectId, filename)
    const response = await apiFetch(url)
    if (!response.ok) {
      throw new RoadmapApiError(
        `Échec du téléchargement de ${filename}`,
        response.status
      )
    }

    const blob = await response.blob()
    const blobUrl = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = blobUrl
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(blobUrl)
  },

  deleteProjectFile(
    projectId: number | string,
    filename: string
  ): Promise<{ deleted: boolean; filename: string }> {
    return requestJson(
      `/projects/${projectId}/files/${encodeURIComponent(filename)}`,
      {
        method: 'DELETE',
      }
    )
  },

  // 5. Notes Markdown
  fetchProjectNotes(projectId: number | string): Promise<ApiProjectNote[]> {
    return requestJson<ApiProjectNote[]>(`/projects/${projectId}/notes`)
  },

  createProjectNote(
    projectId: number | string,
    payload: CreateNotePayload
  ): Promise<ApiProjectNote> {
    return requestJson<ApiProjectNote>(`/projects/${projectId}/notes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  saveProjectNote(
    projectId: number | string,
    noteId: string,
    payload: UpdateNotePayload
  ): Promise<ApiProjectNote> {
    return requestJson<ApiProjectNote>(
      `/projects/${projectId}/notes/${encodeURIComponent(noteId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    )
  },

  deleteProjectNote(
    projectId: number | string,
    noteId: string
  ): Promise<{ deleted: boolean; noteId: string }> {
    return requestJson(
      `/projects/${projectId}/notes/${encodeURIComponent(noteId)}`,
      {
        method: 'DELETE',
      }
    )
  },
}
