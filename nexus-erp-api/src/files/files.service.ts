import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { extname } from 'path';
import { Readable } from 'stream';
import { NextcloudHttpService } from '../nextcloud/nextcloud-http.service';
import { sanitizeFilename } from '../nextcloud/nextcloud.utils';
import { ProjectFileDto } from './dto/file.dto';

const IGNORED_ENTRIES = new Set(['.notes', '.project.json']);

@Injectable()
export class FilesService {
  constructor(private readonly nextcloud: NextcloudHttpService) {}

  async listFiles(projectId: number): Promise<ProjectFileDto[]> {
    const { folderPath } = await this.nextcloud.getProjectContext(projectId);
    await this.nextcloud.ensureFolderExists(folderPath);

    const entries = await this.nextcloud.propfind(folderPath, '1');

    return entries
      .filter((entry) => {
        if (entry.isDirectory) return false;
        if (IGNORED_ENTRIES.has(entry.name)) return false;
        return true;
      })
      .map((entry) => ({
        name: entry.name,
        path: entry.path,
        size: entry.size,
        mimeType: entry.mimeType,
        lastModified: entry.lastModified,
        extension: entry.extension,
      }));
  }

  async uploadFiles(
    projectId: number,
    files: Express.Multer.File[],
  ): Promise<ProjectFileDto[]> {
    if (!files || files.length === 0) {
      throw new BadRequestException('Aucun fichier fourni dans la requête');
    }

    const { folderPath } = await this.nextcloud.getProjectContext(projectId);
    await this.nextcloud.ensureFolderExists(folderPath);

    const uploaded: ProjectFileDto[] = [];

    for (const file of files) {
      let safeName: string;
      try {
        safeName = sanitizeFilename(file.originalname);
      } catch {
        throw new BadRequestException(
          `Nom de fichier invalide: ${file.originalname}`,
        );
      }

      const targetPath = `${folderPath}/${safeName}`;
      await this.nextcloud.putFile(
        targetPath,
        file.buffer,
        file.mimetype || 'application/octet-stream',
      );

      uploaded.push({
        name: safeName,
        path: targetPath,
        size: file.size,
        mimeType: file.mimetype || 'application/octet-stream',
        lastModified: new Date().toISOString(),
        extension: extname(safeName).replace(/^\./, '').toLowerCase(),
      });
    }

    return uploaded;
  }

  async downloadFile(
    projectId: number,
    filename: string,
  ): Promise<{
    stream: Readable;
    contentType: string;
    contentLength?: string;
    filename: string;
  }> {
    let safeName: string;
    try {
      safeName = sanitizeFilename(filename);
    } catch {
      throw new BadRequestException(`Nom de fichier invalide: ${filename}`);
    }

    if (IGNORED_ENTRIES.has(safeName)) {
      throw new NotFoundException(`Fichier "${safeName}" introuvable`);
    }

    const { folderPath } = await this.nextcloud.getProjectContext(projectId);
    const targetPath = `${folderPath}/${safeName}`;

    const fileStream = await this.nextcloud.getFileStream(targetPath);
    return {
      ...fileStream,
      filename: safeName,
    };
  }

  async deleteFile(
    projectId: number,
    filename: string,
  ): Promise<{ deleted: boolean; filename: string }> {
    let safeName: string;
    try {
      safeName = sanitizeFilename(filename);
    } catch {
      throw new BadRequestException(`Nom de fichier invalide: ${filename}`);
    }

    if (IGNORED_ENTRIES.has(safeName)) {
      throw new NotFoundException(`Fichier "${safeName}" introuvable`);
    }

    const { folderPath } = await this.nextcloud.getProjectContext(projectId);
    await this.nextcloud.deleteResource(`${folderPath}/${safeName}`);
    return { deleted: true, filename: safeName };
  }
}
