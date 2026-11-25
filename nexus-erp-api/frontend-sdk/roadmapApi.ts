/**
 * Client TypeScript prêt à copier dans React (ex: src/services/roadmapApi.ts)
 * Communique avec l'API REST NestJS `nexus-erp-api`.
 */

const DEFAULT_API_BASE_URL =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_NEXUS_API_URL) ||
  'http://localhost:3001';

let apiBaseUrl = DEFAULT_API_BASE_URL.replace(/\/+$/, '');

export function configureRoadmapApiBaseUrl(baseUrl: string): void {
  apiBaseUrl = baseUrl.replace(/\/+$/, '');
}

export class RoadmapApiError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'RoadmapApiError';
    this.status = status;
    this.details = details;
  }
}

// ==========================================
// Types & DTOs alignés avec nexus-erp-api
// ==========================================

export interface ApiProjectMember {
  uid: string;
  displayName: string;
  isOwner?: boolean;
}

export interface ApiProject {
  id: number;
  title: string;
  description: string;
  color: string;
  members: ApiProjectMember[];
  progress: number;
  folderPath: string;
}

export interface CreateProjectPayload {
  title: string;
  description?: string;
  color?: string;
  members?: string[];
}

export interface UpdateProjectPayload {
  title?: string;
  description?: string;
  color?: string;
  members?: string[];
}

export interface ApiTag {
  id: number;
  title: string;
  color: string;
}

export interface ApiAssignedUser {
  uid: string;
  displayName: string;
}

export interface ApiTask {
  id: number;
  projectId: number;
  stackId: number;
  title: string;
  description: string;
  duedate: string | null;
  order: number;
  tags: ApiTag[];
  assignedUsers: ApiAssignedUser[];
  createdAt: number;
  lastModified: number;
}

export interface ApiTaskColumn {
  id: number;
  title: string;
  order: number;
  cards: ApiTask[];
}

export interface ApiProjectBoard {
  projectId: number;
  title: string;
  color: string;
  tags: ApiTag[];
  labels?: ApiTag[];
  stacks: ApiTaskColumn[];
}

export interface CreateTaskPayload {
  stackId: number;
  title: string;
  description?: string;
  duedate?: string;
  order?: number;
  assignedUsers?: string[];
  tagIds?: number[];
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  duedate?: string | null;
  assignedUsers?: string[];
  stackId?: number;
  order?: number;
}

export interface MoveTaskPayload {
  targetStackId: number;
  newOrder: number;
}

export interface CreateTagPayload {
  title: string;
  color: string;
}

export interface ApiProjectFile {
  name: string;
  path: string;
  size: number;
  mimeType: string;
  lastModified: string;
  extension: string;
}

export interface ApiProjectNote {
  id: string;
  projectId: number;
  title: string;
  content: string;
  preview: string;
  lastModified: string;
  filename: string;
}

export interface CreateNotePayload {
  title: string;
  content?: string;
}

export interface UpdateNotePayload {
  title?: string;
  content?: string;
}

// ==========================================
// Helper HTTP générique
// ==========================================

async function requestJson<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const isFormData = init.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(init.headers as Record<string, string> | undefined),
  };

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let errorBody: unknown = null;
    try {
      errorBody = await response.json();
    } catch {
      errorBody = await response.text().catch(() => null);
    }

    const message =
      typeof errorBody === 'object' &&
      errorBody !== null &&
      'message' in errorBody
        ? Array.isArray((errorBody as { message: unknown }).message)
          ? (errorBody as { message: string[] }).message.join(', ')
          : String((errorBody as { message: unknown }).message)
        : `Erreur API (${response.status})`;

    throw new RoadmapApiError(message, response.status, errorBody);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

// ==========================================
// 1. Projects
// ==========================================

export function fetchProjects(): Promise<ApiProject[]> {
  return requestJson<ApiProject[]>('/api/projects');
}

export function createProject(
  payload: CreateProjectPayload,
): Promise<ApiProject> {
  return requestJson<ApiProject>('/api/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateProject(
  projectId: number | string,
  payload: UpdateProjectPayload,
): Promise<ApiProject> {
  return requestJson<ApiProject>(`/api/projects/${projectId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteProject(
  projectId: number | string,
  archive = false,
): Promise<{ deleted: boolean; archived: boolean; id: number }> {
  const query = archive ? '?archive=true' : '';
  return requestJson(`/api/projects/${projectId}${query}`, {
    method: 'DELETE',
  });
}

// ==========================================
// 2. Tasks, Kanban & Tags
// ==========================================

export function fetchProjectBoard(
  projectId: number | string,
): Promise<ApiProjectBoard> {
  return requestJson<ApiProjectBoard>(`/api/projects/${projectId}/board`);
}

export function createTask(
  projectId: number | string,
  payload: CreateTaskPayload,
): Promise<ApiTask> {
  return requestJson<ApiTask>(`/api/projects/${projectId}/tasks`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateTask(
  projectId: number | string,
  taskId: number | string,
  payload: UpdateTaskPayload,
): Promise<ApiTask> {
  return requestJson<ApiTask>(`/api/projects/${projectId}/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function moveTask(
  projectId: number | string,
  taskId: number | string,
  payload: MoveTaskPayload,
): Promise<{ moved: boolean; task: ApiTask }> {
  return requestJson<{ moved: boolean; task: ApiTask }>(
    `/api/projects/${projectId}/tasks/${taskId}/move`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export function deleteTask(
  projectId: number | string,
  taskId: number | string,
): Promise<{ deleted: boolean; taskId: number }> {
  return requestJson(`/api/projects/${projectId}/tasks/${taskId}`, {
    method: 'DELETE',
  });
}

export function createTag(
  projectId: number | string,
  payload: CreateTagPayload,
): Promise<ApiTag> {
  return requestJson<ApiTag>(`/api/projects/${projectId}/tags`, {
    method: 'POST',
    body: JSON.stringify({
      title: payload.title,
      color: payload.color.replace(/^#/, ''),
    }),
  });
}

export function assignTagToTask(
  projectId: number | string,
  taskId: number | string,
  tagId: number | string,
): Promise<{ assigned: boolean; taskId: number; tagId: number }> {
  return requestJson(
    `/api/projects/${projectId}/tasks/${taskId}/tags/${tagId}`,
    {
      method: 'POST',
    },
  );
}

export function removeTagFromTask(
  projectId: number | string,
  taskId: number | string,
  tagId: number | string,
): Promise<{ removed: boolean; taskId: number; tagId: number }> {
  return requestJson(
    `/api/projects/${projectId}/tasks/${taskId}/tags/${tagId}`,
    {
      method: 'DELETE',
    },
  );
}

// ==========================================
// 3. Files (WebDAV)
// ==========================================

export function fetchProjectFiles(
  projectId: number | string,
): Promise<ApiProjectFile[]> {
  return requestJson<ApiProjectFile[]>(`/api/projects/${projectId}/files`);
}

export function uploadProjectFiles(
  projectId: number | string,
  files: FileList | File[],
): Promise<ApiProjectFile[]> {
  const formData = new FormData();
  Array.from(files).forEach((file) => {
    formData.append('files', file);
  });

  return requestJson<ApiProjectFile[]>(
    `/api/projects/${projectId}/files/upload`,
    {
      method: 'POST',
      body: formData,
    },
  );
}

export function getProjectFileDownloadUrl(
  projectId: number | string,
  filename: string,
): string {
  return `${apiBaseUrl}/api/projects/${projectId}/files/${encodeURIComponent(filename)}/download`;
}

export async function downloadProjectFile(
  projectId: number | string,
  filename: string,
): Promise<Blob> {
  const response = await fetch(
    getProjectFileDownloadUrl(projectId, filename),
  );
  if (!response.ok) {
    throw new RoadmapApiError(
      `Échec du téléchargement de ${filename}`,
      response.status,
    );
  }
  return response.blob();
}

export function deleteProjectFile(
  projectId: number | string,
  filename: string,
): Promise<{ deleted: boolean; filename: string }> {
  return requestJson(
    `/api/projects/${projectId}/files/${encodeURIComponent(filename)}`,
    {
      method: 'DELETE',
    },
  );
}

// ==========================================
// 4. Notes (Markdown WebDAV)
// ==========================================

export function fetchProjectNotes(
  projectId: number | string,
): Promise<ApiProjectNote[]> {
  return requestJson<ApiProjectNote[]>(`/api/projects/${projectId}/notes`);
}

export function createProjectNote(
  projectId: number | string,
  payload: CreateNotePayload,
): Promise<ApiProjectNote> {
  return requestJson<ApiProjectNote>(`/api/projects/${projectId}/notes`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function saveProjectNote(
  projectId: number | string,
  noteId: string,
  payload: UpdateNotePayload,
): Promise<ApiProjectNote> {
  return requestJson<ApiProjectNote>(
    `/api/projects/${projectId}/notes/${encodeURIComponent(noteId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  );
}

export function deleteProjectNote(
  projectId: number | string,
  noteId: string,
): Promise<{ deleted: boolean; noteId: string }> {
  return requestJson(
    `/api/projects/${projectId}/notes/${encodeURIComponent(noteId)}`,
    {
      method: 'DELETE',
    },
  );
}
