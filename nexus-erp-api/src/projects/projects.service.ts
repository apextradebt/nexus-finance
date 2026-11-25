import { Injectable, Logger } from '@nestjs/common';
import { NextcloudHttpService } from '../nextcloud/nextcloud-http.service';
import { DeckBoard, DeckStack } from '../nextcloud/nextcloud.types';
import { slugifyProjectName } from '../nextcloud/nextcloud.utils';
import {
  CreateProjectDto,
  ProjectDto,
  ProjectMemberDto,
  UpdateProjectDto,
} from './dto/project.dto';

export const DEFAULT_TIMELINE_COLUMNS = [
  'À planifier',
  'Cette semaine',
  'Semaine prochaine',
  'Ce mois-ci',
  'Terminé',
] as const;

interface ProjectMetadata {
  description?: string;
}

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);
  private readonly metadataFilename = '.project.json';

  constructor(private readonly nextcloud: NextcloudHttpService) {}

  async findAll(): Promise<ProjectDto[]> {
    const boards = await this.nextcloud.deckGet<DeckBoard[]>('/boards');
    const activeBoards = boards.filter((b) => !b.archived && !b.deletedAt);

    return Promise.all(
      activeBoards.map(async (board) => {
        const [stacks, metadata] = await Promise.all([
          this.nextcloud
            .deckGet<DeckStack[]>(`/boards/${board.id}/stacks`)
            .catch((err) => {
              this.logger.warn(
                `Impossible de charger les colonnes du board ${board.id}: ${(err as Error).message}`,
              );
              return [] as DeckStack[];
            }),
          this.readProjectMetadata(board.title),
        ]);

        return this.toProjectDto(board, stacks, metadata.description ?? '');
      }),
    );
  }

  async create(dto: CreateProjectDto): Promise<ProjectDto> {
    const cleanColor = (dto.color ?? '6366F1').replace(/^#/, '').toUpperCase();

    // 1. Créer le tableau Deck
    const board = await this.nextcloud.deckPost<DeckBoard>('/boards', {
      title: dto.title.trim(),
      color: cleanColor,
    });

    // 2. Créer automatiquement les 5 colonnes timelines par défaut dans l'ordre exact
    const createdStacks: DeckStack[] = [];
    for (let order = 0; order < DEFAULT_TIMELINE_COLUMNS.length; order++) {
      const stack = await this.nextcloud.deckPost<DeckStack>(
        `/boards/${board.id}/stacks`,
        {
          title: DEFAULT_TIMELINE_COLUMNS[order],
          order,
        },
      );
      createdStacks.push(stack);
    }

    // 3. Créer le dossier dédié au projet sur Nextcloud Files via WebDAV MKCOL
    const slug = slugifyProjectName(board.title);
    const folderPath = `${this.nextcloud.getRootFolder()}/${slug}`;
    await this.nextcloud.ensureFolderExists(folderPath);

    // Sauvegarder la description dans .project.json si fournie
    const description = dto.description?.trim() ?? '';
    if (description) {
      await this.writeProjectMetadata(folderPath, { description });
    }

    // Assigner les membres initiaux s'il y en a
    if (dto.members?.length) {
      await this.syncBoardMembers(board, dto.members);
      const refreshedBoard = await this.nextcloud.deckGet<DeckBoard>(
        `/boards/${board.id}`,
      );
      return this.toProjectDto(refreshedBoard, createdStacks, description);
    }

    return this.toProjectDto(board, createdStacks, description);
  }

  async update(projectId: number, dto: UpdateProjectDto): Promise<ProjectDto> {
    const board = await this.nextcloud.deckGet<DeckBoard>(`/boards/${projectId}`);

    const nextTitle = dto.title?.trim() ?? board.title;
    const nextColor = dto.color
      ? dto.color.replace(/^#/, '').toUpperCase()
      : board.color;

    let updatedBoard = board;
    if (dto.title !== undefined || dto.color !== undefined) {
      updatedBoard = await this.nextcloud.deckPut<DeckBoard>(
        `/boards/${projectId}`,
        {
          title: nextTitle,
          color: nextColor,
          archived: board.archived,
        },
      );
    }

    const slug = slugifyProjectName(updatedBoard.title);
    const folderPath = `${this.nextcloud.getRootFolder()}/${slug}`;

    let description = '';
    if (dto.description !== undefined) {
      description = dto.description.trim();
      await this.nextcloud.ensureFolderExists(folderPath);
      await this.writeProjectMetadata(folderPath, { description });
    } else {
      const existingMeta = await this.readProjectMetadata(updatedBoard.title);
      description = existingMeta.description ?? '';
    }

    if (dto.members !== undefined) {
      await this.syncBoardMembers(updatedBoard, dto.members);
      updatedBoard = await this.nextcloud.deckGet<DeckBoard>(
        `/boards/${projectId}`,
      );
    }

    const stacks = await this.nextcloud.deckGet<DeckStack[]>(
      `/boards/${projectId}/stacks`,
    );
    return this.toProjectDto(updatedBoard, stacks, description);
  }

  async remove(
    projectId: number,
    archiveOnly = false,
  ): Promise<{ deleted: boolean; archived: boolean; id: number }> {
    if (archiveOnly) {
      const board = await this.nextcloud.deckGet<DeckBoard>(`/boards/${projectId}`);
      await this.nextcloud.deckPut<DeckBoard>(`/boards/${projectId}`, {
        title: board.title,
        color: board.color,
        archived: true,
      });
      return { deleted: false, archived: true, id: projectId };
    }

    await this.nextcloud.deckDelete(`/boards/${projectId}`);
    return { deleted: true, archived: false, id: projectId };
  }

  private async syncBoardMembers(
    board: DeckBoard,
    targetUserIds: string[],
  ): Promise<void> {
    const ownerUid = board.owner?.uid;
    const existingAcl = board.acl ?? [];
    const desired = new Set(
      targetUserIds.map((u) => u.trim()).filter((u) => u && u !== ownerUid),
    );

    // Retirer les ACL qui ne sont plus dans la liste
    for (const acl of existingAcl) {
      const participantUid = acl.participant?.uid;
      if (acl.owner || participantUid === ownerUid) continue;
      if (participantUid && !desired.has(participantUid)) {
        await this.nextcloud
          .deckDelete(`/boards/${board.id}/acl/${acl.id}`)
          .catch((err) =>
            this.logger.warn(
              `Échec suppression ACL ${acl.id} sur board ${board.id}: ${(err as Error).message}`,
            ),
          );
      }
    }

    // Ajouter les nouveaux membres via ACL (type: 0, permissionEdit: true, permissionShare: false, permissionManage: false)
    const currentUids = new Set(
      existingAcl.map((a) => a.participant?.uid).filter(Boolean),
    );
    for (const uid of desired) {
      if (!currentUids.has(uid)) {
        await this.nextcloud.ensureBoardAclMember(board.id, uid);
      }
    }
  }

  private async readProjectMetadata(
    boardTitle: string,
  ): Promise<ProjectMetadata> {
    const slug = slugifyProjectName(boardTitle);
    const metaPath = `${this.nextcloud.getRootFolder()}/${slug}/${this.metadataFilename}`;
    try {
      const content = await this.nextcloud.getFileText(metaPath);
      if (!content) return {};
      return JSON.parse(content) as ProjectMetadata;
    } catch {
      return {};
    }
  }

  private async writeProjectMetadata(
    folderPath: string,
    metadata: ProjectMetadata,
  ): Promise<void> {
    const metaPath = `${folderPath}/${this.metadataFilename}`;
    await this.nextcloud.putFile(
      metaPath,
      JSON.stringify(metadata, null, 2),
      'application/json; charset=utf-8',
    );
  }

  private calculateProgress(stacks: DeckStack[]): number {
    let totalCards = 0;
    let doneCards = 0;

    for (const stack of stacks) {
      const activeCards = (stack.cards ?? []).filter(
        (c) => !c.archived && !c.deletedAt,
      );
      totalCards += activeCards.length;

      const normalizedTitle = stack.title.trim().toLowerCase();
      if (normalizedTitle === 'terminé' || normalizedTitle === 'termine') {
        doneCards += activeCards.length;
      }
    }

    return totalCards > 0 ? Math.round((doneCards / totalCards) * 100) : 0;
  }

  private extractMembers(board: DeckBoard): ProjectMemberDto[] {
    const map = new Map<string, ProjectMemberDto>();

    if (board.owner?.uid) {
      map.set(board.owner.uid, {
        uid: board.owner.uid,
        displayName: board.owner.displayname || board.owner.uid,
        isOwner: true,
      });
    }

    for (const user of board.users ?? []) {
      if (!map.has(user.uid)) {
        map.set(user.uid, {
          uid: user.uid,
          displayName: user.displayname || user.uid,
          isOwner: false,
        });
      }
    }

    for (const acl of board.acl ?? []) {
      const p = acl.participant;
      if (p?.uid && !map.has(p.uid)) {
        map.set(p.uid, {
          uid: p.uid,
          displayName: p.displayname || p.uid,
          isOwner: Boolean(acl.owner),
        });
      }
    }

    return Array.from(map.values());
  }

  private toProjectDto(
    board: DeckBoard,
    stacks: DeckStack[],
    description: string,
  ): ProjectDto {
    const slug = slugifyProjectName(board.title);
    const folderPath = `${this.nextcloud.getRootFolder()}/${slug}`;

    return {
      id: board.id,
      title: board.title,
      description,
      color: board.color,
      members: this.extractMembers(board),
      progress: this.calculateProgress(stacks),
      folderPath,
    };
  }
}
