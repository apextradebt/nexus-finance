import { ApiProperty } from '@nestjs/swagger';

export class ProjectFileDto {
  @ApiProperty({ example: 'Architecture_EKS_v2.pdf' })
  name: string;

  @ApiProperty({
    example: '/NEXUS-ERP/Projects/deploiement-infrastructure-cloud/Architecture_EKS_v2.pdf',
  })
  path: string;

  @ApiProperty({ example: 2457600 })
  size: number;

  @ApiProperty({ example: 'application/pdf' })
  mimeType: string;

  @ApiProperty({ example: '2026-11-25T10:30:00.000Z' })
  lastModified: string;

  @ApiProperty({ example: 'pdf' })
  extension: string;
}
