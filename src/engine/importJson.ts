import type {
  ActorCategory,
  ArborescenceEdge,
  ArborescenceNode,
  CompanyEntity,
} from '../types/company'
import type { FiscalRuleItem } from '../data/fiscalRulesCatalog'
import {
  FLOW_TYPE_META,
  type ActorKind,
  type FlowInputMode,
  type ScenarioParams,
  type SelectableFlowType,
} from './types'
import { inferActorKind, inferFlowTypeFromLegacyLabel } from './arborescenceAdapter'

export interface ImportedActorJson {
  id: string
  name?: string
  label?: string
  type?: ActorKind | string
  actorType?: ActorKind | string
  taxRegime?: 'IS' | 'IR'
  taxOption?: 'PFU' | 'BAREME'
  fiscalParts?: number
  amount?: number
  balance?: number
  position?: { x: number; y: number }
  rules?: string[]
  ruleOverrides?: Record<string, boolean>
}

export interface ImportedOwnershipJson {
  id?: string
  ownerId?: string
  owner?: string
  from?: string
  fromId?: string
  sourceId?: string
  source?: string
  parentId?: string
  parent?: string
  holderId?: string
  holder?: string
  targetId?: string
  ownedId?: string
  owned?: string
  to?: string
  toId?: string
  target?: string
  childId?: string
  child?: string
  companyId?: string
  company?: string
  percent?: number
  holdingPercent?: number
  years?: number
  holdingYears?: number
}

export interface ImportedFlowJson {
  id?: string
  sourceId?: string
  source?: string
  from?: string
  targetId?: string
  target?: string
  to?: string
  flowType?: SelectableFlowType | string
  type?: SelectableFlowType | string
  inputMode?: FlowInputMode
  amount?: number
  percent?: number
  taxOption?: 'PFU' | 'BAREME'
  ruleOverrides?: Record<string, boolean>
}

export interface ImportedScenarioJson {
  scenario?: Partial<ScenarioParams>
  actors: ImportedActorJson[]
  ownerships?: ImportedOwnershipJson[]
  flows?: ImportedFlowJson[]
}

export interface ImportScenarioSuccess {
  ok: true
  nodes: ArborescenceNode[]
  edges: ArborescenceEdge[]
  scenarioParams: ScenarioParams
  warnings: string[]
}

export interface ImportScenarioError {
  ok: false
  error: string
}

export type ImportScenarioResult = ImportScenarioSuccess | ImportScenarioError

function normalizeActorType(raw?: string): ActorKind {
  const norm = (raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

  if (norm === 'client' || norm.includes('client')) return 'Client'
  if (norm === 'holding' || norm.includes('holding')) return 'Holding'
  if (norm === 'sci') return 'SCI'
  if (norm === 'sarl') return 'SARL'
  if (norm === 'eurl') return 'EURL'
  if (
    norm === 'compte perso' ||
    norm === 'personne' ||
    norm === 'person' ||
    norm === 'dirigeant' ||
    norm === 'associe'
  ) {
    return 'Compte perso'
  }
  return 'SAS'
}

function defaultsForActorType(actorType: ActorKind): {
  category: ActorCategory
  badge: string
  taxRegime: 'IS' | 'IR'
  level: number
} {
  switch (actorType) {
    case 'Compte perso':
      return { category: 'person', badge: 'Dirigeant', taxRegime: 'IR', level: 0 }
    case 'Holding':
      return { category: 'holding', badge: 'Holding', taxRegime: 'IS', level: 1 }
    case 'SCI':
      return { category: 'asset', badge: 'SCI', taxRegime: 'IS', level: 2 }
    case 'SARL':
      return { category: 'company', badge: 'SARL', taxRegime: 'IS', level: 2 }
    case 'EURL':
      return { category: 'company', badge: 'EURL', taxRegime: 'IS', level: 2 }
    case 'Client':
      return { category: 'client', badge: 'Client', taxRegime: 'IS', level: 3 }
    default:
      return { category: 'company', badge: 'SAS', taxRegime: 'IS', level: 2 }
  }
}

function resolveRuleTokens(
  tokens: string[] | undefined,
  catalogRules: FiscalRuleItem[],
  warnings: string[],
  actorLabel: string,
): { ruleIds: string[]; ruleOverrides: Record<string, boolean> } {
  const ruleIds: string[] = []
  const ruleOverrides: Record<string, boolean> = {}
  if (!tokens || tokens.length === 0) return { ruleIds, ruleOverrides }

  for (const rawToken of tokens) {
    const token = String(rawToken).trim()
    if (!token) continue
    const norm = token
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()

    const exact = catalogRules.find((r) => r.id.toLowerCase() === norm)
    const matched =
      exact ??
      catalogRules.find((r) => {
        const hay = `${r.id} ${r.title} ${r.description}`
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
        return hay.includes(norm)
      })

    if (matched) {
      if (!ruleIds.includes(matched.id)) {
        ruleIds.push(matched.id)
      }
      ruleOverrides[matched.id] = true
    } else {
      warnings.push(`Règle « ${token} » introuvable dans le catalogue (acteur ${actorLabel}).`)
    }
  }

  return { ruleIds, ruleOverrides }
}

/**
 * Parse un JSON de scénario (`actors`, `ownerships`, `flows`), valide les références,
 * calcule un auto-layout vertical propre si les positions sont absentes et hydrate
 * les nœuds/arêtes prêts pour le moteur et React Flow.
 */
export function parseAndHydrateScenarioJson(
  rawJson: string,
  catalogRules: FiscalRuleItem[],
): ImportScenarioResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawJson)
  } catch (err) {
    return {
      ok: false,
      error: `JSON invalide : ${(err as Error).message}`,
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Le JSON doit être un objet contenant un tableau "actors".' }
  }

  const data = parsed as Partial<ImportedScenarioJson>
  if (!Array.isArray(data.actors) || data.actors.length === 0) {
    return { ok: false, error: 'Le tableau "actors" est requis et doit contenir au moins un acteur.' }
  }

  const warnings: string[] = []
  const actorIds = new Set<string>()
  const levelCounters = new Map<number, number>()
  const levelTotals = new Map<number, number>()

  const preparedActors = data.actors.map((raw, idx) => {
    const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    const actorType = normalizeActorType(raw.type ?? raw.actorType)
    const defaults = defaultsForActorType(actorType)
    if (!raw.position) {
      levelTotals.set(defaults.level, (levelTotals.get(defaults.level) ?? 0) + 1)
    }
    return { raw, idx, id, actorType, defaults }
  })

  const nodes: ArborescenceNode[] = []

  for (const item of preparedActors) {
    if (!item.id) {
      return { ok: false, error: `Acteur #${item.idx + 1} sans identifiant "id" valide.` }
    }
    if (actorIds.has(item.id)) {
      return { ok: false, error: `Identifiant d'acteur en doublon : "${item.id}".` }
    }
    actorIds.add(item.id)

    const label = (item.raw.name ?? item.raw.label ?? item.id).trim()
    let position = item.raw.position
    if (
      !position ||
      typeof position.x !== 'number' ||
      typeof position.y !== 'number'
    ) {
      const col = levelCounters.get(item.defaults.level) ?? 0
      levelCounters.set(item.defaults.level, col + 1)
      const totalInRow = levelTotals.get(item.defaults.level) ?? 1
      const rowWidth = (totalInRow - 1) * 280
      const startX = Math.max(40, Math.round(380 - rowWidth / 2))
      position = {
        x: startX + col * 280,
        y: 40 + item.defaults.level * 185,
      }
    }

    const { ruleIds, ruleOverrides: resolvedOverrides } = resolveRuleTokens(
      item.raw.rules,
      catalogRules,
      warnings,
      label,
    )
    const mergedOverrides = {
      ...resolvedOverrides,
      ...(item.raw.ruleOverrides ?? {}),
    }

    const numericAmt =
      typeof item.raw.amount === 'number'
        ? item.raw.amount
        : typeof item.raw.balance === 'number'
          ? item.raw.balance
          : undefined

    nodes.push({
      id: item.id,
      position: { x: Math.round(position.x), y: Math.round(position.y) },
      label,
      category: item.defaults.category,
      badge: item.defaults.badge,
      amount: numericAmt,
      taxRegime: item.raw.taxRegime ?? item.defaults.taxRegime,
      taxOption: item.raw.taxOption,
      ...(typeof item.raw.fiscalParts === 'number' && item.raw.fiscalParts > 0
        ? { fiscalParts: item.raw.fiscalParts }
        : {}),
      ...(ruleIds.length > 0 ? { ruleIds } : {}),
      ...(Object.keys(mergedOverrides).length > 0 ? { ruleOverrides: mergedOverrides } : {}),
    })
  }

  const edges: ArborescenceEdge[] = []

  const ownerships = Array.isArray(data.ownerships) ? data.ownerships : []
  for (let i = 0; i < ownerships.length; i++) {
    const o = ownerships[i]
    const ownerId = String(
      o.ownerId ??
        o.owner ??
        o.from ??
        o.fromId ??
        o.sourceId ??
        o.source ??
        o.parentId ??
        o.parent ??
        o.holderId ??
        o.holder ??
        '',
    ).trim()
    const targetId = String(
      o.targetId ??
        o.ownedId ??
        o.owned ??
        o.to ??
        o.toId ??
        o.target ??
        o.childId ??
        o.child ??
        o.companyId ??
        o.company ??
        '',
    ).trim()
    if (!ownerId || !actorIds.has(ownerId)) {
      return {
        ok: false,
        error: `Lien de détention #${i + 1} : acteur propriétaire "${ownerId || '(vide)'}" introuvable dans "actors".`,
      }
    }
    if (!targetId || !actorIds.has(targetId)) {
      return {
        ok: false,
        error: `Lien de détention #${i + 1} : acteur détenu "${targetId || '(vide)'}" introuvable dans "actors".`,
      }
    }
    const pct = Math.min(100, Math.max(0, Number(o.percent ?? o.holdingPercent ?? 100)))
    const yrs = Math.max(0, Number(o.years ?? o.holdingYears ?? 2))

    edges.push({
      id: o.id?.trim() || `own-import-${i + 1}`,
      source: ownerId,
      target: targetId,
      edgeKind: 'ownership',
      flowType: 'Détention',
      inputMode: 'FIXED',
      holdingPercent: pct,
      holdingYears: yrs,
      amount: `${pct} %`,
      color: '#94A3B8',
      lineStyle: 'dashed',
      curveType: 'default',
      animated: false,
    })
  }

  const flows = Array.isArray(data.flows) ? data.flows : []
  let inferredGlobalRevenue = data.scenario?.globalRevenue

  for (let i = 0; i < flows.length; i++) {
    const f = flows[i]
    const sourceId = (f.sourceId ?? f.source ?? f.from ?? '').trim()
    const targetId = (f.targetId ?? f.target ?? f.to ?? '').trim()
    if (!sourceId || !actorIds.has(sourceId)) {
      return {
        ok: false,
        error: `Flux #${i + 1} : acteur source "${sourceId || '(vide)'}" introuvable dans "actors".`,
      }
    }
    if (!targetId || !actorIds.has(targetId)) {
      return {
        ok: false,
        error: `Flux #${i + 1} : acteur cible "${targetId || '(vide)'}" introuvable dans "actors".`,
      }
    }

    const flowType = inferFlowTypeFromLegacyLabel(String(f.flowType ?? f.type ?? 'DIVIDENDES'))
    const meta = FLOW_TYPE_META[flowType]
    const hasPercent = typeof f.percent === 'number' && Number.isFinite(f.percent)
    const hasAmount = typeof f.amount === 'number' && Number.isFinite(f.amount)

    const inputMode: FlowInputMode =
      f.inputMode ??
      (hasPercent ? 'PERCENT_OF_PROFIT' : hasAmount ? 'FIXED' : 'RESIDUAL')

    const numericAmount =
      inputMode === 'PERCENT_OF_PROFIT'
        ? Number(f.percent ?? f.amount ?? 100)
        : inputMode === 'FIXED'
          ? Number(f.amount ?? 0)
          : undefined

    if (flowType === 'CA' && typeof numericAmount === 'number' && numericAmount > 0 && inferredGlobalRevenue === undefined) {
      inferredGlobalRevenue = numericAmount
    }

    const formattedAmount =
      inputMode === 'FIXED' && numericAmount !== undefined
        ? `${Math.round(numericAmount).toLocaleString('fr-FR')} €`
        : inputMode === 'PERCENT_OF_PROFIT' && numericAmount !== undefined
          ? `${numericAmount} %`
          : undefined

    edges.push({
      id: f.id?.trim() || `flow-import-${i + 1}`,
      source: sourceId,
      target: targetId,
      edgeKind: 'flow',
      flowType,
      inputMode,
      numericAmount,
      taxOption: f.taxOption,
      ruleOverrides: f.ruleOverrides,
      amount: formattedAmount,
      color: meta.color,
      lineStyle: meta.lineStyle,
      curveType: 'default',
      animated: true,
    })
  }

  return {
    ok: true,
    nodes,
    edges,
    scenarioParams: {
      globalRevenue: inferredGlobalRevenue ?? 100000,
      defaultTaxOption: data.scenario?.defaultTaxOption ?? 'PFU',
    },
    warnings,
  }
}

/**
 * Exporte le graphe courant (`nodes` + `edges`) au format JSON structuré `{ scenario, actors, ownerships, flows }`.
 */
export function exportArborescenceToScenarioJson(
  nodes: ArborescenceNode[],
  edges: ArborescenceEdge[],
  entities: CompanyEntity[],
  scenarioParams: ScenarioParams,
): string {
  const entityById = new Map(entities.map((e) => [e.id, e]))

  const actors: ImportedActorJson[] = nodes
    .filter((n) => n.category !== 'etat')
    .map((n) => {
      const entity = entityById.get(n.entityId ?? n.id)
      const actorType = inferActorKind(n, entity)
      const activeRules = [
        ...(n.ruleIds ?? []),
        ...Object.entries(n.ruleOverrides ?? {})
          .filter(([, enabled]) => enabled)
          .map(([id]) => id),
      ]
      const uniqueRules = Array.from(new Set(activeRules))

      return {
        id: n.id,
        name: entity?.name ?? n.label,
        type: actorType,
        taxRegime:
          n.taxRegime ??
          (actorType === 'Compte perso' ? 'IR' : 'IS'),
        ...(n.taxOption ? { taxOption: n.taxOption } : {}),
        ...(typeof n.fiscalParts === 'number' ? { fiscalParts: n.fiscalParts } : {}),
        ...(typeof n.amount === 'number' ? { amount: n.amount } : {}),
        position: n.position,
        ...(uniqueRules.length > 0 ? { rules: uniqueRules } : {}),
        ...(n.ruleOverrides && Object.keys(n.ruleOverrides).length > 0
          ? { ruleOverrides: n.ruleOverrides }
          : {}),
      }
    })

  const ownerships: ImportedOwnershipJson[] = edges
    .filter((e) => e.edgeKind === 'ownership')
    .map((e) => ({
      id: e.id,
      ownerId: e.source,
      targetId: e.target,
      percent: e.holdingPercent ?? 100,
      years: e.holdingYears ?? 2,
    }))

  const flows: ImportedFlowJson[] = edges
    .filter((e) => e.edgeKind !== 'ownership')
    .map((e) => {
      const flowType = inferFlowTypeFromLegacyLabel(e.flowType)
      return {
        id: e.id,
        sourceId: e.source,
        targetId: e.target,
        flowType,
        inputMode: e.inputMode ?? 'FIXED',
        ...(e.inputMode === 'PERCENT_OF_PROFIT'
          ? { percent: e.numericAmount ?? 100 }
          : e.numericAmount !== undefined
            ? { amount: e.numericAmount }
            : {}),
        ...(e.taxOption ? { taxOption: e.taxOption } : {}),
        ...(e.ruleOverrides && Object.keys(e.ruleOverrides).length > 0
          ? { ruleOverrides: e.ruleOverrides }
          : {}),
      }
    })

  const payload: ImportedScenarioJson = {
    scenario: scenarioParams,
    actors,
    ownerships,
    flows,
  }

  return JSON.stringify(payload, null, 2)
}
