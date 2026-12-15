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

    // Cas A : détention 100 % pendant 3 ans -> Régime mère-fille :
    // 0 € prélevé sur la flèche, QPFC 5 % (3 962,50 €) intégrée à l'assiette IS unique de la Holding (taux 15 %)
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
    const holdingEligible = withMereFille.accountsByActorId['holding']
    expect(divEligible.montantBrut).toBe(79250)
    expect(divEligible.totalPrelevements).toBe(0)
    expect(divEligible.montantNetRecu).toBe(79250)
    expect(divEligible.mereFilleStatus?.applicable).toBe(true)
    expect(holdingEligible.resultatAvantIS).toBe(Math.round(79250 * 0.05)) // 3 963 €
    expect(holdingEligible.impotSocietes).toBe(Math.round(79250 * 0.05 * 0.15)) // 594 €

    // Cas B : détention 3 % -> hors mère-fille :
    // 0 € prélevé sur la flèche, 100 % (79 250 €) intégré à l'assiette IS unique de la Holding (15 % jusqu'à 42 500 € puis 25 %)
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
    const holdingNonEligible = withoutMereFille.accountsByActorId['holding']
    expect(divNonEligible.montantBrut).toBe(79250)
    expect(divNonEligible.totalPrelevements).toBe(0)
    expect(divNonEligible.mereFilleStatus?.applicable).toBe(false)
    expect(holdingNonEligible.resultatAvantIS).toBe(79250)
    // 42 500 * 15 % (6 375) + 36 750 * 25 % (9 187,50) = 15 563 €
    expect(holdingNonEligible.impotSocietes).toBe(Math.round(42500 * 0.15 + (79250 - 42500) * 0.25))
    expect(holdingEligible.tresorerieNette).toBeGreaterThan(holdingNonEligible.tresorerieNette)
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

  it('6. Cas étalon 200k€ (SAS -> 20k€ Fees + 100k€ Dividendes -> Holding -> 50k€ Dividendes -> Dirigeant)', () => {
    const flows: FlowEdge[] = [
      { id: 'f-ca', sourceId: 'client', targetId: 'sas', flowType: 'CA', inputMode: 'FIXED', amount: 200000 },
      { id: 'f-fees', sourceId: 'sas', targetId: 'holding', flowType: 'MANAGEMENT_FEES', inputMode: 'FIXED', amount: 20000 },
      { id: 'f-div-h', sourceId: 'sas', targetId: 'holding', flowType: 'DIVIDENDES', inputMode: 'FIXED', amount: 100000 },
      { id: 'f-div-p', sourceId: 'holding', targetId: 'dirigeant', flowType: 'DIVIDENDES', inputMode: 'FIXED', amount: 50000 },
    ]

    // A) Avec régime mère-fille (100 %, 2 ans)
    const withMF = runSimulation({
      actors: [CLIENT, SAS, HOLDING, DIRIGEANT],
      ownershipEdges: [
        { id: 'own-mf', ownerId: 'holding', targetId: 'sas', holdingPercent: 100, holdingYears: 2 },
      ],
      flowEdges: flows,
      rules: DEFAULT_FISCAL_RULES,
      scenario: { defaultTaxOption: 'PFU' },
    })

    expect(withMF.accountsByActorId['sas'].impotSocietes).toBe(40750)
    expect(withMF.accountsByActorId['sas'].tresorerieNette).toBe(39250)
    expect(withMF.accountsByActorId['holding'].resultatAvantIS).toBe(25000) // 20k fees + 5k QPFC
    expect(withMF.accountsByActorId['holding'].impotSocietes).toBe(3750) // 25k * 15%
    expect(withMF.accountsByActorId['holding'].tresorerieNette).toBe(66250) // 120k - 3750 - 50k
    expect(withMF.accountsByActorId['dirigeant'].impotRevenu).toBe(15700) // 50k * 31.4%
    expect(withMF.accountsByActorId['dirigeant'].tresorerieNette).toBe(34300)

    // B) Hors régime mère-fille (0 % de détention)
    const withoutMF = runSimulation({
      actors: [CLIENT, SAS, HOLDING, DIRIGEANT],
      ownershipEdges: [],
      flowEdges: flows,
      rules: DEFAULT_FISCAL_RULES,
      scenario: { defaultTaxOption: 'PFU' },
    })

    expect(withoutMF.accountsByActorId['holding'].resultatAvantIS).toBe(120000) // 20k + 100k
    expect(withoutMF.accountsByActorId['holding'].impotSocietes).toBe(25750) // 42500*15% + 77500*25%
    expect(withoutMF.accountsByActorId['holding'].tresorerieNette).toBe(44250) // 120k - 25750 - 50k

    // C) Option fiscale par personne (Barème IR sur le dirigeant malgré PFU par défaut)
    const withBaremePerson = runSimulation({
      actors: [CLIENT, SAS, HOLDING, { ...DIRIGEANT, taxOption: 'BAREME' }],
      ownershipEdges: [
        { id: 'own-mf', ownerId: 'holding', targetId: 'sas', holdingPercent: 100, holdingYears: 2 },
      ],
      flowEdges: flows,
      rules: DEFAULT_FISCAL_RULES,
      scenario: { defaultTaxOption: 'PFU' },
    })
    const divDirigeant = withBaremePerson.fluxResults.find((f) => f.flowId === 'f-div-p')!
    expect(divDirigeant.appliedRules.some((r) => r.ruleId === 'regle-dividendes-bareme')).toBe(true)
    // 50 000 € au Barème IR :
    // PS 18,6 % = 9 300 € sur le flux + IR global sur (50 000 * 0,60 - 3 400 = 26 600 €) = 1 661 €
    // Total impôts personne = 10 961 € -> Net final disponible = 39 039 €
    expect(divDirigeant.totalPrelevements).toBe(9300)
    expect(withBaremePerson.accountsByActorId['dirigeant'].impotRevenu).toBe(10961)
    expect(withBaremePerson.accountsByActorId['dirigeant'].tresorerieNette).toBe(39039)
  })

  it('7. Multi-filiales Mère-Fille par lien (100 % vs 4 %), IR salaires cumulé (1 vs 2 parts) et Clients positifs', () => {
    const cli1: ActorNode = { id: 'cli1', name: 'Client 1', actorType: 'Client', category: 'client', taxRegime: 'IS', baseBalance: 0 }
    const cli2: ActorNode = { id: 'cli2', name: 'Client 2', actorType: 'Client', category: 'client', taxRegime: 'IS', baseBalance: 0 }
    const sasA: ActorNode = { id: 'sasA', name: 'SAS Tech', actorType: 'SAS', category: 'company', taxRegime: 'IS', baseBalance: 0 }
    const sasB: ActorNode = { id: 'sasB', name: 'SAS Conseil', actorType: 'SAS', category: 'company', taxRegime: 'IS', baseBalance: 0 }
    const hold: ActorNode = {
      id: 'hold',
      name: 'Holding Groupe',
      actorType: 'Holding',
      category: 'holding',
      taxRegime: 'IS',
      baseBalance: 0,
      ruleIds: ['regle-mere-fille'],
    }
    const dir: ActorNode = { id: 'dir', name: 'Dirigeant', actorType: 'Compte perso', category: 'person', taxRegime: 'IR', baseBalance: 0, fiscalParts: 1 }

    const sim = runSimulation({
      actors: [cli1, cli2, sasA, sasB, hold, dir],
      ownershipEdges: [
        { id: 'own-a', ownerId: 'hold', targetId: 'sasA', holdingPercent: 100, holdingYears: 3 },
        { id: 'own-b', ownerId: 'hold', targetId: 'sasB', holdingPercent: 4, holdingYears: 3 },
      ],
      flowEdges: [
        { id: 'ca1', sourceId: 'cli1', targetId: 'sasA', flowType: 'CA', inputMode: 'FIXED', amount: 300000 },
        { id: 'ca2', sourceId: 'cli2', targetId: 'sasB', flowType: 'CA', inputMode: 'FIXED', amount: 100000 },
        { id: 'fees', sourceId: 'sasA', targetId: 'hold', flowType: 'MANAGEMENT_FEES', inputMode: 'FIXED', amount: 30000 },
        { id: 'divA', sourceId: 'sasA', targetId: 'hold', flowType: 'DIVIDENDES', inputMode: 'FIXED', amount: 100000 },
        { id: 'divB', sourceId: 'sasB', targetId: 'hold', flowType: 'DIVIDENDES', inputMode: 'FIXED', amount: 2000 },
        { id: 'sal', sourceId: 'sasA', targetId: 'dir', flowType: 'SALAIRE', inputMode: 'FIXED', amount: 60000 },
      ],
      rules: DEFAULT_FISCAL_RULES,
      scenario: { defaultTaxOption: 'PFU' },
    })

    // Clients tous positifs
    expect(sim.accountsByActorId['cli1'].tresorerieNette).toBe(300000)
    expect(sim.accountsByActorId['cli2'].tresorerieNette).toBe(100000)

    // Holding : 30k fees + 5k (QPFC 5 % sur 100k à 100 %) + 2k (100 % sur 2k à 4 %) = 37 000 € -> IS 15 % = 5 550 €
    expect(sim.accountsByActorId['hold'].resultatAvantIS).toBe(37000)
    expect(sim.accountsByActorId['hold'].impotSocietes).toBe(5550)
    expect(sim.fluxResults.find((f) => f.flowId === 'divA')!.mereFilleStatus?.applicable).toBe(true)
    expect(sim.fluxResults.find((f) => f.flowId === 'divB')!.mereFilleStatus?.applicable).toBe(false)

    // Dirigeant : IR appliqué sur le salaire net après abattement 10 % et déduit de la trésorerie nette
    const salFlow = sim.fluxResults.find((f) => f.flowId === 'sal')!
    const dirAcc = sim.accountsByActorId['dir']
    expect(dirAcc.impotRevenu).toBeGreaterThan(0)
    expect(dirAcc.tresorerieNette).toBe(salFlow.montantNetRecu - dirAcc.impotRevenu)

    // Quotient familial 2 parts réduit l'IR
    const sim2Parts = runSimulation({
      actors: [cli1, cli2, sasA, sasB, hold, { ...dir, fiscalParts: 2 }],
      ownershipEdges: [
        { id: 'own-a', ownerId: 'hold', targetId: 'sasA', holdingPercent: 100, holdingYears: 3 },
        { id: 'own-b', ownerId: 'hold', targetId: 'sasB', holdingPercent: 4, holdingYears: 3 },
      ],
      flowEdges: [
        { id: 'ca1', sourceId: 'cli1', targetId: 'sasA', flowType: 'CA', inputMode: 'FIXED', amount: 300000 },
        { id: 'sal', sourceId: 'sasA', targetId: 'dir', flowType: 'SALAIRE', inputMode: 'FIXED', amount: 60000 },
      ],
      rules: DEFAULT_FISCAL_RULES,
      scenario: { defaultTaxOption: 'PFU' },
    })
    expect(sim2Parts.accountsByActorId['dir'].impotRevenu).toBeLessThan(dirAcc.impotRevenu)
  })
})
