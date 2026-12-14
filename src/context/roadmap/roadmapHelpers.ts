import {
  RoadmapApiError,
  type ApiProject,
  type ApiProjectBoard,
  type ApiProjectFile,
  type ApiProjectNote,
} from '../../services/roadmapApi'
import type {
  PastelColor,
  Project,
  ProjectFile,
  ProjectNote,
  RoadmapColumnMeta,
  Tag,
  Task,
  TeamMember,
  TimelineColumnId,
} from '../../types/roadmap'

export const DEFAULT_COLUMNS: RoadmapColumnMeta[] = [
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

export function createInitialsAvatar(name: string, seed: string): string {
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

export function mapStackTitleToColumnId(title: string): TimelineColumnId {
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

export function resolveHexWithoutHash(color: PastelColor): string {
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

export function formatShortDate(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
  }).format(date)
}

export function resolveFileCategory(ext: string, mimeType: string): ProjectFile['type'] {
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

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof RoadmapApiError) return error.message
  if (error instanceof Error) return error.message
  return fallback
}

export function mapApiProject(p: ApiProject): Project {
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
}

export function mapApiFile(
  projectId: string,
  f: ApiProjectFile,
  teamMembers: TeamMember[]
): ProjectFile {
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
}

export function mapApiNote(n: ApiProjectNote): ProjectNote {
  return {
    id: n.id,
    projectId: String(n.projectId),
    title: n.title,
    content: n.content,
    preview: n.preview,
    filename: n.filename,
    updatedAt: formatShortDate(n.lastModified) || 'À l’instant',
  }
}

export function parseBoardResponse(board: ApiProjectBoard): {
  columns: RoadmapColumnMeta[]
  tags: Tag[]
  tasks: Task[]
  discoveredUsers: Array<{ uid: string; displayName: string }>
} {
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

  return {
    columns: mappedCols.length > 0 ? mappedCols : DEFAULT_COLUMNS,
    tags: mappedTags,
    tasks: mappedTasks,
    discoveredUsers,
  }
}
