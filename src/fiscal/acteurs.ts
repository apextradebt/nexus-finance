import type { ArborescenceNode, CompanyEntity } from '../types/company'
import type { ActeurFlux, RoleActeur } from './types'

/** Rôle fiscal d'un bloc de l'arborescence (personne, holding, société, SCI). */
export const roleDuBloc = (n: ArborescenceNode, e?: CompanyEntity): RoleActeur => {
  if (n.id === 'client-input' || n.category === 'client') return 'autre'
  if (n.category === 'person' || e?.type === 'Compte perso') return 'personne'
  if (e?.type === 'Holding' || n.category === 'holding') return 'holding'
  if (e?.type === 'SCI' || /\bSCI\b/i.test(`${n.badge} ${n.label}`)) return 'sci'
  if (n.category === 'company' || e) return 'societe'
  return 'autre'
}

export const acteursDepuisArborescence = (
  nodes: ArborescenceNode[],
  entities: CompanyEntity[]
): ActeurFlux[] =>
  nodes
    .map((n) => {
      const e = entities.find((x) => x.id === (n.entityId ?? n.id))
      return { id: n.id, nom: e?.name ?? n.label, role: roleDuBloc(n, e) }
    })
    .filter((a) => a.role !== 'autre')
