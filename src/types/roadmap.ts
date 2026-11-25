export type TimelineColumnId =
  | 'unplanned'
  | 'this_week'
  | 'next_week'
  | 'this_month'
  | 'done'

export type PastelColor =
  | 'mint'
  | 'lavender'
  | 'peach'
  | 'amber'
  | 'sky'
  | (string & {})

export interface Tag {
  id: string
  name: string
  color: PastelColor
}

export interface TeamMember {
  id: string
  name: string
  role: string
  avatar: string
}

export interface Task {
  id: string
  projectId: string
  stackId?: number
  title: string
  description?: string
  columnId: TimelineColumnId
  tagIds: string[]
  dueDate?: string
  dueDateIso?: string | null
  assigneeIds: string[]
  createdAt: string
  order: number
}

export interface ProjectFile {
  id: string
  projectId: string
  name: string
  path?: string
  size: number // in bytes
  mimeType?: string
  extension: string
  type: 'pdf' | 'image' | 'spreadsheet' | 'document' | 'archive' | 'other'
  uploadedAt: string
  uploadedBy: TeamMember
}

export interface ProjectNote {
  id: string
  projectId: string
  title: string
  content: string
  preview?: string
  filename?: string
  updatedAt: string
  tags?: string[]
}

export interface Project {
  id: string
  name: string
  description: string
  color?: string
  startDate: string
  dueDate: string
  teamMemberIds: string[]
  progress?: number
  folderPath?: string
}

export interface RoadmapColumnMeta {
  id: TimelineColumnId
  stackId: number
  title: string
  order: number
}

export interface RoadmapToast {
  id: string
  type: 'success' | 'error' | 'info'
  message: string
}
