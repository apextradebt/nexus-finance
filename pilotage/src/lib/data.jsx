// Données partagées (CRM, factures, société émettrice) : API locale du serveur Vite (server/api.js),
// stockées dans pilotage/data/*.json et partagées avec Remi par git.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { toast } from "./ui.jsx";

const DataCtx = createContext(null);
export const useData = () => useContext(DataCtx);

async function api(method, url, body) {
  const r = await fetch("/api/" + url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "HTTP " + r.status);
  return r.json();
}

export function DataProvider({ children }) {
  const [data, setData] = useState({ crm: [], factures: [], societe: {} });
  const [status, setStatus] = useState("loading"); // loading | ok | offline

  const recharger = useCallback(async () => {
    try { setData(await api("GET", "data")); setStatus("ok"); }
    catch { setStatus("offline"); }
  }, []);

  // Au retour sur l'onglet (par exemple après un git pull), on relit les fichiers.
  useEffect(() => {
    recharger();
    const f = () => { if (document.visibilityState === "visible") recharger(); };
    window.addEventListener("focus", f);
    document.addEventListener("visibilitychange", f);
    return () => { window.removeEventListener("focus", f); document.removeEventListener("visibilitychange", f); };
  }, [recharger]);

  const garder = (coll, row) => setData((d) => {
    const list = d[coll].slice(), i = list.findIndex((x) => x.id === row.id);
    if (i >= 0) list[i] = row; else list.push(row);
    return { ...d, [coll]: list };
  });
  const echec = (e) => { toast(status === "offline" ? "Serveur local arrêté : lancez npm run dev" : "Enregistrement impossible, réessayez"); throw e; };

  const saveDoc = useCallback(async (coll, obj) => {
    const body = JSON.parse(JSON.stringify(obj));
    try {
      const row = body.id ? await api("PUT", `${coll}/${encodeURIComponent(body.id)}`, body) : await api("POST", coll, body);
      garder(coll, row);
      return row.id;
    } catch (e) { return echec(e); }
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Le numéro de facture est attribué par le serveur, sur le registre relu au moment de l'émission.
  const emettre = useCallback(async (f) => {
    try {
      const body = JSON.parse(JSON.stringify(f));
      const id = body.id || (await api("POST", "factures", body)).id;
      const row = await api("POST", `factures/${encodeURIComponent(id)}/emettre`, body);
      garder("factures", row);
      return row;
    } catch (e) { return echec(e); }
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const deleteDoc = useCallback(async (coll, id) => {
    try { await api("DELETE", `${coll}/${encodeURIComponent(id)}`); setData((d) => ({ ...d, [coll]: d[coll].filter((x) => x.id !== id) })); }
    catch { toast("Suppression impossible"); }
  }, []);

  const saveSociete = useCallback(async (obj) => {
    try { setData((d) => ({ ...d, societe: obj })); await api("PUT", "societe", obj); }
    catch { toast("Enregistrement impossible"); }
  }, []);

  return <DataCtx.Provider value={{ data, status, canWrite: status !== "offline", saveDoc, emettre, deleteDoc, saveSociete, recharger }}>{children}</DataCtx.Provider>;
}

export function DataBanner() {
  const { status, recharger } = useData();
  if (status !== "offline") return null;
  return (
    <div className="alert" style={{ marginBottom: 12 }}>
      <span className="chip cond">Hors ligne</span>
      <span>Le serveur local ne répond pas : lancez <b>npm run dev</b> dans le dossier pilotage, puis <button type="button" className="link" onClick={recharger}>réessayez</button>.</span>
    </div>
  );
}

// Téléchargement d'un fichier généré (export CII)
export function telecharger(nom, contenu, type) {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
