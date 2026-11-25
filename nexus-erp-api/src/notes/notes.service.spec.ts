import { NextcloudHttpService } from '../nextcloud/nextcloud-http.service';
import { NotesService } from './notes.service';

describe('NotesService', () => {
  let service: NotesService;
  let nextcloudMock: jest.Mocked<Partial<NextcloudHttpService>>;

  beforeEach(() => {
    nextcloudMock = {
      getProjectContext: jest.fn().mockResolvedValue({
        board: { id: 1, title: 'Cloud ERP' },
        slug: 'cloud-erp',
        folderPath: '/NEXUS-ERP/Projects/cloud-erp',
      }),
      ensureFolderExists: jest
        .fn()
        .mockResolvedValue('/NEXUS-ERP/Projects/cloud-erp/.notes'),
      propfind: jest.fn(),
      getFileText: jest.fn(),
      putFile: jest.fn().mockResolvedValue(undefined),
      deleteResource: jest.fn().mockResolvedValue(undefined),
    };
    service = new NotesService(nextcloudMock as NextcloudHttpService);
  });

  it('creates and parses markdown notes inside .notes subfolder', async () => {
    const created = await service.createNote(1, {
      title: 'Specs Kubernetes',
      content: '# Cluster\n\n- 3 nodes',
    });

    expect(created.title).toBe('Specs Kubernetes');
    expect(nextcloudMock.putFile).toHaveBeenCalledWith(
      expect.stringMatching(
        /^\/NEXUS-ERP\/Projects\/cloud-erp\/\.notes\/specs-kubernetes-\d+\.md$/,
      ),
      '---\ntitle: Specs Kubernetes\n---\n# Cluster\n\n- 3 nodes',
      'text/markdown; charset=utf-8',
    );
  });

  it('lists .md notes with title and preview', async () => {
    (nextcloudMock.propfind as jest.Mock).mockResolvedValueOnce([
      {
        href: '/dav/.notes/architecture-1.md',
        name: 'architecture-1.md',
        path: '/NEXUS-ERP/Projects/cloud-erp/.notes/architecture-1.md',
        size: 120,
        mimeType: 'text/markdown',
        lastModified: '2026-11-25T10:00:00.000Z',
        isDirectory: false,
        extension: 'md',
      },
    ]);
    (nextcloudMock.getFileText as jest.Mock).mockResolvedValueOnce(
      '---\ntitle: Architecture\n---\n# Section\n\nContenu détaillé.',
    );

    const notes = await service.listNotes(1);
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({
      id: 'architecture-1',
      title: 'Architecture',
      content: '# Section\n\nContenu détaillé.',
      preview: 'Section Contenu détaillé.',
    });
  });
});
