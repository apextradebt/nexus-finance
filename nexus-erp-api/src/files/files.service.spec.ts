import { NextcloudHttpService } from '../nextcloud/nextcloud-http.service';
import { FilesService } from './files.service';

describe('FilesService', () => {
  let service: FilesService;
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
        .mockResolvedValue('/NEXUS-ERP/Projects/cloud-erp'),
      propfind: jest.fn(),
      putFile: jest.fn().mockResolvedValue(undefined),
      deleteResource: jest.fn().mockResolvedValue(undefined),
    };
    service = new FilesService(nextcloudMock as NextcloudHttpService);
  });

  it('ignores directories, .notes, and .project.json when listing files', async () => {
    (nextcloudMock.propfind as jest.Mock).mockResolvedValueOnce([
      {
        href: '/dav/cloud-erp/.notes/',
        name: '.notes',
        path: '/NEXUS-ERP/Projects/cloud-erp/.notes',
        size: 0,
        mimeType: 'inode/directory',
        lastModified: '2026-11-25T10:00:00.000Z',
        isDirectory: true,
        extension: '',
      },
      {
        href: '/dav/cloud-erp/.project.json',
        name: '.project.json',
        path: '/NEXUS-ERP/Projects/cloud-erp/.project.json',
        size: 42,
        mimeType: 'application/json',
        lastModified: '2026-11-25T10:00:00.000Z',
        isDirectory: false,
        extension: 'json',
      },
      {
        href: '/dav/cloud-erp/contrat.pdf',
        name: 'contrat.pdf',
        path: '/NEXUS-ERP/Projects/cloud-erp/contrat.pdf',
        size: 2048,
        mimeType: 'application/pdf',
        lastModified: '2026-11-25T10:05:00.000Z',
        isDirectory: false,
        extension: 'pdf',
      },
    ]);

    const files = await service.listFiles(1);
    expect(files).toHaveLength(1);
    expect(files[0].name).toBe('contrat.pdf');
    expect(files[0].extension).toBe('pdf');
  });
});
