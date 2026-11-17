// Données partagées (CRM, factures, société émettrice) via la capacité « db » de l'artifact claude.ai.
// En local (Antigravity, npm run dev), pas de window.claude : les données restent en mémoire.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { toast } from "./ui.jsx";

export async function getCap(name) {
  for (let i = 0; i < 20; i++) {
    if (window.claude && typeof window.claude.use === "function") {
      try { return await window.claude.use(name); } catch { return null; }
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
}

const DataCtx = createContext(null);
export const useData = () => useContext(DataCtx);

const rows = (snap) => snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));

export function DataProvider({ children }) {
  const [data, setData] = useState({ crm: [], factures: [], societe: {} });
  const [status, setStatus] = useState("loading"); // loading | slow | ok | local
  const [canWrite, setCanWrite] = useState(true);
  const dbRef = useRef(null);

  useEffect(() => {
    let alive = true, timer;
    const unsubs = [];
    (async () => {
      const db = await getCap("db");
      if (!alive) return;
      if (!db) { setStatus("local"); return; }
      dbRef.current = db;
      try {
        const user = await getCap("user");
        if (user && typeof user.can === "function" && (await user.can("data.write")) === false) setCanWrite(false);
      } catch { /* on garde l'accès en écriture, les refus décideront */ }
      if (!alive) return;
      timer = setTimeout(() => setStatus((s) => (s === "loading" ? "slow" : s)), 10000);
      const onErr = (e) => { if (e && ["revoked", "not_granted", "capability_disabled"].includes(e.code)) setStatus("local"); };
      unsubs.push(db.collection("crm").onSnapshot((s) => { clearTimeout(timer); setData((d) => ({ ...d, crm: rows(s) })); setStatus("ok"); }, onErr));
      unsubs.push(db.collection("factures").onSnapshot((s) => { setData((d) => ({ ...d, factures: rows(s) })); setStatus("ok"); }, onErr));
      unsubs.push(db.doc("config/societe").onSnapshot((s) => setData((d) => ({ ...d, societe: s.exists ? { ...s.data() } : {} })), onErr));
    })();
    return () => { alive = false; clearTimeout(timer); unsubs.forEach((u) => typeof u === "function" && u()); };
  }, []);

  const saveDoc = useCallback(async (coll, obj) => {
    const body = JSON.parse(JSON.stringify(obj));
    const id = body.id;
    delete body.id;
    const db = dbRef.current;
    if (!db) {
      const nid = id || "local-" + Date.now();
      setData((d) => {
        const list = d[coll].slice(), i = list.findIndex((x) => x.id === nid), row = { id: nid, ...body };
        if (i >= 0) list[i] = row; else list.push(row);
        return { ...d, [coll]: list };
      });
      return nid;
    }
    try {
      if (id) { await db.collection(coll).doc(id).set(body); return id; }
      const ref = await db.collection(coll).add(body);
      return ref.id;
    } catch (e) {
      if (e && e.code === "invalid_argument") { setCanWrite(false); toast("Lecture seule : demandez un accès Contributeur"); }
      else toast("Enregistrement impossible, réessayez");
      throw e;
    }
  }, []);

  const deleteDoc = useCallback(async (coll, id) => {
    const db = dbRef.current;
    if (!db) { setData((d) => ({ ...d, [coll]: d[coll].filter((x) => x.id !== id) })); return; }
    try { await db.collection(coll).doc(id).delete(); } catch { toast("Suppression impossible"); }
  }, []);

  const saveSociete = useCallback(async (obj) => {
    const db = dbRef.current;
    if (!db) { setData((d) => ({ ...d, societe: obj })); return; }
    try { await db.doc("config/societe").set(obj); } catch { toast("Enregistrement impossible"); }
  }, []);

  return <DataCtx.Provider value={{ data, status, canWrite, saveDoc, deleteDoc, saveSociete }}>{children}</DataCtx.Provider>;
}

export function DataBanner() {
  const { status, canWrite } = useData();
  if (status === "local") return <div className="alert" style={{ marginBottom: 12 }}><span className="chip cond">Hors ligne</span><span>Données non enregistrées dans cette vue : ouvrez la page sur claude.ai pour les partager avec Remi.</span></div>;
  if (status === "slow") return <div className="alert" style={{ marginBottom: 12 }}><span className="chip info">Chargement</span><span>Les données mettent du temps à arriver.</span></div>;
  if (!canWrite) return <div className="alert" style={{ marginBottom: 12 }}><span className="chip info">Lecture seule</span><span>Vous pouvez consulter, pas modifier.</span></div>;
  return null;
}
