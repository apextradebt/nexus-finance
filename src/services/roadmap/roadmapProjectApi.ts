import type { CompanyMember } from '../../types/user'
import { apiFetch, apiUploadFormData } from '../session'
import { getApiBaseUrl } from '../../lib/api/apiConfig'
import { saveBlobToDisk } from '../fileDownload'
import {
  RoadmapApiError,
  requestJson,
  type ApiProject,
  type ApiProjectFile,
  type ApiProjectNote,
  type CreateNotePayload,
  type CreateProjectPayload,
  type UpdateNotePayload,
  type UpdateProjectPayload,
} from './roadmapApiTypes'

export const roadmapProjectApi = {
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

  // 4. Fichiers WebDAV
  fetchProjectFiles(projectId: number | string): Promise<ApiProjectFile[]> {
    return requestJson<ApiProjectFile[]>(`/projects/${projectId}/files`)
  },

  async uploadProjectFiles(
    projectId: number | string,
    files: FileList | File[],
    onProgress?: (percent: number) => void
  ): Promise<ApiProjectFile[]> {
    const formData = new FormData()
    Array.from(files).forEach((file) => {
      formData.append('files', file)
    })

    let result: { status: number; responseText: string }
    try {
      result = await apiUploadFormData(
        `${getApiBaseUrl()}/projects/${projectId}/files/upload`,
        formData,
        onProgress
      )
    } catch (err) {
      throw new RoadmapApiError(
        err instanceof Error
          ? err.message
          : "Erreur réseau lors de l'envoi des fichiers vers le serveur.",
        0
      )
    }

    if (result.status >= 200 && result.status < 300) {
      onProgress?.(100)
      try {
        return JSON.parse(result.responseText) as ApiProjectFile[]
      } catch {
        return []
      }
    }

    let message = `Erreur lors de l'import (${result.status})`
    try {
      const body = JSON.parse(result.responseText) as { message?: string | string[] }
      if (body?.message) {
        message = Array.isArray(body.message)
          ? body.message.join(', ')
          : body.message
      }
    } catch {
      // keep default message
    }
    throw new RoadmapApiError(message, result.status)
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
  ): Promise<string | null> {
    const url = roadmapProjectApi.getProjectFileDownloadUrl(projectId, filename)
    const response = await apiFetch(url)
    if (!response.ok) {
      throw new RoadmapApiError(
        `Échec du téléchargement de ${filename}`,
        response.status
      )
    }

    const blob = await response.blob()
    return saveBlobToDisk(blob, filename)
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
