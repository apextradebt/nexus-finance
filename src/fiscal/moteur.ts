import { BAREMES, brutDepuisNet, impotRevenuFoyer, impotSocietes, remunerationPresident } from './baremes'
import { AVANTAGES, valeursAvantage, type ImpactAvantage } from './avantages'
import {
  ETAT_NODE_ID,
  type ActeurFlux,
  type FlowModel,
  type FluxCalcule,
  type Leviers,
  type ObjectifFlux,
  type ResultatPersonne,
  type ResultatSimulation,
  type ResultatSociete,
  type SituationPersonnelle,
  type TypeFlux,
} from './types'

/*
 * Moteur de flux annuel : part du chiffre d'affaires de la société de base et suit l'argent
 * (salaires, avantages, management fees, loyers, dividendes) jusqu'aux sociétés et aux personnes,
 * en calculant IS, IR, prélèvements sociaux et cotisations à chaque étape.
 */

export const SITUATION_PAR_DEFAUT: SituationPersonnelle = {
  partsFiscales: 1,
  autresRevenus: 0,
  besoinNetAnnuel: 0,
  optionBareme: false,
  avantages: {},
}

export const modeleVide = (): FlowModel => ({
  version: 1,
  chiffreAffaires: 0,
  chargesExternes: 0,
  parts: {},
  societes: {},
  personnes: {},
  objectif: 'distribuer',
  reserveGroupe: 0,
  leviers: { salaires: {}, prestations: {}, distribution: {}, reserves: {} },
})

export const objectifDe = (model: FlowModel): ObjectifFlux => model.objectif ?? 'distribuer'

/** Salaire brut annuel minimum d'une personne (salaire de base garanti). */
export const salaireBaseBrut = (s: SituationPersonnelle) => brutDepuisNet((s.salaireBaseNetMensuel ?? 0) * 12)

/** Complète un modèle lu sur Nextcloud (champs manquants, ancienne version). */
export const normaliserModele = (m?: Partial<FlowModel> | null): FlowModel => {
  const base = modeleVide()
  if (!m) return base
  return {
    ...base,
    ...m,
    parts: m.parts ?? {},
    societes: m.societes ?? {},
    personnes: m.personnes ?? {},
    leviers: {
      salaires: m.leviers?.salaires ?? {},
      prestations: m.leviers?.prestations ?? {},
      distribution: m.leviers?.distribution ?? {},
      reserves: m.leviers?.reserves ?? {},
    },
  }
}

export const situationDe = (model: FlowModel, id: string): SituationPersonnelle => ({
  ...SITUATION_PAR_DEFAUT,
  ...model.personnes[id],
  avantages: model.personnes[id]?.avantages ?? {},
})

/** Avantages actifs d'une personne, avec leur impact chiffré. */
export const impactsAvantages = (situation: SituationPersonnelle) =>
  AVANTAGES.filter((a) => situation.avantages[a.id]?.actif).map((a) => ({
    avantage: a,
    impact: a.calcul(valeursAvantage(a, situation.avantages[a.id]?.valeurs)),
  }))

const sommeImpacts = (impacts: ImpactAvantage[]): ImpactAvantage =>
  impacts.reduce(
    (t, i) => ({
      coutEntreprise: t.coutEntreprise + i.coutEntreprise,
      avantageEnNature: t.avantageEnNature + i.avantageEnNature,
      imposableSeulement: t.imposableSeulement + i.imposableSeulement,
      assietteCsg: t.assietteCsg + i.assietteCsg,
      revenusFonciers: t.revenusFonciers + i.revenusFonciers,
      valeurPerso: t.valeurPerso + i.valeurPerso,
    }),
    {
      coutEntreprise: 0,
      avantageEnNature: 0,
      imposableSeulement: 0,
      assietteCsg: 0,
      revenusFonciers: 0,
      valeurPerso: 0,
    }
  )

/** Société de base : celle choisie, sinon Nexus, sinon la première société opérationnelle. */
export const societeDeBase = (acteurs: ActeurFlux[], model: FlowModel) => {
  const choisie = acteurs.find((a) => a.id === model.baseNodeId && (a.role === 'societe' || a.role === 'holding'))
  return (
    choisie ??
    acteurs.find((a) => a.role === 'societe' && /nexus/i.test(a.id + a.nom)) ??
    acteurs.find((a) => a.role === 'societe')
  )
}

/** Leviers « sans optimisation » : ni salaire, ni prestations, tout est distribué, sans avantages. */
export const leviersNeutres = (acteurs: ActeurFlux[]): Leviers => ({
  salaires: {},
  prestations: {},
  reserves: {},
  distribution: Object.fromEntries(
    acteurs.filter((a) => a.role === 'societe' || a.role === 'holding' || a.role === 'sci').map((a) => [a.id, 1])
  ),
})

export const sansAvantages = (model: FlowModel): FlowModel => ({
  ...model,
  personnes: Object.fromEntries(
    Object.entries(model.personnes).map(([id, s]) => [id, { ...s, avantages: {} }])
  ),
})

export function simuler(acteurs: ActeurFlux[], model: FlowModel): ResultatSimulation {
  const alertes: string[] = []
  const parId = new Map(acteurs.map((a) => [a.id, a]))
  const base = societeDeBase(acteurs, model)
  const entreprises = acteurs.filter((a) => a.role === 'societe' || a.role === 'holding' || a.role === 'sci')
  const personnes = acteurs.filter((a) => a.role === 'personne')
  const flux = new Map<string, FluxCalcule>()

  const ajouterFlux = (source: string, target: string, type: TypeFlux, montant: number, label: string) => {
    if (!(montant > 0.5)) return
    if (!parId.has(source) && source !== 'client-input') return
    if (!parId.has(target) && target !== ETAT_NODE_ID) return
    const cle = `${source}>${target}>${type}`
    const exist = flux.get(cle)
    if (exist) exist.montant += montant
    else flux.set(cle, { id: `flux-${cle}`, source, target, type, montant, label })
  }

  // Comptes des sociétés
  const comptes = new Map(
    entreprises.map((e) => [
      e.id,
      {
        produits: 0,
        charges: 0,
        dividendesRecus: 0,
        dividendesExoneres: 0, // part éligible au régime mère-fille
        cotisations: 0,
      },
    ])
  )
  // Comptes des personnes
  const perso = new Map(
    personnes.map((p) => [
      p.id,
      {
        salaireNetCash: 0,
        netImposableSalaires: 0,
        cotisations: 0,
        dividendes: 0,
        foncierReel: 0, // quote-part de SCI à l'IR
        foncierMicro: 0, // loyer de bureau à domicile
        imposableSeulement: 0,
        assietteCsg: 0,
        valeurAvantages: 0,
      },
    ])
  )

  // Parts : détenteurs de chaque société (fractions 0–1)
  const detenteurs = (societeId: string) =>
    Object.entries(model.parts[societeId] ?? {})
      .filter(([h, pct]) => pct > 0 && parId.has(h) && h !== societeId)
      .map(([h, pct]) => ({ id: h, part: pct / 100 }))

  for (const e of entreprises) {
    const total = detenteurs(e.id).reduce((s, d) => s + d.part, 0)
    if (total > 1.0001) alertes.push(`${e.nom} : les parts dépassent 100 % (${Math.round(total * 100)} %).`)
  }

  // 1. Chiffre d'affaires et charges de la société de base
  if (!base) alertes.push('Aucune société opérationnelle : ajoute une société (ex. Nexus SAS) dans l’arborescence.')
  if (base) {
    const c = comptes.get(base.id)!
    c.produits += Math.max(0, model.chiffreAffaires)
    c.charges += Math.max(0, model.chargesExternes)
    ajouterFlux('client-input', base.id, 'ca', model.chiffreAffaires, "Chiffre d'affaires")
  }

  // Autres sociétés : résultat estimé, charges propres
  for (const e of entreprises) {
    const p = model.societes[e.id] ?? {}
    const c = comptes.get(e.id)!
    if (e.id !== base?.id && e.role === 'societe' && p.resultatAvantIs) c.produits += p.resultatAvantIs
    if (p.chargesPropres) c.charges += p.chargesPropres
  }

  // 2. Rémunérations et avantages des dirigeants
  for (const p of personnes) {
    const s = situationDe(model, p.id)
    const employeur = s.dirigeantDe && comptes.has(s.dirigeantDe) ? s.dirigeantDe : undefined
    if (!employeur) {
      if ((s.salaireBaseNetMensuel ?? 0) > 0)
        alertes.push(`${p.nom} : choisis la société qui verse son salaire de base (fiche associé).`)
      continue
    }
    const avantages = sommeImpacts(impactsAvantages(s).map((x) => x.impact))
    // Salaire de base garanti en net, même quand un avantage en nature alourdit les cotisations
    const brutBase = brutDepuisNet(
      (s.salaireBaseNetMensuel ?? 0) * 12 + (s.salaireBaseNetMensuel ? avantages.avantageEnNature * BAREMES.chargesSalarialesPresident : 0)
    )
    const brut = Math.max(brutBase, model.leviers.salaires[p.id] ?? 0)
    if (brut <= 0 && avantages.coutEntreprise <= 0) continue
    if (brut <= 0 && s.avantages['titres-restaurant']?.actif)
      alertes.push(`${p.nom} : les titres-restaurant demandent un mandat rémunéré par un salaire.`)

    const r = remunerationPresident(brut + avantages.avantageEnNature)
    const c = comptes.get(employeur)!
    const coutPaie = r.coutEntreprise - avantages.avantageEnNature
    c.charges += coutPaie + avantages.coutEntreprise
    c.cotisations += r.chargesPatronales + r.chargesSalariales

    const pp = perso.get(p.id)!
    pp.salaireNetCash += r.net - avantages.avantageEnNature
    pp.netImposableSalaires += r.netImposable
    pp.cotisations += r.chargesPatronales + r.chargesSalariales
    pp.imposableSeulement += avantages.imposableSeulement
    pp.assietteCsg += avantages.assietteCsg
    pp.foncierMicro += avantages.revenusFonciers
    pp.valeurAvantages += avantages.valeurPerso - avantages.revenusFonciers

    ajouterFlux(employeur, p.id, 'salaire', r.net - avantages.avantageEnNature, 'Salaire net')
    ajouterFlux(employeur, p.id, 'avantage', avantages.valeurPerso, 'Avantages')
    ajouterFlux(employeur, ETAT_NODE_ID, 'impot', r.chargesPatronales + r.chargesSalariales, 'Cotisations')
  }

  // 3. Management fees et loyers payés par la société de base
  for (const e of entreprises) {
    const p = model.societes[e.id] ?? {}
    if (!base || e.id === base.id) continue
    if (e.role === 'holding' && p.facturePrestations !== false) {
      const fees = Math.max(0, model.leviers.prestations[e.id] ?? 0)
      if (fees > 0) {
        comptes.get(base.id)!.charges += fees
        comptes.get(e.id)!.produits += fees
        ajouterFlux(base.id, e.id, 'prestations', fees, 'Management fees')
      }
    }
    if (e.role === 'sci' && (p.loyerAnnuel ?? 0) > 0) {
      comptes.get(base.id)!.charges += p.loyerAnnuel!
      comptes.get(e.id)!.produits += p.loyerAnnuel!
      ajouterFlux(base.id, e.id, 'loyer', p.loyerAnnuel!, 'Loyer')
    }
  }

  // 4. Résultat, IS et dividendes, des filiales vers les sociétés mères
  const resultats: Record<string, ResultatSociete> = {}
  const enCours = new Set<string>()
  const traiter = (id: string) => {
    if (resultats[id] || enCours.has(id)) {
      if (enCours.has(id)) alertes.push('Détention circulaire dans les parts : un des cycles est ignoré.')
      return
    }
    enCours.add(id)
    // Les sociétés détenues par celle-ci d'abord (elles lui versent des dividendes)
    for (const filiale of entreprises) {
      if (filiale.id !== id && (model.parts[filiale.id]?.[id] ?? 0) > 0) traiter(filiale.id)
    }
    const e = parId.get(id)!
    const p = model.societes[id] ?? {}
    const c = comptes.get(id)!
    const sciIr = e.role === 'sci' && (p.regimeSci ?? 'IR') === 'IR'
    const amortissement = e.role === 'sci' && !sciIr ? Math.max(0, p.amortissement ?? 0) : 0
    const resultatAvantIs = c.produits + c.dividendesRecus - c.charges - amortissement
    const holders = detenteurs(id)

    let is = 0
    let verses = 0
    if (sciIr) {
      // Transparence fiscale : le résultat est imposé chez les associés, au prorata des parts
      for (const h of holders) {
        const quote = resultatAvantIs * h.part
        verses += Math.max(0, quote)
        const role = parId.get(h.id)!.role
        if (role === 'personne') perso.get(h.id)!.foncierReel += quote
        else comptes.get(h.id)!.produits += quote
        ajouterFlux(id, h.id, 'foncier', quote, 'Résultat foncier')
      }
    } else {
      const imposable = resultatAvantIs - c.dividendesExoneres * (1 - BAREMES.quotePartMereFille)
      is = impotSocietes(imposable)
      const net = resultatAvantIs - is
      let distribuable: number
      if (objectifDe(model) === 'distribuer') {
        // Les associés ne touchent que leur salaire : les holdings gardent tout ; les autres
        // sociétés gardent leur réserve et font remonter le reste à leurs associés (les holdings)
        // Les associés ne touchent que leur salaire : les holdings gardent tout. Une société détenue
        // en direct par des personnes ne verse aucun dividende (elles le toucheraient) ; ce qui dépasse
        // sa réserve remonte aux holdings par management fees.
        const personnesDirectes = holders.filter((h) => parId.get(h.id)!.role === 'personne')
        const garde =
          e.role === 'holding' || personnesDirectes.length
            ? Infinity
            : Math.max(id === base?.id ? model.reserveGroupe ?? 0 : 0, p.reserveMinimum ?? 0)
        distribuable = Math.max(0, net - garde)
        if (personnesDirectes.length && id === base?.id)
          alertes.push(
            `${e.nom} est détenue en direct par ${personnesDirectes.map((h) => parId.get(h.id)!.nom).join(', ')} : pas de dividendes (ils les toucheraient). Le surplus remonte aux holdings par management fees. Pour remonter aussi par dividendes (≈ 1,25 % d'impôt), il faudrait apporter ces parts aux holdings.`
          )
      } else {
        const taux = Math.min(1, Math.max(0, model.leviers.distribution[id] ?? 0))
        distribuable = Math.max(0, net) * taux
      }
      for (const h of holders) {
        const montant = distribuable * h.part
        if (montant <= 0) continue
        verses += montant
        const role = parId.get(h.id)!.role
        if (role === 'personne') perso.get(h.id)!.dividendes += montant
        else {
          const ch = comptes.get(h.id)!
          ch.dividendesRecus += montant
          if (h.part >= BAREMES.seuilMereFille) ch.dividendesExoneres += montant
        }
        ajouterFlux(id, h.id, 'dividende', montant, 'Dividendes')
      }
      if (distribuable > 0 && holders.length === 0)
        alertes.push(`${e.nom} : aucun associé renseigné, les dividendes restent dans la société.`)
      ajouterFlux(id, ETAT_NODE_ID, 'impot', is, 'IS')
    }

    resultats[id] = {
      id,
      nom: e.nom,
      role: e.role,
      produits: c.produits + c.dividendesRecus,
      charges: c.charges + amortissement,
      resultatAvantIs,
      is,
      dividendesVerses: verses,
      tresorerieConservee: sciIr ? 0 : resultatAvantIs - is - verses,
    }
    enCours.delete(id)
  }
  for (const e of entreprises) traiter(e.id)

  // 5. Impôt des personnes
  const resPersonnes: Record<string, ResultatPersonne> = {}
  for (const p of personnes) {
    const s = situationDe(model, p.id)
    const pp = perso.get(p.id)!
    const foncierMicroImposable =
      pp.foncierMicro <= BAREMES.plafondMicroFoncier ? pp.foncierMicro * (1 - BAREMES.abattementMicroFoncier) : pp.foncierMicro
    const foncierImposable = Math.max(0, pp.foncierReel) + foncierMicroImposable
    const dividendesBareme = s.optionBareme ? pp.dividendes * (1 - BAREMES.abattementDividendesBareme) : 0
    const revenuBareme = pp.netImposableSalaires + pp.imposableSeulement + foncierImposable + dividendesBareme
    const irBareme =
      impotRevenuFoyer(s.autresRevenus + revenuBareme, s.partsFiscales) - impotRevenuFoyer(s.autresRevenus, s.partsFiscales)
    const irPfu = s.optionBareme ? 0 : pp.dividendes * BAREMES.pfuIr
    const ir = Math.max(0, irBareme) + irPfu
    const ps =
      pp.dividendes * BAREMES.psCapital +
      foncierImposable * BAREMES.psFoncier +
      pp.assietteCsg * BAREMES.csgCrdsEpargneSalariale
    const netDisponible =
      pp.salaireNetCash + pp.dividendes + pp.foncierReel + pp.foncierMicro + pp.valeurAvantages - ir - ps
    ajouterFlux(p.id, ETAT_NODE_ID, 'impot', ir + ps, 'IR + prélèvements sociaux')
    resPersonnes[p.id] = {
      id: p.id,
      nom: p.nom,
      salaireNet: pp.salaireNetCash,
      dividendesNets: pp.dividendes,
      revenusFonciersNets: pp.foncierReel + pp.foncierMicro,
      avantagesValeur: pp.valeurAvantages,
      ir,
      prelevementsSociaux: ps,
      cotisations: pp.cotisations,
      netDisponible,
      besoinNetAnnuel: s.besoinNetAnnuel,
      manque: Math.max(0, s.besoinNetAnnuel - netDisponible),
    }
    if (s.besoinNetAnnuel > 0 && netDisponible + 1 < s.besoinNetAnnuel)
      alertes.push(`${p.nom} : besoin de ${Math.round(s.besoinNetAnnuel).toLocaleString('fr-FR')} € non couvert.`)
  }

  // 6. Totaux
  const sR = Object.values(resultats)
  const sP = Object.values(resPersonnes)
  const is = sR.reduce((t, r) => t + r.is, 0)
  const ir = sP.reduce((t, r) => t + r.ir, 0)
  const prelevementsSociaux = sP.reduce((t, r) => t + r.prelevementsSociaux, 0)
  const cotisations = [...comptes.values()].reduce((t, c) => t + c.cotisations, 0)
  const netEntreprises = sR.reduce((t, r) => t + r.tresorerieConservee, 0)
  const netPersonnes = sP.reduce((t, r) => t + r.netDisponible, 0)
  const richesse =
    Math.max(0, model.chiffreAffaires - model.chargesExternes) +
    entreprises.reduce((t, e) => t + (e.id !== base?.id && e.role === 'societe' ? model.societes[e.id]?.resultatAvantIs ?? 0 : 0), 0)
  const totalPrelevements = is + ir + prelevementsSociaux + cotisations

  if (objectifDe(model) === 'distribuer' && base && (model.reserveGroupe ?? 0) > 0) {
    const garde = resultats[base.id]?.tresorerieConservee ?? 0
    if (garde + 100 < (model.reserveGroupe ?? 0))
      alertes.push(
        `${base.nom} ne peut garder que ${Math.round(Math.max(0, garde)).toLocaleString('fr-FR')} € sur les ${Math.round(model.reserveGroupe ?? 0).toLocaleString('fr-FR')} € de réserve demandés.`
      )
  }
  if ((model.leviers && Object.values(model.leviers.prestations).some((v) => v > 0)))
    alertes.push(
      'Management fees : à justifier par des prestations réelles et un prix de marché (sinon acte anormal de gestion).'
    )

  return {
    flux: [...flux.values()],
    societes: resultats,
    personnes: resPersonnes,
    totaux: {
      reserveVisee: objectifDe(model) === 'distribuer' ? Math.max(0, model.reserveGroupe ?? 0) : 0,
      reserveManquante:
        objectifDe(model) === 'distribuer' && base
          ? Math.max(0, (model.reserveGroupe ?? 0) - (resultats[base.id]?.tresorerieConservee ?? 0))
          : 0,
      reserveExcedent:
        objectifDe(model) === 'distribuer' && base
          ? Math.max(0, (resultats[base.id]?.tresorerieConservee ?? 0) - (model.reserveGroupe ?? 0))
          : 0,
      holdings: sR.filter((r) => r.role === 'holding').reduce((t, r) => t + r.tresorerieConservee, 0),
      is,
      ir,
      prelevementsSociaux,
      cotisations,
      totalPrelevements,
      netEntreprises,
      netPersonnes,
      netGroupe: netEntreprises + netPersonnes,
      tauxGlobal: richesse > 0 ? totalPrelevements / richesse : 0,
    },
    alertes,
  }
}
