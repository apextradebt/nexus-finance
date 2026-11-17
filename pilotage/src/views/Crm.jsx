import { useState } from "react";
import { eur, todayISO } from "../lib/format.js";
import { Icon, Field, toast, useModal } from "../lib/ui.jsx";
import { useData, DataBanner } from "../lib/data.jsx";
import { newInvoice } from "../lib/factures.js";

const STAGES = [["prospect", "Prospects"], ["demo", "Démo en cours"], ["devis", "Devis envoyé"], ["gagne", "Gagné"]];
const PROBA = { prospect: 0.1, demo: 0.3, devis: 0.6, gagne: 1, perdu: 0 };
const initials = (s) => (String(s || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2) || "?").toUpperCase();
const avColor = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ["var(--c1)", "var(--c2)", "var(--c4)", "var(--c5)", "#c98a12"][h % 5]; };

function DealCard({ d, draggable, onOpen, lost }) {
  return (
    <button type="button" className="dealc" draggable={draggable} onClick={onOpen} onDragStart={(e) => e.dataTransfer.setData("text/plain", d.id)}>
      <span className="av" style={{ background: lost ? "var(--c6)" : avColor(d.entreprise) }}>{initials(d.entreprise)}</span>
      <span className="tx"><b>{d.entreprise}</b><small>{d.contact || (lost ? "" : "Pas de contact")}{!lost && d.prochaine ? " · " + d.prochaine : ""}</small></span>
      <span className="side"><b>{eur(+d.valeur || 0)}</b>{!lost && d.drive ? <span title="Dossier Drive">Drive</span> : null}{!lost && d.owner ? <span>{d.owner}</span> : null}</span>
    </button>
  );
}

export default function Crm() {
  const { data, status, canWrite, saveDoc } = useData();
  const { open } = useModal();
  const [filtre, setFiltre] = useState("tous");
  const [q, setQ] = useState("");
  const [showLost, setShowLost] = useState(false);
  const [over, setOver] = useState(null);

  const deals = data.crm.filter((d) => (filtre === "tous" || d.owner === filtre) && (!q || (d.entreprise + " " + (d.contact || "")).toLowerCase().includes(q.toLowerCase())));
  const ouverts = deals.filter((d) => d.etape !== "gagne" && d.etape !== "perdu");
  const pipe = ouverts.reduce((s, d) => s + (+d.valeur || 0), 0);
  const pondere = ouverts.reduce((s, d) => s + (+d.valeur || 0) * (d.proba != null && d.proba !== "" ? d.proba / 100 : PROBA[d.etape] || 0), 0);
  const gagnes = deals.filter((d) => d.etape === "gagne");
  const perdus = deals.filter((d) => d.etape === "perdu");
  const nouveau = () => open("deal", { init: { etape: "prospect", owner: "Tom", proba: "", date: todayISO() } });
  const ouvrir = (d) => open("deal", { init: { ...d } });

  const drop = (e, st) => {
    e.preventDefault(); setOver(null);
    const d = data.crm.find((x) => x.id === e.dataTransfer.getData("text/plain"));
    if (d && d.etape !== st) saveDoc("crm", { ...d, etape: st, maj: new Date().toISOString() }).catch(() => {});
  };

  return (
    <>
      <div className="title-row">
        <div><h1>Clients et pipeline</h1><p>Partagé entre vous et Remi. Chaque client garde le lien de son dossier Google Drive.</p></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button className="btn dark" type="button" onClick={nouveau} disabled={!canWrite}><Icon n="plus" />Nouveau client</button></div>
      </div>
      <DataBanner />
      <div className="kpis" style={{ marginBottom: 18 }}>
        <div className="kpi"><span>Pipeline ouvert</span><b>{eur(pipe)}</b><small>{ouverts.length} affaire{ouverts.length > 1 ? "s" : ""}</small></div>
        <div className="kpi"><span>Pondéré par la probabilité</span><b>{eur(pondere)}</b><small>prévision de CA</small></div>
        <div className="kpi"><span>Gagné</span><b>{eur(gagnes.reduce((s, d) => s + (+d.valeur || 0), 0))}</b><small>{gagnes.length} client(s)</small></div>
        <div className="kpi"><span>Perdu</span><b>{perdus.length}</b><small>affaire(s)</small></div>
      </div>
      <div className="panel">
        <div className="panel-head">
          <div className="seg">{[["tous", "Tous"], ["Tom", "Tom"], ["Remi", "Remi"]].map(([v, l]) => <button key={v} type="button" className={filtre === v ? "on" : ""} onClick={() => setFiltre(v)}>{l}</button>)}</div>
          <div className="inbox" style={{ minWidth: 220 }}><input type="search" placeholder="Rechercher un client" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un client" /></div>
        </div>
        {status === "loading" ? <div className="empty"><b>Chargement des clients…</b></div>
          : data.crm.length === 0 ? (
            <div className="empty"><b>Aucun client pour l'instant</b><span>Ajoutez un prospect : nom, contact, valeur estimée et lien du dossier Drive.</span>
              <button className="btn dark" type="button" onClick={nouveau} disabled={!canWrite}><Icon n="plus" />Ajouter le premier client</button></div>
          ) : <>
            <div className="board">{STAGES.map(([st, lab]) => {
              const list = deals.filter((d) => d.etape === st);
              return (
                <div key={st} className={"col" + (over === st ? " drop" : "")} onDragOver={(e) => { e.preventDefault(); setOver(st); }} onDragLeave={() => setOver(null)} onDrop={(e) => drop(e, st)}>
                  <div className="col-h">{lab}<span>{list.length}</span></div>
                  {list.map((d) => <DealCard key={d.id} d={d} draggable={canWrite} onOpen={() => ouvrir(d)} />)}
                </div>
              );
            })}</div>
            <div className="lost">{perdus.length ? <button className="btn small" type="button" onClick={() => setShowLost(!showLost)}>{showLost ? "Masquer" : "Voir"} les {perdus.length} affaire(s) perdue(s)</button> : null}</div>
            {showLost ? <div className="board" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))", marginTop: 12 }}>{perdus.map((d) => <DealCard key={d.id} d={d} lost onOpen={() => ouvrir(d)} />)}</div> : null}
          </>}
      </div>
    </>
  );
}

export function DealModal({ init, onClose }) {
  const { canWrite, saveDoc, deleteDoc } = useData();
  const { open } = useModal();
  const [d, setD] = useState(init);
  const [arme, setArme] = useState(false);
  const up = (k) => (v) => setD((p) => ({ ...p, [k]: v }));
  const propre = () => ({
    ...d,
    entreprise: (d.entreprise || "").trim() || "Sans nom", contact: (d.contact || "").trim(), email: (d.email || "").trim(), tel: (d.tel || "").trim(),
    valeur: +d.valeur || 0, proba: d.proba === "" || d.proba == null ? "" : Math.max(0, Math.min(100, +d.proba)),
    prochaine: (d.prochaine || "").trim(), siren: (d.siren || "").replace(/\s/g, ""), adresse: (d.adresse || "").trim(), drive: (d.drive || "").trim(), notes: d.notes || "",
    maj: new Date().toISOString(),
  });
  const enregistrer = async () => { try { await saveDoc("crm", propre()); onClose(); toast("Client enregistré"); } catch { /* message déjà affiché */ } };
  const supprimer = async () => { if (!arme) { setArme(true); return; } await deleteDoc("crm", d.id); onClose(); toast("Client supprimé"); };
  const facturer = () => { const c = propre(); location.hash = "#factures"; open("invoice", { init: newInvoice(c) }); };
  const driveOk = /^https:\/\//.test(init.drive || "");

  return (
    <>
      <h2>{d.id ? init.entreprise : "Nouveau client"}</h2>
      <div className="fgrid">
        <Field id="d-ent" label="Entreprise" value={d.entreprise} onChange={up("entreprise")} />
        <Field id="d-contact" label="Contact" value={d.contact} onChange={up("contact")} />
        <Field id="d-email" label="E-mail" type="email" value={d.email} onChange={up("email")} />
        <Field id="d-tel" label="Téléphone" type="tel" value={d.tel} onChange={up("tel")} />
        <Field id="d-val" label="Valeur estimée HT (€)" type="number" value={d.valeur} onChange={up("valeur")} />
        <Field id="d-proba" label="Probabilité (%), vide = selon l'étape" type="number" value={d.proba} onChange={up("proba")} />
        <div className="f"><label htmlFor="d-etape">Étape</label>
          <select className="tin" id="d-etape" value={d.etape} onChange={(e) => up("etape")(e.target.value)}>{STAGES.concat([["perdu", "Perdu"]]).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div className="f"><label htmlFor="d-owner">Suivi par</label>
          <select className="tin" id="d-owner" value={d.owner} onChange={(e) => up("owner")(e.target.value)}>{["Tom", "Remi"].map((o) => <option key={o}>{o}</option>)}</select></div>
        <Field id="d-next" label="Prochaine action" value={d.prochaine} onChange={up("prochaine")} />
        <Field id="d-date" label="Date de la prochaine action" type="date" value={d.date} onChange={up("date")} />
        <Field id="d-siren" label="SIREN (pour facturer)" value={d.siren} onChange={up("siren")} />
        <Field id="d-adr" label="Adresse de facturation" value={d.adresse} onChange={up("adresse")} />
        <div className="f wide"><label htmlFor="d-drive">Dossier Google Drive (lien)</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input className="tin" id="d-drive" type="url" placeholder="https://drive.google.com/drive/folders/…" value={d.drive || ""} onChange={(e) => up("drive")(e.target.value)} />
            {driveOk ? <a className="btn" href={init.drive} target="_blank" rel="noopener noreferrer"><Icon n="folder" />Ouvrir</a> : null}
          </div></div>
        <div className="f wide"><label htmlFor="d-notes">Notes</label><textarea className="tin" id="d-notes" value={d.notes || ""} onChange={(e) => up("notes")(e.target.value)} /></div>
      </div>
      <div className="modal-actions">
        <div>
          {d.id ? <button className="btn" type="button" onClick={supprimer} style={arme ? { color: "var(--no)" } : undefined}>{arme ? "Confirmer la suppression" : "Supprimer"}</button> : null}
          {d.id ? <button className="btn" type="button" onClick={facturer}><Icon n="file" />Créer une facture</button> : null}
        </div>
        <div><button className="btn" type="button" onClick={onClose}>Annuler</button><button className="btn dark" type="button" onClick={enregistrer} disabled={!canWrite}>Enregistrer</button></div>
      </div>
    </>
  );
}
