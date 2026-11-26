import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const ENTITY_TYPES = ['Holding', 'SAS', 'SCI', 'SARL', 'EURL', 'Compte perso'] as const;
export type EntityTypeValue = (typeof ENTITY_TYPES)[number];

export const RULE_CATEGORIES = ['legal', 'custom'] as const;
export type RuleCategoryValue = (typeof RULE_CATEGORIES)[number];

export const DOC_CATEGORIES = [
  'Facture client',
  'Facture fournisseur',
  'Devis',
] as const;
export type DocCategoryValue = (typeof DOC_CATEGORIES)[number];

export const ACTOR_CATEGORIES = [
  'holding',
  'company',
  'asset',
  'person',
  'client',
] as const;
export type ActorCategoryValue = (typeof ACTOR_CATEGORIES)[number];

export const EDGE_LINE_STYLES = ['solid', 'dashed', 'dotted'] as const;
export type EdgeLineStyleValue = (typeof EDGE_LINE_STYLES)[number];

export const EDGE_CURVE_TYPES = ['default', 'smoothstep', 'straight'] as const;
export type EdgeCurveTypeValue = (typeof EDGE_CURVE_TYPES)[number];

export class CompanyRuleDto {
  @ApiProperty({ example: 'rule-c1' })
  id: string;

  @ApiProperty({ example: 'ent-sas-info' })
  entityId: string;

  @ApiProperty({ example: 'Remontée management fees 15% vers Holding' })
  title: string;

  @ApiProperty({ enum: RULE_CATEGORIES })
  category: RuleCategoryValue;

  @ApiProperty({ example: 'Convention intra-groupe' })
  type: string;

  @ApiProperty({ example: '15% du CA HT mensuel' })
  value: string;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiPropertyOptional({ example: 'Prestations stratégiques société mère.' })
  description?: string;
}

export class CompanyTransactionDto {
  @ApiProperty({ example: 'tx-01' })
  id: string;

  @ApiProperty({ example: 'ent-sas-info' })
  entityId: string;

  @ApiProperty({ example: '21 Nov 2026' })
  date: string;

  @ApiProperty({ example: 'Client Apex Dynamics Corp' })
  counterparty: string;

  @ApiProperty({ example: 38400 })
  amount: number;

  @ApiProperty({ enum: ['credit', 'debit'] })
  type: 'credit' | 'debit';

  @ApiProperty({ example: 'Virement commercial' })
  category: string;

  @ApiProperty({ enum: ['Rapproché', 'En attente', 'Non rapproché'] })
  status: 'Rapproché' | 'En attente' | 'Non rapproché';

  @ApiPropertyOptional({ example: 'FAC-2026-118_ApexDynamics.pdf' })
  matchedDocumentName?: string;
}

export class CompanyDto {
  @ApiProperty({ example: 'ent-sas-info' })
  id: string;

  @ApiProperty({ example: 'SAS Informatique' })
  name: string;

  @ApiProperty({ enum: ENTITY_TYPES })
  type: EntityTypeValue;

  @ApiProperty({ example: 'Sophie Martin' })
  manager: string;

  @ApiProperty({ example: 100000 })
  capital: number;

  @ApiProperty({ example: 'IS Standard' })
  taxRegime: string;

  @ApiProperty({ example: 'FR76 1005 7000 0234 5678 9012 345' })
  revolutIban: string;

  @ApiProperty({ example: 142850 })
  revolutBalance: number;

  @ApiProperty({ example: 25 })
  taxRate: number;

  @ApiPropertyOptional({ example: 'ent-holding' })
  parentEntityId?: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiProperty({ example: '/NEXUS-ERP/Companies/sas-informatique' })
  folderPath: string;

  @ApiProperty({ type: [CompanyRuleDto] })
  rules: CompanyRuleDto[];

  @ApiProperty({ type: [CompanyTransactionDto] })
  transactions: CompanyTransactionDto[];
}

export class CreateCompanyDto {
  @ApiProperty({ example: 'SAS Logistique & Supply' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @ApiProperty({ enum: ENTITY_TYPES, example: 'SAS' })
  @IsString()
  @IsIn(ENTITY_TYPES)
  type: EntityTypeValue;

  @ApiPropertyOptional({ example: 'Marc Delattre' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  manager?: string;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  capital?: number;

  @ApiPropertyOptional({ example: 'IS Standard' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  taxRegime?: string;

  @ApiPropertyOptional({ example: 'FR76 1005 7000 0567 8901 2345 678' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  revolutIban?: string;

  @ApiPropertyOptional({ example: 20000 })
  @IsOptional()
  @IsNumber()
  revolutBalance?: number;

  @ApiPropertyOptional({ example: 25 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  taxRate?: number;

  @ApiPropertyOptional({ example: 'ent-holding' })
  @IsOptional()
  @IsString()
  parentEntityId?: string;

  @ApiPropertyOptional({ example: 'Entité logistique du groupe.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

export class UpdateCompanyDto {
  @ApiPropertyOptional({ example: 'SAS Logistique Europe' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ enum: ENTITY_TYPES })
  @IsOptional()
  @IsString()
  @IsIn(ENTITY_TYPES)
  type?: EntityTypeValue;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  manager?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  capital?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  taxRegime?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  revolutIban?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  revolutBalance?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  taxRate?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentEntityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

export class CreateCompanyRuleDto {
  @ApiProperty({ example: 'Seuil de distribution dividendes' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @ApiProperty({ enum: RULE_CATEGORIES, example: 'custom' })
  @IsString()
  @IsIn(RULE_CATEGORIES)
  category: RuleCategoryValue;

  @ApiProperty({ example: 'Convention intra-groupe' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  type: string;

  @ApiProperty({ example: '15%' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  value: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

export class UpdateCompanyRuleDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ enum: RULE_CATEGORIES })
  @IsOptional()
  @IsString()
  @IsIn(RULE_CATEGORIES)
  category?: RuleCategoryValue;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  type?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  value?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

export class CompanyFileDto {
  @ApiProperty({ example: 'FAC-2026-118_ApexDynamics.pdf' })
  id: string;

  @ApiProperty({ example: 'ent-sas-info' })
  entityId: string;

  @ApiProperty({ example: 'FAC-2026-118_ApexDynamics.pdf' })
  name: string;

  @ApiProperty({ example: '/NEXUS-ERP/Companies/sas-informatique/FAC-2026-118_ApexDynamics.pdf' })
  path: string;

  @ApiProperty({ example: 420000 })
  size: number;

  @ApiProperty({ example: 'application/pdf' })
  mimeType: string;

  @ApiProperty({ example: 'pdf' })
  extension: string;

  @ApiProperty({ example: '2026-11-25T21:00:00.000Z' })
  lastModified: string;

  @ApiProperty({ enum: DOC_CATEGORIES, example: 'Facture client' })
  category: DocCategoryValue;

  @ApiProperty({ example: 38400 })
  amountTTC: number;

  @ApiProperty({ example: '25 nov. 2026' })
  date: string;

  @ApiProperty({ example: true })
  revolutMatched: boolean;

  @ApiPropertyOptional({ example: 'tx-01' })
  matchedTransactionId?: string;
}

export class UpdateCompanyFileMetaDto {
  @ApiPropertyOptional({ enum: DOC_CATEGORIES })
  @IsOptional()
  @IsString()
  @IsIn(DOC_CATEGORIES)
  category?: DocCategoryValue;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  amountTTC?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  date?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  revolutMatched?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  matchedTransactionId?: string;
}

export class ArborescencePositionDto {
  @ApiProperty({ example: 340 })
  @IsNumber()
  x: number;

  @ApiProperty({ example: 30 })
  @IsNumber()
  y: number;
}

export class ArborescenceNodeDto {
  @ApiProperty({ example: 'ent-holding' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ type: ArborescencePositionDto })
  @ValidateNested()
  @Type(() => ArborescencePositionDto)
  position: ArborescencePositionDto;

  @ApiProperty({ example: 'Holding Nexus' })
  @IsString()
  @IsNotEmpty()
  label: string;

  @ApiProperty({ enum: ACTOR_CATEGORIES })
  @IsString()
  @IsIn(ACTOR_CATEGORIES)
  category: ActorCategoryValue;

  @ApiProperty({ example: 'Mère' })
  @IsString()
  badge: string;

  @ApiPropertyOptional({ example: 485200 })
  @IsOptional()
  @IsNumber()
  amount?: number;

  @ApiPropertyOptional({ example: 'IS : 1.25% (Mère-Fille)' })
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional({ example: 'Prestations IT' })
  @IsOptional()
  @IsString()
  tag?: string;

  @ApiPropertyOptional({ example: 'ent-holding' })
  @IsOptional()
  @IsString()
  entityId?: string;
}

export class ArborescenceEdgeDto {
  @ApiProperty({ example: 'e-sasinfo-holding' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ example: 'ent-sas-info' })
  @IsString()
  @IsNotEmpty()
  source: string;

  @ApiProperty({ example: 'ent-holding' })
  @IsString()
  @IsNotEmpty()
  target: string;

  @ApiPropertyOptional({ example: 'top' })
  @IsOptional()
  @IsString()
  sourceHandle?: string;

  @ApiPropertyOptional({ example: 'bottom' })
  @IsOptional()
  @IsString()
  targetHandle?: string;

  @ApiProperty({ example: 'Dividendes 95% exo' })
  @IsString()
  @IsNotEmpty()
  flowType: string;

  @ApiPropertyOptional({ example: '5 000 €/mois' })
  @IsOptional()
  @IsString()
  amount?: string;

  @ApiProperty({ example: '#6366F1' })
  @IsString()
  @IsNotEmpty()
  color: string;

  @ApiProperty({ enum: EDGE_LINE_STYLES })
  @IsString()
  @IsIn(EDGE_LINE_STYLES)
  lineStyle: EdgeLineStyleValue;

  @ApiProperty({ enum: EDGE_CURVE_TYPES })
  @IsString()
  @IsIn(EDGE_CURVE_TYPES)
  curveType: EdgeCurveTypeValue;

  @ApiProperty({ example: true })
  @IsBoolean()
  animated: boolean;
}

export class SaveArborescenceDto {
  @ApiProperty({ type: [ArborescenceNodeDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ArborescenceNodeDto)
  nodes: ArborescenceNodeDto[];

  @ApiProperty({ type: [ArborescenceEdgeDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ArborescenceEdgeDto)
  edges: ArborescenceEdgeDto[];

  @ApiPropertyOptional({ example: 100000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  simulationAmount?: number;

  @ApiPropertyOptional({
    description:
      "Gestion des flux : chiffre d'affaires, parts des associés, situations personnelles, avantages et leviers (format libre géré par l'appli)",
    type: Object,
  })
  @IsOptional()
  @IsObject()
  flowModel?: Record<string, unknown>;
}

export class ArborescenceStateDto extends SaveArborescenceDto {
  @ApiProperty({ example: '2026-11-25T21:00:00.000Z' })
  updatedAt: string;
}
