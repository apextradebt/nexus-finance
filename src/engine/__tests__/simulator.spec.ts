import { describe, expect, it } from 'vitest'
import { DEFAULT_FISCAL_RULES } from '../../data/fiscalRulesCatalog'
import {
  evaluatePresidentSasSalary,
  evaluateSafeArithmetic,
  runSimulation,
  validateRuleAgainstPublicodes,
  type ActorNode,
  type FlowEdge,
  type OwnershipEdge,
} from '../index'

const CLIENT: ActorNode = {
  id: 'client',
  name: 'Clients',
  actorType: 'Client',
  category: 'client',
  taxRegime: 'IS',
  baseBalance: 0,
}

const SAS: ActorNode = {
  id: 'sas',
  name: 'SAS Opérationnelle',
  actorType: 'SAS',
  category: 'company',
  taxRegime: 'IS',
  baseBalance: 0,
}

const HOLDING: ActorNode = {
  id: 'holding',
  name: 'Holding Mère',
  actorType: 'Holding',
  category: 'holding',
  taxRegime: 'IS',
  baseBalance: 0,
}

const DIRIGEANT: ActorNode = {
  id: 'dirigeant',
  name: 'Dirigeant',
  actorType: 'Compte perso',
  category: 'person',
  taxRegime: 'IR',
  baseBalance: 0,
}

describe('Moteur de simulation financière pur (src/engine)', () => {
  it('1. SAS -> Personne physique : Salaire président SAS cohérent avec Publicodes', () => {
    const coutSalaire = 50000
    const refPublicodes = evaluatePresidentSasSalary(coutSalaire)

    const flows: FlowEdge[] = [
      { id: 'f-ca', sourceId: 'client', targetId: 'sas', flowType: 'CA', inputMode: 'FIXED', amount: 100000 },
      { id: 'f-sal', sourceId: 'sas', targetId: 'dirigeant', flowType: 'SALAIRE', inputMode: 'FIXED', amount: coutSalaire },
    ]

    const result = runSimulation({
      actors: [CLIENT, SAS, DIRIGEANT],
      ownershipEdges: [],
      flowEdges: flows,
      rules: DEFAULT_FISCAL_RULES,
      scenario: { defaultTaxOption: 'PFU' },
    })

    const salFlow = result.fluxResults.find((f) => f.flowId === 'f-sal')!
    expect(salFlow).toBeDefined()
    expect(salFlow.montantBrut).toBe(coutSalaire)
    expect(salFlow.totalPrelevements).toBe(refPublicodes.cotisationsTotales)
    expect(salFlow.montantNetRecu).toBe(coutSalaire - refPublicodes.cotisationsTotales)
    expect(result.etatNode.urssaf).toBe(refPublicodes.cotisationsTotales)
    expect(salFlow.traceCalcul.length).toBeGreaterThan(2)

    // Vérification du statut de concordance Publicodes sur la règle salaire
    const salaryRule = DEFAULT_FISCAL_RULES.find((r) => r.id === 'regle-salaire-dirigeant')!
    const validation = validateRuleAgainstPublicodes(salaryRule, coutSalaire)
    expect(validation.status).toBe('concordant')
  })

  it('2. SAS -> Personne physique : Dividendes au PFU (31,4 %)', () => {
    const flows: FlowEdge[] = [
      { id: 'f-ca', sourceId: 'client', targetId: 'sas', flowType: 'CA', inputMode: 'FIXED', amount: 100000 },
      { id: 'f-div', sourceId: 'sas', targetId: 'dirigeant', flowType: 'DIVIDENDES', inputMode: 'RESIDUAL', amount: 0, taxOption: 'PFU' },
    ]

    const result = runSimulation({
      actors: [CLIENT, SAS, DIRIGEANT],
      ownershipEdges: [],
      flowEdges: flows,
      rules: DEFAULT_FISCAL_RULES,
      scenario: { defaultTaxOption: 'PFU' },
    })

    // IS sur 100 000 € : 42 500 * 15% (6 375) + 57 500 * 25% (14 375) = 20 750 €
    // Distribuable = 79 250 € -> PFU 31,4 % = 24 885 € -> Net reçu = 54 365 €
    expect(result.accountsByActorId['sas'].impotSocietes).toBe(20750)
    const divFlow = result.fluxResults.find((f) => f.flowId === 'f-div')!
    expect(divFlow.montantBrut).toBe(79250)
    expect(divFlow.totalPrelevements).toBe(Math.round(79250 * 0.314))
    expect(divFlow.montantNetRecu).toBe(79250 - Math.round(79250 * 0.314))
    expect(result.kpis.revenuNetTotal).toBe(divFlow.montantNetRecu)
  })

  it('3. SAS -> Holding : Dividendes avec régime mère-fille (>= 5 %, >= 2 ans) vs sans mère-fille (< 5 %)', () => {
    const flows: FlowEdge[] = [
      { id: 'f-ca', sourceId: 'client', targetId: 'sas', flowType: 'CA', inputMode: 'FIXED', amount: 100000 },
      { id: 'f-div-h', sourceId: 'sas', targetId: 'holding', flowType: 'DIVIDENDES', inputMode: 'RESIDUAL', amount: 0 },
    ]

    // Cas A : détention 100 % pendant 3 ans -> Régime mère-fille (QPFC 5 % * 25 % = 1,25 %)
    const ownEligible: OwnershipEdge[] = [
      { id: 'own-1', ownerId: 'holding', targetId: 'sas', holdingPercent: 100, holdingYears: 3 },
    ]
    const withMereFille = runSimulation({
      actors: [CLIENT, SAS, HOLDING],
      ownershipEdges: ownEligible,
      flowEdges: flows,
      rules: DEFAULT_FISCAL_RULES,
      scenario: { defaultTaxOption: 'PFU' },
    })

    const divEligible = withMereFille.fluxResults.find((f) => f.flowId === 'f-div-h')!
    expect(divEligible.montantBrut).toBe(79250)
    expect(divEligible.totalPrelevements).toBe(Math.round(79250 * 0.05 * 0.25)) // 991 €
    expect(divEligible.appliedRules.some((r) => r.ruleId === 'regle-mere-fille')).toBe(true)

    // Cas B : détention 3 % -> hors mère-fille (IS plein 25 %)
    const ownNotEligible: OwnershipEdge[] = [
      { id: 'own-2', ownerId: 'holding', targetId: 'sas', holdingPercent: 3, holdingYears: 3 },
    ]
    const withoutMereFille = runSimulation({
      actors: [CLIENT, SAS, HOLDING],
      ownershipEdges: ownNotEligible,
      flowEdges: flows,
      rules: DEFAULT_FISCAL_RULES,
      scenario: { defaultTaxOption: 'PFU' },
    })

    const divNonEligible = withoutMereFille.fluxResults.find((f) => f.flowId === 'f-div-h')!
    expect(divNonEligible.montantBrut).toBe(79250)
    expect(divNonEligible.totalPrelevements).toBe(Math.round(79250 * 0.25)) // 19 813 €
    expect(divNonEligible.appliedRules.some((r) => r.ruleId === 'regle-dividendes-hors-mere-fille')).toBe(true)
    expect(divEligible.montantNetRecu).toBeGreaterThan(divNonEligible.montantNetRecu)
  })

  it('4. Calcul IS taux réduit 15 % (<= 42 500 €) puis 25 % au-delà', () => {
    const resLow = runSimulation({
      actors: [CLIENT, SAS],
      ownershipEdges: [],
      flowEdges: [
        { id: 'f-ca-low', sourceId: 'client', targetId: 'sas', flowType: 'CA', inputMode: 'FIXED', amount: 30000 },
      ],
      rules: DEFAULT_FISCAL_RULES,
    })
    expect(resLow.accountsByActorId['sas'].impotSocietes).toBe(4500) // 30 000 * 15%

    const resHigh = runSimulation({
      actors: [CLIENT, SAS],
      ownershipEdges: [],
      flowEdges: [
        { id: 'f-ca-high', sourceId: 'client', targetId: 'sas', flowType: 'CA', inputMode: 'FIXED', amount: 82500 },
      ],
      rules: DEFAULT_FISCAL_RULES,
    })
    // 42 500 * 15% (6 375) + 40 000 * 25% (10 000) = 16 375 €
    expect(resHigh.accountsByActorId['sas'].impotSocietes).toBe(16375)
  })

  it('5. Respecte ruleOverrides (toggle on/off) et évaluateur arithmétique sécurisé sans eval()', () => {
    const result = runSimulation({
      actors: [CLIENT, SAS, DIRIGEANT],
      ownershipEdges: [],
      flowEdges: [
        { id: 'f-ca', sourceId: 'client', targetId: 'sas', flowType: 'CA', inputMode: 'FIXED', amount: 50000 },
        {
          id: 'f-div',
          sourceId: 'sas',
          targetId: 'dirigeant',
          flowType: 'DIVIDENDES',
          inputMode: 'FIXED',
          amount: 10000,
          ruleOverrides: { 'regle-dividendes': false },
        },
      ],
      rules: DEFAULT_FISCAL_RULES,
      scenario: { defaultTaxOption: 'PFU' },
    })

    const div = result.fluxResults.find((f) => f.flowId === 'f-div')!
    expect(div.disabledRuleIds).toContain('regle-dividendes')
    expect(div.totalPrelevements).toBe(0)
    expect(div.montantNetRecu).toBe(10000)

    expect(evaluateSafeArithmetic('min(base, 42500) * 0.15 + max(0, base - 42500) * 0.25', { base: 82500 })).toBe(16375)
  })
})
