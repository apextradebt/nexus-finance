import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  CreateTagDto,
  CreateTaskDto,
  MoveTaskDto,
  ProjectBoardDto,
  TagDto,
  TaskDto,
  UpdateTaskDto,
} from './dto/task.dto';
import { TasksService } from './tasks.service';

@ApiTags('Tasks & Tags')
@Controller('api/projects/:projectId')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('board')
  @ApiOperation({
    summary:
      'Récupérer les colonnes timelines (stacks) et cartes triées par ordre',
  })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 200, type: ProjectBoardDto })
  getBoard(
    @Param('projectId', ParseIntPipe) projectId: number,
  ): Promise<ProjectBoardDto> {
    return this.tasksService.getBoard(projectId);
  }

  @Post('tasks')
  @ApiOperation({ summary: 'Créer une nouvelle carte dans une colonne timeline' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 201, type: TaskDto })
  createTask(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() dto: CreateTaskDto,
  ): Promise<TaskDto> {
    return this.tasksService.createTask(projectId, dto);
  }

  @Patch('tasks/:taskId')
  @ApiOperation({
    summary: 'Mettre à jour une tâche depuis le TaskDrawer',
  })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'taskId', type: Number })
  @ApiResponse({ status: 200, type: TaskDto })
  updateTask(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('taskId', ParseIntPipe) taskId: number,
    @Body() dto: UpdateTaskDto,
  ): Promise<TaskDto> {
    return this.tasksService.updateTask(projectId, taskId, dto);
  }

  @Patch('tasks/:taskId/move')
  @ApiOperation({
    summary: 'Déplacer et réordonner une tâche (Drag-and-Drop Kanban)',
  })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'taskId', type: Number })
  moveTask(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('taskId', ParseIntPipe) taskId: number,
    @Body() dto: MoveTaskDto,
  ) {
    return this.tasksService.moveTask(projectId, taskId, dto);
  }

  @Delete('tasks/:taskId')
  @ApiOperation({ summary: 'Supprimer une tâche (carte Deck)' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'taskId', type: Number })
  deleteTask(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('taskId', ParseIntPipe) taskId: number,
  ) {
    return this.tasksService.deleteTask(projectId, taskId);
  }

  @Post('tags')
  @ApiOperation({ summary: 'Créer un nouveau tag (label Deck) sur le projet' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 201, type: TagDto })
  createTag(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() dto: CreateTagDto,
  ): Promise<TagDto> {
    return this.tasksService.createTag(projectId, dto);
  }

  @Post('tasks/:taskId/tags/:tagId')
  @ApiOperation({ summary: 'Assigner un tag (label) à une tâche' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'taskId', type: Number })
  @ApiParam({ name: 'tagId', type: Number })
  assignTag(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('taskId', ParseIntPipe) taskId: number,
    @Param('tagId', ParseIntPipe) tagId: number,
  ) {
    return this.tasksService.assignTagToTask(projectId, taskId, tagId);
  }

  @Delete('tasks/:taskId/tags/:tagId')
  @ApiOperation({ summary: 'Retirer un tag (label) d’une tâche' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiParam({ name: 'taskId', type: Number })
  @ApiParam({ name: 'tagId', type: Number })
  removeTag(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('taskId', ParseIntPipe) taskId: number,
    @Param('tagId', ParseIntPipe) tagId: number,
  ) {
    return this.tasksService.removeTagFromTask(projectId, taskId, tagId);
  }
}
