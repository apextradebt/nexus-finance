import { useEffect, useMemo, useRef, useState } from "react";
import E from "../engine.js";
import { eur, pct, reduceMotion, store } from "../lib/format.js";
import { Icon, Out, toast } from "../lib/ui.jsx";
import { useData } from "../lib/data.jsx";
import { facturesCA } from "../lib/factures.js";
import { useSim, exemple, Num, Tog, Seg, Sel } from "./state.jsx";

const { IDS, NOMS } = E;
export const COL = { tom: "var(--c1)", tomH: "var(--c5)", remi: "var(--c3)", remiH: "var(--c7)" };
const autre = (id) => (id === "tom" ? "remi" : "tom");
// Réglages personnels qui ne se copient pas d'une fiche à l'autre
const PERSO = ["partCapital", "couple", "enfants", "autresRevenus", "besoinNet"];

// ---------- une ligne de la fiche : poste, réglages, prix, imposable ou non ----------
function TaxChip({ l, a }) {
  let t;
  if (l.cle === "salaire") t = <>coût Nexus {eur(l.coutNexus)} · net {eur(a.netSalaire)}</>;
  else if (l.payeur !== "Nexus") t = <span className="chip info">payé par {l.payeur}</span>;
  else if (l.imposable > 0) t = <span className="chip cond">imposable {eur(l.imposable)}</span>;
  else t = <span className="chip ok">non imposable</span>;
  return <span className="ptax">{t}{l.unite === "achat" && l.payeur === "Nexus" ? <span className="ptax-u">achat unique</span> : null}</span>;
}

// Sur téléphone la règle est repliée : on touche le nom du poste pour l'afficher.
function PackRow({ icon, label, line, a, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={"prow" + (open ? " open" : "") + (line ? " has-rule" : "")}>
      <button type="button" className="pl" onClick={() => setOpen(!open)} aria-expanded={open}><span className="pico"><Icon n={icon} /></span><span className="pl-t"><b>{label}</b>{line ? <span className="prule">{line.regle}</span> : null}</span></button>
      <div className="pc">{children}</div>
      <div className="pp">{line ? <><Out v={line.prix} /><TaxChip l={line} a={a} /></> : <b>—</b>}</div>
    </div>
  );
}

const VOIT_OPTS = [["perso", "Perso"], ["ik", "Perso + IK"], ["fonction", "De fonction"]];

function Card({ id, r }) {
  const { S, setS, set } = useSim();
  const a = S.associes[id], o = autre(id), n = NOMS[id], R = r.associes[id];
  const L = Object.fromEntries(R.paquet.map((l) => [l.cle, l]));
  const r4 = Math.round(4 * E.P.HEURES_TRIMESTRE * E.P.SMIC_H);
  const pid = (k) => `${id}.${k}`;

  const copier = () => {
    setS((prev) => {
      const c = structuredClone(prev);
      for (const k in E.ASSOCIE) if (!PERSO.includes(k)) c.associes[o][k] = c.associes[id][k];
      return c;
    });
    toast(`Réglages de ${n} copiés vers ${NOMS[o]}`);
  };

  let voiture;
  if (a.voitureMode === "fonction") {
    voiture = <>
      <Seg p={pid("voitureMode")} opts={VOIT_OPTS} />
      <div className="sub">
        <Num p={pid("voitureLoyerTTC")} sfx="€ LLD/an" step={100} w={150} />
        <Num p={pid("voitureAssurTTC")} sfx="€ assur./an" step={100} w={150} />
        <Num p={pid("voiturePrix")} sfx="€ prix" step={1000} w={140} />
        <Sel p={pid("voitureType")} label="Motorisation" opts={[["ev", "Électrique"], ["phev", "Hybride rechargeable"], ["hyb", "Hybride"], ["therm", "Thermique"]]} />
        <Tog p={pid("usagePrive")} label="Usage privé" />
      </div>
    </>;
  } else if (a.voitureMode === "ik") {
    voiture = <>
      <Seg p={pid("voitureMode")} opts={VOIT_OPTS} />
      <div className="sub">
        <Num p={pid("km")} t="int" sfx="km pro" step={500} w={130} />
        <Sel p={pid("cv")} label="Puissance fiscale" opts={[3, 4, 5, 6, 7].map((v) => [v, v === 7 ? "7 CV et +" : v + " CV"])} />
        <Tog p={pid("voitureElec")} label="Électrique" />
        <Num p={pid("voiturePersoCout")} sfx="€ sa voiture/an" step={100} w={170} />
      </div>
    </>;
  } else {
    voiture = <><Seg p={pid("voitureMode")} opts={VOIT_OPTS} /><div className="sub"><Num p={pid("voiturePersoCout")} sfx="€ sa voiture/an" step={100} w={170} /></div></>;
  }

  const logOpts = [["perso", "Il paie"], ["fonction", "De fonction"]].concat(S.locauxMode === "sci" ? [["sci", "Dans la SCI"]] : []);
  const logKey = a.logement === "fonction" ? "loyerFonctionMois" : a.logement === "sci" && S.locauxMode === "sci" ? "loyerSciMois" : "loyerPersoMois";
  const p = R.p;

  return (
    <section className="card" data-who={id} style={{ "--who": COL[id] }}>
      <div className="card-head">
        <span className="av" style={{ background: COL[id] }}>{n[0]}</span>
        <div className="ch-t"><h2>{n}</h2><span className="muted"><Num p={pid("partCapital")} t="pct" sfx="% du capital" step={1} w={140} /></span></div>
        <button className="btn small" type="button" onClick={copier}>Copier vers {NOMS[o]}</button>
      </div>
      <div className="hero-line">
        <div><span className="muted">Pour vivre, par mois</span><Out v={R.netPoche / 12} cls="big" /></div>
        <div className="hl-r">
          {R.netPoche >= p.besoinNet
            ? <span className="chip ok">Besoin couvert ({eur(p.besoinNet / 12)}/mois)</span>
            : <span className="chip cond">Manque {eur((p.besoinNet - R.netPoche) / 12)}/mois</span>}
          <span className="muted small"><Out v={R.netPoche} /> par an</span>
        </div>
      </div>

      <h3 className="sec-t">Ce que Nexus lui paie</h3>
      <div className="pack">
        <PackRow icon="wallet" label="Salaire brut" line={L.salaire} a={R}>
          <Num p={pid("salaireBrut")} sfx="€/an" step={500} w={150} />
          <div className="quick">
            <button type="button" onClick={() => set(pid("salaireBrut"), r4)}>4 trimestres</button>
            <button type="button" onClick={() => set(pid("salaireBrut"), E.P.PASS)}>1 PASS</button>
            <button type="button" onClick={() => set(pid("salaireBrut"), S.associes[o].salaireBrut)}>= {NOMS[o]}</button>
          </div>
        </PackRow>
        <PackRow icon="phone" label="Téléphone pro" line={L.telephoneSAS} a={R}><Tog p={pid("telephoneSAS")} label="Nexus paie" /><Num p={pid("telephoneTTC")} sfx="€" step={50} w={110} /></PackRow>
        <PackRow icon="laptop" label="Ordinateur" line={L.ordiSAS} a={R}><Tog p={pid("ordiSAS")} label="Nexus paie" /><Num p={pid("ordiTTC")} sfx="€" step={50} w={110} /></PackRow>
        <PackRow icon="desk" label="Écran, bureau, chaise" line={L.autreSAS} a={R}><Tog p={pid("autreSAS")} label="Nexus paie" /><Num p={pid("autreMaterielTTC")} sfx="€" step={50} w={110} /></PackRow>
        <PackRow icon="wifi" label="Forfaits mobile et internet" line={L.forfaitSAS} a={R}><Tog p={pid("forfaitSAS")} label="Nexus paie" /><Num p={pid("forfaitMoisTTC")} sfx="€/mois" step={5} w={120} /></PackRow>
        <PackRow icon="car" label="Voiture" line={L.voiture} a={R}>{voiture}</PackRow>
        <PackRow icon="home" label="Logement" line={L.logement} a={R}><Seg p={pid("logement")} opts={logOpts} /><div className="sub"><Num key={logKey} p={pid(logKey)} sfx="€/mois" step={50} w={130} /></div></PackRow>
        <PackRow icon="fork" label="Repas d'affaires" line={L.repas} a={R}><Num p={pid("repasParMois")} t="int" sfx="/mois" step={1} w={100} /><span className="muted">×</span><Num p={pid("repasPrixTTC")} sfx="€" step={5} w={90} /></PackRow>
        <PackRow icon="laptop" label="Télétravail" line={L.teletravail} a={R}><Num p={pid("teletravailJours")} t="int" sfx="j/sem." step={1} w={110} /></PackRow>
        {S.aSalarie ? <PackRow icon="piggy" label="Intéressement, PEE" line={L.epargne} a={R}><Num p={pid("interessement")} sfx="€" step={500} w={120} /><Num p={pid("abondement")} sfx="€ abond." step={100} w={140} /></PackRow> : null}
        <div className="ptot"><span>Total payé par Nexus pour {n}, charges comprises</span><Out v={R.paquetNexus} /></div>
      </div>

      <h3 className="sec-t">Dividendes et holding de {n}</h3>
      <div className="hold-ctl">
        <Tog p={pid("holding")} label="Ses actions sont dans sa holding" />
        {a.holding ? <><span className="muted">Reverse à {n}</span><Num p={pid("redistribPct")} t="pct" sfx="%" step={5} w={90} /><span className="muted">Frais</span><Num p={pid("holdingFrais")} sfx="€/an" step={100} w={120} /></> : null}
      </div>
      <div className="flowline">
        <div><span className="muted">Dividendes de Nexus</span><Out v={R.dividendesVous} /></div><i>→</i>
        {a.holding ? <>
          <div><span className="muted">Gardé dans sa holding</span><Out v={R.hold ? R.hold.garde : 0} cls="acc" /></div><i>→</i>
          <div><span className="muted">Reversé à {n}</span><Out v={R.hold ? R.hold.verse : 0} /></div><i>→</i>
        </> : null}
        <div><span className="muted">Après impôt ({a.optionBareme ? "barème" : "PFU 31,4 %"})</span><Out v={R.dividendesPerso - R.impotDiv} /></div>
      </div>

      <h3 className="sec-t">Son année</h3>
      <div className="kv">
        <div><span>Salaire net</span><Out v={R.netSalaire} /></div>
        <div><span>+ IK et télétravail, sans impôt</span><Out v={R.ik + R.teletravail} /></div>
        <div><span>+ Dividendes nets reçus</span><Out v={R.dividendesPerso - R.impotDiv} /></div>
        <div><span>− Impôt sur le revenu</span><Out v={R.irVous} /></div>
        <div><span>− Ce qu'il paie lui-même (voiture, logement, matériel)</span><Out v={R.depensesPerso} /></div>
        <div className="tot"><span>= Pour vivre</span><Out v={R.netPoche} /></div>
        <div><span>Avantages fournis (voiture, logement)</span><Out v={R.avantages} /></div>
        <div><span>Trimestres de retraite</span><b>{R.trimestres} / 4</b></div>
      </div>
      <details className="perso"><summary>Sa situation personnelle</summary>
        <div className="perso-g">
          <Tog p={pid("couple")} label="Marié ou pacsé" />
          <label className="muted">Enfants <Num p={pid("enfants")} t="int" step={1} w={80} /></label>
          <label className="muted">Autres revenus du foyer <Num p={pid("autresRevenus")} sfx="€/an" step={500} w={140} /></label>
          <label className="muted">Besoin pour vivre <Num p={pid("besoinNet")} sfx="€/an" step={500} w={140} /></label>
          <Tog p={pid("optionBareme")} label="Dividendes au barème" />
        </div>
      </details>
    </section>
  );
}

// ---------- Nexus : CA − charges = bénéfice, puis où il part ----------
function Nexus({ r }) {
  const { set } = useSim();
  const { data } = useData();
  const fac = facturesCA(data.factures);
  const R = r.associes;
  return (
    <section className="panel nexus">
      <div className="eq">
        <div className="eq-i"><span className="muted">Chiffre d'affaires HT / an</span><Num p="soc.ca" sfx="€" step={1000} w={170} />
          {fac.total > 0
            ? <button type="button" className="link" onClick={() => { set("soc.ca", Math.round(fac.total)); toast("Chiffre d'affaires repris des factures"); }}>Reprendre les factures {fac.annee} : {eur(fac.total)}</button>
            : <span className="muted small">ou depuis l'onglet Factures</span>}
        </div>
        <i>−</i>
        <div className="eq-i"><span className="muted">Charges, hors vous deux</span><Num p="soc.charges" sfx="€" step={1000} w={170} /><span className="muted small">serveurs, ferme, logiciels, comptable…</span></div>
        <i>=</i>
        <div className="eq-i res"><span className="muted">Bénéfice avant vos rémunérations</span><Out v={r.s.benefice} cls="big" /></div>
      </div>
      <div className="nx-row">
        <div><span className="muted">Payé pour Tom et Remi</span><Out v={IDS.reduce((s, id) => s + R[id].paquetNexus, 0)} /></div>
        <div><span className="muted">Impôt sur les sociétés</span><Out v={r.isSAS} /><span className="muted small"><Tog p="soc.tauxReduitSAS" label="15 % jusqu'à 42 500 €" /></span></div>
        <div><span className="muted">Dividendes votés</span><Out v={r.dividendesTotal} /><span className="muted small"><Num p="soc.dividendesPct" t="pct" sfx="% du bénéfice net" step={5} w={170} /></span></div>
        <div><span className="muted">Reste dans Nexus</span><Out v={r.garde} cls="acc" /><span className="muted small">réserve visée <Num p="soc.reserveSAS" sfx="€" step={1000} w={130} /></span></div>
      </div>
      <div className="nx-foot">
        <Tog p="soc.aSalarie" label="Nexus a au moins un salarié (ouvre l'intéressement)" />
        <span className="muted">Cadeaux clients</span><Num p="soc.cadeauxNb" t="int" sfx="clients" step={1} w={110} /><span className="muted">×</span><Num p="soc.cadeauxPrixTTC" sfx="€" step={5} w={90} />
      </div>
    </section>
  );
}

// ---------- pourquoi Tom et Remi n'ont pas le même montant ----------
const VOIT = { ik: "voiture perso + IK", fonction: "voiture de fonction", perso: "voiture perso sans IK" };
const LOGT = { perso: "paie son logement", fonction: "logement de fonction", sci: "loge dans la SCI" };
const qui = (b) => (b ? "Nexus" : "lui");
const THEMES = [
  { t: "Salaire", k: ["salaireBrut"], d: (a) => eur(a.salaireBrut) + " brut" },
  { t: "Part du capital", k: ["partCapital"], d: (a) => pct(a.partCapital) },
  { t: "Voiture", k: ["voitureMode", "km", "cv", "voitureElec", "voitureLoyerTTC", "voitureAssurTTC", "voiturePrix", "voitureType", "usagePrive", "recharge", "voiturePersoCout"],
    d: (a) => VOIT[a.voitureMode] + (a.voitureMode === "ik" ? `, ${a.km} km, ${a.cv} CV` : a.voitureMode === "fonction" ? `, ${eur(a.voitureLoyerTTC + a.voitureAssurTTC)}/an` : "") + (a.voitureMode !== "fonction" ? `, sa voiture ${eur(a.voiturePersoCout)}/an` : "") },
  { t: "Logement", k: ["logement", "loyerPersoMois", "loyerFonctionMois", "loyerSciMois"],
    d: (a) => LOGT[a.logement] + " (" + eur(a.logement === "fonction" ? a.loyerFonctionMois : a.logement === "sci" ? a.loyerSciMois : a.loyerPersoMois) + "/mois)" },
  { t: "Matériel et forfaits", k: ["telephoneTTC", "telephoneSAS", "ordiTTC", "ordiSAS", "autreMaterielTTC", "autreSAS", "forfaitMoisTTC", "forfaitSAS"],
    d: (a) => `téléphone ${eur(a.telephoneTTC)} (${qui(a.telephoneSAS)}), ordi ${eur(a.ordiTTC)} (${qui(a.ordiSAS)}), mobilier ${eur(a.autreMaterielTTC)} (${qui(a.autreSAS)}), forfaits ${eur(a.forfaitMoisTTC)}/mois (${qui(a.forfaitSAS)})` },
  { t: "Repas d'affaires", k: ["repasParMois", "repasPrixTTC"], d: (a) => `${a.repasParMois} par mois à ${eur(a.repasPrixTTC)}` },
  { t: "Télétravail", k: ["teletravailJours"], d: (a) => `${a.teletravailJours} j/semaine` },
  { t: "Holding", k: ["holding", "holdingFrais", "redistribPct"], d: (a) => (a.holding ? `holding, reverse ${pct(a.redistribPct)}, frais ${eur(a.holdingFrais)}` : "pas de holding") },
  { t: "Imposition des dividendes", k: ["optionBareme"], d: (a) => (a.optionBareme ? "barème" : "PFU 31,4 %") },
  { t: "Foyer", k: ["couple", "enfants", "autresRevenus"], d: (a) => `${a.couple ? "en couple" : "seul"}, ${a.enfants} enfant${a.enfants > 1 ? "s" : ""}, autres revenus ${eur(a.autresRevenus)}` },
  { t: "Épargne salariale", k: ["interessement", "abondement"], d: (a) => `intéressement ${eur(a.interessement)}, abondement ${eur(a.abondement)}` },
];

function Ecarts({ r }) {
  const { S } = useSim();
  const T = S.associes.tom, Rm = S.associes.remi;
  const ecart = r.associes.tom.netPoche - r.associes.remi.netPoche;
  const diffs = useMemo(() => {
    const out = [];
    for (const th of THEMES) {
      if (th.k.every((k) => T[k] === Rm[k])) continue;
      // même réglage pour Remi que pour Tom sur ce thème : de combien l'écart change-t-il ?
      const c = structuredClone(S);
      for (const k of th.k) c.associes.remi[k] = T[k];
      const r2 = E.simuler(c);
      out.push({ th, poids: ecart - (r2.associes.tom.netPoche - r2.associes.remi.netPoche) });
    }
    return out.sort((a, b) => Math.abs(b.poids) - Math.abs(a.poids));
  }, [S, T, Rm, ecart]);
  const titre = Math.abs(ecart) < 12 ? "Tom et Remi ont le même montant pour vivre" : `${ecart > 0 ? "Tom" : "Remi"} a ${eur(Math.abs(ecart) / 12)} de plus par mois pour vivre`;
  return (
    <section className="panel">
      <div className="panel-head"><h2>{titre}</h2><span className="sub">{diffs.length ? "Les réglages qui diffèrent entre vos deux fiches" : "Vos deux fiches ont les mêmes réglages"}</span></div>
      {diffs.length ? <>
        <div className="tbl-wrap"><table className="ecarts stack">
          <thead><tr><th>Réglage</th><th>Tom</th><th>Remi</th><th style={{ textAlign: "right" }}>Effet sur l'écart</th></tr></thead>
          <tbody>{diffs.map(({ th, poids }) => (
            <tr key={th.t}><td data-l=""><b>{th.t}</b></td><td data-l="Tom">{th.d(T)}</td><td data-l="Remi">{th.d(Rm)}</td>
              <td className="m" data-l="Effet">{Math.abs(poids) < 12 ? <span className="muted">presque rien</span> : `${poids > 0 ? "+" : "−"} ${eur(Math.abs(poids) / 12)}/mois pour ${poids > 0 ? "Tom" : "Remi"}`}</td></tr>
          ))}</tbody>
        </table></div>
        <p className="note-s" style={{ marginTop: 10 }}>Pour vous mettre à égalité, utilisez « Copier vers Remi » ou « Copier vers Tom » en haut d'une fiche (la situation personnelle, comme le foyer, n'est pas copiée).</p>
      </> : null}
    </section>
  );
}

// ---------- où va le bénéfice ----------
function Barre({ r }) {
  const parts = [], R = r.associes;
  let dep = r.cadeauxCout + r.loyerSAS;
  for (const id of IDS) {
    const a = R[id];
    parts.push({ k: NOMS[id] + ", après impôts", v: a.netSalaire - a.irVous + a.ik + a.teletravail + a.epargneNette + a.dividendesPerso - a.impotDiv, c: COL[id] });
    parts.push({ k: "Holding de " + NOMS[id], v: a.hold ? a.hold.recu - a.hold.frais - a.hold.is - a.hold.verse : 0, c: COL[id + "H"] });
    dep += a.voitureSAS + a.materielDeduction + a.repasHT + a.logementSAS + (a.hold ? a.hold.frais : 0);
  }
  const etat = r.isSAS + IDS.reduce((s, id) => { const a = R[id]; return s + a.cot.patronales + a.cot.salariales + (a.inter + a.abond) * E.P.CSG_EPARGNE + a.irVous + a.impotDiv + (a.hold ? a.hold.is : 0); }, 0);
  if (r.dividendesAutres > 0.5) parts.push({ k: "Autres associés", v: r.dividendesAutres, c: "var(--c6)" });
  parts.push({ k: "Reste dans Nexus", v: r.garde, c: "var(--c4)" });
  parts.push({ k: "Voitures, logements, matériel, repas", v: dep, c: "var(--c6)" });
  parts.push({ k: "Impôts et cotisations", v: etat, c: "var(--c2)" });
  const total = parts.reduce((s, p) => s + Math.max(0, p.v), 0) || 1;
  return (
    <section className="panel">
      <div className="panel-head"><h2>Où va le bénéfice de Nexus</h2><span className="sub">{eur(r.s.benefice)} au départ · {pct(r.etat / Math.max(1, r.s.benefice))} d'impôts et cotisations</span></div>
      <div className="bar" role="img" aria-label="Répartition du bénéfice">
        {parts.map((p) => (p.v > 0 ? <i key={p.k} style={{ width: (p.v / total) * 100 + "%", background: p.c }} title={`${p.k} : ${eur(p.v)}`} /> : null))}
      </div>
      <div className="bar-legend">{parts.map((p) => <div key={p.k}><span className="dot" style={{ background: p.c }} />{p.k}<b>{eur(p.v)}</b></div>)}</div>
    </section>
  );
}

// ---------- locaux et SCI ----------
function Locaux({ r }) {
  const { S } = useSim();
  const m = S.locauxMode, c = r.sci;
  return (
    <section className="panel">
      <div className="panel-head"><h2>Locaux et SCI</h2><Seg p="soc.locauxMode" opts={[["aucun", "Pas de locaux"], ["louer", "Nexus loue"], ["sci", "Une SCI achète"]]} /></div>
      {m === "louer" ? <div className="lc-g"><label className="muted">Loyer annuel HT <Num p="soc.loyerLocauxHT" sfx="€" step={500} w={150} /></label></div> : null}
      {m === "sci" ? <>
        <div className="lc-g">
          <div className="f"><span className="lbl">À qui appartient la SCI</span><Seg p="soc.sciProprio" opts={[["holdings", "Vos deux holdings"], ["holdingTom", "Holding de Tom"], ["holdingRemi", "Holding de Remi"], ["direct", "Vous deux en direct"]]} /></div>
          {S.sciProprio === "direct" ? <div className="f"><span className="lbl">Régime</span><Seg p="soc.sciRegime" opts={[["is", "SCI à l'IS"], ["ir", "SCI à l'IR"]]} /></div> : null}
        </div>
        <div className="lc-g">
          <label className="muted">Prix du bâtiment <Num p="soc.sciPrix" sfx="€" step={5000} w={150} /></label>
          <label className="muted">Travaux <Num p="soc.sciTravaux" sfx="€" step={1000} w={130} /></label>
          <label className="muted">Apport <Num p="soc.sciApport" sfx="€" step={1000} w={130} /></label>
          <label className="muted">Taux <Num p="soc.sciTaux" t="rate" sfx="%" step={0.05} w={100} /></label>
          <label className="muted">Durée <Num p="soc.sciDuree" t="int" sfx="ans" step={1} w={90} /></label>
          <label className="muted">Taxe foncière, assurance <Num p="soc.sciCharges" sfx="€/an" step={100} w={130} /></label>
          <label className="muted">Loyer payé par Nexus <Num p="soc.sciLoyerPro" sfx="€/an" step={500} w={140} /></label>
          <label className="muted">Logement loué à des tiers <Num p="soc.sciTiersMois" sfx="€/mois" step={50} w={130} /></label>
        </div>
        {c ? <div className="nx-row">
          <div><span className="muted">Emprunt</span><Out v={c.emprunt} /><span className="muted small"><Out v={c.annuite / 12} cls="inl" /> / mois</span></div>
          <div><span className="muted">Loyers reçus / an</span><Out v={c.loyersRecus} /><span className="muted small">dont logements <Out v={c.logements} cls="inl" /></span></div>
          <div><span className="muted">Trésorerie de la SCI / an</span><Out v={c.cash} /><span className="muted small">impôt <Out v={c.is} cls="inl" /></span></div>
          <div><span className="muted">Patrimoine remboursé l'an 1</span><Out v={c.capitalRembourse} cls="acc" /><span className="muted small">Tom {pct(c.w.tom)} · Remi {pct(c.w.remi)}</span></div>
        </div> : null}
        <p className="note-s">Un associé peut loger dans le bâtiment : choisissez « Dans la SCI » sur sa fiche. Il paie alors un loyer de marché à la SCI.</p>
      </> : null}
      {m === "aucun" ? <p className="note-s">Pas de locaux pour l'instant. Choisissez « Une SCI achète » pour simuler un bâtiment avec bureaux et logements.</p> : null}
    </section>
  );
}

// ---------- optimisation ----------
const oui = (v) => (v ? "Oui" : "Non");
const PERS_LABELS = {
  salaireBrut: ["Salaire brut", eur], holding: ["Passe par sa holding", oui],
  redistribPct: ["Reversé par sa holding", pct], optionBareme: ["Imposition des dividendes", (v) => (v ? "Barème" : "PFU 31,4 %")],
  voitureMode: ["Voiture", (v) => ({ ik: "Perso + IK", fonction: "De fonction", perso: "Perso" })[v]],
  telephoneSAS: ["Téléphone payé par Nexus", oui], ordiSAS: ["Ordinateur payé par Nexus", oui],
  autreSAS: ["Mobilier payé par Nexus", oui], forfaitSAS: ["Forfaits payés par Nexus", oui],
};

function Optimisation({ r }) {
  const { S, setS } = useSim();
  const [opt, setOpt] = useState(null);
  const [busy, setBusy] = useState(false);
  const box = useRef(null);
  const cur = opt && opt.pour === S ? opt : null; // un résultat ne vaut que pour les réglages qui l'ont produit

  useEffect(() => { if (cur && box.current) box.current.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" }); }, [cur]);

  const lancer = () => {
    setBusy(true);
    setTimeout(() => { setOpt({ pour: S, ...E.optimiser(S) }); setBusy(false); }, 30);
  };
  const appliquer = () => {
    setS((prev) => {
      const c = structuredClone(prev);
      c.dividendesPct = cur.reglages.dividendesPct;
      for (const id of IDS) for (const k of Object.keys(PERS_LABELS)) c.associes[id][k] = cur.reglages.associes[id][k];
      return c;
    });
    toast("Réglages appliqués");
  };

  let rows = [];
  if (cur) {
    const tr = (lab, a, b) => (a === b ? null : <tr className="chg" key={lab}><td>{lab}</td><td>{a}</td><td>{b}</td></tr>);
    rows.push(tr("Dividendes distribués", pct(S.dividendesPct), pct(cur.reglages.dividendesPct)));
    for (const id of IDS) for (const k of Object.keys(PERS_LABELS)) {
      if (k === "redistribPct" && !cur.reglages.associes[id].holding) continue;
      const [lab, f] = PERS_LABELS[k];
      rows.push(tr(`${NOMS[id]} · ${lab}`, f(S.associes[id][k]), f(cur.reglages.associes[id][k])));
    }
    rows = rows.filter(Boolean);
  }
  const best = cur && cur.resultat, gain = cur ? best.objectif - r.objectif : 0;

  return (
    <section className="panel">
      <div className="panel-head"><h2>Optimisation</h2><span className="sub">Cherche les salaires, dividendes, holdings, voitures et matériel qui vous enrichissent le plus à deux, légalement</span></div>
      <div className="opt-ctl">
        <div className="f"><span className="lbl">L'argent laissé dans les holdings, la SCI ou Nexus compte</span><Seg p="soc.poidsBloque" opts={[[1, "À 100 %"], [0.686, "Après impôt de sortie"], [0, "Pas du tout"]]} /></div>
        <Tog p="soc.salairesEgaux" label="Même salaire pour les deux" />
        <Tog p="soc.retraite4T" label="4 trimestres de retraite chacun" />
        <Tog p="soc.autoriserHolding" label="Autoriser les holdings" />
        <button className="btn dark" type="button" onClick={lancer} disabled={busy}>{busy ? "Calcul…" : <><Icon n="spark" />Optimiser</>}</button>
      </div>
      <div ref={box}>
        {cur ? (
          <div className="optres">
            <div className="panel-head" style={{ marginBottom: 8 }}>
              <h2 style={{ fontSize: 15 }}>{gain > 1 ? "+" + eur(gain) + " par an pour vous deux" : "Vos réglages sont déjà les meilleurs"}</h2>
              <span className={"chip " + (cur.contraintesOk ? "ok" : "cond")}>{cur.contraintesOk ? "Besoins et réserve respectés" : "Contraintes impossibles à tenir"}</span>
            </div>
            {rows.length ? <div className="tbl-wrap"><table className="diff"><thead><tr><th>Changement</th><th>Actuel</th><th>Proposé</th></tr></thead><tbody>{rows}</tbody></table></div> : null}
            <div className="kv" style={{ marginTop: 8 }}>
              {IDS.map((id) => [
                <div key={id + "v"}><span>{NOMS[id]}, pour vivre par mois</span><b>{eur(r.associes[id].netPoche / 12)} → {eur(best.associes[id].netPoche / 12)}</b></div>,
                <div key={id + "h"}><span>Holding de {NOMS[id]}</span><b>{eur(r.associes[id].holdingGarde)} → {eur(best.associes[id].holdingGarde)}</b></div>,
              ])}
            </div>
            {rows.length ? <div style={{ marginTop: 12 }}><button className="btn dark small" type="button" onClick={appliquer}>Appliquer ces réglages</button></div> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function Alertes({ r }) {
  return (
    <section className="panel">
      <div className="panel-head"><h2>Points de vigilance</h2></div>
      {r.alertes.length ? (
        <div className="alerts">{r.alertes.map((a, i) => (
          <div className="alert" key={i}><span className={"chip " + a.niveau}>{a.niveau === "no" ? "Risque" : a.niveau === "cond" ? "Attention" : "Info"}</span><span>{a.texte}</span></div>
        ))}</div>
      ) : <p className="note-s">Rien à signaler avec ces réglages.</p>}
    </section>
  );
}

function Detail({ r }) {
  return (
    <details className="panel">
      <summary className="sum-h"><h2>Toutes les dépenses : qui paie quoi, règles</h2></summary>
      <div className="tbl-wrap" style={{ marginTop: 12 }}><table className="stack">
        <thead><tr><th>Dépense</th><th>Pour</th><th>Payée par</th><th style={{ textAlign: "right" }}>Prix</th><th>Imposable</th><th>Règle</th></tr></thead>
        <tbody>{r.lignes.map((l, i) => (
          <tr key={i}>
            <td data-l=""><b>{l.poste}</b></td>
            <td data-l="Pour"><span className="who" style={l.pour === "Tom" || l.pour === "Remi" ? { color: COL[l.pour.toLowerCase()] } : undefined}>{l.pour}</span></td>
            <td data-l="Payée par"><span className="who">{l.payeur}</span></td>
            <td className="m" data-l="Prix">{eur(l.prix)}{l.unite === "achat" ? <> <span className="muted small">achat</span></> : null}</td>
            <td className={l.imposable ? "" : "noo"} data-l="Imposable">{l.imposable ? eur(l.imposable) : "Non"}</td>
            <td className="long" data-l=""><span className={"chip " + l.statut}>{l.statut === "ok" ? "Légal" : "Sous conditions"}</span><div className="rule">{l.regle}</div></td>
          </tr>
        ))}</tbody>
      </table></div>
    </details>
  );
}

// Téléphone et tablette : une seule fiche à la fois, choisie dans cette barre qui reste en haut.
function WhoBar({ r, who, setWho }) {
  return (
    <div className="who-bar" role="tablist" aria-label="Associé affiché">
      {IDS.map((id) => (
        <button key={id} type="button" role="tab" aria-selected={who === id} className={who === id ? "on" : ""} style={{ "--who": COL[id] }} onClick={() => setWho(id)}>
          <small>{NOMS[id]}, pour vivre</small><Out v={r.associes[id].netPoche / 12} /><small>par mois</small>
        </button>
      ))}
    </div>
  );
}

export default function Simulateur() {
  const { S, setS } = useSim();
  const r = useMemo(() => E.simuler(S), [S]);
  const [who, setWho0] = useState(() => store.get("pilotage-who", "tom"));
  const setWho = (id) => { setWho0(id); store.set("pilotage-who", id); };
  return (
    <>
      <div className="title-row">
        <div><h1>Simulateur</h1><p>Nexus appartient à 50/50 à la holding de Tom et à celle de Remi. Changez un chiffre : tout se recalcule.</p></div>
        <button className="btn" type="button" onClick={() => { setS(exemple()); toast("Valeurs d'exemple rechargées"); }}>Valeurs d'exemple</button>
      </div>
      <div className="simv">
        <Nexus r={r} />
        <WhoBar r={r} who={who} setWho={setWho} />
        <div className="cards" data-show={who}>{IDS.map((id) => <Card key={id} id={id} r={r} />)}</div>
        <Ecarts r={r} />
        <Barre r={r} />
        <Locaux r={r} />
        <Optimisation r={r} />
        <Alertes r={r} />
        <Detail r={r} />
      </div>
    </>
  );
}
