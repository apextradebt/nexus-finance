import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { NextcloudHttpService } from '../nextcloud/nextcloud-http.service';
import {
  DeckBoard,
  DeckCard,
  DeckLabel,
  DeckStack,
} from '../nextcloud/nextcloud.types';
import {
  CreateTagDto,
  CreateTaskDto,
  MoveTaskDto,
  ProjectBoardDto,
  TagDto,
  TaskDto,
  UpdateTaskDto,
} from './dto/task.dto';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(private readonly nextcloud: NextcloudHttpService) { }

  async getBoard(projectId: number): Promise<ProjectBoardDto> {
    const [board, stacks] = await Promise.all([
      this.nextcloud.deckGet<DeckBoard>(`/boards/${projectId}`),
      this.nextcloud.deckGet<DeckStack[]>(`/boards/${projectId}/stacks`),
    ]);

    const sortedStacks = [...stacks]
      .filter((s) => !s.deletedAt)
      .sort((a, b) => a.order - b.order)
      .map((stack) => ({
        id: stack.id,
        title: stack.title,
        order: stack.order,
        cards: [...(stack.cards ?? [])]
          .filter((c) => !c.archived && !c.deletedAt)
          .sort((a, b) => a.order - b.order)
          .map((card) => this.toTaskDto(projectId, card)),
      }));

    const availableLabels = (board.labels ?? []).map((l) => this.toTagDto(l));

    return {
      projectId: board.id,
      title: board.title,
      color: board.color,
      tags: availableLabels,
      labels: availableLabels,
      stacks: sortedStacks,
    };
  }

  async createTask(projectId: number, dto: CreateTaskDto): Promise<TaskDto> {
    const createdCard = await this.nextcloud.deckPost<DeckCard>(
      `/boards/${projectId}/stacks/${dto.stackId}/cards`,
      {
        title: dto.title.trim(),
        type: 'plain',
        order: dto.order ?? 0,
        description: dto.description ?? '',
        duedate: dto.duedate ?? null,
      },
    );

    const assignedUsers = (dto.assignedUsers ?? [])
      .map((u) => u.trim())
      .filter(Boolean);
    if (assignedUsers.length > 0) {
      for (const userId of assignedUsers) {
        await this.nextcloud.ensureBoardAclMember(projectId, userId);
        await this.nextcloud
          .deckPut(
            `/boards/${projectId}/stacks/${dto.stackId}/cards/${createdCard.id}/assignUser`,
            { userId },
          )
          .catch((err) =>
            this.logger.warn(
              `Échec assignUser "${userId}" sur carte ${createdCard.id}: ${(err as Error).message}`,
            ),
          );
      }
    }

    const labelIds = Array.from(
      new Set([...(dto.tagIds ?? []), ...(dto.labelIds ?? [])]),
    );
    if (labelIds.length > 0) {
      for (const labelId of labelIds) {
        await this.nextcloud
          .deckPut(
            `/boards/${projectId}/stacks/${dto.stackId}/cards/${createdCard.id}/assignLabel`,
            { labelId },
          )
          .catch((err) =>
            this.logger.warn(
              `Échec assignLabel ${labelId} sur carte ${createdCard.id}: ${(err as Error).message}`,
            ),
          );
      }
    }

    if (assignedUsers.length > 0 || labelIds.length > 0) {
      const refreshed = await this.nextcloud.deckGet<DeckCard>(
        `/boards/${projectId}/stacks/${dto.stackId}/cards/${createdCard.id}`,
      );
      return this.toTaskDto(projectId, refreshed);
    }

    return this.toTaskDto(projectId, createdCard);
  }

  async updateTask(
    projectId: number,
    taskId: number,
    dto: UpdateTaskDto,
  ): Promise<TaskDto> {
    // Récupère toujours l'état actuel depuis GET /boards/{boardId}/stacks
    const existingCard = await this.findCardInBoard(projectId, taskId);
    const currentStackId = existingCard.stackId;
    // Réparation de la fusion du 26/11 : les deux versions nommaient la carte et la colonne cible différemment
    const currentCard = existingCard;
    const targetStackId = dto.stackId ?? currentStackId;
    const effectiveStackId = targetStackId;

    const mergedTitle =
      dto.title !== undefined && dto.title.trim()
        ? dto.title.trim()
        : currentCard.title;
    const mergedDescription =
      dto.description !== undefined
        ? dto.description
        : (currentCard.description ?? '');
    const mergedDuedate =
      dto.duedate !== undefined ? dto.duedate : (currentCard.duedate ?? null);
    const mergedOrder =
      dto.order !== undefined ? dto.order : (currentCard.order ?? 0);
    const mergedOwner =
      typeof currentCard.owner === 'string' && currentCard.owner.trim()
        ? currentCard.owner.trim()
        : typeof currentCard.owner === 'object' && currentCard.owner?.uid
          ? currentCard.owner.uid
          : this.nextcloud.getUser();

    let updatedCard = await this.nextcloud.deckPut<DeckCard>(
      `/boards/${projectId}/stacks/${currentStackId}/cards/${taskId}`,
      {
        title: mergedTitle,
        description: mergedDescription,
        type: currentCard.type || 'plain',
        owner: mergedOwner,
        order: mergedOrder,
        duedate: mergedDuedate,
      },
    );

    if (targetStackId !== currentStackId) {
      await this.nextcloud.deckPut(
        `/boards/${projectId}/stacks/${currentStackId}/cards/${taskId}/reorder`,
        {
          order: mergedOrder,
          stackId: targetStackId,
        },
      );
      updatedCard = await this.nextcloud
        .deckGet<DeckCard>(
          `/boards/${projectId}/stacks/${targetStackId}/cards/${taskId}`,
        )
        .catch(() => ({ ...updatedCard, stackId: targetStackId }));
    }

    if (dto.assignedUsers !== undefined) {
      await this.syncCardAssignees(
        projectId,
        effectiveStackId,
        taskId,
        existingCard,
        dto.assignedUsers,
      );
    }

    if (dto.assignedUsers !== undefined || effectiveStackId !== currentStackId) {
      const refreshed = await this.nextcloud.deckGet<DeckCard>(
        `/boards/${projectId}/stacks/${effectiveStackId}/cards/${taskId}`,
      );
      return this.toTaskDto(projectId, refreshed);
    }

    return this.toTaskDto(projectId, updatedCard);
  }

  async moveTask(
    projectId: number,
    taskId: number,
    dto: MoveTaskDto,
  ): Promise<{ moved: boolean; task: TaskDto }> {
    // 1. Récupérer la colonne actuelle (currentStackId) via GET /boards/{boardId}/stacks
    const currentCard = await this.findCardInBoard(projectId, taskId);
    const currentStackId = currentCard.stackId;

    // 2. Appeler l'endpoint officiel /reorder de Nextcloud Deck
    await this.nextcloud.deckPut(
      `/boards/${projectId}/stacks/${currentStackId}/cards/${taskId}/reorder`,
      {
        order: dto.newOrder,
        stackId: dto.targetStackId,
      },
    );

    const movedCard = await this.nextcloud
      .deckGet<DeckCard>(
        `/boards/${projectId}/stacks/${dto.targetStackId}/cards/${taskId}`,
      )
      .catch(() => this.findCardInBoard(projectId, taskId));

    return {
      moved: true,
      task: this.toTaskDto(projectId, movedCard),
    };
  }

  async deleteTask(
    projectId: number,
    taskId: number,
  ): Promise<{ deleted: boolean; taskId: number }> {
    const currentCard = await this.findCardInBoard(projectId, taskId);
    await this.nextcloud.deckDelete(
      `/boards/${projectId}/stacks/${currentCard.stackId}/cards/${taskId}`,
    );
    return { deleted: true, taskId };
  }

  async createTag(projectId: number, dto: CreateTagDto): Promise<TagDto> {
    const cleanHex = dto.color.replace(/^#/, '').toUpperCase();
    const label = await this.nextcloud.deckPost<DeckLabel>(
      `/boards/${projectId}/labels`,
      {
        title: dto.title.trim(),
        color: cleanHex,
      },
    );
    return this.toTagDto(label);
  }

  async assignTagToTask(
    projectId: number,
    taskId: number,
    tagId: number,
  ): Promise<{ assigned: boolean; taskId: number; tagId: number }> {
    const currentCard = await this.findCardInBoard(projectId, taskId);
    await this.nextcloud.deckPut(
      `/boards/${projectId}/stacks/${currentCard.stackId}/cards/${taskId}/assignLabel`,
      { labelId: tagId },
    );
    return { assigned: true, taskId, tagId };
  }

  async removeTagFromTask(
    projectId: number,
    taskId: number,
    tagId: number,
  ): Promise<{ removed: boolean; taskId: number; tagId: number }> {
    const currentCard = await this.findCardInBoard(projectId, taskId);
    await this.nextcloud.deckPut(
      `/boards/${projectId}/stacks/${currentCard.stackId}/cards/${taskId}/removeLabel`,
      { labelId: tagId },
    );
    return { removed: true, taskId, tagId };
  }

  private async findCardInBoard(
    projectId: number,
    taskId: number,
  ): Promise<DeckCard> {
    const stacks = await this.nextcloud.deckGet<DeckStack[]>(
      `/boards/${projectId}/stacks`,
    );

    for (const stack of stacks) {
      const found = (stack.cards ?? []).find((c) => c.id === taskId);
      if (found) {
        return { ...found, stackId: found.stackId || stack.id };
      }
    }

    throw new NotFoundException(
      `Tâche #${taskId} introuvable dans le projet #${projectId}`,
    );
  }

  private async syncCardAssignees(
    projectId: number,
    stackId: number,
    taskId: number,
    currentCard: DeckCard,
    targetUserIds: string[],
  ): Promise<void> {
    const currentUids = new Set(
      (currentCard.assignedUsers ?? [])
        .map((a) => a.participant?.uid)
        .filter(Boolean),
    );
    const desiredUids = new Set(
      targetUserIds.map((u) => u.trim()).filter(Boolean),
    );

    for (const uid of currentUids) {
      if (!desiredUids.has(uid)) {
        await this.nextcloud
          .deckPut(
            `/boards/${projectId}/stacks/${stackId}/cards/${taskId}/unassignUser`,
            { userId: uid },
          )
          .catch((err) =>
            this.logger.warn(
              `Échec unassignUser "${uid}" sur carte ${taskId}: ${(err as Error).message}`,
            ),
          );
      }
    }

    for (const uid of desiredUids) {
      if (!currentUids.has(uid)) {
        // S'assurer que l'utilisateur appartient bien à l'ACL du tableau avant assignUser
        await this.nextcloud.ensureBoardAclMember(projectId, uid);
        await this.nextcloud
          .deckPut(
            `/boards/${projectId}/stacks/${stackId}/cards/${taskId}/assignUser`,
            { userId: uid },
          )
          .catch((err) =>
            this.logger.warn(
              `Échec assignUser "${uid}" sur carte ${taskId}: ${(err as Error).message}`,
            ),
          );
      }
    }
  }

  private toTagDto(label: DeckLabel): TagDto {
    return {
      id: label.id,
      title: label.title,
      color: label.color,
    };
  }

  private toTaskDto(projectId: number, card: DeckCard): TaskDto {
    return {
      id: card.id,
      projectId,
      stackId: card.stackId,
      title: card.title,
      description: card.description ?? '',
      duedate: card.duedate ?? null,
      order: card.order,
      tags: (card.labels ?? []).map((l) => this.toTagDto(l)),
      assignedUsers: (card.assignedUsers ?? []).map((au) => ({
        uid: au.participant?.uid,
        displayName: au.participant?.displayname || au.participant?.uid,
      })),
      createdAt: card.createdAt,
      lastModified: card.lastModified,
    };
  }
}
