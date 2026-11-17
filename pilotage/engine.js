/* Moteur fiscal du simulateur « Pilotage Nexus » : une SAS, deux associés (Tom et Remi),
 * chacun avec sa holding personnelle. Règles françaises simplifiées, chiffres 2025-2026 (voir P).
 * Utilisable dans le navigateur (window.Engine) et dans Node (module.exports). */
(function (root) {
  "use strict";

  const P = {
    PASS: 48060,            // plafond annuel de la Sécurité sociale 2026
    SMIC_H: 12.02,          // SMIC horaire brut au 01/01/2026
    HEURES_TRIMESTRE: 150,  // 150 h × SMIC = 1 trimestre validé
    IS_LOW: 0.15, IS_LOW_CAP: 42500, IS: 0.25,
    PFU: 0.314, PFU_IR: 0.128, PS_MOB: 0.186, PS_FONCIER: 0.172,
    QP_MERE_FILLE: 0.05,
    // Président / DG de SAS (assimilé salarié, sans chômage) : taux moyens estimés
    EMP_A: 0.42, SAL_A: 0.22,   // part du salaire jusqu'à 1 PASS
    EMP_B: 0.40, SAL_B: 0.21,   // part au-delà
    CSG_NON_DED: 0.029 * 0.9825,
    ABATT_MIN: 504, ABATT_MAX: 14426,
    IR: [[11497, 0], [29315, 0.11], [83823, 0.30], [180294, 0.41], [Infinity, 0.45]],
    QF_DEMI_PART: 1791,
    DECOTE_SEUL: [1964, 889], DECOTE_COUPLE: [3249, 1470], DECOTE_TAUX: 0.4525,
    TELETRAVAIL_JOUR: 2.70, TELETRAVAIL_MOIS_MAX: 59.40,
    // Barème kilométrique 2025 : [≤5000 km, 5001-20000 (a), (b), >20000]
    IK: { 3: [0.529, 0.316, 1065, 0.370], 4: [0.606, 0.340, 1330, 0.407], 5: [0.636, 0.357, 1395, 0.427],
          6: [0.665, 0.374, 1457, 0.447], 7: [0.697, 0.394, 1515, 0.470] },
    IK_ELEC: 1.20,
    PLAFOND_VP: { ev: 30000, phev: 20300, hyb: 18300, therm: 9900 },
    AEN_EV_ABATT: 0.70, AEN_EV_MAX: 4582,
    CADEAU_TVA_MAX: 73,
    PETIT_MATERIEL_HT: 500,
    INTER_MAX_PASS: 0.75, ABOND_MAX_PASS: 0.08, CSG_EPARGNE: 0.097,
    NOTAIRE: 0.08, PART_BATI: 0.85, AMORT_BATI_ANS: 30,
  };

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const pos = (x) => Math.max(0, x);
  const fr = (n) => Math.round(n).toLocaleString("fr-FR").replace(/[  ]/g, " ");

  function impotSociete(base, tauxReduit) {
    if (base <= 0) return 0;
    if (!tauxReduit) return base * P.IS;
    return Math.min(base, P.IS_LOW_CAP) * P.IS_LOW + pos(base - P.IS_LOW_CAP) * P.IS;
  }
  function bareme(revenu, parts) {
    const q = revenu / parts; let impot = 0, bas = 0;
    for (const [haut, taux] of P.IR) { if (q > bas) impot += (Math.min(q, haut) - bas) * taux; bas = haut; }
    return impot * parts;
  }
  function partsFiscales(couple, enfants) {
    const base = couple ? 2 : 1, k = Math.max(0, Math.floor(enfants || 0));
    return { base, parts: base + Math.min(k, 2) * 0.5 + Math.max(0, k - 2) };
  }
  function impotRevenu(revenu, couple, enfants) {
    if (revenu <= 0) return 0;
    const { base, parts } = partsFiscales(couple, enfants);
    let ir = Math.max(bareme(revenu, parts), bareme(revenu, base) - (parts - base) * 2 * P.QF_DEMI_PART);
    const [seuil, forfait] = couple ? P.DECOTE_COUPLE : P.DECOTE_SEUL;
    if (ir < seuil) ir = pos(ir - (forfait - P.DECOTE_TAUX * ir));
    return ir;
  }
  function tmi(revenu, couple, enfants) {
    const q = revenu / partsFiscales(couple, enfants).parts;
    for (const [haut, taux] of P.IR) if (q <= haut) return taux;
    return 0.45;
  }
  function cotisations(brut) {
    const a = Math.min(pos(brut), P.PASS), b = pos(brut - P.PASS);
    return { patronales: a * P.EMP_A + b * P.EMP_B, salariales: a * P.SAL_A + b * P.SAL_B, csgNonDed: pos(brut) * P.CSG_NON_DED };
  }
  const trimestres = (brut) => clamp(Math.floor(pos(brut) / (P.HEURES_TRIMESTRE * P.SMIC_H)), 0, 4);
  function indemnitesKm(km, cv, electrique) {
    km = pos(km); const t = P.IK[clamp(Math.round(cv || 5), 3, 7)];
    return (km <= 5000 ? km * t[0] : km <= 20000 ? km * t[1] + t[2] : km * t[3]) * (electrique ? P.IK_ELEC : 1);
  }
  function mensualite(capital, taux, ans) {
    const n = Math.round(ans * 12), r = taux / 12;
    if (capital <= 0 || n <= 0) return 0;
    return r === 0 ? capital / n : capital * r / (1 - Math.pow(1 + r, -n));
  }
  function pretAnnee1(capital, taux, ans) {
    const m = mensualite(capital, taux, ans), r = taux / 12; let crd = capital, interets = 0;
    for (let i = 0; i < 12 && crd > 0; i++) { const it = crd * r; interets += it; crd -= (m - it); }
    return { mensualite: m, interets, capitalRembourse: capital - pos(crd) };
  }

  const IDS = ["tom", "remi"];
  const NOMS = { tom: "Tom", remi: "Remi" };
  const SOCIETE = {
    ca: 260000, charges: 80000, reserveSAS: 30000, tauxReduitSAS: true, dividendesPct: 0.5,
    cadeauxNb: 10, cadeauxPrixTTC: 60, aSalarie: false,
    locauxMode: "aucun", loyerLocauxHT: 18000,
    sciPrix: 420000, sciTravaux: 30000, sciApport: 90000, sciTaux: 0.037, sciDuree: 20, sciCharges: 7000, sciLoyerPro: 24000,
    sciProprio: "holdings", sciRegime: "is", sciTiersMois: 0,
    poidsBloque: 0.686, retraite4T: true, autoriserHolding: true, salairesEgaux: true,
  };
  const ASSOCIE = {
    partCapital: 0.5, salaireBrut: 36000, holding: true, holdingFrais: 2000, redistribPct: 0.3, optionBareme: false,
    couple: false, enfants: 0, autresRevenus: 0, besoinNet: 24000,
    logement: "perso", loyerPersoMois: 1000, loyerFonctionMois: 1100, loyerSciMois: 1100,
    voitureMode: "ik", km: 8000, cv: 5, voitureElec: true, voitureLoyerTTC: 6600, voitureAssurTTC: 1200, voiturePrix: 38000,
    voitureType: "ev", usagePrive: true, recharge: false, voiturePersoCout: 7800,
    telephoneTTC: 1100, telephoneSAS: true, ordiTTC: 2400, ordiSAS: true, autreMaterielTTC: 600, autreSAS: true,
    forfaitMoisTTC: 55, forfaitSAS: true, teletravailJours: 2, repasParMois: 3, repasPrixTTC: 45,
    interessement: 0, abondement: 0,
  };
  function normaliser(S) {
    const s = Object.assign({}, SOCIETE, S);
    const src = (S && S.associes) || {};
    s.associes = {};
    for (const id of IDS) s.associes[id] = Object.assign({}, ASSOCIE, src[id], { id, nom: NOMS[id] });
    s.benefice = s.ca - s.charges;
    return s;
  }

  // Ce que Nexus paie pour un associé : une ligne par avantage, avec son prix
  function paquetAssocie(p, s, L, alertes) {
    const n = p.nom, o = { ik: 0, voitureSAS: 0, voitureReintegre: 0, aenVoiture: 0, aenLogement: 0, voiturePerso: 0, materielDeduction: 0,
      materielPerso: 0, teletravail: 0, repasHT: 0, logementSAS: 0, logementPerso: 0, loyerVersSci: 0, inter: 0, abond: 0, paquet: [] };
    const add = (l) => { o.paquet.push(l); L.push(Object.assign({ pour: n }, l)); };

    for (const [label, kp, ks] of [["Téléphone pro", "telephoneTTC", "telephoneSAS"], ["Ordinateur", "ordiTTC", "ordiSAS"], ["Écran, bureau, chaise", "autreMaterielTTC", "autreSAS"]]) {
      const ttc = pos(p[kp]); if (!ttc) continue;
      if (p[ks]) {
        const ht = ttc / 1.2; o.materielDeduction += ht < P.PETIT_MATERIEL_HT ? ht : ht / 3;
        add({ cle: ks, poste: label, unite: "achat", prix: ttc, payeur: "Nexus", coutNexus: ht, imposable: 0, statut: "ok",
          regle: (ht < P.PETIT_MATERIEL_HT ? "Déduit en une fois" : "Amorti sur 3 ans") + ", TVA récupérée. Usage privé raisonnable : pas d'avantage en nature." });
      } else {
        o.materielPerso += ttc / 3;
        add({ cle: ks, poste: label, unite: "achat", prix: ttc, payeur: n, coutNexus: 0, imposable: 0, statut: "ok", regle: "Payé par lui avec son net, sans TVA récupérée." });
      }
    }
    const forfait = pos(p.forfaitMoisTTC) * 12;
    if (forfait > 0) {
      if (p.forfaitSAS) { o.materielDeduction += forfait / 1.2; add({ cle: "forfaitSAS", poste: "Forfaits mobile et internet", unite: "an", prix: forfait, payeur: "Nexus", coutNexus: forfait / 1.2, imposable: 0, statut: "ok", regle: "Contrat au nom de Nexus, TVA récupérée." }); }
      else { o.materielPerso += forfait; add({ cle: "forfaitSAS", poste: "Forfaits mobile et internet", unite: "an", prix: forfait, payeur: n, coutNexus: 0, imposable: 0, statut: "ok", regle: "Payés par lui." }); }
    }

    if (p.voitureMode === "ik") {
      o.ik = indemnitesKm(p.km, p.cv, p.voitureElec); o.voiturePerso = p.voiturePersoCout;
      add({ cle: "voiture", poste: "Indemnités kilométriques", unite: "an", prix: o.ik, payeur: "Nexus", coutNexus: o.ik, imposable: 0, statut: "cond",
        regle: `Sa voiture perso, ${fr(p.km)} km pro, barème ${p.cv >= 7 ? "7 CV et +" : p.cv + " CV"}${p.voitureElec ? " +20 % électrique" : ""}. Journal de bord obligatoire. Sa voiture lui coûte ${fr(p.voiturePersoCout)} €/an.` });
    } else if (p.voitureMode === "fonction") {
      o.voitureSAS = p.voitureLoyerTTC + p.voitureAssurTTC;
      const plafond = P.PLAFOND_VP[p.voitureType] || P.PLAFOND_VP.therm;
      o.voitureReintegre = p.voitureLoyerTTC * (p.voiturePrix > plafond ? 1 - plafond / p.voiturePrix : 0);
      if (p.usagePrive) {
        let aen = (p.recharge ? 0.40 : 0.30) * o.voitureSAS;
        if (p.voitureType === "ev") aen -= Math.min(aen * P.AEN_EV_ABATT, P.AEN_EV_MAX);
        o.aenVoiture = pos(aen);
      }
      add({ cle: "voiture", poste: "Voiture de fonction", unite: "an", prix: o.voitureSAS, payeur: "Nexus", coutNexus: o.voitureSAS, imposable: o.aenVoiture, statut: "ok",
        regle: `LLD + assurance, TVA non récupérable, déduction plafonnée à ${fr(plafond)} € de prix${o.voitureReintegre > 0 ? ` (${fr(o.voitureReintegre)} € réintégrés)` : ""}. ` +
          (p.usagePrive ? `Usage privé : avantage en nature de ${fr(o.aenVoiture)} €/an${p.voitureType === "ev" ? " après abattement électrique" : ""}.` : "Sans usage privé : elle reste au bureau le soir.") });
      if (p.voitureType !== "ev") alertes.push({ niveau: "cond", texte: `${n} : voiture thermique ou hybride, taxes annuelles CO₂ et polluants en plus (non comptées).` });
    } else {
      o.voiturePerso = p.voiturePersoCout;
      add({ cle: "voiture", poste: "Voiture", unite: "an", prix: o.voiturePerso, payeur: n, coutNexus: 0, imposable: 0, statut: "ok", regle: "Sa voiture perso, trajets pro non remboursés." });
    }

    const logementOk = p.logement !== "sci" || s.locauxMode === "sci";
    const logement = logementOk ? p.logement : "perso";
    if (logement === "fonction") {
      o.logementSAS = pos(p.loyerFonctionMois) * 12; o.aenLogement = o.logementSAS;
      add({ cle: "logement", poste: "Logement de fonction", unite: "an", prix: o.logementSAS, payeur: "Nexus", coutNexus: o.logementSAS, imposable: o.aenLogement, statut: "cond",
        regle: "Nexus paie le loyer. Avantage en nature égal au loyer, soumis à cotisations et à l'impôt. L'autre associé doit l'approuver." });
    } else if (logement === "sci") {
      o.logementPerso = pos(p.loyerSciMois) * 12; o.loyerVersSci = o.logementPerso;
      add({ cle: "logement", poste: "Logement dans le bâtiment de la SCI", unite: "an", prix: o.logementPerso, payeur: n, coutNexus: 0, imposable: 0, statut: "ok", regle: "Il paie un loyer de marché à la SCI. Jamais d'occupation gratuite." });
    } else {
      o.logementPerso = pos(p.loyerPersoMois) * 12;
      add({ cle: "logement", poste: "Logement", unite: "an", prix: o.logementPerso, payeur: n, coutNexus: 0, imposable: 0, statut: "ok", regle: "Il paie son logement lui-même." });
    }

    const repasTTC = pos(p.repasParMois) * 12 * pos(p.repasPrixTTC);
    o.repasHT = repasTTC / 1.10;
    if (repasTTC > 0) add({ cle: "repas", poste: "Repas d'affaires", unite: "an", prix: repasTTC, payeur: "Nexus", coutNexus: o.repasHT, imposable: 0, statut: "cond",
      regle: `${p.repasParMois} par mois. Avec un client ou un prospect nommé, objet noté sur la note. Ses repas seuls ne sont pas déductibles.` });
    if (p.repasParMois > 10) alertes.push({ niveau: "cond", texte: `${n} : ${p.repasParMois} repas d'affaires par mois, il faudra le nom et l'objet de chacun.` });

    o.teletravail = Math.min(pos(p.teletravailJours) * P.TELETRAVAIL_JOUR * 52 / 12, P.TELETRAVAIL_MOIS_MAX) * 12;
    if (o.teletravail > 0) add({ cle: "teletravail", poste: "Allocation télétravail", unite: "an", prix: o.teletravail, payeur: "Nexus", coutNexus: o.teletravail, imposable: 0, statut: "ok",
      regle: `${p.teletravailJours} j/semaine à 2,70 €, 59,40 € par mois au plus (limite URSSAF).` });

    if (s.aSalarie) {
      o.inter = clamp(p.interessement, 0, P.INTER_MAX_PASS * P.PASS); o.abond = clamp(p.abondement, 0, P.ABOND_MAX_PASS * P.PASS);
      if (o.inter + o.abond > 0) add({ cle: "epargne", poste: "Intéressement et abondement PEE", unite: "an", prix: o.inter + o.abond, payeur: "Nexus", coutNexus: o.inter + o.abond, imposable: 0, statut: "cond",
        regle: "Pas d'impôt s'il est placé sur le PEE (bloqué 5 ans), CSG-CRDS 9,7 %. Mêmes règles pour tous les salariés." });
    } else if (p.interessement > 0 || p.abondement > 0) {
      alertes.push({ niveau: "no", texte: `${n} : intéressement et PEE impossibles tant que Nexus n'a aucun salarié en plus de vous deux.` });
    }
    return o;
  }

  function simuler(S) {
    const s = normaliser(S);
    const L = [], alertes = [];
    const A = s.associes, R = {};
    for (const id of IDS) R[id] = Object.assign({ p: A[id], foncier: 0, sciPart: 0 }, paquetAssocie(A[id], s, L, alertes));

    const cadeauxTTC = pos(s.cadeauxNb) * pos(s.cadeauxPrixTTC), tvaCadeauOk = s.cadeauxPrixTTC <= P.CADEAU_TVA_MAX;
    const cadeauxCout = tvaCadeauOk ? cadeauxTTC / 1.2 : cadeauxTTC;
    if (cadeauxTTC > 0) L.push({ pour: "Nexus", poste: "Cadeaux clients", unite: "an", prix: cadeauxTTC, payeur: "Nexus", coutNexus: cadeauxCout, imposable: 0, statut: tvaCadeauOk ? "ok" : "cond",
      regle: `TVA récupérable jusqu'à ${P.CADEAU_TVA_MAX} € TTC par bénéficiaire et par an. Liste des bénéficiaires à garder.` });

    let loyerSAS = 0, sci = null;
    if (s.locauxMode === "louer") {
      loyerSAS = pos(s.loyerLocauxHT);
      L.push({ pour: "Nexus", poste: "Loyer des locaux", unite: "an", prix: loyerSAS, payeur: "Nexus", coutNexus: loyerSAS, imposable: 0, statut: "ok", regle: "Bail au nom de Nexus." });
    } else if (s.locauxMode === "sci") {
      loyerSAS = pos(s.sciLoyerPro);
      L.push({ pour: "Nexus", poste: "Loyer des locaux versé à la SCI", unite: "an", prix: loyerSAS, payeur: "Nexus", coutNexus: loyerSAS, imposable: 0, statut: "cond",
        regle: "Prix du marché et bail écrit. Convention réglementée, approuvée par l'associé qui n'est pas propriétaire de la SCI." });
      const w = { tom: 0, remi: 0 };
      if (s.sciProprio === "holdingTom") w.tom = 1;
      else if (s.sciProprio === "holdingRemi") w.remi = 1;
      else { const t = A.tom.partCapital + A.remi.partCapital || 1; w.tom = A.tom.partCapital / t; w.remi = A.remi.partCapital / t; }
      const viaHolding = s.sciProprio !== "direct";
      const regime = IDS.some((id) => w[id] > 0 && viaHolding && A[id].holding) ? "is" : s.sciRegime;
      const total = s.sciPrix * (1 + P.NOTAIRE) + pos(s.sciTravaux);
      const emprunt = pos(total - s.sciApport), pret = pretAnnee1(emprunt, s.sciTaux, s.sciDuree), annuite = pret.mensualite * 12;
      const logements = IDS.reduce((a, id) => a + R[id].loyerVersSci, 0) + pos(s.sciTiersMois) * 12;
      const loyersRecus = loyerSAS + logements;
      const amort = (s.sciPrix * (1 + P.NOTAIRE) * P.PART_BATI) / P.AMORT_BATI_ANS + pos(s.sciTravaux) / 15;
      let resultat, is = 0;
      if (regime === "is") { resultat = loyersRecus - pret.interets - s.sciCharges - amort; is = impotSociete(resultat, true); }
      else resultat = loyersRecus - pret.interets - s.sciCharges;
      const cash = loyersRecus - annuite - s.sciCharges - is;
      for (const id of IDS) { R[id].sciPart = w[id] * pos(pret.capitalRembourse + cash); if (regime === "ir") R[id].foncier = w[id] * resultat; }
      sci = { w, regime, total, emprunt, annuite, interets: pret.interets, capitalRembourse: pret.capitalRembourse, loyersRecus, logements, amort, resultat, is, cash, apport: s.sciApport };
      if (loyerSAS / Math.max(1, s.sciPrix) > 0.09) alertes.push({ niveau: "no", texte: `Loyer des locaux = ${(loyerSAS / s.sciPrix * 100).toFixed(1).replace(".", ",")} % du prix du bien : vérifiez le prix de marché, sinon l'excédent est réintégré.` });
      if (regime === "ir" && s.sciTiersMois > 0) alertes.push({ niveau: "cond", texte: "Location meublée dans une SCI à l'IR : au-delà de 10 % des recettes, la SCI devient imposable à l'IS." });
      if (cash < 0) alertes.push({ niveau: "cond", texte: `La SCI manque de ${fr(-cash)} € par an : apport plus élevé, prêt plus long ou loyers à revoir.` });
    }

    for (const id of IDS) {
      const r = R[id], p = r.p;
      r.salaire = pos(p.salaireBrut); r.aen = r.aenVoiture + r.aenLogement;
      r.cot = cotisations(r.salaire + r.aen);
      r.netSalaire = r.salaire - r.cot.salariales;
      r.netImposableSal = r.salaire + r.aen - r.cot.salariales + r.cot.csgNonDed;
      r.trimestres = trimestres(r.salaire + r.aen);
      const ligne = { cle: "salaire", poste: "Salaire brut", unite: "an", prix: r.salaire, payeur: "Nexus", coutNexus: r.salaire + r.cot.patronales, imposable: r.salaire, statut: "ok",
        regle: `Coût pour Nexus ${fr(r.salaire + r.cot.patronales)} € avec les charges patronales, ${fr(r.netSalaire)} € net. ${r.trimestres} trimestre${r.trimestres > 1 ? "s" : ""} de retraite.` };
      r.paquet.unshift(ligne); L.unshift(Object.assign({ pour: p.nom }, ligne));
      r.chargesSAS = r.salaire + r.cot.patronales + r.ik + r.voitureSAS + r.materielDeduction + r.teletravail + r.repasHT + r.logementSAS + r.inter + r.abond;
      r.paquetNexus = r.paquet.reduce((a, l) => a + (l.payeur === "Nexus" ? l.coutNexus : 0), 0);
    }

    const chargesSAS = IDS.reduce((a, id) => a + R[id].chargesSAS, 0) + cadeauxCout + loyerSAS;
    const resultatSAS = s.benefice - chargesSAS;
    const baseIS = resultatSAS + IDS.reduce((a, id) => a + R[id].voitureReintegre, 0);
    const isSAS = impotSociete(baseIS, s.tauxReduitSAS);
    const netSAS = resultatSAS - isSAS;
    const dividendesTotal = pos(netSAS) * clamp(s.dividendesPct, 0, 1);
    const partsTot = IDS.reduce((a, id) => a + clamp(A[id].partCapital, 0, 1), 0);
    const dividendesAutres = dividendesTotal * pos(1 - partsTot);
    const garde = netSAS - dividendesTotal;
    if (partsTot > 1.0001) alertes.push({ niveau: "no", texte: `Les parts de Tom et Remi dépassent 100 % (${Math.round(partsTot * 100)} %).` });
    if (garde < s.reserveSAS) alertes.push({ niveau: "cond", texte: `Nexus garde ${fr(garde)} €, sous la réserve de ${fr(s.reserveSAS)} € fixée.` });
    if (resultatSAS < 0) alertes.push({ niveau: "no", texte: "Les dépenses dépassent le bénéfice : Nexus est en perte, pas de dividendes possibles." });
    if (Math.abs(A.tom.salaireBrut - A.remi.salaireBrut) > 1 && dividendesTotal > 0)
      alertes.push({ niveau: "info", texte: "Salaires différents, mais les dividendes restent partagés selon le capital, sauf actions de préférence prévues dans les statuts." });

    for (const id of IDS) {
      const r = R[id], p = r.p;
      r.dividendesVous = dividendesTotal * clamp(p.partCapital, 0, 1);
      r.hold = null; r.dividendesPerso = r.dividendesVous;
      if (p.holding) {
        const is = impotSociete(pos(r.dividendesVous * P.QP_MERE_FILLE - p.holdingFrais), true);
        const benef = r.dividendesVous - p.holdingFrais - is;
        const verse = pos(benef) * clamp(p.redistribPct, 0, 1);
        r.hold = { recu: r.dividendesVous, frais: p.holdingFrais, is, benef, verse, garde: benef - verse };
        r.dividendesPerso = verse;
        if (p.partCapital < 0.05) alertes.push({ niveau: "no", texte: `${p.nom} : régime mère-fille impossible sous 5 % du capital.` });
      }
      const abatt = r.netImposableSal > 0 ? clamp(r.netImposableSal * 0.10, P.ABATT_MIN, P.ABATT_MAX) : 0;
      const revenu = pos(r.netImposableSal - abatt) + pos(p.autresRevenus) + pos(r.foncier) + (p.optionBareme ? r.dividendesPerso * 0.60 : 0);
      r.irVous = impotRevenu(revenu, p.couple, p.enfants) - impotRevenu(pos(p.autresRevenus), p.couple, p.enfants);
      r.tmi = tmi(revenu, p.couple, p.enfants);
      r.impotDiv = r.dividendesPerso * (p.optionBareme ? P.PS_MOB : P.PFU);
      r.psFoncier = pos(r.foncier) * P.PS_FONCIER;
      r.epargneNette = (r.inter + r.abond) * (1 - P.CSG_EPARGNE);
      r.revenusCash = r.netSalaire + r.ik + r.teletravail + r.dividendesPerso - r.impotDiv - r.irVous - r.psFoncier;
      r.depensesPerso = r.voiturePerso + r.materielPerso + r.logementPerso;
      r.netPoche = r.revenusCash - r.depensesPerso;
      r.avantages = r.voitureSAS + r.logementSAS;
      r.holdingGarde = r.hold ? pos(r.hold.garde) : 0;
      r.sasPart = pos(garde - s.reserveSAS) * clamp(p.partCapital, 0, 1);
      r.objectif = r.netPoche + r.avantages + r.epargneNette + s.poidsBloque * (r.holdingGarde + r.sciPart + r.sasPart);
      r.etat = r.cot.patronales + r.cot.salariales + r.irVous + r.impotDiv + r.psFoncier + (r.hold ? r.hold.is : 0) + (r.inter + r.abond) * P.CSG_EPARGNE;
      if (r.netPoche < p.besoinNet) alertes.push({ niveau: "cond", texte: `${p.nom} : ${fr(r.netPoche)} € pour vivre, sous son besoin de ${fr(p.besoinNet)} €.` });
    }
    if (!s.tauxReduitSAS) alertes.push({ niveau: "info", texte: "IS à 25 % dès le premier euro : le taux de 15 % reste dû tant que 75 % du capital est détenu par des personnes physiques ou par leurs holdings." });

    const etat = isSAS + (sci ? sci.is : 0) + IDS.reduce((a, id) => a + R[id].etat, 0);
    const objectif = IDS.reduce((a, id) => a + R[id].objectif, 0);
    return { s, P, lignes: L, alertes, associes: R, cadeauxTTC, cadeauxCout, loyerSAS,
      chargesSAS, resultatSAS, baseIS, isSAS, netSAS, dividendesTotal, dividendesAutres, garde, sci, etat, objectif };
  }

  /* Optimisation commune : salaires, dividendes, holdings, voiture et matériel de chacun,
   * pour enrichir les deux associés au total, avec le besoin de chacun et la réserve de Nexus. */
  function optimiser(S0) {
    const base = normaliser(S0);
    const smin = base.retraite4T ? 4 * P.HEURES_TRIMESTRE * P.SMIC_H : 0;
    const smax = Math.max(smin, base.benefice / (1 + P.EMP_A));
    const score = (r) => {
      let pen = 0;
      for (const id of IDS) { const a = r.associes[id]; if (a.netPoche < a.p.besoinNet) pen += (a.p.besoinNet - a.netPoche) * 10; }
      if (r.garde < r.s.reserveSAS) pen += (r.s.reserveSAS - r.garde) * 10;
      return r.objectif - pen;
    };
    const avec = (cfg, id, patch) => { const c = Object.assign({}, cfg, { associes: Object.assign({}, cfg.associes) }); if (id) c.associes[id] = Object.assign({}, cfg.associes[id], patch); else Object.assign(c, patch); return c; };
    const egaux = base.salairesEgaux;
    const salaire = (cfg, id, sb) => egaux ? avec(avec(cfg, "tom", { salaireBrut: sb }), "remi", { salaireBrut: sb }) : avec(cfg, id, { salaireBrut: sb });
    let best = egaux ? salaire(base, "tom", base.associes.tom.salaireBrut) : base, bestR = simuler(best), bestS = score(bestR);
    const essayer = (c) => { const r = simuler(c), sc = score(r); if (sc > bestS + 0.5) { best = c; bestR = r; bestS = sc; } };
    const pas = Math.max(500, Math.round((smax - smin) / 80 / 500) * 500);
    for (let tour = 0; tour < 3; tour++) {
      for (const id of IDS) {
        for (const v of ["ik", "fonction", "perso"]) essayer(avec(best, id, { voitureMode: v }));
        essayer(avec(best, id, { telephoneSAS: true, ordiSAS: true, autreSAS: true, forfaitSAS: true }));
        for (const v of [false, true]) essayer(avec(best, id, { optionBareme: v }));
        if (base.autoriserHolding) for (const v of [false, true]) essayer(avec(best, id, { holding: v }));
      }
      for (const id of IDS) {
        for (let d = 0; d <= 1.0001; d += 0.05)
          for (let sb = smin; sb <= smax + 1; sb += pas) essayer(salaire(avec(best, null, { dividendesPct: Math.round(d * 100) / 100 }), id, Math.round(sb)));
        if (best.associes[id].holding) for (let rp = 0; rp <= 1.0001; rp += 0.1) essayer(avec(best, id, { redistribPct: Math.round(rp * 10) / 10 }));
      }
      for (const id of IDS) {
        const s0 = best.associes[id].salaireBrut;
        for (let sb = Math.max(smin, s0 - 3000); sb <= Math.min(smax, s0 + 3000); sb += 100) essayer(salaire(best, id, Math.round(sb)));
      }
      for (let d = Math.max(0, best.dividendesPct - 0.05); d <= Math.min(1, best.dividendesPct + 0.05) + 1e-9; d += 0.01) essayer(avec(best, null, { dividendesPct: Math.round(d * 100) / 100 }));
    }
    for (const id of IDS) {
      if (bestR.associes[id].dividendesPerso === 0 && best.associes[id].optionBareme) best = avec(best, id, { optionBareme: false });
      if (!best.associes[id].holding) best = avec(best, id, { redistribPct: base.associes[id].redistribPct });
    }
    bestR = simuler(best);
    const ok = IDS.every((id) => bestR.associes[id].netPoche >= bestR.associes[id].p.besoinNet - 1) && bestR.garde >= bestR.s.reserveSAS - 1;
    return { reglages: best, resultat: bestR, contraintesOk: ok };
  }

  const Engine = { P, IDS, NOMS, SOCIETE, ASSOCIE, normaliser, simuler, optimiser, impotRevenu, impotSociete, cotisations, indemnitesKm, trimestres, mensualite };
  if (typeof module !== "undefined" && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(typeof window !== "undefined" ? window : globalThis);
