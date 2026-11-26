import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { CompaniesService } from './companies.service';
import {
  ArborescenceStateDto,
  CompanyDto,
  CompanyFileDto,
  CompanyRuleDto,
  CreateCompanyDto,
  CreateCompanyRuleDto,
  SaveArborescenceDto,
  UpdateCompanyDto,
  UpdateCompanyFileMetaDto,
  UpdateCompanyRuleDto,
} from './dto/company.dto';

@ApiTags('Companies & Arborescence (WebDAV)')
@Controller('api/companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  // --- Group Arborescence (declared before :companyId routes) ---

  @Get('arborescence')
  @ApiOperation({
    summary:
      "Récupérer l'état sauvegardé de l'arborescence du groupe (blocs, positions, liaisons, simulation)",
  })
  @ApiResponse({ status: 200, type: ArborescenceStateDto })
  getArborescence(): Promise<ArborescenceStateDto> {
    return this.companiesService.getArborescence();
  }

  @Put('arborescence')
  @ApiOperation({
    summary:
      "Sauvegarder l'état complet de l'arborescence du groupe sur Nextcloud (.arborescence.json)",
  })
  @ApiResponse({ status: 200, type: ArborescenceStateDto })
  saveArborescence(
    @Body() dto: SaveArborescenceDto,
  ): Promise<ArborescenceStateDto> {
    return this.companiesService.saveArborescence(dto);
  }

  // --- Companies CRUD ---

  @Get()
  @ApiOperation({
    summary:
      'Lister toutes les sociétés du groupe et leurs règles depuis Nextcloud WebDAV',
  })
  @ApiResponse({ status: 200, type: [CompanyDto] })
  findAll(): Promise<CompanyDto[]> {
    return this.companiesService.findAllCompanies();
  }

  @Post()
  @ApiOperation({
    summary:
      'Créer une nouvelle société et son dossier dédié sur Nextcloud (/NEXUS-ERP/Companies/<slug>)',
  })
  @ApiResponse({ status: 201, type: CompanyDto })
  create(@Body() dto: CreateCompanyDto): Promise<CompanyDto> {
    return this.companiesService.createCompany(dto);
  }

  @Patch(':companyId')
  @ApiOperation({ summary: "Mettre à jour les informations d'une société" })
  @ApiParam({ name: 'companyId', type: String })
  @ApiResponse({ status: 200, type: CompanyDto })
  update(
    @Param('companyId') companyId: string,
    @Body() dto: UpdateCompanyDto,
  ): Promise<CompanyDto> {
    return this.companiesService.updateCompany(companyId, dto);
  }

  @Delete(':companyId')
  @ApiOperation({
    summary: 'Supprimer une société et son dossier Nextcloud WebDAV',
  })
  @ApiParam({ name: 'companyId', type: String })
  remove(@Param('companyId') companyId: string) {
    return this.companiesService.deleteCompany(companyId);
  }

  // --- Company Rules ---

  @Post(':companyId/rules')
  @ApiOperation({
    summary: "Ajouter une règle légale ou personnalisée à l'entreprise",
  })
  @ApiParam({ name: 'companyId', type: String })
  @ApiResponse({ status: 201, type: CompanyRuleDto })
  addRule(
    @Param('companyId') companyId: string,
    @Body() dto: CreateCompanyRuleDto,
  ): Promise<CompanyRuleDto> {
    return this.companiesService.addRule(companyId, dto);
  }

  @Patch(':companyId/rules/:ruleId')
  @ApiOperation({ summary: "Modifier ou activer/désactiver une règle d'entreprise" })
  @ApiParam({ name: 'companyId', type: String })
  @ApiParam({ name: 'ruleId', type: String })
  @ApiResponse({ status: 200, type: CompanyRuleDto })
  updateRule(
    @Param('companyId') companyId: string,
    @Param('ruleId') ruleId: string,
    @Body() dto: UpdateCompanyRuleDto,
  ): Promise<CompanyRuleDto> {
    return this.companiesService.updateRule(companyId, ruleId, dto);
  }

  @Delete(':companyId/rules/:ruleId')
  @ApiOperation({ summary: "Supprimer une règle d'entreprise" })
  @ApiParam({ name: 'companyId', type: String })
  @ApiParam({ name: 'ruleId', type: String })
  deleteRule(
    @Param('companyId') companyId: string,
    @Param('ruleId') ruleId: string,
  ) {
    return this.companiesService.deleteRule(companyId, ruleId);
  }

  // --- Company Files (WebDAV) ---

  @Get(':companyId/files')
  @ApiOperation({
    summary:
      "Lister les documents et factures de l'entreprise via WebDAV PROPFIND",
  })
  @ApiParam({ name: 'companyId', type: String })
  @ApiResponse({ status: 200, type: [CompanyFileDto] })
  listFiles(@Param('companyId') companyId: string): Promise<CompanyFileDto[]> {
    return this.companiesService.listFiles(companyId);
  }

  @Post(':companyId/files/upload')
  @UseInterceptors(AnyFilesInterceptor())
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  @ApiOperation({
    summary:
      "Téléverser un ou plusieurs justificatifs/factures dans le dossier Nextcloud de l'entreprise",
  })
  @ApiParam({ name: 'companyId', type: String })
  @ApiResponse({ status: 201, type: [CompanyFileDto] })
  uploadFiles(
    @Param('companyId') companyId: string,
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<CompanyFileDto[]> {
    return this.companiesService.uploadFiles(companyId, files);
  }

  @Patch(':companyId/files/:filename/meta')
  @ApiOperation({
    summary:
      "Mettre à jour les métadonnées comptables d'un document (catégorie, montant TTC, rapprochement)",
  })
  @ApiParam({ name: 'companyId', type: String })
  @ApiParam({ name: 'filename', type: String })
  @ApiResponse({ status: 200, type: CompanyFileDto })
  updateFileMeta(
    @Param('companyId') companyId: string,
    @Param('filename') filename: string,
    @Body() dto: UpdateCompanyFileMetaDto,
  ): Promise<CompanyFileDto> {
    return this.companiesService.updateFileMetadata(companyId, filename, dto);
  }

  @Get(':companyId/files/:filename/download')
  @ApiOperation({
    summary: "Télécharger un document d'entreprise depuis Nextcloud en flux stream",
  })
  @ApiParam({ name: 'companyId', type: String })
  @ApiParam({ name: 'filename', type: String })
  async downloadFile(
    @Param('companyId') companyId: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.companiesService.downloadFile(companyId, filename);
    const encodedFilename = encodeURIComponent(file.filename);

    res.setHeader('Content-Type', file.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${file.filename.replace(/"/g, '')}"; filename*=UTF-8''${encodedFilename}`,
    );
    if (file.contentLength) {
      res.setHeader('Content-Length', file.contentLength);
    }

    file.stream.on('error', () => {
      if (!res.headersSent) {
        res
          .status(502)
          .json({ message: 'Erreur lors du streaming depuis Nextcloud' });
      } else {
        res.end();
      }
    });
    file.stream.pipe(res);
  }

  @Delete(':companyId/files/:filename')
  @ApiOperation({
    summary: "Supprimer un document du dossier Nextcloud de l'entreprise",
  })
  @ApiParam({ name: 'companyId', type: String })
  @ApiParam({ name: 'filename', type: String })
  deleteFile(
    @Param('companyId') companyId: string,
    @Param('filename') filename: string,
  ) {
    return this.companiesService.deleteFile(companyId, filename);
  }
}
