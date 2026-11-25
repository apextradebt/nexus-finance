export interface DeckUser {
  primaryKey: string;
  uid: string;
  displayname: string;
  type?: number;
}

export interface DeckAcl {
  id: number;
  participant: DeckUser;
  type: number;
  boardId: number;
  permissionEdit: boolean;
  permissionShare: boolean;
  permissionManage: boolean;
  owner?: boolean;
}

export interface DeckLabel {
  id: number;
  title: string;
  color: string;
  boardId: number;
  cardId?: number | null;
}

export interface DeckAssignedUser {
  id: number;
  participant: DeckUser;
  cardId: number;
  type: number;
}

export interface DeckCard {
  id: number;
  title: string;
  description: string | null;
  stackId: number;
  type: string;
  lastModified: number;
  lastEditor?: string | null;
  createdAt: number;
  labels: DeckLabel[];
  assignedUsers: DeckAssignedUser[];
  attachments?: unknown[] | null;
  attachmentCount?: number | null;
  owner: DeckUser | string;
  order: number;
  archived: boolean;
  duedate: string | null;
  deletedAt?: number;
  commentsUnread?: number;
  overdue?: number;
}

export interface DeckStack {
  id: number;
  title: string;
  boardId: number;
  deletedAt: number;
  lastModified: number;
  cards?: DeckCard[];
  order: number;
}

export interface DeckBoard {
  id: number;
  title: string;
  owner: DeckUser;
  color: string;
  archived: boolean;
  labels: DeckLabel[];
  acl: DeckAcl[];
  permissions?: {
    PERMISSION_READ: boolean;
    PERMISSION_EDIT: boolean;
    PERMISSION_MANAGE: boolean;
    PERMISSION_SHARE: boolean;
  };
  users: DeckUser[];
  deletedAt?: number;
  stacks?: DeckStack[];
}

export interface WebDavEntry {
  href: string;
  name: string;
  path: string;
  size: number;
  mimeType: string;
  lastModified: string;
  isDirectory: boolean;
  extension: string;
}

export interface ProjectContextInfo {
  board: DeckBoard;
  slug: string;
  folderPath: string;
}
