// État du simulateur (partagé par le simulateur et le schéma des flux), sauvegardé dans le navigateur.
import { createContext, useContext, useEffect, useRef, useState } from "react";
import E from "../engine.js";
import { store } from "../lib/format.js";

const KEY = "pilotage-sim-v3";
export const exemple = () => E.normaliser({ pretHorlogerie: 50000 });

export function chargerSim() {
  const v3 = store.get(KEY, null);
  if (v3) return E.normaliser(v3);
  const v2 = store.get("pilotage-sim-v2", null);
  if (v2) {
    // version précédente : bénéfice → CA, matériel global → par objet, repas commun → par associé, hébergement → logement
    const s = Object.assign({}, v2, { ca: v2.benefice != null ? v2.benefice : E.SOCIETE.ca, charges: v2.benefice != null ? 0 : E.SOCIETE.charges });
    s.associes = {};
    for (const id of E.IDS) {
      const a = Object.assign({}, (v2.associes || {})[id]);
      const sas = a.materielPayeur !== "vous";
      Object.assign(a, { telephoneSAS: sas, ordiSAS: sas, autreSAS: sas, forfaitSAS: sas });
      if (v2.repasParMois != null) { a.repasParMois = Math.round(v2.repasParMois / 2); a.repasPrixTTC = v2.repasPrixTTC; }
      if (v2.hebergementQui === id && v2.locauxMode !== "aucun") {
        if (v2.hebergement === "fonction") { a.logement = "fonction"; a.loyerFonctionMois = v2.loyerLogementMois; }
        if (v2.hebergement === "habite" && v2.locauxMode === "sci") { a.logement = "sci"; a.loyerSciMois = v2.loyerLogementMois; }
      }
      s.associes[id] = a;
    }
    if (v2.hebergement === "tiers") s.sciTiersMois = v2.loyerLogementMois;
    return E.normaliser(s);
  }
  return exemple();
}

function saveSim(S) {
  const c = JSON.parse(JSON.stringify(S));
  delete c.benefice;
  for (const id of E.IDS) { delete c.associes[id].id; delete c.associes[id].nom; }
  store.set(KEY, c);
}

export const getP = (S, path) => { const [a, k] = path.split("."); return a === "soc" ? S[k] : S.associes[a][k]; };
export const withP = (S, path, v) => {
  const c = structuredClone(S), [a, k] = path.split(".");
  if (a === "soc") c[k] = v; else c.associes[a][k] = v;
  c.benefice = c.ca - c.charges;
  return c;
};

const SimCtx = createContext(null);
export const useSim = () => useContext(SimCtx);

export function SimProvider({ children }) {
  const [S, setS] = useState(chargerSim);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } saveSim(S); }, [S]);
  const set = (path, v) => setS((prev) => withP(prev, path, v));
  return <SimCtx.Provider value={{ S, setS, set }}>{children}</SimCtx.Provider>;
}

// ---------- contrôles reliés à l'état (chemin "soc.ca", "tom.salaireBrut"…) ----------
const fmtIn = (t, v) => (t === "pct" ? Math.round(v * 100) : t === "rate" ? +(v * 100).toFixed(2) : v);
function parseVal(t, raw) {
  const n = parseFloat(String(raw).replace(",", "."));
  if (!isFinite(n)) return 0;
  if (t === "pct") return Math.min(1, Math.max(0, n / 100));
  if (t === "rate") return Math.max(0, n / 100);
  if (t === "int") return Math.max(0, Math.round(n));
  return n;
}
const defStep = (t) => (t === "pct" ? 1 : t === "rate" ? 0.05 : t === "int" ? 1 : 100);

// Nombre : le texte tapé reste tel quel pendant la saisie, tout se recalcule à chaque frappe.
export function Num({ p, t = "money", sfx, step, w, big }) {
  const { S, set } = useSim();
  const v = getP(S, p) ?? 0;
  const shown = String(fmtIn(t, v));
  const [txt, setTxt] = useState(shown);
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setTxt(shown); }, [shown]);
  return (
    <span className={big ? "inbox" : "inbox sm"} style={w ? { width: w } : undefined}>
      <input type="number" step={step || defStep(t)} value={txt} aria-label={p}
        onFocus={() => { focused.current = true; }}
        onBlur={() => { focused.current = false; setTxt(shown); }}
        onChange={(e) => { setTxt(e.target.value); set(p, parseVal(t, e.target.value)); }} />
      {sfx ? <span>{sfx}</span> : null}
    </span>
  );
}

export function Tog({ p, label }) {
  const { S, set } = useSim();
  return <label className="tog mini"><input type="checkbox" checked={!!getP(S, p)} onChange={(e) => set(p, e.target.checked)} /><span>{label}</span></label>;
}

export function Seg({ p, opts }) {
  const { S, set } = useSim();
  const cur = String(getP(S, p));
  return (
    <div className="seg sm">
      {opts.map(([v, l]) => <button key={String(v)} type="button" className={cur === String(v) ? "on" : ""} onClick={() => set(p, v)}>{l}</button>)}
    </div>
  );
}

export function Sel({ p, opts, label }) {
  const { S, set } = useSim();
  return (
    <select value={String(getP(S, p))} aria-label={label} onChange={(e) => set(p, isNaN(+e.target.value) ? e.target.value : +e.target.value)}>
      {opts.map(([v, l]) => <option key={v} value={String(v)}>{l}</option>)}
    </select>
  );
}
