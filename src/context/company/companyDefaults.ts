import type {
  ArborescenceEdge,
  ArborescenceNode,
  CompanyEntity,
} from '../../types/company'
import { CompanyApiError, type ApiCompany } from '../../services/companyApi'

export function buildDefaultArborescenceNodes(
  entities: CompanyEntity[],
  simulationAmount: number,
): ArborescenceNode[] {
  const holding = entities.find((e) => e.type === 'Holding') || entities[0]
  const sasInfo = entities.find((e) => e.id === 'ent-sas-info') || entities[1]
  const sasHorlo =
    entities.find((e) => e.id === 'ent-sas-horlogerie') || entities[2]
  const sci = entities.find((e) => e.type === 'SCI') || entities[3]

  const nodes: ArborescenceNode[] = [
    {
      id: 'client-input',
      position: { x: 40, y: 40 },
      label: "Flux d'entrée client",
      category: 'client',
      badge: 'Entrée',
      amount: simulationAmount,
      subtitle: 'Simulation mensuelle',
    },
    {
      id: holding?.id || 'ent-holding',
      entityId: holding?.id,
      position: { x: 340, y: 30 },
      label: holding?.name || 'Holding Nexus',
      category: 'holding',
      badge: 'Mère',
      amount: holding?.revolutBalance ?? 0,
      subtitle: 'IS : 1.25% (Mère-Fille)',
    },
    {
      id: 'dirigeant',
      position: { x: 660, y: 40 },
      label: 'Marc Delattre',
      category: 'person',
      badge: 'Dirigeant',
      subtitle: 'Dirigeant Associé',
      tag: 'Dividendes + Salaire',
    },
  ]

  if (sasInfo) {
    nodes.push({
      id: sasInfo.id,
      entityId: sasInfo.id,
      position: { x: 60, y: 300 },
      label: sasInfo.name,
      category: 'company',
      badge: sasInfo.type,
      amount: sasInfo.revolutBalance,
      subtitle: 'IS Standard : 25%',
      tag: 'Prestations IT',
    })
  }
  if (sasHorlo) {
    nodes.push({
      id: sasHorlo.id,
      entityId: sasHorlo.id,
      position: { x: 350, y: 300 },
      label: sasHorlo.name,
      category: 'company',
      badge: sasHorlo.type,
      amount: sasHorlo.revolutBalance,
      subtitle: 'IS Standard : 25%',
      tag: 'Horlogerie',
    })
  }
  if (sci) {
    nodes.push({
      id: sci.id,
      entityId: sci.id,
      position: { x: 640, y: 300 },
      label: sci.name,
      category: 'asset',
      badge: sci.type,
      amount: sci.revolutBalance,
      subtitle: "Immobilier d'exploitation",
      tag: 'Patrimoine',
    })
  }

  return nodes
}

export function buildDefaultArborescenceEdges(
  entities: CompanyEntity[],
): ArborescenceEdge[] {
  const holdingId =
    (entities.find((e) => e.type === 'Holding') || entities[0])?.id ||
    'ent-holding'
  const sasInfoId =
    (entities.find((e) => e.id === 'ent-sas-info') || entities[1])?.id ||
    'ent-sas-info'
  const sasHorloId =
    (entities.find((e) => e.id === 'ent-sas-horlogerie') || entities[2])?.id ||
    'ent-sas-horlogerie'
  const sciId =
    (entities.find((e) => e.type === 'SCI') || entities[3])?.id || 'ent-sci'

  return [
    {
      id: 'e-sasinfo-holding',
      source: sasInfoId,
      target: holdingId,
      sourceHandle: 'top',
      targetHandle: 'bottom',
      flowType: 'Dividendes 95% exo',
      color: '#6366F1',
      lineStyle: 'dashed',
      curveType: 'default',
      animated: true,
    },
    {
      id: 'e-sashorlo-holding',
      source: sasHorloId,
      target: holdingId,
      sourceHandle: 'top',
      targetHandle: 'bottom',
      flowType: 'Remontée dividendes',
      color: '#6366F1',
      lineStyle: 'dashed',
      curveType: 'default',
      animated: true,
    },
    {
      id: 'e-holding-sci',
      source: holdingId,
      target: sciId,
      sourceHandle: 'bottom',
      targetHandle: 'top',
      flowType: 'Réinvestissement',
      color: '#10B981',
      lineStyle: 'dashed',
      curveType: 'default',
      animated: true,
    },
    {
      id: 'e-holding-dirigeant',
      source: holdingId,
      target: 'dirigeant',
      sourceHandle: 'right',
      targetHandle: 'left',
      flowType: 'Rémunération',
      color: '#8B5CF6',
      lineStyle: 'dotted',
      curveType: 'default',
      animated: true,
    },
  ]
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof CompanyApiError) return error.message
  if (error instanceof Error) return error.message
  return fallback
}

export function mapApiCompanyToEntity(api: ApiCompany): CompanyEntity {
  return {
    id: api.id,
    name: api.name,
    type: api.type,
    manager: api.manager,
    capital: api.capital,
    taxRegime: api.taxRegime,
    revolutIban: api.revolutIban,
    revolutBalance: api.revolutBalance,
    taxRate: api.taxRate,
    parentEntityId: api.parentEntityId,
    description: api.description,
    folderPath: api.folderPath,
  }
}
