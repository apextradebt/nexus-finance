import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateTaskDto {
  @ApiProperty({ example: 10, description: 'ID de la colonne timeline (stackId)' })
  @IsInt()
  @Min(1)
  stackId: number;

  @ApiProperty({ example: 'Provisionner cluster EKS multi-AZ' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({
    example: 'Création des modules Terraform pour le cluster EKS.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: '2026-12-01T18:00:00.000Z',
    description: "Date d'échéance au format ISO 8601",
  })
  @IsOptional()
  @IsISO8601()
  duedate?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @ApiPropertyOptional({
    example: [],
    default: [],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  assignedUsers?: string[];

  @ApiPropertyOptional({
    example: [],
    default: [],
    type: [Number],
  })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  tagIds?: number[];

  @ApiPropertyOptional({
    example: [],
    default: [],
    type: [Number],
  })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  labelIds?: number[];
}

export class UpdateTaskDto {
  @ApiPropertyOptional({ example: 'Provisionner cluster EKS (Prod)' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({ example: 'Description mise à jour...' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: '2026-12-10T18:00:00.000Z',
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsISO8601()
  duedate?: string | null;

  @ApiPropertyOptional({
    example: [],
    default: [],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  assignedUsers?: string[];

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsInt()
  @Min(1)
  stackId?: number;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;
}

export class MoveTaskDto {
  @ApiProperty({ example: 12, description: 'ID de la colonne timeline cible' })
  @IsInt()
  @Min(1)
  targetStackId: number;

  @ApiProperty({ example: 0, description: 'Nouvel index dans la colonne cible' })
  @IsInt()
  @Min(0)
  newOrder: number;
}

export class CreateTagDto {
  @ApiProperty({ example: 'Infrastructure' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  title: string;

  @ApiProperty({
    example: 'A5B4FC',
    description: 'Code couleur hexadécimal sans # (ex: A5B4FC)',
  })
  @IsString()
  @Matches(/^#?[0-9A-Fa-f]{6}$/, {
    message: 'color doit être un code hexadécimal valide de 6 caractères (sans #)',
  })
  color: string;
}

export class TagDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Infrastructure' })
  title: string;

  @ApiProperty({ example: 'A5B4FC' })
  color: string;
}

export class AssignedUserDto {
  @ApiProperty({ example: 'nextcloud' })
  uid: string;

  @ApiProperty({ example: 'Admin Nexus' })
  displayName: string;
}

export class TaskDto {
  @ApiProperty({ example: 101 })
  id: number;

  @ApiProperty({ example: 1 })
  projectId: number;

  @ApiProperty({ example: 10 })
  stackId: number;

  @ApiProperty({ example: 'Provisionner cluster EKS multi-AZ' })
  title: string;

  @ApiProperty({ example: 'Modules Terraform...' })
  description: string;

  @ApiPropertyOptional({ example: '2026-12-01T18:00:00.000Z', nullable: true })
  duedate: string | null;

  @ApiProperty({ example: 0 })
  order: number;

  @ApiProperty({ type: [TagDto] })
  tags: TagDto[];

  @ApiProperty({ type: [AssignedUserDto] })
  assignedUsers: AssignedUserDto[];

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  lastModified: number;
}

export class TaskColumnDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 'À planifier' })
  title: string;

  @ApiProperty({ example: 0 })
  order: number;

  @ApiProperty({ type: [TaskDto] })
  cards: TaskDto[];
}

export class ProjectBoardDto {
  @ApiProperty({ example: 1 })
  projectId: number;

  @ApiProperty({ example: 'Déploiement Infrastructure Cloud' })
  title: string;

  @ApiProperty({ example: '6366F1' })
  color: string;

  @ApiProperty({ type: [TagDto] })
  tags: TagDto[];

  @ApiProperty({ type: [TagDto], description: 'Labels existants du tableau Deck' })
  labels: TagDto[];

  @ApiProperty({ type: [TaskColumnDto] })
  stacks: TaskColumnDto[];
}
