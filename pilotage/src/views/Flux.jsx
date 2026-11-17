import { useMemo } from "react";
import E from "../engine.js";
import { eur } from "../lib/format.js";
import { useSim, Num } from "../sim/state.jsx";

const k = (n) => (Math.round(n / 100) / 10).toLocaleString("fr-FR") + " k€";
const halo = { paintOrder: "stroke", stroke: "var(--bg1)", strokeWidth: "4px", strokeLinejoin: "round" };

const Ed = ({ d, c, mk }) => <path className={"ed " + c} d={d} markerEnd={mk ? `url(#fx-${mk})` : undefined} />;
const Lb = ({ x, y, t, c, a = "start" }) => <text className={"el " + c} x={x} y={y} textAnchor={a} style={halo}>{t}</text>;
function Nd({ x, y, w, h, c = "", title, s1, s2, dark }) {
  return (
    <g>
      <rect className={"nd " + c} x={x} y={y} width={w} height={h} rx="20" />
      <text className={"nt" + (dark ? " on-dark" : "")} x={x + 18} y={y + 30}>{title}</text>
      {s1 ? <text className={"ns" + (dark ? " on-dark-s" : "")} x={x + 18} y={y + 51}>{s1}</text> : null}
      {s2 ? <text className={"ns" + (dark ? " on-dark-s" : "")} x={x + 18} y={y + 69}>{s2}</text> : null}
    </g>
  );
}

const LAB = { ok: "Légal", cond: "Conditions", no: "Interdit" };
const Item = ({ c, t, d }) => (
  <div className="alert"><span className={"chip " + c}>{LAB[c] || "Option"}</span><span><b>{t}</b><br /><span className="note-s" style={{ fontSize: 12.5 }}>{d}</span></span></div>
);

export default function Flux() {
  const { S } = useSim();
  const r = useMemo(() => E.simuler(S), [S]);
  const T = r.associes.tom, Rm = r.associes.remi;
  const sciOn = S.locauxMode === "sci";
  const sciOwner = { holdings: "vos deux holdings", holdingTom: "holding de Tom", holdingRemi: "holding de Remi", direct: "Tom et Remi" }[S.sciProprio];
  const apportTom = sciOn && r.sci.w.tom > 0, apportRemi = sciOn && r.sci.w.remi > 0;

  return (
    <>
      <div className="title-row">
        <div><h1>Flux d'argent</h1><p>Vos deux groupes autour de Nexus, avec les montants du simulateur pour chacun.</p></div>
        <div className="seg">{[["ok", "Légal"], ["cond", "Sous conditions"], ["no", "Interdit"]].map(([c, l]) => <span key={c} className={"chip " + c} style={{ margin: 2 }}>{l}</span>)}</div>
      </div>
      <div className="panel">
        <div className="fgrid" style={{ marginBottom: 14 }}>
          <div className="f"><span className="lbl">Financement de l'horlogerie par la holding de Remi</span><Num p="soc.pretHorlogerie" sfx="€" step={1000} big /></div>
          <div className="f"><span className="lbl">Capital de Nexus</span><div className="inbox"><input type="text" value={`Tom ${Math.round(T.p.partCapital * 100)} % · Remi ${Math.round(Rm.p.partCapital * 100)} %`} disabled aria-label="Capital" /><span>réglé dans le simulateur</span></div></div>
        </div>
        <p className="note-s only-m" style={{ marginBottom: 8 }}>Faites glisser le schéma vers la gauche pour voir le côté de Remi →</p>
        <div className="flux-wrap">
          <svg viewBox="0 0 1100 640" role="img" aria-label="Flux d'argent entre Tom, Remi, leurs holdings, Nexus, la SCI et l'horlogerie de Remi">
            <defs>{["ok", "cond", "no", "in"].map((m) => (
              <marker key={m} id={"fx-" + m} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" className={"mk-" + m} /></marker>
            ))}</defs>
            <Ed d="M110 116 V 248" c="ok" mk="ok" /><Lb x={118} y={196} t="apport des titres" c="mut" />
            {T.hold ? <><Ed d="M200 248 V 118" c="ok" mk="ok" /><Lb x={208} y={150} t={"reversé " + k(T.hold.verse)} c="ok" /></> : null}
            <Ed d="M990 116 V 248" c="ok" mk="ok" /><Lb x={982} y={196} t="apport des titres" c="mut" a="end" />
            {Rm.hold ? <><Ed d="M900 248 V 118" c="ok" mk="ok" /><Lb x={892} y={150} t={"reversé " + k(Rm.hold.verse)} c="ok" a="end" /></> : null}
            <Ed d="M430 96 V 228" c="in" mk="in" /><Lb x={438} y={168} t="levée" c="mut" />
            <Ed d="M670 96 V 228" c="in" mk="in" /><Lb x={678} y={168} t="chiffre d'affaires" c="mut" />
            <Ed d="M400 228 C 370 150 330 92 264 86" c="ok" mk="ok" /><Lb x={300} y={112} t={"salaire net " + k(T.netSalaire)} c="ok" />
            <Ed d="M700 228 C 730 150 770 92 836 86" c="ok" mk="ok" /><Lb x={800} y={112} t={"salaire net " + k(Rm.netSalaire)} c="ok" a="end" />
            <Ed d="M264 270 H 378" c="own" /><Lb x={321} y={262} t={Math.round(T.p.partCapital * 100) + " % du capital"} c="mut" a="middle" />
            <Ed d="M378 320 H 264" c="ok" mk="ok" /><Lb x={321} y={340} t={"dividendes " + k(T.dividendesVous)} c="ok" a="middle" />
            <Ed d="M836 270 H 722" c="own" /><Lb x={779} y={262} t={Math.round(Rm.p.partCapital * 100) + " % du capital"} c="mut" a="middle" />
            <Ed d="M722 320 H 836" c="ok" mk="ok" /><Lb x={779} y={340} t={"dividendes " + k(Rm.dividendesVous)} c="ok" a="middle" />
            <Ed d="M550 500 V 362" c="cond" mk="cond" /><Lb x={558} y={440} t="CIR · CII · JEI" c="cond" />
            <Ed d="M150 348 V 478" c={apportTom ? "ok" : "own"} mk={apportTom ? "ok" : null} /><Lb x={158} y={420} t={apportTom ? "apport SCI" : "apport (si SCI)"} c={apportTom ? "ok" : "mut"} />
            <Ed d="M410 362 C 390 450 330 520 264 528" c={sciOn ? "cond" : "own"} mk={sciOn ? "cond" : null} /><Lb x={330} y={472} t={sciOn ? "loyer " + k(r.loyerSAS) : "loyer (si SCI)"} c={sciOn ? "cond" : "mut"} />
            {apportRemi ? <><Ed d="M900 348 C 860 430 400 470 264 512" c="ok" mk="ok" /><Lb x={640} y={452} t="apport SCI de Remi" c="ok" /></> : null}
            <Ed d="M990 348 V 478" c="ok" mk="ok" /><Lb x={982} y={410} t={"capital + prêt " + k(S.pretHorlogerie || 0)} c="ok" a="end" /><Lb x={982} y={428} t="convention de trésorerie" c="mut" a="end" />
            <Ed d="M690 362 C 720 450 780 520 836 528" c="no" mk="no" /><Lb x={770} y={476} t="✕ prêt direct interdit" c="no" />
            <Nd x={40} y={30} w={224} h={86} c="you" title="Tom" s1={"Président ou DG · " + T.trimestres + " trimestres"} s2={"pour vivre " + k(T.netPoche)} />
            <Nd x={836} y={30} w={224} h={86} c="remi" title="Remi" s1={"Cofondateur · " + Rm.trimestres + " trimestres"} s2={"pour vivre " + k(Rm.netPoche)} />
            <Nd x={330} y={30} w={200} h={66} title="Investisseurs" s1="levée prévue" />
            <Nd x={570} y={30} w={200} h={66} title="Clients" s1="B2B, Nexus Back" />
            <Nd x={40} y={250} w={224} h={98} c={T.p.holding ? "you" : "ghost"} title="Holding de Tom" s1={T.p.holding ? "SAS à l'IS · mère-fille" : "pas encore créée"} s2={"garde " + k(T.holdingGarde)} />
            <Nd x={380} y={230} w={340} h={132} c="main" title="Nexus Intelligence SAS" s1={"Bénéfice " + k(r.s.benefice) + " · IS " + k(r.isSAS)} s2={"Reste dans Nexus " + k(r.garde)} dark />
            <Nd x={836} y={250} w={224} h={98} c={Rm.p.holding ? "remi" : "ghost"} title="Holding de Remi" s1={Rm.p.holding ? "SAS à l'IS · mère-fille" : "pas encore créée"} s2={"garde " + k(Rm.holdingGarde) + " · contrôle l'horlogerie"} />
            <Nd x={40} y={480} w={224} h={98} c={sciOn ? "you" : "ghost"} title="SCI" s1={sciOn ? "à " + sciOwner : "si Nexus a besoin de locaux"} s2={sciOn ? "bâtiment " + k(S.sciPrix) : ""} />
            <Nd x={450} y={500} w={200} h={76} title="État" s1="crédits d'impôt" />
            <Nd x={836} y={480} w={224} h={98} c="remi" title="Horlogerie de Remi" s1="Ancienne auto-entreprise" s2="filiale de sa holding" />
          </svg>
        </div>
      </div>
      <div className="two">
        <div className="panel"><div className="panel-head"><h2>Côté Tom</h2></div><div className="alerts">
          <Item c="ok" t="Salaire de Nexus" d={eur(T.salaire) + " brut, " + T.trimestres + " trimestres validés."} />
          <Item c={T.p.holding ? "ok" : "info"} t="Holding personnelle de Tom" d={"Reçoit " + eur(T.dividendesVous) + " de dividendes, garde " + eur(T.holdingGarde) + " après avoir reversé " + eur(T.hold ? T.hold.verse : 0) + "."} />
          <Item c="ok" t="Apport des actions Nexus à sa holding" d="Plus-value en report (art. 150-0 B ter). Si la holding revend dans les 3 ans, réinvestir 60 % sous 2 ans." />
          <Item c={sciOn ? "cond" : "info"} t="SCI et loyer payé par Nexus" d="Loyer au prix du marché, bail écrit. Si la SCI n'appartient qu'à l'un de vous, l'autre doit approuver la convention." />
        </div></div>
        <div className="panel"><div className="panel-head"><h2>Côté Remi</h2></div><div className="alerts">
          <Item c="ok" t="Salaire de Nexus" d={eur(Rm.salaire) + " brut, " + Rm.trimestres + " trimestres validés."} />
          <Item c={Rm.p.holding ? "ok" : "info"} t="Holding personnelle de Remi" d={"Reçoit " + eur(Rm.dividendesVous) + " de dividendes, garde " + eur(Rm.holdingGarde) + " après avoir reversé " + eur(Rm.hold ? Rm.hold.verse : 0) + "."} />
          <Item c="ok" t="Sa holding finance son horlogerie" d="Elle contrôle l'horlogerie : capital ou convention de trésorerie, intérêts au taux de marché. Intégration fiscale possible si elle la détient à 95 %." />
          <Item c="no" t="Nexus qui prête ou paie pour l'horlogerie" d="Aucun lien de capital entre Nexus et l'horlogerie : prêt interdit et abus de biens sociaux, car Tom en supporterait la moitié du coût." />
          <Item c="no" t="Factures entre les deux groupes sans vraie prestation" d="Acte anormal de gestion. Toute facture doit correspondre à un service réel, au prix du marché, approuvé par l'autre associé." />
        </div></div>
      </div>
    </>
  );
}
