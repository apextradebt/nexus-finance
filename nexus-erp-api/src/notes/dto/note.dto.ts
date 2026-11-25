import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateNoteDto {
  @ApiProperty({ example: 'Architecture EKS & Réseau' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;

  @ApiPropertyOptional({
    example: '# Décisions\n\n- Cluster multi-AZ\n- NAT Gateway par AZ',
  })
  @IsOptional()
  @IsString()
  content?: string;
}

export class UpdateNoteDto {
  @ApiPropertyOptional({ example: 'Architecture EKS & Réseau v2' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title?: string;

  @ApiPropertyOptional({
    example: '# Décisions mises à jour\n\n- Ajout peering VPC',
  })
  @IsOptional()
  @IsString()
  content?: string;
}

export class ProjectNoteDto {
  @ApiProperty({ example: 'architecture-eks-1764000000000' })
  id: string;

  @ApiProperty({ example: 1 })
  projectId: number;

  @ApiProperty({ example: 'Architecture EKS & Réseau' })
  title: string;

  @ApiProperty({ example: '# Décisions\n\n- Cluster multi-AZ' })
  content: string;

  @ApiProperty({ example: 'Décisions - Cluster multi-AZ...' })
  preview: string;

  @ApiProperty({ example: '2026-11-25T10:30:00.000Z' })
  lastModified: string;

  @ApiProperty({ example: 'architecture-eks-1764000000000.md' })
  filename: string;
}
