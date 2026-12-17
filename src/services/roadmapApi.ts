import { getApiBaseUrl } from '../lib/api/apiConfig'
import { roadmapProjectApi } from './roadmap/roadmapProjectApi'
import { roadmapTaskApi } from './roadmap/roadmapTaskApi'

export { getApiBaseUrl }
export const API_BASE_URL = getApiBaseUrl()

export {
  toIsoDateString,
  RoadmapApiError,
  type ApiProjectMember,
  type ApiProject,
  type CreateProjectPayload,
  type UpdateProjectPayload,
  type ApiTag,
  type ApiAssignedUser,
  type ApiTask,
  type ApiTaskColumn,
  type ApiProjectBoard,
  type CreateTaskPayload,
  type UpdateTaskPayload,
  type MoveTaskPayload,
  type CreateTagPayload,
  type ApiProjectFile,
  type ApiProjectNote,
  type CreateNotePayload,
  type UpdateNotePayload,
} from './roadmap/roadmapApiTypes'

export const roadmapApi = {
  ...roadmapProjectApi,
  ...roadmapTaskApi,
}
