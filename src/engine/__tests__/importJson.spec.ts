import { describe, expect, it } from 'vitest'
import { DEFAULT_FISCAL_RULES } from '../../data/fiscalRulesCatalog'
import {
  buildSimulationInputFromArborescence,
  exportArborescenceToScenarioJson,
  parseAndHydrateScenarioJson,
  runSimulation,
} from '..'

describe('Import / Export JSON de scénarios et règles par acteur', () => {
  it('1. Hydrate actors/ownerships/flows, calcule auto-layout vertical et exécute le cas 200k€', () => {
    const raw = JSON.stringify({
      scenario: { defaultTaxOption: 'PFU' },
      actors: [
        { id: 'cli', name: 'Clients', type: 'Client' },
        { id: 'sas', name: 'SAS Op', type: 'SAS' },
        { id: 'hold', name: 'Holding', type: 'Holding', rules: ['mere-fille'] },
        { id: 'perso', name: 'Dirigeant', type: 'Compte perso', taxOption: 'PFU' },
      ],
      ownerships: [{ from: 'hold', to: 'sas', percent: 100, years: 2 }],
      flows: [
        { sourceId: 'cli', targetId: 'sas', flowType: 'CA', amount: 200000 },
        { sourceId: 'sas', targetId: 'hold', flowType: 'MANAGEMENT_FEES', amount: 20000 },
        { sourceId: 'sas', targetId: 'hold', flowType: 'DIVIDENDES', amount: 100000 },
        { sourceId: 'hold', targetId: 'perso', flowType: 'DIVIDENDES', amount: 50000 },
      ],
    })

    const res = parseAndHydrateScenarioJson(raw, DEFAULT_FISCAL_RULES)
    expect(res.ok).toBe(true)
    if (!res.ok) return

    // Auto-layout vertical : Personne (y=40) < Holding (y=225) < SAS (y=410) < Client (y=595)
    const byId = new Map(res.nodes.map((n) => [n.id, n]))
    expect(byId.get('perso')!.position.y).toBeLessThan(byId.get('hold')!.position.y)
    expect(byId.get('hold')!.position.y).toBeLessThan(byId.get('sas')!.position.y)
    expect(byId.get('sas')!.position.y).toBeLessThan(byId.get('cli')!.position.y)

    // Règle résolue par mot-clé sur Holding
    expect(byId.get('hold')!.ruleIds).toContain('regle-mere-fille')

    // Exécution simulation complète
    const simInput = buildSimulationInputFromArborescence(
      res.nodes,
      res.edges,
      [],
      DEFAULT_FISCAL_RULES,
      res.scenarioParams,
    )
    const sim = runSimulation(simInput)
    expect(sim.accountsByActorId['sas'].tresorerieNette).toBe(39250)
    expect(sim.accountsByActorId['hold'].impotSocietes).toBe(3750)
    expect(sim.accountsByActorId['hold'].tresorerieNette).toBe(66250)
    expect(sim.accountsByActorId['perso'].tresorerieNette).toBe(34300)

    // Round-trip export -> re-import
    const exported = exportArborescenceToScenarioJson(
      res.nodes,
      res.edges,
      [],
      res.scenarioParams,
    )
    const reimported = parseAndHydrateScenarioJson(exported, DEFAULT_FISCAL_RULES)
    expect(reimported.ok).toBe(true)
  })

  it('2. Renvoie une erreur explicite si JSON invalide ou acteur référencé manquant', () => {
    const badSyntax = parseAndHydrateScenarioJson('{ invalid', DEFAULT_FISCAL_RULES)
    expect(badSyntax.ok).toBe(false)

    const missingRef = parseAndHydrateScenarioJson(
      JSON.stringify({
        actors: [{ id: 'sas', name: 'SAS', type: 'SAS' }],
        flows: [{ sourceId: 'sas', targetId: 'inconnu', flowType: 'DIVIDENDES', amount: 10000 }],
      }),
      DEFAULT_FISCAL_RULES,
    )
    expect(missingRef.ok).toBe(false)
    if (!missingRef.ok) {
      expect(missingRef.error).toContain('inconnu')
    }
  })

  it('3. Désactiver une règle IS sur un acteur met son IS à 0 € immédiatement', () => {
    const res = parseAndHydrateScenarioJson(
      JSON.stringify({
        actors: [
          { id: 'cli', name: 'Clients', type: 'Client' },
          {
            id: 'sas',
            name: 'SAS',
            type: 'SAS',
            ruleOverrides: { 'regle-is-reduit': false },
          },
        ],
        flows: [{ sourceId: 'cli', targetId: 'sas', flowType: 'CA', amount: 100000 }],
      }),
      DEFAULT_FISCAL_RULES,
    )
    expect(res.ok).toBe(true)
    if (!res.ok) return

    const sim = runSimulation(
      buildSimulationInputFromArborescence(
        res.nodes,
        res.edges,
        [],
        DEFAULT_FISCAL_RULES,
        res.scenarioParams,
      ),
    )
    expect(sim.accountsByActorId['sas'].impotSocietes).toBe(0)
    expect(sim.accountsByActorId['sas'].tresorerieNette).toBe(100000)
  })
})
