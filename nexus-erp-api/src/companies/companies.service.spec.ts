import { NextcloudHttpService } from '../nextcloud/nextcloud-http.service';
import { CompaniesService } from './companies.service';

describe('CompaniesService', () => {
  let service: CompaniesService;
  let nextcloudMock: jest.Mocked<Partial<NextcloudHttpService>>;
  let virtualFiles: Map<string, string | Buffer>;
  let virtualDirs: Set<string>;

  beforeEach(() => {
    virtualFiles = new Map();
    virtualDirs = new Set(['/NEXUS-ERP/Companies']);

    nextcloudMock = {
      getCompaniesFolder: jest.fn().mockReturnValue('/NEXUS-ERP/Companies'),
      ensureFolderExists: jest.fn().mockImplementation(async (path: string) => {
        virtualDirs.add(path);
        return path;
      }),
      getFileText: jest.fn().mockImplementation(async (path: string) => {
        const val = virtualFiles.get(path);
        if (val === undefined) return null;
        return typeof val === 'string' ? val : val.toString('utf-8');
      }),
      putFile: jest
        .fn()
        .mockImplementation(async (path: string, body: Buffer | string) => {
          virtualFiles.set(path, body);
        }),
      deleteResource: jest.fn().mockImplementation(async (path: string) => {
        virtualFiles.delete(path);
        virtualDirs.delete(path);
      }),
      propfind: jest.fn().mockImplementation(async (folderPath: string) => {
        const prefix = `${folderPath}/`;
        const entries: Array<{
          href: string;
          name: string;
          path: string;
          size: number;
          mimeType: string;
          lastModified: string;
          isDirectory: boolean;
          extension: string;
        }> = [];

        for (const dir of virtualDirs) {
          if (dir.startsWith(prefix)) {
            const rest = dir.slice(prefix.length);
            if (rest && !rest.includes('/')) {
              entries.push({
                href: dir,
                name: rest,
                path: dir,
                size: 0,
                mimeType: 'inode/directory',
                lastModified: '2026-11-25T21:00:00.000Z',
                isDirectory: true,
                extension: '',
              });
            }
          }
        }

        for (const [filePath, content] of virtualFiles.entries()) {
          if (filePath.startsWith(prefix)) {
            const rest = filePath.slice(prefix.length);
            if (rest && !rest.includes('/')) {
              const ext = rest.includes('.')
                ? rest.split('.').pop()!.toLowerCase()
                : '';
              entries.push({
                href: filePath,
                name: rest,
                path: filePath,
                size:
                  typeof content === 'string'
                    ? Buffer.byteLength(content)
                    : content.length,
                mimeType: 'application/pdf',
                lastModified: '2026-11-25T21:00:00.000Z',
                isDirectory: false,
                extension: ext,
              });
            }
          }
        }

        return entries;
      }),
    };

    service = new CompaniesService(nextcloudMock as NextcloudHttpService);
  });

  it('seeds initial companies and arborescence on first boot', async () => {
    const companies = await service.findAllCompanies();
    expect(companies.length).toBe(4);
    expect(companies[0].type).toBe('Holding');

    const arbo = await service.getArborescence();
    expect(arbo.nodes.length).toBeGreaterThanOrEqual(6);
    expect(arbo.edges.length).toBe(4);
  });

  it('creates a new company folder on Nextcloud and adds its block to arborescence', async () => {
    const created = await service.createCompany({
      name: 'SAS Logistique',
      type: 'SAS',
      manager: 'Claire Moreau',
      capital: 80000,
      taxRegime: 'IS Standard',
      revolutIban: 'FR76 1005 7000 9999',
    });

    expect(created.id).toBe('ent-sas-logistique');
    expect(created.folderPath).toBe('/NEXUS-ERP/Companies/sas-logistique');

    const arbo = await service.getArborescence();
    expect(arbo.nodes.some((n) => n.id === 'ent-sas-logistique')).toBe(true);
  });

  it('uploads and lists files inside a company folder while ignoring .company.json', async () => {
    await service.findAllCompanies();

    const uploaded = await service.uploadFiles('ent-sas-info', [
      {
        originalname: 'FAC-2026-118_ApexDynamics.pdf',
        buffer: Buffer.from('PDF_BINARY'),
        size: 1024,
        mimetype: 'application/pdf',
      } as Express.Multer.File,
    ]);

    expect(uploaded).toHaveLength(1);
    expect(uploaded[0].revolutMatched).toBe(true);
    expect(uploaded[0].amountTTC).toBe(38400);

    const listed = await service.listFiles('ent-sas-info');
    expect(listed).toHaveLength(1);
    expect(listed[0].name).toBe('FAC-2026-118_ApexDynamics.pdf');
  });

  it('saves custom blocks and edges in arborescence state', async () => {
    const saved = await service.saveArborescence({
      nodes: [
        {
          id: 'actor-custom-1',
          position: { x: 120, y: 240 },
          label: 'Immeuble Lyon',
          category: 'asset',
          badge: 'Immobilier',
          amount: 320000,
          subtitle: 'Locaux commerciaux',
        },
      ],
      edges: [],
      simulationAmount: 250000,
    });

    expect(saved.nodes).toHaveLength(1);
    expect(saved.simulationAmount).toBe(250000);

    const reloaded = await service.getArborescence();
    expect(reloaded.nodes[0].label).toBe('Immeuble Lyon');
    expect(reloaded.simulationAmount).toBe(250000);
  });
});
