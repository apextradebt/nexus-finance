import { useState } from "react";
import { eur, eur2, fdate, todayISO, addDays } from "../lib/format.js";
import { Icon, Field, toast, useModal } from "../lib/ui.jsx";
import { useData, DataBanner, getCap } from "../lib/data.jsx";
import { STATUTS, statutDe, totaux, newInvoice, nextNumero, ciiXML } from "../lib/factures.js";

export default function Factures() {
  const { data, status, canWrite } = useData();
  const { open } = useModal();
  const fs = data.factures.slice().sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.numero || "").localeCompare(a.numero || ""));
  const year = todayISO().slice(0, 4);
  const aEnc = fs.filter((f) => f.statut === "emise").reduce((s, f) => s + totaux(f).ttc, 0);
  const retard = fs.filter((f) => statutDe(f) === "retard");
  const encaisse = fs.filter((f) => f.statut === "payee" && (f.payeLe || f.date || "").startsWith(year)).reduce((s, f) => s + totaux(f).ttc, 0);
  const soc = data.societe || {};
  const socOk = soc.raison && soc.siren && soc.adresse;
  const ouvrir = (f) => open("invoice", { init: structuredClone(f) });

  return (
    <>
      <div className="title-row">
        <div><h1>Factures</h1><p>Registre partagé, numérotation continue à l'émission, export au format électronique CII (norme EN 16931) pour votre plateforme agréée.</p></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn" type="button" onClick={() => open("societe", {})}><Icon n="gear" />Société émettrice</button>
          <button className="btn dark" type="button" onClick={() => open("invoice", { init: newInvoice(null) })} disabled={!canWrite}><Icon n="plus" />Nouvelle facture</button>
        </div>
      </div>
      <DataBanner />
      {socOk ? null : <div className="alert" style={{ marginBottom: 12 }}><span className="chip cond">À compléter</span><span>Renseignez la société émettrice (raison sociale, SIREN, adresse, TVA) : ces mentions sont obligatoires sur chaque facture.</span></div>}
      <div className="kpis" style={{ marginBottom: 18 }}>
        <div className="kpi"><span>À encaisser</span><b>{eur(aEnc)}</b><small>factures émises TTC</small></div>
        <div className="kpi"><span>En retard</span><b>{retard.length}</b><small>{eur(retard.reduce((s, f) => s + totaux(f).ttc, 0))}</small></div>
        <div className="kpi"><span>Encaissé en {year}</span><b>{eur(encaisse)}</b><small>TTC</small></div>
        <div className="kpi"><span>Brouillons</span><b>{fs.filter((f) => f.statut === "brouillon").length}</b><small>sans numéro tant qu'ils ne sont pas émis</small></div>
      </div>
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-head"><h2>Registre</h2></div>
        {status === "loading" ? <div className="empty"><b>Chargement des factures…</b></div>
          : fs.length === 0 ? <div className="empty"><b>Aucune facture</b><span>Créez-en une ici ou depuis un client gagné du CRM.</span></div>
          : <div className="tbl-wrap"><table className="stack">
            <thead><tr><th>N°</th><th>Client</th><th>Date</th><th>Échéance</th><th style={{ textAlign: "right" }}>HT</th><th style={{ textAlign: "right" }}>TTC</th><th>Statut</th></tr></thead>
            <tbody>{fs.map((f) => {
              const t = totaux(f), st = STATUTS[statutDe(f)] || STATUTS.brouillon;
              return (
                <tr key={f.id} className="inv-row" tabIndex={0} onClick={() => ouvrir(f)} onKeyDown={(e) => { if (e.key === "Enter") ouvrir(f); }}>
                  <td data-l=""><b>{f.numero || "—"}</b> <span className={"chip only-m " + st[1]}>{st[0]}</span></td><td data-l="Client">{f.clientNom}</td><td data-l="Date">{fdate(f.date)}</td><td data-l="Échéance">{fdate(f.echeance)}</td>
                  <td className="m" data-l="HT">{eur2(t.ht)}</td><td className="m" data-l="TTC">{eur2(t.ttc)}</td><td className="hide-m"><span className={"chip " + st[1]}>{st[0]}</span></td>
                </tr>
              );
            })}</tbody>
          </table></div>}
      </div>
      <div className="panel"><div className="panel-head"><h2>Facturation électronique obligatoire</h2><span className="sub">Calendrier de la réforme</span></div>
        <div className="timeline">
          <div className="tl now"><b>1er septembre 2026</b><span>Toutes les entreprises doivent pouvoir recevoir des factures électroniques via une plateforme agréée. Grandes entreprises et ETI émettent en électronique.</span></div>
          <div className="tl"><b>1er septembre 2027</b><span>PME et micro-entreprises, donc Nexus, émettent en électronique et transmettent l'e-reporting (ventes aux particuliers, international).</span></div>
          <div className="tl"><b>Formats acceptés</b><span>Factur-X, UBL ou CII. L'export de cette page produit du CII ; la plateforme agréée choisie par Nexus le transmet.</span></div>
          <div className="tl"><b>Nouvelles mentions</b><span>SIREN du client, adresse de livraison si différente, nature biens ou services, option TVA sur les débits.</span></div>
        </div></div>
    </>
  );
}

const TVA = [20, 10, 5.5, 2.1, 0];

export function InvoiceModal({ init, onClose }) {
  const { data, canWrite, saveDoc, deleteDoc } = useData();
  const { open } = useModal();
  const [f, setF] = useState(init);
  const [armeEmit, setArmeEmit] = useState(false);
  const [armeDel, setArmeDel] = useState(false);
  const locked = init.statut !== "brouillon";
  const up = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  const upLine = (i, k, v) => setF((p) => ({ ...p, lignes: p.lignes.map((l, j) => (j === i ? { ...l, [k]: v } : l)) }));
  const t = totaux(f);
  const st = STATUTS[statutDe(f)] || STATUTS.brouillon;

  const propre = () => ({
    ...f,
    clientNom: (f.clientNom || "").trim(), clientSiren: (f.clientSiren || "").replace(/\s/g, ""), clientTva: (f.clientTva || "").replace(/\s/g, ""), clientAdresse: (f.clientAdresse || "").trim(),
    lignes: f.lignes.map((l) => ({ desc: l.desc, qte: +l.qte || 0, pu: +l.pu || 0, tva: +l.tva })),
  });
  const verifier = (g) => {
    const errs = [];
    if (!g.clientNom) errs.push("le nom du client");
    if (!/^\d{9}$/.test(g.clientSiren || "")) errs.push("un SIREN client à 9 chiffres");
    if (!g.lignes.length || g.lignes.some((l) => !l.desc)) errs.push("une désignation sur chaque ligne");
    if (g.echeance && g.date && g.echeance > addDays(g.date, 60)) errs.push("une échéance à 60 jours au plus");
    const s = data.societe || {};
    if (!(s.raison && s.siren && s.adresse)) errs.push("les informations de la société émettrice");
    return errs;
  };

  const brouillon = async () => { try { await saveDoc("factures", propre()); onClose(); toast("Brouillon enregistré"); } catch { /* message déjà affiché */ } };
  const emettre = async () => {
    const g = propre(), errs = verifier(g);
    if (errs.length) { toast("Il manque " + errs.join(", ")); return; }
    if (!armeEmit) { setArmeEmit(true); return; }
    const numero = nextNumero(data.factures, g.date);
    try { await saveDoc("factures", { ...g, numero, statut: "emise", emiseLe: new Date().toISOString() }); onClose(); toast("Facture " + numero + " émise"); } catch { /* message déjà affiché */ }
  };
  const payee = async () => { try { await saveDoc("factures", { ...f, statut: "payee", payeLe: todayISO() }); onClose(); toast("Facture payée"); } catch { /* message déjà affiché */ } };
  const supprimer = async () => { if (!armeDel) { setArmeDel(true); return; } await deleteDoc("factures", f.id); onClose(); toast("Brouillon supprimé"); };
  const exporter = async () => {
    const xml = ciiXML(f, data.societe);
    const dl = await getCap("downloads");
    if (dl) {
      try { await dl.save({ filename: f.numero + ".xml", data: new Blob([xml], { type: "application/xml" }) }); toast("Fichier prêt"); return; }
      catch (e) { if (e && e.code === "declined") return; }
    }
    open("xml", { nom: f.numero + ".xml", xml });
  };

  return (
    <>
      <div className="panel-head" style={{ margin: 0 }}><h2>{f.numero || "Facture brouillon"}</h2><span className={"chip " + st[1]}>{st[0]}</span></div>
      {locked ? <p className="note-s">Une facture émise ne se modifie plus : en cas d'erreur, émettez un avoir.</p> : null}
      <div className="fgrid">
        <Field id="i-client" label="Client" value={f.clientNom} onChange={up("clientNom")} disabled={locked} />
        <Field id="i-siren" label="SIREN du client" value={f.clientSiren} onChange={up("clientSiren")} disabled={locked} />
        <Field id="i-tvacl" label="TVA intracom. du client" value={f.clientTva} onChange={up("clientTva")} disabled={locked} />
        <Field id="i-adr" label="Adresse du client" value={f.clientAdresse} onChange={up("clientAdresse")} disabled={locked} />
        <Field id="i-date" label="Date d'émission" type="date" value={f.date} onChange={up("date")} disabled={locked} />
        <Field id="i-ech" label="Échéance (60 jours max.)" type="date" value={f.echeance} onChange={up("echeance")} disabled={locked} />
        <div className="f"><label htmlFor="i-nat">Nature</label>
          <select className="tin" id="i-nat" value={f.nature} disabled={locked} onChange={(e) => up("nature")(e.target.value)}>
            {[["services", "Prestations de services"], ["biens", "Livraison de biens"], ["mixte", "Mixte"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
        <label className="tog f" style={{ alignSelf: "end" }}><span>TVA sur les débits</span><input type="checkbox" checked={!!f.tvaDebits} disabled={locked} onChange={(e) => up("tvaDebits")(e.target.checked)} /></label>
      </div>
      <div className="f"><span className="lbl">Lignes (quantité, prix unitaire HT, TVA)</span>
        <div className="lines">{(f.lignes || []).map((l, i) => (
          <div className="line" key={i}>
            <input className="tin" placeholder="Désignation" value={l.desc} disabled={locked} aria-label="Désignation" onChange={(e) => upLine(i, "desc", e.target.value)} />
            <input className="tin" type="number" step="0.01" value={l.qte} disabled={locked} aria-label="Quantité" onChange={(e) => upLine(i, "qte", e.target.value)} />
            <input className="tin" type="number" step="0.01" value={l.pu} disabled={locked} aria-label="Prix unitaire HT" onChange={(e) => upLine(i, "pu", e.target.value)} />
            <select className="tin tva" value={String(l.tva)} disabled={locked} aria-label="Taux de TVA" onChange={(e) => upLine(i, "tva", +e.target.value)}>
              {TVA.map((v) => <option key={v} value={String(v)}>{String(v).replace(".", ",")} %</option>)}
            </select>
            {locked ? null : <button className="x" type="button" aria-label="Retirer la ligne" onClick={() => setF((p) => ({ ...p, lignes: p.lignes.filter((_, j) => j !== i) }))}>×</button>}
          </div>
        ))}</div>
        {locked ? null : <div><button className="btn small" type="button" onClick={() => setF((p) => ({ ...p, lignes: [...p.lignes, { desc: "", qte: 1, pu: 0, tva: 20 }] }))}><Icon n="plus" />Ajouter une ligne</button></div>}
      </div>
      <div className="kv">
        {Object.keys(t.parTaux).map((k) => <div key={k}><span>TVA {String(k).replace(".", ",")} % sur {eur2(t.parTaux[k])}</span><b>{eur2((t.parTaux[k] * k) / 100)}</b></div>)}
        <div><span>Total HT</span><b>{eur2(t.ht)}</b></div>
        <div className="tot"><span>Total TTC</span><b>{eur2(t.ttc)}</b></div>
      </div>
      <Field id="i-notes" label="Note" value={f.notes} onChange={up("notes")} disabled={locked} />
      <p className="note-s">Mentions ajoutées automatiquement : pénalités de retard au taux BCE + 10 points, indemnité forfaitaire de recouvrement de 40 €, pas d'escompte pour paiement anticipé{f.tvaDebits ? ", TVA acquittée sur les débits" : ""}.</p>
      <div className="modal-actions">
        <div>
          {f.id && f.statut === "brouillon" ? <button className="btn" type="button" onClick={supprimer} style={armeDel ? { color: "var(--no)" } : undefined}>{armeDel ? "Confirmer la suppression" : "Supprimer le brouillon"}</button> : null}
          {f.numero ? <button className="btn" type="button" onClick={exporter}><Icon n="download" />Export électronique (CII)</button> : null}
        </div>
        <div>
          <button className="btn" type="button" onClick={onClose}>Fermer</button>
          {f.statut === "brouillon" ? <>
            <button className="btn" type="button" onClick={brouillon} disabled={!canWrite}>Enregistrer le brouillon</button>
            <button className="btn dark" type="button" onClick={emettre} disabled={!canWrite}>{armeEmit ? "Confirmer : numéro " + nextNumero(data.factures, f.date) : "Émettre"}</button>
          </> : null}
          {f.statut === "emise" ? <button className="btn dark" type="button" onClick={payee} disabled={!canWrite}>Marquer payée</button> : null}
        </div>
      </div>
    </>
  );
}

const SOC_VIDE = { raison: "Nexus Intelligence", forme: "SAS", capital: "", siren: "", tva: "", rcs: "", adresse: "", cp: "", ville: "", iban: "", email: "" };

export function SocieteModal({ onClose }) {
  const { data, canWrite, saveSociete } = useData();
  const [s, setS] = useState(() => ({ ...SOC_VIDE, ...data.societe }));
  const up = (k) => (v) => setS((p) => ({ ...p, [k]: v }));
  const enregistrer = async () => {
    const nos = (v) => (v || "").replace(/\s/g, ""), tr = (v) => (v || "").trim();
    await saveSociete({ raison: tr(s.raison), forme: tr(s.forme), capital: tr(s.capital), siren: nos(s.siren), tva: nos(s.tva), rcs: tr(s.rcs), adresse: tr(s.adresse), cp: tr(s.cp), ville: tr(s.ville), iban: nos(s.iban), email: tr(s.email) });
    onClose(); toast("Société enregistrée");
  };
  return (
    <>
      <h2>Société émettrice</h2><p className="note-s">Mentions imprimées sur chaque facture. Partagées avec Remi.</p>
      <div className="fgrid">
        <Field id="s-raison" label="Raison sociale" value={s.raison} onChange={up("raison")} />
        <Field id="s-forme" label="Forme" value={s.forme} onChange={up("forme")} />
        <Field id="s-capital" label="Capital social (€)" value={s.capital} onChange={up("capital")} />
        <Field id="s-siren" label="SIREN" value={s.siren} onChange={up("siren")} />
        <Field id="s-tva" label="N° de TVA intracommunautaire" value={s.tva} onChange={up("tva")} />
        <Field id="s-rcs" label="Ville du RCS" value={s.rcs} onChange={up("rcs")} />
        <Field id="s-adr" label="Adresse" value={s.adresse} onChange={up("adresse")} wide />
        <Field id="s-cp" label="Code postal" value={s.cp} onChange={up("cp")} />
        <Field id="s-ville" label="Ville" value={s.ville} onChange={up("ville")} />
        <Field id="s-iban" label="IBAN (paiement)" value={s.iban} onChange={up("iban")} />
        <Field id="s-email" label="E-mail de facturation" type="email" value={s.email} onChange={up("email")} />
      </div>
      <div className="modal-actions"><div /><div><button className="btn" type="button" onClick={onClose}>Annuler</button><button className="btn dark" type="button" onClick={enregistrer} disabled={!canWrite}>Enregistrer</button></div></div>
    </>
  );
}

export function XmlModal({ nom, xml, onClose }) {
  const copier = (e) => {
    const ta = e.currentTarget.closest(".modal").querySelector("textarea");
    navigator.clipboard.writeText(xml).then(() => toast("Copié"), () => ta.select());
  };
  return (
    <>
      <h2>{nom}</h2><p className="note-s">Le téléchargement n'est pas disponible ici : copiez le contenu.</p>
      <textarea className="tin" style={{ minHeight: 320, fontFamily: "ui-monospace,Consolas,monospace", fontSize: 12 }} readOnly value={xml} />
      <div className="modal-actions"><div /><div><button className="btn" type="button" onClick={copier}>Copier</button><button className="btn dark" type="button" onClick={onClose}>Fermer</button></div></div>
    </>
  );
}
