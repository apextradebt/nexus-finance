import {
  requestJson,
  type ApiProjectBoard,
  type ApiTag,
  type ApiTask,
  type CreateTagPayload,
  type CreateTaskPayload,
  type MoveTaskPayload,
  type UpdateTaskPayload,
} from './roadmapApiTypes'

export const roadmapTaskApi = {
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
}
