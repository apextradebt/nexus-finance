import type {
  ExecutableFiscalRule,
  FluxContext,
  RuleCondition,
} from './types'

function matchesCondition(condition: RuleCondition, ctx: FluxContext): boolean {
  if (
    condition.minHoldingPercent !== undefined &&
    ctx.holdingPercent < condition.minHoldingPercent
  ) {
    return false
  }
  if (
    condition.maxHoldingPercent !== undefined &&
    ctx.holdingPercent >= condition.maxHoldingPercent
  ) {
    return false
  }
  if (
    condition.minHoldingYears !== undefined &&
    ctx.holdingYears < condition.minHoldingYears
  ) {
    return false
  }
  if (
    condition.taxRegime !== undefined &&
    ctx.sourceActor.taxRegime !== condition.taxRegime &&
    ctx.targetActor.taxRegime !== condition.taxRegime
  ) {
    return false
  }
  if (
    condition.taxOption !== undefined &&
    ctx.taxOption !== condition.taxOption
  ) {
    return false
  }
  if (
    condition.minBaseAmount !== undefined &&
    ctx.montantBrut < condition.minBaseAmount
  ) {
    return false
  }
  if (
    condition.maxBaseAmount !== undefined &&
    ctx.montantBrut > condition.maxBaseAmount
  ) {
    return false
  }
  return true
}

export interface MatchedRulesResult {
  activeRules: ExecutableFiscalRule[]
  disabledRuleIds: string[]
  allMatchedRuleIds: string[]
}

/**
 * Identifie toutes les règles exécutables applicables à un flux donné,
 * triées par executionPriority, en tenant compte des ruleOverrides du flux.
 */
export function matchRulesForFlow(
  ctx: FluxContext,
  rules: ExecutableFiscalRule[],
): MatchedRulesResult {
  const flowOverrides = ctx.flow.ruleOverrides ?? {}
  const sourceOverrides = ctx.sourceActor.ruleOverrides ?? {}
  const targetOverrides = ctx.targetActor.ruleOverrides ?? {}
  const actorExplicitRuleIds = new Set<string>([
    ...(ctx.sourceActor.ruleIds ?? []),
    ...(ctx.targetActor.ruleIds ?? []),
  ])

  const matched = rules
    .filter((rule) => {
      if (!rule.executable) return false
      if (!rule.flowTypes?.includes(ctx.flow.flowType)) return false

      if (
        rule.sourceActorTypes &&
        rule.sourceActorTypes.length > 0 &&
        !rule.sourceActorTypes.includes(ctx.sourceActor.actorType)
      ) {
        return false
      }

      if (
        rule.targetActorTypes &&
        rule.targetActorTypes.length > 0 &&
        !rule.targetActorTypes.includes(ctx.targetActor.actorType)
      ) {
        return false
      }

      // Si explicitement activée sur l'un des acteurs (via actor.rules ou override = true)
      const explicitlyAttached =
        actorExplicitRuleIds.has(rule.id) ||
        sourceOverrides[rule.id] === true ||
        targetOverrides[rule.id] === true

      if (rule.conditions && rule.conditions.length > 0) {
        if (explicitlyAttached && rule.calculationType === 'MERE_FILLE_QPFC') {
          return true
        }
        return rule.conditions.every((cond) => matchesCondition(cond, ctx))
      }

      return true
    })
    .sort((a, b) => (a.executionPriority ?? 50) - (b.executionPriority ?? 50))

  const activeRules: ExecutableFiscalRule[] = []
  const disabledRuleIds: string[] = []

  for (const rule of matched) {
    const disabledByActor =
      (sourceOverrides[rule.id] === false || targetOverrides[rule.id] === false) &&
      flowOverrides[rule.id] !== true
    if (flowOverrides[rule.id] === false || disabledByActor) {
      disabledRuleIds.push(rule.id)
    } else {
      activeRules.push(rule)
    }
  }

  return {
    activeRules,
    disabledRuleIds,
    allMatchedRuleIds: matched.map((r) => r.id),
  }
}
