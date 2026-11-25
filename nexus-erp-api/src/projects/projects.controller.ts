import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  CreateProjectDto,
  ProjectDto,
  UpdateProjectDto,
} from './dto/project.dto';
import { ProjectsService } from './projects.service';

@ApiTags('Projects')
@Controller('api/projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  @ApiOperation({
    summary: 'Lister tous les projets (Boards Deck actifs) avec leur avancement',
  })
  @ApiResponse({ status: 200, type: [ProjectDto] })
  findAll(): Promise<ProjectDto[]> {
    return this.projectsService.findAll();
  }

  @Post()
  @ApiOperation({
    summary:
      'Créer un projet (Board Deck + 5 colonnes timelines + dossier WebDAV)',
  })
  @ApiResponse({ status: 201, type: ProjectDto })
  create(@Body() dto: CreateProjectDto): Promise<ProjectDto> {
    return this.projectsService.create(dto);
  }

  @Patch(':projectId')
  @ApiOperation({
    summary: 'Mettre à jour le titre, la description ou les membres d’un projet',
  })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 200, type: ProjectDto })
  update(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() dto: UpdateProjectDto,
  ): Promise<ProjectDto> {
    return this.projectsService.update(projectId, dto);
  }

  @Delete(':projectId')
  @ApiOperation({ summary: 'Supprimer ou archiver un projet (Board Deck)' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiQuery({
    name: 'archive',
    required: false,
    type: Boolean,
    description: 'Si true, archive le tableau au lieu de le supprimer',
  })
  remove(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Query('archive', new ParseBoolPipe({ optional: true })) archive?: boolean,
  ) {
    return this.projectsService.remove(projectId, Boolean(archive));
  }
}
