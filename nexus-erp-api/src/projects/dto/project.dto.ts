import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateProjectDto {
  @ApiProperty({ example: 'Déploiement Infrastructure Cloud' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title: string;

  @ApiPropertyOptional({
    example: 'Migration des microservices ERP vers Kubernetes multi-régions.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: '6366F1',
    description: 'Couleur hexadécimale sans # (6 caractères)',
  })
  @IsOptional()
  @IsString()
  @Matches(/^#?[0-9A-Fa-f]{6}$/, {
    message: 'color doit être un code hexadécimal de 6 caractères (ex: 6366F1)',
  })
  color?: string;

  @ApiPropertyOptional({
    example: [],
    default: [],
    description: 'Identifiants (uid) Nextcloud des membres à assigner au projet',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  members?: string[];
}

export class UpdateProjectDto {
  @ApiPropertyOptional({ example: 'Infrastructure Cloud v2' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title?: string;

  @ApiPropertyOptional({ example: 'Nouvelle description du projet.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '10B981' })
  @IsOptional()
  @IsString()
  @Matches(/^#?[0-9A-Fa-f]{6}$/, {
    message: 'color doit être un code hexadécimal de 6 caractères',
  })
  color?: string;

  @ApiPropertyOptional({
    example: [],
    default: [],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  members?: string[];
}

export class ProjectMemberDto {
  @ApiProperty({ example: 'nextcloud' })
  uid: string;

  @ApiProperty({ example: 'Admin Nexus' })
  displayName: string;

  @ApiPropertyOptional({ example: true })
  isOwner?: boolean;
}

export class ProjectDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Déploiement Infrastructure Cloud' })
  title: string;

  @ApiProperty({ example: 'Migration Kubernetes multi-régions.' })
  description: string;

  @ApiProperty({ example: '6366F1' })
  color: string;

  @ApiProperty({ type: [ProjectMemberDto] })
  members: ProjectMemberDto[];

  @ApiProperty({ example: 40, description: 'Avancement en % (cartes dans "Terminé")' })
  progress: number;

  @ApiProperty({ example: '/NEXUS-ERP/Projects/deploiement-infrastructure-cloud' })
  folderPath: string;
}
