/*
 * Barèmes utilisés par le moteur de flux. Un seul fichier à mettre à jour chaque année.
 * Valeurs indicatives (estimations pour décider), à faire valider par l'expert-comptable.
 *
 * Sources principales : CGI art. 219 (IS), 200 A (PFU), 145/216 (mère-fille), 197 (barème IR),
 * 83 (frais pro), BOSS (avantages en nature, titres-restaurant, télétravail), urssaf.fr (PASS).
 */

export const ANNEE_BAREMES = 2026

export const BAREMES = {
  // --- Impôt sur les sociétés (CGI art. 219) ---
  isReduit: 0.15,
  plafondIsReduit: 42_500,
  isNormal: 0.25,

  // --- Dividendes ---
  pfuIr: 0.128, // part IR du prélèvement forfaitaire unique
  psCapital: 0.186, // prélèvements sociaux sur revenus du capital (2026)
  abattementDividendesBareme: 0.4, // option barème : 40 % d'abattement
  quotePartMereFille: 0.05, // 95 % exonérés, 5 % réintégrés à l'IS (détention ≥ 5 %)
  seuilMereFille: 0.05,

  // --- Revenus fonciers ---
  psFoncier: 0.172,
  plafondMicroFoncier: 15_000,
  abattementMicroFoncier: 0.3,

  // --- Barème de l'IR (CGI art. 197) — tranches par part, à mettre à jour chaque année ---
  trancheIr: [
    { jusqua: 11_497, taux: 0 },
    { jusqua: 29_315, taux: 0.11 },
    { jusqua: 83_823, taux: 0.3 },
    { jusqua: 180_294, taux: 0.41 },
    { jusqua: Infinity, taux: 0.45 },
  ],

  // --- Rémunération du président de SAS (assimilé salarié, cadre, sans assurance chômage) ---
  // Estimations moyennes : la réduction générale ne s'applique pas aux mandataires sociaux.
  chargesPatronalesPresident: 0.42,
  chargesSalarialesPresident: 0.22,
  csgCrdsNonDeductible: 0.029 * 0.9825, // réintégrée au net imposable
  abattementFraisPro: 0.1,
  plafondAbattementFraisPro: 14_426,

  // --- Repères ---
  pass: 48_060, // plafond annuel de la sécurité sociale 2026
  csgCrdsEpargneSalariale: 0.097,
} as const

/** IS dû par une société sur un bénéfice imposable (taux réduit PME + taux normal). */
export const impotSocietes = (benefice: number) => {
  const b = Math.max(0, benefice)
  return (
    Math.min(b, BAREMES.plafondIsReduit) * BAREMES.isReduit +
    Math.max(0, b - BAREMES.plafondIsReduit) * BAREMES.isNormal
  )
}

/** IR du foyer au barème progressif (quotient familial simplifié, sans décote ni plafonnement). */
export const impotRevenuFoyer = (revenuImposable: number, parts: number) => {
  const p = Math.max(1, parts)
  const parPart = Math.max(0, revenuImposable) / p
  let impot = 0
  let bas = 0
  for (const { jusqua, taux } of BAREMES.trancheIr) {
    if (parPart > bas) impot += (Math.min(parPart, jusqua) - bas) * taux
    bas = jusqua
  }
  return impot * p
}

/** Taux marginal du foyer pour un revenu imposable donné. */
export const tauxMarginal = (revenuImposable: number, parts: number) => {
  const parPart = Math.max(0, revenuImposable) / Math.max(1, parts)
  return BAREMES.trancheIr.find((t) => parPart <= t.jusqua)?.taux ?? 0.45
}

/** Rémunération du président : du brut annuel vers coût, net et net imposable. */
export const remunerationPresident = (brut: number) => {
  const b = Math.max(0, brut)
  const chargesPatronales = b * BAREMES.chargesPatronalesPresident
  const chargesSalariales = b * BAREMES.chargesSalarialesPresident
  const net = b - chargesSalariales
  const netImposableAvantAbattement = net + b * BAREMES.csgCrdsNonDeductible
  const abattement = Math.min(
    netImposableAvantAbattement * BAREMES.abattementFraisPro,
    BAREMES.plafondAbattementFraisPro
  )
  return {
    brut: b,
    coutEntreprise: b + chargesPatronales,
    chargesPatronales,
    chargesSalariales,
    net,
    netImposable: Math.max(0, netImposableAvantAbattement - abattement),
  }
}

/** Brut annuel nécessaire pour un net annuel donné (président de SAS). */
export const brutDepuisNet = (netAnnuel: number) =>
  Math.max(0, netAnnuel) / (1 - BAREMES.chargesSalarialesPresident)
