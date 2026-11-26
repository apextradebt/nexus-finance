import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { extname } from 'path';
import { Readable } from 'stream';
import { NextcloudHttpService } from '../nextcloud/nextcloud-http.service';
import {
  sanitizeFilename,
  slugifyProjectName,
} from '../nextcloud/nextcloud.utils';
import {
  INITIAL_ARBORESCENCE_EDGES,
  INITIAL_ARBORESCENCE_NODES,
  INITIAL_COMPANIES_SEED,
  NEXUS_ARBORESCENCE_EDGES,
  NEXUS_ARBORESCENCE_NODES,
  NEXUS_COMPANIES_SEED,
  StoredCompanyMetadata,
  StoredDocumentMeta,
} from './companies.defaults';
import {
  ArborescenceNodeDto,
  ArborescenceStateDto,
  CompanyDto,
  CompanyFileDto,
  CompanyRuleDto,
  CreateCompanyDto,
  CreateCompanyRuleDto,
  DocCategoryValue,
  SaveArborescenceDto,
  UpdateCompanyDto,
  UpdateCompanyFileMetaDto,
  UpdateCompanyRuleDto,
} from './dto/company.dto';

const COMPANY_METADATA_FILE = '.company.json';
const ARBORESCENCE_FILE = '.arborescence.json';
const INITIALIZED_MARKER_FILE = '.initialized.json';
const IGNORED_COMPANY_FILES = new Set([COMPANY_METADATA_FILE, '.notes']);

@Injectable()
export class CompaniesService {
  private readonly logger = new Logger(CompaniesService.name);
  private initializationPromise: Promise<void> | null = null;

  constructor(private readonly nextcloud: NextcloudHttpService) {}

  async findAllCompanies(): Promise<CompanyDto[]> {
    await this.ensureInitialized();
    const root = this.nextcloud.getCompaniesFolder();
    const entries = await this.nextcloud.propfind(root, '1');
    const directories = entries.filter(
      (entry) => entry.isDirectory && !entry.name.startsWith('.'),
    );

    const companies = await Promise.all(
      directories.map(async (dir) => {
        const folderPath = `${root}/${dir.name}`;
        const meta = await this.readOrCreateCompanyMetadata(
          folderPath,
          dir.name,
        );
        return this.toCompanyDto(meta, folderPath);
      }),
    );

    return companies.sort((a, b) => {
      if (a.type === 'Holding' && b.type !== 'Holding') return -1;
      if (b.type === 'Holding' && a.type !== 'Holding') return 1;
      return a.name.localeCompare(b.name, 'fr');
    });
  }

  async createCompany(dto: CreateCompanyDto): Promise<CompanyDto> {
    await this.ensureInitialized();
    const root = this.nextcloud.getCompaniesFolder();
    const baseSlug = slugifyProjectName(dto.name);
    const entries = await this.nextcloud.propfind(root, '1');
    const existingNames = new Set(
      entries.filter((e) => e.isDirectory).map((e) => e.name.toLowerCase()),
    );

    let slug = baseSlug;
    let suffix = 2;
    while (existingNames.has(slug.toLowerCase())) {
      slug = `${baseSlug}-${suffix}`;
      suffix++;
    }

    const folderPath = `${root}/${slug}`;
    await this.nextcloud.ensureFolderExists(folderPath);

    const now = new Date().toISOString();
    const capital = dto.capital ?? 50000;
    const id = `ent-${slug}`;
    const manager = dto.manager?.trim() || 'Marc Delattre';
    const type = dto.type;

    const metadata: StoredCompanyMetadata = {
      id,
      name: dto.name.trim(),
      slug,
      type,
      manager,
      capital,
      taxRegime:
        dto.taxRegime?.trim() ||
        (type === 'Holding'
          ? 'IS - Régime Mère-Fille'
          : type === 'Compte perso'
            ? 'IR'
            : 'IS Standard'),
      revolutIban:
        dto.revolutIban?.trim() ||
        `FR76 1005 7000 ${String(Date.now()).slice(-12)}`,
      revolutBalance: dto.revolutBalance ?? Math.round(capital * 0.4),
      taxRate:
        dto.taxRate ?? (type === 'Holding' ? 1.25 : type === 'SCI' ? 15 : 25),
      parentEntityId: dto.parentEntityId,
      description:
        dto.description?.trim() ||
        `Structure ${type} administrée par ${manager}.`,
      rules: [],
      transactions: [],
      documentMeta: {},
      createdAt: now,
      updatedAt: now,
    };

    await this.writeCompanyMetadata(folderPath, metadata);
    await this.appendCompanyNodeToArborescence(metadata).catch((err) =>
      this.logger.warn(
        `Impossible de synchroniser le nouveau bloc dans .arborescence.json: ${(err as Error).message}`,
      ),
    );

    return this.toCompanyDto(metadata, folderPath);
  }

  async updateCompany(
    companyId: string,
    dto: UpdateCompanyDto,
  ): Promise<CompanyDto> {
    await this.ensureInitialized();
    const { folderPath, metadata } = await this.findCompanyRecord(companyId);

    const updated: StoredCompanyMetadata = {
      ...metadata,
      name: dto.name !== undefined ? dto.name.trim() : metadata.name,
      type: dto.type ?? metadata.type,
      manager:
        dto.manager !== undefined ? dto.manager.trim() : metadata.manager,
      capital: dto.capital !== undefined ? dto.capital : metadata.capital,
      taxRegime:
        dto.taxRegime !== undefined ? dto.taxRegime.trim() : metadata.taxRegime,
      revolutIban:
        dto.revolutIban !== undefined
          ? dto.revolutIban.trim()
          : metadata.revolutIban,
      revolutBalance:
        dto.revolutBalance !== undefined
          ? dto.revolutBalance
          : metadata.revolutBalance,
      taxRate: dto.taxRate !== undefined ? dto.taxRate : metadata.taxRate,
      parentEntityId:
        dto.parentEntityId !== undefined
          ? dto.parentEntityId
          : metadata.parentEntityId,
      description:
        dto.description !== undefined
          ? dto.description.trim()
          : metadata.description,
      updatedAt: new Date().toISOString(),
    };

    await this.writeCompanyMetadata(folderPath, updated);
    return this.toCompanyDto(updated, folderPath);
  }

  async deleteCompany(
    companyId: string,
  ): Promise<{ deleted: boolean; id: string }> {
    await this.ensureInitialized();
    const { folderPath, metadata } = await this.findCompanyRecord(companyId);
    await this.nextcloud.deleteResource(folderPath);
    return { deleted: true, id: metadata.id };
  }

  // ==========================================
  // Rules per Company
  // ==========================================

  async addRule(
    companyId: string,
    dto: CreateCompanyRuleDto,
  ): Promise<CompanyRuleDto> {
    await this.ensureInitialized();
    const { folderPath, metadata } = await this.findCompanyRecord(companyId);

    const newRule: CompanyRuleDto = {
      id: `rule-${Date.now()}`,
      entityId: metadata.id,
      title: dto.title.trim(),
      category: dto.category,
      type: dto.type.trim(),
      value: dto.value.trim(),
      active: dto.active ?? true,
      description: dto.description?.trim() ?? '',
    };

    metadata.rules = [newRule, ...(metadata.rules ?? [])];
    metadata.updatedAt = new Date().toISOString();
    await this.writeCompanyMetadata(folderPath, metadata);

    return newRule;
  }

  async updateRule(
    companyId: string,
    ruleId: string,
    dto: UpdateCompanyRuleDto,
  ): Promise<CompanyRuleDto> {
    await this.ensureInitialized();
    const { folderPath, metadata } = await this.findCompanyRecord(companyId);
    const rules = metadata.rules ?? [];
    const idx = rules.findIndex((r) => r.id === ruleId);
    if (idx === -1) {
      throw new NotFoundException(
        `Règle "${ruleId}" introuvable dans l'entreprise "${companyId}"`,
      );
    }

    const updatedRule: CompanyRuleDto = {
      ...rules[idx],
      title: dto.title !== undefined ? dto.title.trim() : rules[idx].title,
      category: dto.category ?? rules[idx].category,
      type: dto.type !== undefined ? dto.type.trim() : rules[idx].type,
      value: dto.value !== undefined ? dto.value.trim() : rules[idx].value,
      active: dto.active !== undefined ? dto.active : rules[idx].active,
      description:
        dto.description !== undefined
          ? dto.description.trim()
          : rules[idx].description,
    };

    rules[idx] = updatedRule;
    metadata.rules = rules;
    metadata.updatedAt = new Date().toISOString();
    await this.writeCompanyMetadata(folderPath, metadata);

    return updatedRule;
  }

  async deleteRule(
    companyId: string,
    ruleId: string,
  ): Promise<{ deleted: boolean; ruleId: string }> {
    await this.ensureInitialized();
    const { folderPath, metadata } = await this.findCompanyRecord(companyId);
    metadata.rules = (metadata.rules ?? []).filter((r) => r.id !== ruleId);
    metadata.updatedAt = new Date().toISOString();
    await this.writeCompanyMetadata(folderPath, metadata);

    return { deleted: true, ruleId };
  }

  // ==========================================
  // Company Files (WebDAV)
  // ==========================================

  async listFiles(companyId: string): Promise<CompanyFileDto[]> {
    await this.ensureInitialized();
    const { folderPath, metadata } = await this.findCompanyRecord(companyId);
    await this.nextcloud.ensureFolderExists(folderPath);

    const entries = await this.nextcloud.propfind(folderPath, '1');
    const files = entries.filter(
      (entry) =>
        !entry.isDirectory &&
        !entry.name.startsWith('.') &&
        !IGNORED_COMPANY_FILES.has(entry.name),
    );

    return files
      .map((entry) => {
        const storedMeta = metadata.documentMeta?.[entry.name];
        const inferred = this.inferDocumentMeta(
          entry.name,
          entry.lastModified,
          metadata,
        );
        const docMeta: StoredDocumentMeta = storedMeta
          ? { ...inferred, ...storedMeta }
          : inferred;

        return {
          id: entry.name,
          entityId: metadata.id,
          name: entry.name,
          path: entry.path,
          size: entry.size,
          mimeType: entry.mimeType,
          extension: entry.extension,
          lastModified: entry.lastModified,
          category: docMeta.category,
          amountTTC: docMeta.amountTTC,
          date: docMeta.date,
          revolutMatched: docMeta.revolutMatched,
          matchedTransactionId: docMeta.matchedTransactionId,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.lastModified).getTime() -
          new Date(a.lastModified).getTime(),
      );
  }

  async uploadFiles(
    companyId: string,
    files: Express.Multer.File[],
  ): Promise<CompanyFileDto[]> {
    if (!files || files.length === 0) {
      throw new BadRequestException('Aucun fichier fourni dans la requête');
    }

    await this.ensureInitialized();
    const { folderPath, metadata } = await this.findCompanyRecord(companyId);
    await this.nextcloud.ensureFolderExists(folderPath);

    const uploaded: CompanyFileDto[] = [];
    const docMetaMap: Record<string, StoredDocumentMeta> = {
      ...(metadata.documentMeta ?? {}),
    };

    for (const file of files) {
      let safeName: string;
      try {
        safeName = sanitizeFilename(file.originalname);
      } catch {
        throw new BadRequestException(
          `Nom de fichier invalide: ${file.originalname}`,
        );
      }

      if (IGNORED_COMPANY_FILES.has(safeName) || safeName.startsWith('.')) {
        throw new BadRequestException(
          `Nom de fichier réservé: ${file.originalname}`,
        );
      }

      const targetPath = `${folderPath}/${safeName}`;
      await this.nextcloud.putFile(
        targetPath,
        file.buffer,
        file.mimetype || 'application/octet-stream',
      );

      const nowIso = new Date().toISOString();
      const inferred = this.inferDocumentMeta(safeName, nowIso, metadata);
      const mergedMeta: StoredDocumentMeta = docMetaMap[safeName]
        ? { ...inferred, ...docMetaMap[safeName] }
        : inferred;
      docMetaMap[safeName] = mergedMeta;

      uploaded.push({
        id: safeName,
        entityId: metadata.id,
        name: safeName,
        path: targetPath,
        size: file.size,
        mimeType: file.mimetype || 'application/octet-stream',
        extension: extname(safeName).replace(/^\./, '').toLowerCase(),
        lastModified: nowIso,
        category: mergedMeta.category,
        amountTTC: mergedMeta.amountTTC,
        date: mergedMeta.date,
        revolutMatched: mergedMeta.revolutMatched,
        matchedTransactionId: mergedMeta.matchedTransactionId,
      });
    }

    metadata.documentMeta = docMetaMap;
    metadata.updatedAt = new Date().toISOString();
    await this.writeCompanyMetadata(folderPath, metadata);

    return uploaded;
  }

  async updateFileMetadata(
    companyId: string,
    filename: string,
    dto: UpdateCompanyFileMetaDto,
  ): Promise<CompanyFileDto> {
    await this.ensureInitialized();
    const safeName = this.validatePublicFilename(filename);
    const { folderPath, metadata } = await this.findCompanyRecord(companyId);

    const currentFiles = await this.listFiles(companyId);
    const targetFile = currentFiles.find((f) => f.name === safeName);
    if (!targetFile) {
      throw new NotFoundException(`Fichier "${safeName}" introuvable`);
    }

    const updatedMeta: StoredDocumentMeta = {
      category: dto.category ?? targetFile.category,
      amountTTC: dto.amountTTC ?? targetFile.amountTTC,
      date: dto.date ?? targetFile.date,
      revolutMatched: dto.revolutMatched ?? targetFile.revolutMatched,
      matchedTransactionId:
        dto.matchedTransactionId !== undefined
          ? dto.matchedTransactionId
          : targetFile.matchedTransactionId,
    };

    metadata.documentMeta = {
      ...(metadata.documentMeta ?? {}),
      [safeName]: updatedMeta,
    };
    metadata.updatedAt = new Date().toISOString();
    await this.writeCompanyMetadata(folderPath, metadata);

    return {
      ...targetFile,
      ...updatedMeta,
    };
  }

  async downloadFile(
    companyId: string,
    filename: string,
  ): Promise<{
    stream: Readable;
    contentType: string;
    contentLength?: string;
    filename: string;
  }> {
    await this.ensureInitialized();
    const safeName = this.validatePublicFilename(filename);
    const { folderPath } = await this.findCompanyRecord(companyId);
    const fileStream = await this.nextcloud.getFileStream(
      `${folderPath}/${safeName}`,
    );

    return {
      ...fileStream,
      filename: safeName,
    };
  }

  async deleteFile(
    companyId: string,
    filename: string,
  ): Promise<{ deleted: boolean; filename: string }> {
    await this.ensureInitialized();
    const safeName = this.validatePublicFilename(filename);
    const { folderPath, metadata } = await this.findCompanyRecord(companyId);

    await this.nextcloud.deleteResource(`${folderPath}/${safeName}`);

    if (metadata.documentMeta && safeName in metadata.documentMeta) {
      delete metadata.documentMeta[safeName];
      metadata.updatedAt = new Date().toISOString();
      await this.writeCompanyMetadata(folderPath, metadata);
    }

    return { deleted: true, filename: safeName };
  }

  // ==========================================
  // Group Arborescence State (WebDAV JSON)
  // ==========================================

  async getArborescence(): Promise<ArborescenceStateDto> {
    await this.ensureInitialized();
    return this.readArborescenceState();
  }

  async saveArborescence(
    dto: SaveArborescenceDto,
  ): Promise<ArborescenceStateDto> {
    await this.ensureInitialized();
    const root = this.nextcloud.getCompaniesFolder();
    await this.nextcloud.ensureFolderExists(root);

    const state: ArborescenceStateDto = {
      nodes: dto.nodes,
      edges: dto.edges,
      simulationAmount: dto.simulationAmount ?? 100000,
      ...(dto.flowModel ? { flowModel: dto.flowModel } : {}),
      updatedAt: new Date().toISOString(),
    };

    await this.nextcloud.putFile(
      `${root}/${ARBORESCENCE_FILE}`,
      JSON.stringify(state, null, 2),
      'application/json; charset=utf-8',
    );

    return state;
  }

  // ==========================================
  // Private Helpers & Initialization
  // ==========================================

  private async ensureInitialized(): Promise<void> {
    if (!this.initializationPromise) {
      this.initializationPromise = this.runInitialSeedIfNeeded().catch(
        (err) => {
          this.initializationPromise = null;
          throw err;
        },
      );
    }
    return this.initializationPromise;
  }

  private async runInitialSeedIfNeeded(): Promise<void> {
    const root = this.nextcloud.getCompaniesFolder();
    await this.nextcloud.ensureFolderExists(root);

    const markerPath = `${root}/${INITIALIZED_MARKER_FILE}`;
    const existingMarker = await this.nextcloud.getFileText(markerPath);
    if (existingMarker !== null) {
      return;
    }

    const entries = await this.nextcloud.propfind(root, '1');
    const existingDirs = entries.filter(
      (e) => e.isDirectory && !e.name.startsWith('.'),
    );

    const now = new Date().toISOString();
    // COMPANIES_SEED : « demo » (défaut, données d'exemple), « nexus » (Nexus Intelligence réelle) ou « vide »
    const seedMode = (process.env.COMPANIES_SEED ?? 'demo').toLowerCase();
    const companiesSeed =
      seedMode === 'nexus'
        ? NEXUS_COMPANIES_SEED
        : seedMode === 'vide'
          ? []
          : INITIAL_COMPANIES_SEED;

    if (existingDirs.length === 0) {
      for (const seed of companiesSeed) {
        const folderPath = `${root}/${seed.slug}`;
        await this.nextcloud.ensureFolderExists(folderPath);
        await this.writeCompanyMetadata(folderPath, {
          ...seed,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    const arboPath = `${root}/${ARBORESCENCE_FILE}`;
    const existingArbo = await this.nextcloud.getFileText(arboPath);
    if (existingArbo === null) {
      const initialArbo: ArborescenceStateDto = {
        nodes:
          seedMode === 'nexus'
            ? NEXUS_ARBORESCENCE_NODES
            : seedMode === 'vide'
              ? []
              : INITIAL_ARBORESCENCE_NODES,
        edges:
          seedMode === 'nexus'
            ? NEXUS_ARBORESCENCE_EDGES
            : seedMode === 'vide'
              ? []
              : INITIAL_ARBORESCENCE_EDGES,
        simulationAmount: 100000,
        updatedAt: now,
      };
      await this.nextcloud.putFile(
        arboPath,
        JSON.stringify(initialArbo, null, 2),
        'application/json; charset=utf-8',
      );
    }

    await this.nextcloud.putFile(
      markerPath,
      JSON.stringify({ initializedAt: now }, null, 2),
      'application/json; charset=utf-8',
    );
  }

  private async readArborescenceState(): Promise<ArborescenceStateDto> {
    const root = this.nextcloud.getCompaniesFolder();
    const arboPath = `${root}/${ARBORESCENCE_FILE}`;
    const raw = await this.nextcloud.getFileText(arboPath);

    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<ArborescenceStateDto>;
        if (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
          return {
            nodes: parsed.nodes,
            edges: parsed.edges,
            simulationAmount: parsed.simulationAmount ?? 100000,
            ...(parsed.flowModel ? { flowModel: parsed.flowModel } : {}),
            updatedAt: parsed.updatedAt ?? new Date().toISOString(),
          };
        }
      } catch {
        this.logger.warn(
          'Fichier .arborescence.json corrompu, restauration de la configuration par défaut',
        );
      }
    }

    return {
      nodes: INITIAL_ARBORESCENCE_NODES,
      edges: INITIAL_ARBORESCENCE_EDGES,
      simulationAmount: 100000,
      updatedAt: new Date().toISOString(),
    };
  }

  private async appendCompanyNodeToArborescence(
    company: StoredCompanyMetadata,
  ): Promise<void> {
    const current = await this.readArborescenceState();
    const alreadyExists = current.nodes.some(
      (n) => n.id === company.id || n.entityId === company.id,
    );
    if (alreadyExists) return;

    const companyNodesCount = current.nodes.filter(
      (n) => n.category === 'company' || n.category === 'asset',
    ).length;

    const newNode: ArborescenceNodeDto = {
      id: company.id,
      entityId: company.id,
      position: {
        x: 80 + (companyNodesCount % 3) * 290,
        y: 300 + Math.floor(companyNodesCount / 3) * 190,
      },
      label: company.name,
      category:
        company.type === 'Holding'
          ? 'holding'
          : company.type === 'SCI'
            ? 'asset'
            : company.type === 'Compte perso'
              ? 'person'
              : 'company',
      badge: company.type === 'Holding' ? 'Mère' : company.type,
      amount: company.revolutBalance,
      subtitle: `${company.taxRegime} : ${company.taxRate}%`,
      tag: company.type,
    };

    await this.saveArborescence({
      nodes: [...current.nodes, newNode],
      edges: current.edges,
      simulationAmount: current.simulationAmount,
      flowModel: current.flowModel,
    });
  }

  private async findCompanyRecord(companyId: string): Promise<{
    folderPath: string;
    metadata: StoredCompanyMetadata;
  }> {
    const root = this.nextcloud.getCompaniesFolder();
    const entries = await this.nextcloud.propfind(root, '1');
    const directories = entries.filter(
      (entry) => entry.isDirectory && !entry.name.startsWith('.'),
    );

    for (const dir of directories) {
      const folderPath = `${root}/${dir.name}`;
      const meta = await this.readOrCreateCompanyMetadata(folderPath, dir.name);
      if (meta.id === companyId || meta.slug === companyId || dir.name === companyId) {
        return { folderPath, metadata: meta };
      }
    }

    throw new NotFoundException(`Entreprise "${companyId}" introuvable sur Nextcloud`);
  }

  private async readOrCreateCompanyMetadata(
    folderPath: string,
    folderName: string,
  ): Promise<StoredCompanyMetadata> {
    const metaPath = `${folderPath}/${COMPANY_METADATA_FILE}`;
    const raw = await this.nextcloud.getFileText(metaPath);

    if (raw) {
      try {
        const parsed = JSON.parse(raw) as StoredCompanyMetadata;
        if (parsed && parsed.id && parsed.name) {
          return {
            ...parsed,
            rules: parsed.rules ?? [],
            transactions: parsed.transactions ?? [],
            documentMeta: parsed.documentMeta ?? {},
          };
        }
      } catch {
        this.logger.warn(`Métadonnées invalides dans ${metaPath}, régénération.`);
      }
    }

    const slug = slugifyProjectName(folderName);
    const now = new Date().toISOString();
    const generated: StoredCompanyMetadata = {
      id: `ent-${slug}`,
      name: folderName,
      slug,
      type: 'SAS',
      manager: 'Marc Delattre',
      capital: 50000,
      taxRegime: 'IS Standard',
      revolutIban: 'FR76 1005 7000 0000 0000 0000 000',
      revolutBalance: 0,
      taxRate: 25,
      description: `Dossier d'entreprise synchronisé depuis Nextcloud (${folderName}).`,
      rules: [],
      transactions: [],
      documentMeta: {},
      createdAt: now,
      updatedAt: now,
    };

    await this.writeCompanyMetadata(folderPath, generated);
    return generated;
  }

  private async writeCompanyMetadata(
    folderPath: string,
    metadata: StoredCompanyMetadata,
  ): Promise<void> {
    await this.nextcloud.putFile(
      `${folderPath}/${COMPANY_METADATA_FILE}`,
      JSON.stringify(metadata, null, 2),
      'application/json; charset=utf-8',
    );
  }

  private validatePublicFilename(filename: string): string {
    let safeName: string;
    try {
      safeName = sanitizeFilename(filename);
    } catch {
      throw new BadRequestException(`Nom de fichier invalide: ${filename}`);
    }

    if (IGNORED_COMPANY_FILES.has(safeName) || safeName.startsWith('.')) {
      throw new NotFoundException(`Fichier "${safeName}" introuvable`);
    }
    return safeName;
  }

  private inferDocumentMeta(
    filename: string,
    isoDate: string,
    company: StoredCompanyMetadata,
  ): StoredDocumentMeta {
    const lower = filename.toLowerCase();
    const category: DocCategoryValue = lower.includes('devis')
      ? 'Devis'
      : lower.includes('client') || lower.includes('fac-') || lower.startsWith('fac')
        ? 'Facture client'
        : 'Facture fournisseur';

    const matchedTx = (company.transactions ?? []).find(
      (tx) =>
        tx.matchedDocumentName &&
        tx.matchedDocumentName.toLowerCase() === lower,
    );

    const parsedDate = new Date(isoDate);
    const formattedDate = Number.isNaN(parsedDate.getTime())
      ? isoDate
      : new Intl.DateTimeFormat('fr-FR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }).format(parsedDate);

    return {
      category,
      amountTTC: matchedTx ? Math.abs(matchedTx.amount) : 0,
      date: formattedDate,
      revolutMatched: Boolean(matchedTx),
      matchedTransactionId: matchedTx?.id,
    };
  }

  private toCompanyDto(
    meta: StoredCompanyMetadata,
    folderPath: string,
  ): CompanyDto {
    return {
      id: meta.id,
      name: meta.name,
      type: meta.type,
      manager: meta.manager,
      capital: meta.capital,
      taxRegime: meta.taxRegime,
      revolutIban: meta.revolutIban,
      revolutBalance: meta.revolutBalance,
      taxRate: meta.taxRate,
      parentEntityId: meta.parentEntityId,
      description: meta.description,
      folderPath,
      rules: meta.rules ?? [],
      transactions: meta.transactions ?? [],
    };
  }
}
