import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CreateNoteDto, ProjectNoteDto, UpdateNoteDto } from './dto/note.dto';
import { NotesService } from './notes.service';

@ApiTags('Notes (WebDAV Markdown)')
@Controller('api/projects/:projectId/notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  @ApiOperation({
    summary:
      'Lister les notes .md d’un projet stockées dans /NEXUS-ERP/Projects/{slug}/.notes/',
  })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 200, type: [ProjectNoteDto] })
  listNotes(
    @Param('projectId', ParseIntPipe) projectId: number,
  ): Promise<ProjectNoteDto[]> {
    return this.notesService.listNotes(projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Créer une nouvelle note Markdown (.md)' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 201, type: ProjectNoteDto })
  createNote(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() dto: CreateNoteDto,
  ): Promise<ProjectNoteDto> {
    return this.notesService.createNote(projectId, dto);
  }

  @Put(':noteId')
  @ApiOperation({
    summary: 'Créer ou mettre à jour le contenu Markdown d’une note via WebDAV PUT',
  })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'noteId', type: String })
  @ApiResponse({ status: 200, type: ProjectNoteDto })
  saveNote(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('noteId') noteId: string,
    @Body() dto: UpdateNoteDto,
  ): Promise<ProjectNoteDto> {
    return this.notesService.saveNote(projectId, noteId, dto);
  }

  @Delete(':noteId')
  @ApiOperation({ summary: 'Supprimer une note Markdown' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'noteId', type: String })
  deleteNote(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('noteId') noteId: string,
  ) {
    return this.notesService.deleteNote(projectId, noteId);
  }
}
