import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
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
import { ProjectFileDto } from './dto/file.dto';
import { FilesService } from './files.service';

@ApiTags('Files (WebDAV)')
@Controller('api/projects/:projectId/files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get()
  @ApiOperation({
    summary:
      'Lister les fichiers du projet via WebDAV PROPFIND (ignore .notes et dossier parent)',
  })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 200, type: [ProjectFileDto] })
  listFiles(
    @Param('projectId', ParseIntPipe) projectId: number,
  ): Promise<ProjectFileDto[]> {
    return this.filesService.listFiles(projectId);
  }

  @Post('upload')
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
      'Téléverser un ou plusieurs fichiers (drag-and-drop) vers Nextcloud via WebDAV PUT',
  })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 201, type: [ProjectFileDto] })
  uploadFiles(
    @Param('projectId', ParseIntPipe) projectId: number,
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<ProjectFileDto[]> {
    return this.filesService.uploadFiles(projectId, files);
  }

  @Get(':filename/download')
  @ApiOperation({
    summary: 'Télécharger un fichier depuis Nextcloud en flux stream',
  })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'filename', type: String })
  async downloadFile(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('filename') filename: string,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.filesService.downloadFile(projectId, filename);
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
        res.status(502).json({ message: 'Erreur lors du streaming depuis Nextcloud' });
      } else {
        res.end();
      }
    });
    file.stream.pipe(res);
  }

  @Delete(':filename')
  @ApiOperation({ summary: 'Supprimer un fichier via WebDAV DELETE' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'filename', type: String })
  deleteFile(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('filename') filename: string,
  ) {
    return this.filesService.deleteFile(projectId, filename);
  }
}
