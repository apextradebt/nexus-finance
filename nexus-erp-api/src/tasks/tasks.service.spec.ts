import { NextcloudHttpService } from '../nextcloud/nextcloud-http.service';
import { TasksService } from './tasks.service';

describe('TasksService', () => {
  let service: TasksService;
  let nextcloudMock: jest.Mocked<Partial<NextcloudHttpService>>;

  beforeEach(() => {
    nextcloudMock = {
      deckGet: jest.fn(),
      deckPost: jest.fn(),
      deckPut: jest.fn(),
      deckDelete: jest.fn(),
      ensureBoardAclMember: jest.fn().mockResolvedValue(undefined),
      getUser: jest.fn().mockReturnValue('nextcloud'),
    };
    service = new TasksService(nextcloudMock as NextcloudHttpService);
  });

  it('returns board.labels and tags in getBoard', async () => {
    (nextcloudMock.deckGet as jest.Mock)
      .mockResolvedValueOnce({
        id: 1,
        title: 'Cloud ERP',
        color: '6366F1',
        labels: [{ id: 3, title: 'Infra', color: 'A5B4FC', boardId: 1 }],
      })
      .mockResolvedValueOnce([
        { id: 10, title: 'À planifier', order: 0, cards: [] },
      ]);

    const board = await service.getBoard(1);
    expect(board.labels).toEqual([
      { id: 3, title: 'Infra', color: 'A5B4FC' },
    ]);
    expect(board.tags).toEqual(board.labels);
  });

  it('strips # when creating a Deck label', async () => {
    (nextcloudMock.deckPost as jest.Mock).mockResolvedValueOnce({
      id: 7,
      title: 'Urgent',
      color: 'EF4444',
      boardId: 1,
    });

    const tag = await service.createTag(1, {
      title: 'Urgent',
      color: '#ef4444',
    });

    expect(nextcloudMock.deckPost).toHaveBeenCalledWith('/boards/1/labels', {
      title: 'Urgent',
      color: 'EF4444',
    });
    expect(tag.color).toBe('EF4444');
  });

  it('merges existing card fields and ensures ACL before assignUser in updateTask', async () => {
    (nextcloudMock.deckGet as jest.Mock)
      .mockResolvedValueOnce([
        {
          id: 10,
          title: 'À planifier',
          order: 0,
          cards: [
            {
              id: 55,
              title: 'Titre initial',
              description: 'Desc initiale',
              stackId: 10,
              type: 'plain',
              owner: { uid: 'alice', displayname: 'Alice', primaryKey: 'alice' },
              order: 2,
              duedate: null,
              owner: { uid: 'nextcloud', displayname: 'Admin', primaryKey: 'nextcloud' },
              labels: [],
              assignedUsers: [],
              createdAt: 1000,
              lastModified: 1000,
            },
          ],
        },
      ])
      .mockResolvedValueOnce({
        id: 55,
        title: 'Titre initial',
        description: 'Nouvelle desc',
        stackId: 10,
        type: 'plain',
        owner: { uid: 'alice', displayname: 'Alice', primaryKey: 'alice' },
        order: 2,
        duedate: null,
        labels: [],
        assignedUsers: [
          {
            id: 1,
            cardId: 55,
            type: 0,
            participant: { uid: 'marc', displayname: 'Marc', primaryKey: 'marc' },
          },
        ],
        createdAt: 1000,
        lastModified: 1002,
      });

    (nextcloudMock.deckPut as jest.Mock).mockResolvedValue({});

    const updated = await service.updateTask(1, 55, {
      description: 'Nouvelle desc',
      duedate: null,
      assignedUsers: ['marc'],
    });

    expect(nextcloudMock.deckPut).toHaveBeenCalledWith(
      '/boards/1/stacks/10/cards/55',
      {
        title: 'Titre initial',
        description: 'Nouvelle desc',
        type: 'plain',
<<<<<<< HEAD
        owner: 'nextcloud',
=======
        owner: 'alice',
>>>>>>> fba03b52d9a4cedb33297afbdbc55abdd8e1c9c8
        order: 2,
        duedate: null,
      },
    );
    expect(nextcloudMock.ensureBoardAclMember).toHaveBeenCalledWith(1, 'marc');
    expect(nextcloudMock.deckPut).toHaveBeenCalledWith(
      '/boards/1/stacks/10/cards/55/assignUser',
      { userId: 'marc' },
    );
    expect(updated.assignedUsers[0].uid).toBe('marc');
  });

  it('moves a card across stacks using only /reorder endpoint', async () => {
    (nextcloudMock.deckGet as jest.Mock)
      .mockResolvedValueOnce([
        {
          id: 10,
          title: 'À planifier',
          order: 0,
          cards: [
            {
              id: 55,
              title: 'Tâche A',
              description: '',
              stackId: 10,
              type: 'plain',
              order: 0,
              duedate: null,
              labels: [],
              assignedUsers: [],
              createdAt: 1000,
              lastModified: 1000,
            },
          ],
        },
      ])
      .mockResolvedValueOnce({
        id: 55,
        title: 'Tâche A',
        description: '',
        stackId: 12,
        type: 'plain',
        order: 1,
        duedate: null,
        labels: [],
        assignedUsers: [],
        createdAt: 1000,
        lastModified: 1001,
      });

    (nextcloudMock.deckPut as jest.Mock).mockResolvedValue({});

    const res = await service.moveTask(1, 55, {
      targetStackId: 12,
      newOrder: 1,
    });

    expect(nextcloudMock.deckPut).toHaveBeenCalledTimes(1);
    expect(nextcloudMock.deckPut).toHaveBeenCalledWith(
      '/boards/1/stacks/10/cards/55/reorder',
      { order: 1, stackId: 12 },
    );
    expect(res.moved).toBe(true);
    expect(res.task.stackId).toBe(12);
    expect(res.task.order).toBe(1);
  });
});
