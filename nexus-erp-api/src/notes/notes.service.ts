import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NextcloudHttpService } from '../nextcloud/nextcloud-http.service';
import {
  sanitizeFilename,
  slugifyProjectName,
} from '../nextcloud/nextcloud.utils';
import { CreateNoteDto, ProjectNoteDto, UpdateNoteDto } from './dto/note.dto';

const FRONTMATTER_REGEX = /^---\r?\ntitle:\s*(.+?)\r?\n---\r?\n?/;

@Injectable()
export class NotesService {
  constructor(private readonly nextcloud: NextcloudHttpService) {}

  async listNotes(projectId: number): Promise<ProjectNoteDto[]> {
    const notesFolder = await this.getNotesFolderPath(projectId);
    await this.nextcloud.ensureFolderExists(notesFolder);

    const entries = await this.nextcloud.propfind(notesFolder, '1');
    const mdFiles = entries.filter(
      (entry) => !entry.isDirectory && entry.name.toLowerCase().endsWith('.md'),
    );

    const notes = await Promise.all(
      mdFiles.map(async (entry) => {
        const rawText =
          (await this.nextcloud.getFileText(`${notesFolder}/${entry.name}`)) ??
          '';
        const noteId = entry.name.replace(/\.md$/i, '');
        const parsed = this.parseMarkdownNote(rawText, noteId);

        return {
          id: noteId,
          projectId,
          title: parsed.title,
          content: parsed.content,
          preview: this.buildPreview(parsed.content),
          lastModified: entry.lastModified,
          filename: entry.name,
        };
      }),
    );

    return notes.sort(
      (a, b) =>
        new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime(),
    );
  }

  async createNote(
    projectId: number,
    dto: CreateNoteDto,
  ): Promise<ProjectNoteDto> {
    const notesFolder = await this.getNotesFolderPath(projectId);
    await this.nextcloud.ensureFolderExists(notesFolder);

    const slug = slugifyProjectName(dto.title);
    const noteId = `${slug}-${Date.now()}`;
    const filename = `${noteId}.md`;
    const content = dto.content ?? '';

    const serialized = this.serializeMarkdownNote(dto.title.trim(), content);
    await this.nextcloud.putFile(
      `${notesFolder}/${filename}`,
      serialized,
      'text/markdown; charset=utf-8',
    );

    return {
      id: noteId,
      projectId,
      title: dto.title.trim(),
      content,
      preview: this.buildPreview(content),
      lastModified: new Date().toISOString(),
      filename,
    };
  }

  async saveNote(
    projectId: number,
    noteId: string,
    dto: UpdateNoteDto,
  ): Promise<ProjectNoteDto> {
    const safeId = this.normalizeNoteId(noteId);
    const filename = `${safeId}.md`;
    const notesFolder = await this.getNotesFolderPath(projectId);
    await this.nextcloud.ensureFolderExists(notesFolder);

    const filePath = `${notesFolder}/${filename}`;
    const existingRaw = await this.nextcloud.getFileText(filePath);
    const existingParsed = existingRaw
      ? this.parseMarkdownNote(existingRaw, safeId)
      : { title: safeId, content: '' };

    const nextTitle = dto.title?.trim() ?? existingParsed.title;
    const nextContent =
      dto.content !== undefined ? dto.content : existingParsed.content;

    const serialized = this.serializeMarkdownNote(nextTitle, nextContent);
    await this.nextcloud.putFile(
      filePath,
      serialized,
      'text/markdown; charset=utf-8',
    );

    return {
      id: safeId,
      projectId,
      title: nextTitle,
      content: nextContent,
      preview: this.buildPreview(nextContent),
      lastModified: new Date().toISOString(),
      filename,
    };
  }

  async deleteNote(
    projectId: number,
    noteId: string,
  ): Promise<{ deleted: boolean; noteId: string }> {
    const safeId = this.normalizeNoteId(noteId);
    const notesFolder = await this.getNotesFolderPath(projectId);
    const filePath = `${notesFolder}/${safeId}.md`;

    const existing = await this.nextcloud.getFileText(filePath);
    if (existing === null) {
      throw new NotFoundException(`Note "${safeId}" introuvable`);
    }

    await this.nextcloud.deleteResource(filePath);
    return { deleted: true, noteId: safeId };
  }

  private async getNotesFolderPath(projectId: number): Promise<string> {
    const { folderPath } = await this.nextcloud.getProjectContext(projectId);
    return `${folderPath}/.notes`;
  }

  private normalizeNoteId(noteId: string): string {
    const raw = noteId.replace(/\.md$/i, '');
    try {
      return sanitizeFilename(raw);
    } catch {
      throw new BadRequestException(`Identifiant de note invalide: ${noteId}`);
    }
  }

  private serializeMarkdownNote(title: string, content: string): string {
    const safeTitle = title.replace(/\r?\n/g, ' ').trim();
    return `---\ntitle: ${safeTitle}\n---\n${content}`;
  }

  private parseMarkdownNote(
    raw: string,
    fallbackTitle: string,
  ): { title: string; content: string } {
    const match = raw.match(FRONTMATTER_REGEX);
    if (match) {
      return {
        title: match[1].trim() || fallbackTitle,
        content: raw.slice(match[0].length),
      };
    }

    const headingMatch = raw.match(/^#\s+(.+)$/m);
    return {
      title: headingMatch ? headingMatch[1].trim() : fallbackTitle,
      content: raw,
    };
  }

  private buildPreview(content: string): string {
    const plain = content
      .replace(/^#+\s+/gm, '')
      .replace(/[`*_~>-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (plain.length <= 180) return plain;
    return `${plain.slice(0, 177)}...`;
  }
}
