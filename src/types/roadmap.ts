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

export const PROJECT_CATEGORIES = [
  'informatique',
  'immobilier',
  'horlogerie',
  'machines',
  'finance',
  'autre',
] as const
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number]

export const PROJECT_CATEGORY_META: Record<
  ProjectCategory,
  { label: string; linkLabel: string; linkPlaceholder: string; badgeClass: string }
> = {
  informatique: {
    label: 'Informatique',
    linkLabel: 'Lien dépôt Git / maquette / doc',
    linkPlaceholder: 'https://github.com/... ou lien Figma',
    badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
  },
  immobilier: {
    label: 'Immobilier',
    linkLabel: "Lien d'annonce (Leboncoin, SeLoger...)",
    linkPlaceholder: 'https://www.leboncoin.fr/ventes_immobilieres/...',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  horlogerie: {
    label: 'Montres / Horlogerie',
    linkLabel: 'Lien annonce / référence (Chrono24, Leboncoin...)',
    linkPlaceholder: 'https://www.chrono24.fr/... ou https://www.leboncoin.fr/...',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  machines: {
    label: 'Machines / Matériel',
    linkLabel: 'Lien annonce / fiche fournisseur',
    linkPlaceholder: 'https://www.leboncoin.fr/... ou lien fournisseur',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  },
  finance: {
    label: 'Finance / Juridique',
    linkLabel: 'Lien document / référence externe',
    linkPlaceholder: 'https://...',
    badgeClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-400',
  },
  autre: {
    label: 'Autre',
    linkLabel: 'Lien externe (optionnel)',
    linkPlaceholder: 'https://...',
    badgeClass: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
  },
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
  companyId?: string
  category?: ProjectCategory
  externalUrl?: string
  budget?: number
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
