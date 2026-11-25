import { NextcloudHttpService } from '../nextcloud/nextcloud-http.service';
import { DEFAULT_TIMELINE_COLUMNS, ProjectsService } from './projects.service';

describe('ProjectsService', () => {
  let service: ProjectsService;
  let nextcloudMock: jest.Mocked<Partial<NextcloudHttpService>>;

  beforeEach(() => {
    nextcloudMock = {
      getRootFolder: jest.fn().mockReturnValue('/NEXUS-ERP/Projects'),
      deckGet: jest.fn(),
      deckPost: jest.fn(),
      deckPut: jest.fn(),
      deckDelete: jest.fn(),
      ensureFolderExists: jest.fn().mockResolvedValue('/NEXUS-ERP/Projects/mon-projet'),
      ensureBoardAclMember: jest.fn().mockResolvedValue(undefined),
      getFileText: jest.fn().mockResolvedValue(null),
      putFile: jest.fn().mockResolvedValue(undefined),
    };
    service = new ProjectsService(nextcloudMock as NextcloudHttpService);
  });

  it('creates a board, 5 default timeline columns in exact order, and WebDAV folder', async () => {
    (nextcloudMock.deckPost as jest.Mock)
      .mockResolvedValueOnce({
        id: 42,
        title: 'Mon Projet',
        color: '6366F1',
        archived: false,
        owner: { uid: 'nextcloud', displayname: 'Nextcloud', primaryKey: 'nextcloud' },
        labels: [],
        acl: [],
        users: [],
      })
      .mockImplementation(async (_url, body: { title: string; order: number }) => ({
        id: 100 + body.order,
        title: body.title,
        order: body.order,
        boardId: 42,
        cards: [],
      }));

    const result = await service.create({
      title: 'Mon Projet',
      description: 'Desc test',
      color: '#6366F1',
    });

    expect(result.id).toBe(42);
    expect(result.folderPath).toBe('/NEXUS-ERP/Projects/mon-projet');
    expect(result.description).toBe('Desc test');
    expect(nextcloudMock.ensureFolderExists).toHaveBeenCalledWith(
      '/NEXUS-ERP/Projects/mon-projet',
    );

    const stackCalls = (nextcloudMock.deckPost as jest.Mock).mock.calls.slice(1);
    expect(stackCalls.map((c) => c[1].title)).toEqual([
      ...DEFAULT_TIMELINE_COLUMNS,
    ]);
  });

  it('computes progress % from cards in "Terminé" column', async () => {
    (nextcloudMock.deckGet as jest.Mock)
      .mockResolvedValueOnce([
        {
          id: 1,
          title: 'Cloud ERP',
          color: '6366F1',
          archived: false,
          owner: { uid: 'nextcloud', displayname: 'Admin', primaryKey: 'nextcloud' },
          labels: [],
          acl: [],
          users: [],
        },
      ])
      .mockResolvedValueOnce([
        { id: 10, title: 'À planifier', order: 0, cards: [{ id: 1 }, { id: 2 }] },
        { id: 11, title: 'Terminé', order: 4, cards: [{ id: 3 }, { id: 4 }] },
      ]);

    const projects = await service.findAll();
    expect(projects).toHaveLength(1);
    expect(projects[0].progress).toBe(50);
  });
});
