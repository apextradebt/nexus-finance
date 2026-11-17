(function () {
  "use strict";
  const E = window.Engine;

  // ---------- helpers ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sp = (s) => s.replace(/[  ]/g, " ");
  const eur = (n) => sp((isFinite(n) ? Math.round(n) : 0).toLocaleString("fr-FR")) + " €";
  const eur2 = (n) => sp((isFinite(n) ? n : 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + " €";
  const pct = (n) => (isFinite(n) ? Math.round(n * 100) : 0) + " %";
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const fdate = (iso) => iso ? new Date(iso + "T12:00:00").toLocaleDateString("fr-FR") : "—";
  function toast(msg) {
    const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  const I = {
    calc: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 7h8M8 11h2M12 11h2M16 11v6M8 15h2M12 15h2"/>',
    flow: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.5 8l3.3 7.6M16.5 8l-3.3 7.6"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><circle cx="17" cy="9" r="2.4"/><path d="M15.8 14.6c2.3.1 4 1.5 4.6 4.4"/>',
    file: '<path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v5h5M8.5 13h7M8.5 17h5"/>',
    scale: '<path d="M12 4v16M6 20h12M5 7h14M7 7l-3 6a3 3 0 0 0 6 0zM17 7l-3 6a3 3 0 0 0 6 0z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    car: '<path d="M5 16V12l2-5h10l2 5v4M5 16h14M5 16v2.5M19 16v2.5"/><circle cx="8" cy="13.5" r=".8"/><circle cx="16" cy="13.5" r=".8"/>',
    fork: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-1.7 1.5-2.5 4-2.5 6.5V13H16v8"/>',
    laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2.5 19h19"/>',
    building: '<path d="M4 21V5l8-2v18M12 7h7a1 1 0 0 1 1 1v13M8 8h.01M8 12h.01M8 16h.01M16 11h.01M16 15h.01M2.5 21h19"/>',
    wallet: '<path d="M4 7a2 2 0 0 1 2-2h11v4"/><rect x="4" y="7" width="16" height="12" rx="2"/><path d="M15.5 13h2"/>',
    home: '<path d="M4 11l8-6.5 8 6.5M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    piggy: '<path d="M5 11a7 6 0 0 1 12-2.5l2.5-1v4l1 .5v3l-2 .5A7 6 0 0 1 14 18v2h-2.5v-1.5h-2V20H7v-2.5A6.5 6 0 0 1 5 11z"/><path d="M10 7.5h3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    folder: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    desk: '<path d="M3 9h18M5 9v10M19 9v10M8 9V5h8v4"/>',
    wifi: '<path d="M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 16.4a3 3 0 0 1 4 0"/><circle cx="12" cy="19.2" r=".9"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  };
  const ico = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ""}</svg>`;

  // ---------- theme ----------
  function effectiveTheme() {
    const t = document.documentElement.dataset.theme;
    if (t === "dark" || t === "light") return t;
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function paintThemeButtons() {
    const dark = effectiveTheme() === "dark";
    $$(".theme-btn").forEach((b) => { b.innerHTML = ico(dark ? "sun" : "moon"); b.setAttribute("aria-label", dark ? "Passer en clair" : "Passer en sombre"); });
  }
  const savedTheme = store.get("pilotage-theme", null);
  if (savedTheme) document.documentElement.dataset.theme = savedTheme;
  function toggleTheme() {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next; store.set("pilotage-theme", next); paintThemeButtons();
  }

  // ---------- routing ----------
  const ROUTES = [
    { id: "simulateur", label: "Simulateur", icon: "calc" },
    { id: "flux", label: "Flux d'argent", icon: "flow" },
    { id: "crm", label: "CRM", icon: "users" },
    { id: "factures", label: "Factures", icon: "file" },
    { id: "regles", label: "Règles", icon: "scale" },
  ];
  const route = () => { const h = location.hash.slice(1); return ROUTES.some((r) => r.id === h) ? h : "simulateur"; };

  function renderChrome() {
    const cur = route();
    $("#nav").innerHTML = ROUTES.map((r) => `<a href="#${r.id}" class="${r.id === cur ? "on" : ""}">${r.label}</a>`).join("");
    $("#rail").innerHTML = ROUTES.map((r) => `<a href="#${r.id}" class="ibtn ${r.id === cur ? "on" : ""}" title="${r.label}" aria-label="${r.label}">${ico(r.icon)}</a>`).join("") +
      `<div class="sep"></div><button class="ibtn theme-btn" type="button"></button>`;
    $("#themeTop").classList.add("theme-btn");
    $$(".theme-btn").forEach((b) => { b.onclick = toggleTheme; });
    paintThemeButtons();
  }

  // ---------- simulator state ----------
  const IDS = E.IDS, NOMS = E.NOMS;
  function chargerSim() {
    const v3 = store.get("pilotage-sim-v3", null);
    if (v3) return E.normaliser(v3);
    const v2 = store.get("pilotage-sim-v2", null);
    if (v2) {
      // version précédente : bénéfice → CA, matériel global → par objet, repas commun → par associé, hébergement → logement
      const s = Object.assign({}, v2, { ca: v2.benefice != null ? v2.benefice : E.SOCIETE.ca, charges: v2.benefice != null ? 0 : E.SOCIETE.charges });
      s.associes = {};
      for (const id of IDS) {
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
    return E.normaliser({ pretHorlogerie: 50000 });
  }
  let S = chargerSim();
  let opt = null;
  const saveSim = () => {
    const c = JSON.parse(JSON.stringify(S)); delete c.benefice;
    for (const id of IDS) { delete c.associes[id].id; delete c.associes[id].nom; }
    store.set("pilotage-sim-v3", c);
  };
  const autre = (id) => (id === "tom" ? "remi" : "tom");
  const getP = (path) => { const [a, k] = path.split("."); return a === "soc" ? S[k] : S.associes[a][k]; };
  const setP = (path, v) => { const [a, k] = path.split("."); if (a === "soc") S[k] = v; else S.associes[a][k] = v; S.benefice = S.ca - S.charges; };

  // ---------- petits composants ----------
  const fmtIn = (t, v) => t === "pct" ? Math.round(v * 100) : t === "rate" ? +(v * 100).toFixed(2) : v;
  const num = (path, t, sfx, step, w) => `<span class="inbox sm" style="${w ? "width:" + w + "px" : ""}"><input type="number" data-p="${path}" data-t="${t}" step="${step || (t === "pct" ? 1 : t === "rate" ? 0.05 : t === "int" ? 1 : 100)}" value="${fmtIn(t, getP(path))}" aria-label="${esc(path)}"><span>${sfx}</span></span>`;
  const tog = (path, label) => `<label class="tog mini"><input type="checkbox" data-p="${path}" ${getP(path) ? "checked" : ""}><span>${esc(label)}</span></label>`;
  const seg = (path, opts) => `<div class="seg sm">${opts.map(([v, l]) => `<button type="button" data-p="${path}" data-v="${esc(v)}" class="${String(getP(path)) === String(v) ? "on" : ""}">${esc(l)}</button>`).join("")}</div>`;
  const out = (key, f, cls) => `<b class="${cls || ""}" data-o="${key}" data-f="${f || "eur"}">…</b>`;
  const outS = (key, cls) => `<span class="${cls || ""}" data-o="${key}" data-f="txt"></span>`;
  const COL = { tom: "var(--c1)", tomH: "var(--c5)", remi: "var(--c3)", remiH: "var(--c7)" };

  function packRow(id, icon, label, controls, cle) {
    return `<div class="prow" data-cle="${cle}">
      <div class="pl"><span class="pico">${ico(icon)}</span><div><b>${label}</b>${outS(id + ".r." + cle, "prule")}</div></div>
      <div class="pc">${controls}</div>
      <div class="pp">${out(id + ".l." + cle)}${outS(id + ".t." + cle, "ptax")}</div></div>`;
  }

  function cardHTML(id) {
    const a = S.associes[id], o = autre(id), n = NOMS[id];
    const voit = a.voitureMode === "fonction"
      ? `${seg(id + ".voitureMode", [["perso", "Perso"], ["ik", "Perso + IK"], ["fonction", "De fonction"]])}
         <div class="sub">${num(id + ".voitureLoyerTTC", "money", "€ LLD/an", 100, 150)}${num(id + ".voitureAssurTTC", "money", "€ assur./an", 100, 150)}${num(id + ".voiturePrix", "money", "€ prix", 1000, 140)}
         <select data-p="${id}.voitureType" aria-label="Motorisation">${[["ev", "Électrique"], ["phev", "Hybride rechargeable"], ["hyb", "Hybride"], ["therm", "Thermique"]].map(([v, l]) => `<option value="${v}" ${a.voitureType === v ? "selected" : ""}>${l}</option>`).join("")}</select>
         ${tog(id + ".usagePrive", "Usage privé")}</div>`
      : a.voitureMode === "ik"
      ? `${seg(id + ".voitureMode", [["perso", "Perso"], ["ik", "Perso + IK"], ["fonction", "De fonction"]])}
         <div class="sub">${num(id + ".km", "int", "km pro", 500, 130)}<select data-p="${id}.cv" aria-label="Puissance fiscale">${[3, 4, 5, 6, 7].map((v) => `<option value="${v}" ${+a.cv === v ? "selected" : ""}>${v === 7 ? "7 CV et +" : v + " CV"}</option>`).join("")}</select>${tog(id + ".voitureElec", "Électrique")}${num(id + ".voiturePersoCout", "money", "€ sa voiture/an", 100, 170)}</div>`
      : `${seg(id + ".voitureMode", [["perso", "Perso"], ["ik", "Perso + IK"], ["fonction", "De fonction"]])}<div class="sub">${num(id + ".voiturePersoCout", "money", "€ sa voiture/an", 100, 170)}</div>`;
    const logOpts = [["perso", "Il paie"], ["fonction", "De fonction"]].concat(S.locauxMode === "sci" ? [["sci", "Dans la SCI"]] : []);
    const logKey = a.logement === "fonction" ? "loyerFonctionMois" : a.logement === "sci" && S.locauxMode === "sci" ? "loyerSciMois" : "loyerPersoMois";
    const r4 = Math.round(4 * E.P.HEURES_TRIMESTRE * E.P.SMIC_H);
    return `<section class="card" style="--who:${COL[id]}">
      <div class="card-head">
        <span class="av" style="background:${COL[id]}">${n[0]}</span>
        <div class="ch-t"><h2>${n}</h2><span class="muted">${num(id + ".partCapital", "pct", "% du capital", 1, 140)}</span></div>
        <button class="btn small" type="button" data-copy="${id}">Copier vers ${NOMS[o]}</button>
      </div>
      <div class="hero-line">
        <div><span class="muted">Pour vivre, par mois</span>${out(id + ".netMois", "eur", "big")}</div>
        <div class="hl-r">${outS(id + ".besoinChip")}<span class="muted small">${out(id + ".netAn")} par an</span></div>
      </div>

      <h3 class="sec-t">Ce que Nexus lui paie</h3>
      <div class="pack">
        ${packRow(id, "wallet", "Salaire brut", `${num(id + ".salaireBrut", "money", "€/an", 500, 150)}<div class="quick"><button type="button" data-sal="${id}:${r4}">4 trimestres</button><button type="button" data-sal="${id}:${E.P.PASS}">1 PASS</button><button type="button" data-sal="${id}:=">= ${NOMS[o]}</button></div>`, "salaire")}
        ${packRow(id, "phone", "Téléphone pro", `${tog(id + ".telephoneSAS", "Nexus paie")}${num(id + ".telephoneTTC", "money", "€", 50, 110)}`, "telephoneSAS")}
        ${packRow(id, "laptop", "Ordinateur", `${tog(id + ".ordiSAS", "Nexus paie")}${num(id + ".ordiTTC", "money", "€", 50, 110)}`, "ordiSAS")}
        ${packRow(id, "desk", "Écran, bureau, chaise", `${tog(id + ".autreSAS", "Nexus paie")}${num(id + ".autreMaterielTTC", "money", "€", 50, 110)}`, "autreSAS")}
        ${packRow(id, "wifi", "Forfaits mobile et internet", `${tog(id + ".forfaitSAS", "Nexus paie")}${num(id + ".forfaitMoisTTC", "money", "€/mois", 5, 120)}`, "forfaitSAS")}
        ${packRow(id, "car", "Voiture", voit, "voiture")}
        ${packRow(id, "home", "Logement", `${seg(id + ".logement", logOpts)}<div class="sub">${num(id + "." + logKey, "money", "€/mois", 50, 130)}</div>`, "logement")}
        ${packRow(id, "fork", "Repas d'affaires", `${num(id + ".repasParMois", "int", "/mois", 1, 100)}<span class="muted">×</span>${num(id + ".repasPrixTTC", "money", "€", 5, 90)}`, "repas")}
        ${packRow(id, "laptop", "Télétravail", `${num(id + ".teletravailJours", "int", "j/sem.", 1, 110)}`, "teletravail")}
        ${S.aSalarie ? packRow(id, "piggy", "Intéressement, PEE", `${num(id + ".interessement", "money", "€", 500, 120)}${num(id + ".abondement", "money", "€ abond.", 100, 140)}`, "epargne") : ""}
        <div class="ptot"><span>Total payé par Nexus pour ${n}, charges comprises</span>${out(id + ".totalNexus")}</div>
      </div>

      <h3 class="sec-t">Dividendes et holding de ${n}</h3>
      <div class="hold-ctl">${tog(id + ".holding", "Ses actions sont dans sa holding")}
        ${a.holding ? `<span class="muted">Reverse à ${n}</span>${num(id + ".redistribPct", "pct", "%", 5, 90)}<span class="muted">Frais</span>${num(id + ".holdingFrais", "money", "€/an", 100, 120)}` : ""}</div>
      <div class="flowline">
        <div><span class="muted">Dividendes de Nexus</span>${out(id + ".divRecu")}</div><i>→</i>
        ${a.holding ? `<div><span class="muted">Gardé dans sa holding</span>${out(id + ".hGarde", "eur", "acc")}</div><i>→</i><div><span class="muted">Reversé à ${n}</span>${out(id + ".hVerse")}</div><i>→</i>` : ""}
        <div><span class="muted">Après impôt (${a.optionBareme ? "barème" : "PFU 31,4 %"})</span>${out(id + ".divNet")}</div>
      </div>

      <h3 class="sec-t">Son année</h3>
      <div class="kv">
        <div><span>Salaire net</span>${out(id + ".salNet")}</div>
        <div><span>+ IK et télétravail, sans impôt</span>${out(id + ".ikTele")}</div>
        <div><span>+ Dividendes nets reçus</span>${out(id + ".divNet")}</div>
        <div><span>− Impôt sur le revenu</span>${out(id + ".ir")}</div>
        <div><span>− Ce qu'il paie lui-même (voiture, logement, matériel)</span>${out(id + ".depPerso")}</div>
        <div class="tot"><span>= Pour vivre</span>${out(id + ".netAn")}</div>
        <div><span>Avantages fournis (voiture, logement)</span>${out(id + ".avantages")}</div>
        <div><span>Trimestres de retraite</span>${out(id + ".tri", "txt")}</div>
      </div>
      <details class="perso"><summary>Sa situation personnelle</summary>
        <div class="perso-g">
          ${tog(id + ".couple", "Marié ou pacsé")}
          <label class="muted">Enfants ${num(id + ".enfants", "int", "", 1, 80)}</label>
          <label class="muted">Autres revenus du foyer ${num(id + ".autresRevenus", "money", "€/an", 500, 140)}</label>
          <label class="muted">Besoin pour vivre ${num(id + ".besoinNet", "money", "€/an", 500, 140)}</label>
          ${tog(id + ".optionBareme", "Dividendes au barème")}
        </div></details>
    </section>`;
  }

  function nexusHTML() {
    const fac = facturesCA();
    return `<section class="panel nexus">
      <div class="eq">
        <div class="eq-i"><span class="muted">Chiffre d'affaires HT / an</span>${num("soc.ca", "money", "€", 1000, 170)}
          ${fac.total > 0 ? `<button type="button" class="link" id="caFactures">Reprendre les factures ${fac.annee} : ${eur(fac.total)}</button>` : `<span class="muted small">ou depuis l'onglet Factures</span>`}</div>
        <i>−</i>
        <div class="eq-i"><span class="muted">Charges, hors vous deux</span>${num("soc.charges", "money", "€", 1000, 170)}<span class="muted small">serveurs, ferme, logiciels, comptable…</span></div>
        <i>=</i>
        <div class="eq-i res"><span class="muted">Bénéfice avant vos rémunérations</span>${out("soc.benefice", "eur", "big")}</div>
      </div>
      <div class="nx-row">
        <div><span class="muted">Payé pour Tom et Remi</span>${out("soc.paye")}</div>
        <div><span class="muted">Impôt sur les sociétés</span>${out("soc.is")}<span class="muted small">${tog("soc.tauxReduitSAS", "15 % jusqu'à 42 500 €")}</span></div>
        <div><span class="muted">Dividendes votés</span>${out("soc.div")}<span class="muted small">${num("soc.dividendesPct", "pct", "% du bénéfice net", 5, 170)}</span></div>
        <div><span class="muted">Reste dans Nexus</span>${out("soc.garde", "eur", "acc")}<span class="muted small">réserve visée ${num("soc.reserveSAS", "money", "€", 1000, 130)}</span></div>
      </div>
      <div class="nx-foot">${tog("soc.aSalarie", "Nexus a au moins un salarié (ouvre l'intéressement)")}
        <span class="muted">Cadeaux clients</span>${num("soc.cadeauxNb", "int", "clients", 1, 110)}<span class="muted">×</span>${num("soc.cadeauxPrixTTC", "money", "€", 5, 90)}</div>
    </section>`;
  }

  function locauxHTML() {
    const m = S.locauxMode;
    return `<section class="panel"><div class="panel-head"><h2>Locaux et SCI</h2>${seg("soc.locauxMode", [["aucun", "Pas de locaux"], ["louer", "Nexus loue"], ["sci", "Une SCI achète"]])}</div>
      ${m === "louer" ? `<div class="lc-g"><label class="muted">Loyer annuel HT ${num("soc.loyerLocauxHT", "money", "€", 500, 150)}</label></div>` : ""}
      ${m === "sci" ? `<div class="lc-g">
          <div class="f"><span class="lbl">À qui appartient la SCI</span>${seg("soc.sciProprio", [["holdings", "Vos deux holdings"], ["holdingTom", "Holding de Tom"], ["holdingRemi", "Holding de Remi"], ["direct", "Vous deux en direct"]])}</div>
          ${S.sciProprio === "direct" ? `<div class="f"><span class="lbl">Régime</span>${seg("soc.sciRegime", [["is", "SCI à l'IS"], ["ir", "SCI à l'IR"]])}</div>` : ""}
        </div>
        <div class="lc-g">
          <label class="muted">Prix du bâtiment ${num("soc.sciPrix", "money", "€", 5000, 150)}</label>
          <label class="muted">Travaux ${num("soc.sciTravaux", "money", "€", 1000, 130)}</label>
          <label class="muted">Apport ${num("soc.sciApport", "money", "€", 1000, 130)}</label>
          <label class="muted">Taux ${num("soc.sciTaux", "rate", "%", 0.05, 100)}</label>
          <label class="muted">Durée ${num("soc.sciDuree", "int", "ans", 1, 90)}</label>
          <label class="muted">Taxe foncière, assurance ${num("soc.sciCharges", "money", "€/an", 100, 130)}</label>
          <label class="muted">Loyer payé par Nexus ${num("soc.sciLoyerPro", "money", "€/an", 500, 140)}</label>
          <label class="muted">Logement loué à des tiers ${num("soc.sciTiersMois", "money", "€/mois", 50, 130)}</label>
        </div>
        <div class="nx-row">
          <div><span class="muted">Emprunt</span>${out("sci.emprunt")}<span class="muted small">${out("sci.mensualite", "eur", "inl")} / mois</span></div>
          <div><span class="muted">Loyers reçus / an</span>${out("sci.loyers")}<span class="muted small">dont logements ${out("sci.logements", "eur", "inl")}</span></div>
          <div><span class="muted">Trésorerie de la SCI / an</span>${out("sci.cash")}<span class="muted small">impôt ${out("sci.is", "eur", "inl")}</span></div>
          <div><span class="muted">Patrimoine remboursé l'an 1</span>${out("sci.capital", "eur", "acc")}<span class="muted small">${outS("sci.parts")}</span></div>
        </div>
        <p class="note-s">Un associé peut loger dans le bâtiment : choisissez « Dans la SCI » sur sa fiche. Il paie alors un loyer de marché à la SCI.</p>` : ""}
      ${m === "aucun" ? `<p class="note-s">Pas de locaux pour l'instant. Choisissez « Une SCI achète » pour simuler un bâtiment avec bureaux et logements.</p>` : ""}
    </section>`;
  }

  function facturesCA() {
    const annee = todayISO().slice(0, 4);
    const total = data.factures.filter((f) => f.statut !== "brouillon" && (f.date || "").startsWith(annee)).reduce((s, f) => s + totaux(f).ht, 0);
    return { annee, total };
  }

  // ---------- calcul des sorties ----------
  function sorties(r) {
    const o = {}, R = r.associes;
    o["soc.benefice"] = r.s.benefice; o["soc.is"] = r.isSAS; o["soc.div"] = r.dividendesTotal; o["soc.garde"] = r.garde;
    o["soc.paye"] = IDS.reduce((a, id) => a + R[id].paquetNexus, 0);
    for (const id of IDS) {
      const a = R[id], p = a.p;
      o[id + ".netMois"] = a.netPoche / 12; o[id + ".netAn"] = a.netPoche;
      o[id + ".besoinChip"] = a.netPoche >= p.besoinNet ? `<span class="chip ok">Besoin couvert (${eur(p.besoinNet / 12)}/mois)</span>` : `<span class="chip cond">Manque ${eur((p.besoinNet - a.netPoche) / 12)}/mois</span>`;
      for (const l of a.paquet) {
        o[id + ".l." + l.cle] = l.prix;
        o[id + ".r." + l.cle] = esc(l.regle);
        let t;
        if (l.cle === "salaire") t = `coût Nexus ${eur(l.coutNexus)} · net ${eur(a.netSalaire)}`;
        else if (l.payeur !== "Nexus") t = `<span class="chip info">payé par ${esc(l.payeur)}</span>`;
        else if (l.imposable > 0) t = `<span class="chip cond">imposable ${eur(l.imposable)}</span>`;
        else t = `<span class="chip ok">non imposable</span>`;
        if (l.unite === "achat" && l.payeur === "Nexus") t += `<span class="ptax-u">achat unique</span>`;
        o[id + ".t." + l.cle] = t;
      }
      o[id + ".totalNexus"] = a.paquetNexus;
      o[id + ".divRecu"] = a.dividendesVous;
      o[id + ".hGarde"] = a.hold ? a.hold.garde : 0; o[id + ".hVerse"] = a.hold ? a.hold.verse : 0;
      o[id + ".divNet"] = a.dividendesPerso - a.impotDiv;
      o[id + ".salNet"] = a.netSalaire; o[id + ".ikTele"] = a.ik + a.teletravail; o[id + ".ir"] = a.irVous; o[id + ".depPerso"] = a.depensesPerso;
      o[id + ".avantages"] = a.avantages; o[id + ".tri"] = a.trimestres + " / 4";
    }
    if (r.sci) {
      const c = r.sci;
      o["sci.emprunt"] = c.emprunt; o["sci.mensualite"] = c.annuite / 12; o["sci.loyers"] = c.loyersRecus; o["sci.logements"] = c.logements;
      o["sci.cash"] = c.cash; o["sci.is"] = c.is; o["sci.capital"] = c.capitalRembourse;
      o["sci.parts"] = `Tom ${pct(c.w.tom)} · Remi ${pct(c.w.remi)}`;
    }
    return o;
  }

  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function tween(el, to) {
    const from = typeof el._v === "number" ? el._v : to;
    el._v = to;
    if (reduce || Math.abs(to - from) < 1) { el.textContent = eur(to); return; }
    const t0 = performance.now(), d = 380;
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
    const step = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = eur(from + (to - from) * e); if (k < 1 && el._v === to) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  function update() {
    const view = $("#simView"); if (!view) return;
    const r = E.simuler(S), o = sorties(r);
    $$("[data-o]", view).forEach((el) => {
      const v = o[el.dataset.o];
      if (el.dataset.f === "txt") { el.innerHTML = v == null ? "" : v; return; }
      if (v == null) { el.textContent = "—"; el._v = undefined; return; }
      tween(el, v);
    });
    $("#ecartBox").innerHTML = ecartsHTML(r);
    $("#barBox").innerHTML = barHTML(r);
    $("#alertBox").innerHTML = r.alertes.length ? `<div class="panel-head"><h2>Points de vigilance</h2></div><div class="alerts">${r.alertes.map((a) => `<div class="alert"><span class="chip ${a.niveau}">${a.niveau === "no" ? "Risque" : a.niveau === "cond" ? "Attention" : "Info"}</span><span>${esc(a.texte)}</span></div>`).join("")}</div>` : `<div class="panel-head"><h2>Points de vigilance</h2></div><p class="note-s">Rien à signaler avec ces réglages.</p>`;
    $("#detailBox").innerHTML = detailHTML(r);
    $("#optOut").innerHTML = optHTML(r);
    const ap = $("#applyOpt"); if (ap) ap.onclick = appliquerOpt;
  }

  // Pourquoi Tom et Remi n'ont pas le même montant : chaque réglage qui diffère, et ce qu'il pèse
  const yn = (v) => (v ? "oui" : "non");
  const VOIT = { ik: "voiture perso + IK", fonction: "voiture de fonction", perso: "voiture perso sans IK" };
  const LOGT = { perso: "paie son logement", fonction: "logement de fonction", sci: "loge dans la SCI" };
  const THEMES = [
    { t: "Salaire", k: ["salaireBrut"], d: (a) => eur(a.salaireBrut) + " brut" },
    { t: "Part du capital", k: ["partCapital"], d: (a) => pct(a.partCapital) },
    { t: "Voiture", k: ["voitureMode", "km", "cv", "voitureElec", "voitureLoyerTTC", "voitureAssurTTC", "voiturePrix", "voitureType", "usagePrive", "recharge", "voiturePersoCout"],
      d: (a) => VOIT[a.voitureMode] + (a.voitureMode === "ik" ? `, ${a.km} km, ${a.cv} CV` : a.voitureMode === "fonction" ? `, ${eur(a.voitureLoyerTTC + a.voitureAssurTTC)}/an` : "") + (a.voitureMode !== "fonction" ? `, sa voiture ${eur(a.voiturePersoCout)}/an` : "") },
    { t: "Logement", k: ["logement", "loyerPersoMois", "loyerFonctionMois", "loyerSciMois"],
      d: (a) => LOGT[a.logement] + " (" + eur(a.logement === "fonction" ? a.loyerFonctionMois : a.logement === "sci" ? a.loyerSciMois : a.loyerPersoMois) + "/mois)" },
    { t: "Matériel et forfaits", k: ["telephoneTTC", "telephoneSAS", "ordiTTC", "ordiSAS", "autreMaterielTTC", "autreSAS", "forfaitMoisTTC", "forfaitSAS"],
      d: (a) => `téléphone ${eur(a.telephoneTTC)} (${a.telephoneSAS ? "Nexus" : "lui"}), ordi ${eur(a.ordiTTC)} (${a.ordiSAS ? "Nexus" : "lui"}), mobilier ${eur(a.autreMaterielTTC)} (${a.autreSAS ? "Nexus" : "lui"}), forfaits ${eur(a.forfaitMoisTTC)}/mois (${a.forfaitSAS ? "Nexus" : "lui"})` },
    { t: "Repas d'affaires", k: ["repasParMois", "repasPrixTTC"], d: (a) => `${a.repasParMois} par mois à ${eur(a.repasPrixTTC)}` },
    { t: "Télétravail", k: ["teletravailJours"], d: (a) => `${a.teletravailJours} j/semaine` },
    { t: "Holding", k: ["holding", "holdingFrais", "redistribPct"], d: (a) => a.holding ? `holding, reverse ${pct(a.redistribPct)}, frais ${eur(a.holdingFrais)}` : "pas de holding" },
    { t: "Imposition des dividendes", k: ["optionBareme"], d: (a) => (a.optionBareme ? "barème" : "PFU 31,4 %") },
    { t: "Foyer", k: ["couple", "enfants", "autresRevenus"], d: (a) => `${a.couple ? "en couple" : "seul"}, ${a.enfants} enfant${a.enfants > 1 ? "s" : ""}, autres revenus ${eur(a.autresRevenus)}` },
    { t: "Épargne salariale", k: ["interessement", "abondement"], d: (a) => `intéressement ${eur(a.interessement)}, abondement ${eur(a.abondement)}` },
  ];
  function ecartsHTML(r) {
    const T = S.associes.tom, Rm = S.associes.remi;
    const ecart = r.associes.tom.netPoche - r.associes.remi.netPoche;
    const diffs = [];
    for (const th of THEMES) {
      if (th.k.every((k) => T[k] === Rm[k])) continue;
      // même réglage pour Remi que pour Tom sur ce thème : de combien l'écart change-t-il ?
      const c = JSON.parse(JSON.stringify(S));
      for (const k of th.k) c.associes.remi[k] = T[k];
      const r2 = E.simuler(c), e2 = r2.associes.tom.netPoche - r2.associes.remi.netPoche;
      diffs.push({ th, poids: ecart - e2 });
    }
    diffs.sort((a, b) => Math.abs(b.poids) - Math.abs(a.poids));
    const titre = Math.abs(ecart) < 12 ? "Tom et Remi ont le même montant pour vivre"
      : `${ecart > 0 ? "Tom" : "Remi"} a ${eur(Math.abs(ecart) / 12)} de plus par mois pour vivre`;
    return `<div class="panel-head"><h2>${titre}</h2><span class="sub">${diffs.length ? "Les réglages qui diffèrent entre vos deux fiches" : "Vos deux fiches ont les mêmes réglages"}</span></div>
      ${diffs.length ? `<div class="tbl-wrap"><table class="ecarts"><thead><tr><th>Réglage</th><th>Tom</th><th>Remi</th><th style="text-align:right">Effet sur l'écart</th></tr></thead><tbody>
      ${diffs.map(({ th, poids }) => `<tr><td><b>${th.t}</b></td><td>${esc(th.d(T))}</td><td>${esc(th.d(Rm))}</td>
        <td class="m">${Math.abs(poids) < 12 ? "<span class='muted'>presque rien</span>" : `${poids > 0 ? "+" : "−"} ${eur(Math.abs(poids) / 12)}/mois pour ${poids > 0 ? "Tom" : "Remi"}`}</td></tr>`).join("")}
      </tbody></table></div>
      <p class="note-s" style="margin-top:10px">Pour vous mettre à égalité, utilisez « Copier vers Remi » ou « Copier vers Tom » en haut d'une fiche (la situation personnelle, comme le foyer, n'est pas copiée).</p>` : ""}`;
  }

  function barHTML(r) {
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
    return `<div class="panel-head"><h2>Où va le bénéfice de Nexus</h2><span class="sub">${eur(r.s.benefice)} au départ · ${pct(r.etat / Math.max(1, r.s.benefice))} d'impôts et cotisations</span></div>
      <div class="bar" role="img" aria-label="Répartition du bénéfice">${parts.map((p) => p.v > 0 ? `<i style="width:${(p.v / total) * 100}%;background:${p.c}" title="${esc(p.k)} : ${eur(p.v)}"></i>` : "").join("")}</div>
      <div class="bar-legend">${parts.map((p) => `<div><span class="dot" style="background:${p.c}"></span>${esc(p.k)}<b>${eur(p.v)}</b></div>`).join("")}</div>`;
  }

  function detailHTML(r) {
    return `<div class="tbl-wrap"><table>
      <thead><tr><th>Dépense</th><th>Pour</th><th>Payée par</th><th style="text-align:right">Prix</th><th>Imposable</th><th>Règle</th></tr></thead>
      <tbody>${r.lignes.map((l) => `<tr><td><b>${esc(l.poste)}</b></td><td><span class="who" ${l.pour === "Tom" || l.pour === "Remi" ? `style="color:${COL[l.pour.toLowerCase()]}"` : ""}>${esc(l.pour)}</span></td><td><span class="who">${esc(l.payeur)}</span></td>
        <td class="m">${eur(l.prix)}${l.unite === "achat" ? " <span class='muted small'>achat</span>" : ""}</td><td class="${l.imposable ? "" : "noo"}">${l.imposable ? eur(l.imposable) : "Non"}</td>
        <td><span class="chip ${l.statut}">${l.statut === "ok" ? "Légal" : "Sous conditions"}</span><div class="rule">${esc(l.regle)}</div></td></tr>`).join("")}</tbody></table></div>`;
  }

  const PERS_LABELS = {
    salaireBrut: ["Salaire brut", eur], holding: ["Passe par sa holding", (v) => (v ? "Oui" : "Non")],
    redistribPct: ["Reversé par sa holding", pct], optionBareme: ["Imposition des dividendes", (v) => (v ? "Barème" : "PFU 31,4 %")],
    voitureMode: ["Voiture", (v) => ({ ik: "Perso + IK", fonction: "De fonction", perso: "Perso" })[v]],
    telephoneSAS: ["Téléphone payé par Nexus", (v) => (v ? "Oui" : "Non")], ordiSAS: ["Ordinateur payé par Nexus", (v) => (v ? "Oui" : "Non")],
    autreSAS: ["Mobilier payé par Nexus", (v) => (v ? "Oui" : "Non")], forfaitSAS: ["Forfaits payés par Nexus", (v) => (v ? "Oui" : "Non")],
  };
  function optHTML(cur) {
    if (!opt) return "";
    const best = opt.resultat;
    const tr = (lab, a, b) => a === b ? "" : `<tr class="chg"><td>${lab}</td><td>${esc(a)}</td><td>${esc(b)}</td></tr>`;
    let rows = tr("Dividendes distribués", pct(S.dividendesPct), pct(opt.reglages.dividendesPct));
    for (const id of IDS) for (const k of Object.keys(PERS_LABELS)) {
      if (k === "redistribPct" && !opt.reglages.associes[id].holding) continue;
      const [lab, f] = PERS_LABELS[k];
      rows += tr(`${NOMS[id]} · ${lab}`, f(S.associes[id][k]), f(opt.reglages.associes[id][k]));
    }
    const gain = best.objectif - cur.objectif;
    return `<div class="optres">
      <div class="panel-head" style="margin-bottom:8px"><h2 style="font-size:15px">${gain > 1 ? "+" + eur(gain) + " par an pour vous deux" : "Vos réglages sont déjà les meilleurs"}</h2>
      <span class="chip ${opt.contraintesOk ? "ok" : "cond"}">${opt.contraintesOk ? "Besoins et réserve respectés" : "Contraintes impossibles à tenir"}</span></div>
      ${rows ? `<div class="tbl-wrap"><table class="diff"><thead><tr><th>Changement</th><th>Actuel</th><th>Proposé</th></tr></thead><tbody>${rows}</tbody></table></div>` : ""}
      <div class="kv" style="margin-top:8px">${IDS.map((id) => `<div><span>${NOMS[id]}, pour vivre par mois</span><b>${eur(cur.associes[id].netPoche / 12)} → ${eur(best.associes[id].netPoche / 12)}</b></div><div><span>Holding de ${NOMS[id]}</span><b>${eur(cur.associes[id].holdingGarde)} → ${eur(best.associes[id].holdingGarde)}</b></div>`).join("")}</div>
      ${rows ? `<div style="margin-top:12px"><button class="btn dark small" type="button" id="applyOpt">Appliquer ces réglages</button></div>` : ""}</div>`;
  }
  function appliquerOpt() {
    S.dividendesPct = opt.reglages.dividendesPct;
    for (const id of IDS) for (const k of Object.keys(PERS_LABELS)) S.associes[id][k] = opt.reglages.associes[id][k];
    opt = null; saveSim(); renderSim(); toast("Réglages appliqués");
  }

  function viewSimulateur() {
    return `<div class="title-row"><div><h1>Simulateur</h1><p>Nexus appartient à 50/50 à la holding de Tom et à celle de Remi. Changez un chiffre : tout se recalcule.</p></div>
      <button class="btn" type="button" id="resetSim">Valeurs d'exemple</button></div>
      <div id="simView" class="simv">
        ${nexusHTML()}
        <div class="cards">${IDS.map(cardHTML).join("")}</div>
        <section class="panel" id="ecartBox"></section>
        <section class="panel" id="barBox"></section>
        ${locauxHTML()}
        <section class="panel" id="optPanel">
          <div class="panel-head"><h2>Optimisation</h2><span class="sub">Cherche les salaires, dividendes, holdings, voitures et matériel qui vous enrichissent le plus à deux, légalement</span></div>
          <div class="opt-ctl">
            <div class="f"><span class="lbl">L'argent laissé dans les holdings, la SCI ou Nexus compte</span>${seg("soc.poidsBloque", [[1, "À 100 %"], [0.686, "Après impôt de sortie"], [0, "Pas du tout"]])}</div>
            ${tog("soc.salairesEgaux", "Même salaire pour les deux")}${tog("soc.retraite4T", "4 trimestres de retraite chacun")}${tog("soc.autoriserHolding", "Autoriser les holdings")}
            <button class="btn dark" type="button" id="runOpt">${ico("spark")}Optimiser</button>
          </div>
          <div id="optOut"></div>
        </section>
        <section class="panel" id="alertBox"></section>
        <details class="panel"><summary class="sum-h"><h2>Toutes les dépenses : qui paie quoi, règles</h2></summary><div id="detailBox" style="margin-top:12px"></div></details>
      </div>`;
  }

  function renderSim() {
    const y = window.scrollY;
    $("#view").innerHTML = viewSimulateur();
    bindSim(); update();
    window.scrollTo(0, y);
  }

  function parseVal(t, raw) {
    const n = parseFloat(String(raw).replace(",", "."));
    if (!isFinite(n)) return 0;
    if (t === "pct") return Math.min(1, Math.max(0, n / 100));
    if (t === "rate") return Math.max(0, n / 100);
    if (t === "int") return Math.max(0, Math.round(n));
    return n;
  }

  function bindSim() {
    const v = $("#simView");
    $("#resetSim").onclick = () => { S = E.normaliser({ pretHorlogerie: 50000 }); opt = null; saveSim(); renderSim(); toast("Valeurs d'exemple rechargées"); };
    v.addEventListener("input", (e) => {
      const t = e.target; if (!t.dataset.p || t.type === "checkbox" || t.tagName === "SELECT") return;
      setP(t.dataset.p, parseVal(t.dataset.t, t.value)); opt = null; saveSim(); update();
    });
    v.addEventListener("change", (e) => {
      const t = e.target; if (!t.dataset.p) return;
      if (t.type === "checkbox") setP(t.dataset.p, t.checked);
      else if (t.tagName === "SELECT") setP(t.dataset.p, isNaN(+t.value) ? t.value : +t.value);
      else return;
      opt = null; saveSim(); renderSim();
    });
    v.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.p && b.dataset.v != null) { const raw = b.dataset.v; setP(b.dataset.p, isNaN(+raw) ? raw : +raw); opt = null; saveSim(); renderSim(); }
      else if (b.dataset.sal) { const [id, val] = b.dataset.sal.split(":"); S.associes[id].salaireBrut = val === "=" ? S.associes[autre(id)].salaireBrut : +val; opt = null; saveSim(); renderSim(); }
      else if (b.dataset.copy) {
        const src = S.associes[b.dataset.copy], dst = S.associes[autre(b.dataset.copy)];
        for (const k in E.ASSOCIE) if (k !== "partCapital" && k !== "couple" && k !== "enfants" && k !== "autresRevenus" && k !== "besoinNet") dst[k] = src[k];
        opt = null; saveSim(); renderSim(); toast(`Réglages de ${NOMS[b.dataset.copy]} copiés vers ${NOMS[autre(b.dataset.copy)]}`);
      }
      else if (b.id === "caFactures") { S.ca = Math.round(facturesCA().total); S.benefice = S.ca - S.charges; saveSim(); renderSim(); toast("Chiffre d'affaires repris des factures"); }
      else if (b.id === "runOpt") {
        b.disabled = true; b.textContent = "Calcul…";
        setTimeout(() => { opt = E.optimiser(S); update(); b.disabled = false; b.innerHTML = ico("spark") + "Optimiser"; const p = $("#optOut"); if (p) p.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" }); }, 30);
      }
    });
  }
  // ---------- flux ----------
  function viewFlux() {
    const r = E.simuler(S), T = r.associes.tom, Rm = r.associes.remi;
    const sciOn = S.locauxMode === "sci";
    const k = (n) => (Math.round(n / 100) / 10).toLocaleString("fr-FR") + " k€";
    const ed = (d, cls, mk) => `<path class="ed ${cls}" d="${d}" ${mk ? `marker-end="url(#fx-${mk})"` : ""}/>`;
    const lb = (x, y, t, cls, anchor) => `<text class="el ${cls}" x="${x}" y="${y}" text-anchor="${anchor || "start"}" style="paint-order:stroke;stroke:var(--bg1);stroke-width:4px;stroke-linejoin:round">${esc(t)}</text>`;
    const node = (x, y, w, hgt, cls, title, sub1, sub2, dark) => `<rect class="nd ${cls}" x="${x}" y="${y}" width="${w}" height="${hgt}" rx="20"/>
      <text class="nt ${dark ? "on-dark" : ""}" x="${x + 18}" y="${y + 30}">${esc(title)}</text>
      ${sub1 ? `<text class="ns ${dark ? "on-dark-s" : ""}" x="${x + 18}" y="${y + 51}">${esc(sub1)}</text>` : ""}
      ${sub2 ? `<text class="ns ${dark ? "on-dark-s" : ""}" x="${x + 18}" y="${y + 69}">${esc(sub2)}</text>` : ""}`;
    const sciOwner = { holdings: "vos deux holdings", holdingTom: "holding de Tom", holdingRemi: "holding de Remi", direct: "Tom et Remi" }[S.sciProprio];
    const apportTom = sciOn && r.sci.w.tom > 0, apportRemi = sciOn && r.sci.w.remi > 0;
    const svg = `<svg viewBox="0 0 1100 640" role="img" aria-label="Flux d'argent entre Tom, Remi, leurs holdings, Nexus, la SCI et l'horlogerie de Remi">
      <defs>${["ok", "cond", "no", "in"].map((m) => `<marker id="fx-${m}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="mk-${m}"/></marker>`).join("")}</defs>
      ${ed("M110 116 V 248", "ok", "ok")}${lb(118, 196, "apport des titres", "mut")}
      ${T.hold ? ed("M200 248 V 118", "ok", "ok") + lb(208, 150, "reversé " + k(T.hold.verse), "ok") : ""}
      ${ed("M990 116 V 248", "ok", "ok")}${lb(982, 196, "apport des titres", "mut", "end")}
      ${Rm.hold ? ed("M900 248 V 118", "ok", "ok") + lb(892, 150, "reversé " + k(Rm.hold.verse), "ok", "end") : ""}
      ${ed("M430 96 V 228", "in", "in")}${lb(438, 168, "levée", "mut")}
      ${ed("M670 96 V 228", "in", "in")}${lb(678, 168, "chiffre d'affaires", "mut")}
      ${ed("M400 228 C 370 150 330 92 264 86", "ok", "ok")}${lb(300, 112, "salaire net " + k(T.netSalaire), "ok")}
      ${ed("M700 228 C 730 150 770 92 836 86", "ok", "ok")}${lb(800, 112, "salaire net " + k(Rm.netSalaire), "ok", "end")}
      ${ed("M264 270 H 378", "own", "")}${lb(321, 262, Math.round(T.p.partCapital * 100) + " % du capital", "mut", "middle")}
      ${ed("M378 320 H 264", "ok", "ok")}${lb(321, 340, "dividendes " + k(T.dividendesVous), "ok", "middle")}
      ${ed("M836 270 H 722", "own", "")}${lb(779, 262, Math.round(Rm.p.partCapital * 100) + " % du capital", "mut", "middle")}
      ${ed("M722 320 H 836", "ok", "ok")}${lb(779, 340, "dividendes " + k(Rm.dividendesVous), "ok", "middle")}
      ${ed("M550 500 V 362", "cond", "cond")}${lb(558, 440, "CIR · CII · JEI", "cond")}
      ${ed("M150 348 V 478", apportTom ? "ok" : "own", apportTom ? "ok" : "")}${lb(158, 420, apportTom ? "apport SCI" : "apport (si SCI)", apportTom ? "ok" : "mut")}
      ${ed("M410 362 C 390 450 330 520 264 528", sciOn ? "cond" : "own", sciOn ? "cond" : "")}${lb(330, 472, sciOn ? "loyer " + k(r.loyerSAS) : "loyer (si SCI)", sciOn ? "cond" : "mut")}
      ${apportRemi ? ed("M900 348 C 860 430 400 470 264 512", "ok", "ok") + lb(640, 452, "apport SCI de Remi", "ok") : ""}
      ${ed("M990 348 V 478", "ok", "ok")}${lb(982, 410, "capital + prêt " + k(S.pretHorlogerie || 0), "ok", "end")}${lb(982, 428, "convention de trésorerie", "mut", "end")}
      ${ed("M690 362 C 720 450 780 520 836 528", "no", "no")}${lb(770, 476, "✕ prêt direct interdit", "no")}
      ${node(40, 30, 224, 86, "you", "Tom", "Président ou DG · " + T.trimestres + " trimestres", "pour vivre " + k(T.netPoche))}
      ${node(836, 30, 224, 86, "remi", "Remi", "Cofondateur · " + Rm.trimestres + " trimestres", "pour vivre " + k(Rm.netPoche))}
      ${node(330, 30, 200, 66, "", "Investisseurs", "levée prévue", "")}
      ${node(570, 30, 200, 66, "", "Clients", "B2B, Nexus Back", "")}
      ${node(40, 250, 224, 98, T.p.holding ? "you" : "ghost", "Holding de Tom", T.p.holding ? "SAS à l'IS · mère-fille" : "pas encore créée", "garde " + k(T.holdingGarde))}
      ${node(380, 230, 340, 132, "main", "Nexus Intelligence SAS", "Bénéfice " + k(r.s.benefice) + " · IS " + k(r.isSAS), "Reste dans Nexus " + k(r.garde), true)}
      ${node(836, 250, 224, 98, Rm.p.holding ? "remi" : "ghost", "Holding de Remi", Rm.p.holding ? "SAS à l'IS · mère-fille" : "pas encore créée", "garde " + k(Rm.holdingGarde) + " · contrôle l'horlogerie")}
      ${node(40, 480, 224, 98, sciOn ? "you" : "ghost", "SCI", sciOn ? "à " + sciOwner : "si Nexus a besoin de locaux", sciOn ? "bâtiment " + k(S.sciPrix) : "")}
      ${node(450, 500, 200, 76, "", "État", "crédits d'impôt", "")}
      ${node(836, 480, 224, 98, "remi", "Horlogerie de Remi", "Ancienne auto-entreprise", "filiale de sa holding")}
    </svg>`;
    return `<div class="title-row"><div><h1>Flux d'argent</h1><p>Vos deux groupes autour de Nexus, avec les montants du simulateur pour chacun.</p></div>
      <div class="seg">${["ok:Légal", "cond:Sous conditions", "no:Interdit"].map((s) => { const [c, l] = s.split(":"); return `<span class="chip ${c}" style="margin:2px">${l}</span>`; }).join("")}</div></div>
      <div class="panel">
        <div class="fgrid" style="margin-bottom:14px">
          <div class="f"><label for="fx-pret">Financement de l'horlogerie par la holding de Remi</label><div class="inbox"><input type="number" id="fx-pret" step="1000" value="${S.pretHorlogerie || 0}"><span>€</span></div></div>
          <div class="f"><span class="lbl">Capital de Nexus</span><div class="inbox"><input type="text" value="Tom ${Math.round(T.p.partCapital * 100)} % · Remi ${Math.round(Rm.p.partCapital * 100)} %" disabled aria-label="Capital"><span>réglé dans le simulateur</span></div></div>
        </div>
        <div class="flux-wrap">${svg}</div>
      </div>
      <div class="two">
        <div class="panel"><div class="panel-head"><h2>Côté Tom</h2></div><div class="alerts">
          ${fluxItem("ok", "Salaire de Nexus", eur(T.salaire) + " brut, " + T.trimestres + " trimestres validés.")}
          ${fluxItem(T.p.holding ? "ok" : "info", "Holding personnelle de Tom", "Reçoit " + eur(T.dividendesVous) + " de dividendes, garde " + eur(T.holdingGarde) + " après avoir reversé " + eur(T.hold ? T.hold.verse : 0) + ".")}
          ${fluxItem("ok", "Apport des actions Nexus à sa holding", "Plus-value en report (art. 150-0 B ter). Si la holding revend dans les 3 ans, réinvestir 60 % sous 2 ans.")}
          ${fluxItem(sciOn ? "cond" : "info", "SCI et loyer payé par Nexus", "Loyer au prix du marché, bail écrit. Si la SCI n'appartient qu'à l'un de vous, l'autre doit approuver la convention.")}
        </div></div>
        <div class="panel"><div class="panel-head"><h2>Côté Remi</h2></div><div class="alerts">
          ${fluxItem("ok", "Salaire de Nexus", eur(Rm.salaire) + " brut, " + Rm.trimestres + " trimestres validés.")}
          ${fluxItem(Rm.p.holding ? "ok" : "info", "Holding personnelle de Remi", "Reçoit " + eur(Rm.dividendesVous) + " de dividendes, garde " + eur(Rm.holdingGarde) + " après avoir reversé " + eur(Rm.hold ? Rm.hold.verse : 0) + ".")}
          ${fluxItem("ok", "Sa holding finance son horlogerie", "Elle contrôle l'horlogerie : capital ou convention de trésorerie, intérêts au taux de marché. Intégration fiscale possible si elle la détient à 95 %.")}
          ${fluxItem("no", "Nexus qui prête ou paie pour l'horlogerie", "Aucun lien de capital entre Nexus et l'horlogerie : prêt interdit et abus de biens sociaux, car Tom en supporterait la moitié du coût.")}
          ${fluxItem("no", "Factures entre les deux groupes sans vraie prestation", "Acte anormal de gestion. Toute facture doit correspondre à un service réel, au prix du marché, approuvé par l'autre associé.")}
        </div></div>
      </div>`;
  }
  const fluxItem = (c, t, d) => `<div class="alert"><span class="chip ${c}">${c === "ok" ? "Légal" : c === "cond" ? "Conditions" : c === "no" ? "Interdit" : "Option"}</span><span><b>${esc(t)}</b><br><span class="note-s" style="font-size:12.5px">${esc(d)}</span></span></div>`;

  // ---------- data (db capability) ----------
  const data = { crm: [], factures: [], societe: {} };
  let db = null, dbStatus = "loading", canWrite = true, dl = null;
  async function useCap(name) {
    for (let i = 0; i < 20; i++) {
      if (window.claude && typeof window.claude.use === "function") { try { return await window.claude.use(name); } catch (e) { return null; } }
      await new Promise((r) => setTimeout(r, 250));
    }
    return null;
  }
  async function initData() {
    db = await useCap("db");
    if (!db) { dbStatus = "local"; rerenderData(); return; }
    try {
      const user = await useCap("user");
      if (user && typeof user.can === "function") { const w = await user.can("data.write"); if (w === false) canWrite = false; }
    } catch (e) { /* keep */ }
    const timer = setTimeout(() => { if (dbStatus === "loading") { dbStatus = "slow"; rerenderData(); } }, 10000);
    const onErr = (e) => { if (e && (e.code === "revoked" || e.code === "not_granted" || e.code === "capability_disabled")) { dbStatus = "local"; rerenderData(); } };
    db.collection("crm").onSnapshot((s) => { clearTimeout(timer); data.crm = s.docs.map((d) => Object.assign({ id: d.id }, d.data())); dbStatus = "ok"; rerenderData(); }, onErr);
    db.collection("factures").onSnapshot((s) => { data.factures = s.docs.map((d) => Object.assign({ id: d.id }, d.data())); dbStatus = "ok"; rerenderData(); }, onErr);
    db.doc("config/societe").onSnapshot((s) => { data.societe = s.exists ? Object.assign({}, s.data()) : {}; rerenderData(); }, onErr);
  }
  function rerenderData() {
    const v = route();
    if ((v === "crm" || v === "factures") && !$(".modal-bg")) render();
    // le simulateur propose de reprendre le CA des factures dès qu'elles arrivent
    if (v === "simulateur" && !$("#caFactures") && facturesCA().total > 0) {
      const a = document.activeElement;
      if (!(a && a.closest && a.closest("#simView") && a.tagName === "INPUT")) renderSim();
    }
  }
  async function saveDoc(coll, obj) {
    const body = JSON.parse(JSON.stringify(obj)); const id = body.id; delete body.id;
    if (!db) {
      const list = data[coll]; const nid = id || "local-" + Date.now();
      const i = list.findIndex((x) => x.id === nid); const row = Object.assign({ id: nid }, body);
      i >= 0 ? (list[i] = row) : list.push(row); rerenderData(); return nid;
    }
    try {
      if (id) { await db.collection(coll).doc(id).set(body); return id; }
      const ref = await db.collection(coll).add(body); return ref.id;
    } catch (e) {
      if (e && e.code === "invalid_argument") { canWrite = false; toast("Lecture seule : demandez un accès Contributeur"); }
      else toast("Enregistrement impossible, réessayez");
      throw e;
    }
  }
  async function deleteDoc(coll, id) {
    if (!db) { data[coll] = data[coll].filter((x) => x.id !== id); rerenderData(); return; }
    try { await db.collection(coll).doc(id).delete(); } catch (e) { toast("Suppression impossible"); }
  }
  async function saveSociete(obj) {
    if (!db) { data.societe = obj; return; }
    try { await db.doc("config/societe").set(obj); } catch (e) { toast("Enregistrement impossible"); }
  }
  const dataBanner = () => dbStatus === "local" ? `<div class="alert" style="margin-bottom:12px"><span class="chip cond">Hors ligne</span><span>Données non enregistrées dans cette vue : ouvrez la page sur claude.ai pour les partager avec Remi.</span></div>`
    : dbStatus === "slow" ? `<div class="alert" style="margin-bottom:12px"><span class="chip info">Chargement</span><span>Les données mettent du temps à arriver.</span></div>`
    : !canWrite ? `<div class="alert" style="margin-bottom:12px"><span class="chip info">Lecture seule</span><span>Vous pouvez consulter, pas modifier.</span></div>` : "";

  // ---------- CRM ----------
  const STAGES = [["prospect", "Prospects"], ["demo", "Démo en cours"], ["devis", "Devis envoyé"], ["gagne", "Gagné"]];
  const PROBA = { prospect: 0.1, demo: 0.3, devis: 0.6, gagne: 1, perdu: 0 };
  let crmFilter = "tous", crmSearch = "", showLost = false;
  const initials = (s) => (String(s || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2) || "?").toUpperCase();
  const avColor = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ["var(--c1)", "var(--c2)", "var(--c4)", "var(--c5)", "#c98a12"][h % 5]; };

  function viewCRM() {
    const deals = data.crm.filter((d) => (crmFilter === "tous" || d.owner === crmFilter) && (!crmSearch || (d.entreprise + " " + d.contact).toLowerCase().includes(crmSearch.toLowerCase())));
    const open = deals.filter((d) => d.etape !== "gagne" && d.etape !== "perdu");
    const pipe = open.reduce((s, d) => s + (+d.valeur || 0), 0);
    const weighted = open.reduce((s, d) => s + (+d.valeur || 0) * (d.proba != null && d.proba !== "" ? d.proba / 100 : PROBA[d.etape] || 0), 0);
    const won = deals.filter((d) => d.etape === "gagne").reduce((s, d) => s + (+d.valeur || 0), 0);
    const lost = deals.filter((d) => d.etape === "perdu");
    const empty = data.crm.length === 0;
    return `<div class="title-row"><div><h1>Clients et pipeline</h1><p>Partagé entre vous et Remi. Chaque client garde le lien de son dossier Google Drive.</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn dark" type="button" id="newDeal" ${canWrite ? "" : "disabled"}>${ico("plus")}Nouveau client</button></div></div>
      ${dataBanner()}
      <div class="kpis" style="margin-bottom:18px">
        <div class="kpi"><span>Pipeline ouvert</span><b>${eur(pipe)}</b><small>${open.length} affaire${open.length > 1 ? "s" : ""}</small></div>
        <div class="kpi"><span>Pondéré par la probabilité</span><b>${eur(weighted)}</b><small>prévision de CA</small></div>
        <div class="kpi"><span>Gagné</span><b>${eur(won)}</b><small>${deals.filter((d) => d.etape === "gagne").length} client(s)</small></div>
        <div class="kpi"><span>Perdu</span><b>${lost.length}</b><small>affaire(s)</small></div>
      </div>
      <div class="panel">
        <div class="panel-head">
          <div class="seg">${[["tous", "Tous"], ["Tom", "Tom"], ["Remi", "Remi"]].map(([v, l]) => `<button type="button" data-own="${v}" class="${crmFilter === v ? "on" : ""}">${l}</button>`).join("")}</div>
          <div class="inbox" style="min-width:220px"><input type="search" id="crmSearch" placeholder="Rechercher un client" value="${esc(crmSearch)}" aria-label="Rechercher un client"></div>
        </div>
        ${dbStatus === "loading" ? `<div class="empty"><b>Chargement des clients…</b></div>` : empty ? `<div class="empty"><b>Aucun client pour l'instant</b><span>Ajoutez un prospect : nom, contact, valeur estimée et lien du dossier Drive.</span><button class="btn dark" type="button" id="newDeal2" ${canWrite ? "" : "disabled"}>${ico("plus")}Ajouter le premier client</button></div>` : `
        <div class="board">${STAGES.map(([st, lab]) => {
          const list = deals.filter((d) => d.etape === st);
          return `<div class="col" data-stage="${st}"><div class="col-h">${lab}<span>${list.length}</span></div>
            ${list.map((d) => `<button type="button" class="dealc" draggable="${canWrite}" data-id="${esc(d.id)}">
              <span class="av" style="background:${avColor(d.entreprise)}">${esc(initials(d.entreprise))}</span>
              <span class="tx"><b>${esc(d.entreprise)}</b><small>${esc(d.contact || "Pas de contact")}${d.prochaine ? " · " + esc(d.prochaine) : ""}</small></span>
              <span class="side"><b>${eur(+d.valeur || 0)}</b>${d.drive ? `<span title="Dossier Drive">${"Drive"}</span>` : ""}${d.owner ? `<span>${esc(d.owner)}</span>` : ""}</span></button>`).join("")}
          </div>`;
        }).join("")}</div>
        <div class="lost">${lost.length ? `<button class="btn small" type="button" id="toggleLost">${showLost ? "Masquer" : "Voir"} les ${lost.length} affaire(s) perdue(s)</button>` : ""}</div>
        ${showLost ? `<div class="board" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr));margin-top:12px">${lost.map((d) => `<button type="button" class="dealc" data-id="${esc(d.id)}"><span class="av" style="background:var(--c6)">${esc(initials(d.entreprise))}</span><span class="tx"><b>${esc(d.entreprise)}</b><small>${esc(d.contact || "")}</small></span><span class="side"><b>${eur(+d.valeur || 0)}</b></span></button>`).join("")}</div>` : ""}`}
      </div>`;
  }

  function bindCRM() {
    const nd = () => dealModal({ etape: "prospect", owner: "Tom", proba: "", date: todayISO() });
    ["#newDeal", "#newDeal2"].forEach((s) => { const b = $(s); if (b) b.onclick = nd; });
    $$("[data-own]").forEach((b) => b.onclick = () => { crmFilter = b.dataset.own; render(); });
    const se = $("#crmSearch"); if (se) se.oninput = () => { crmSearch = se.value; const pos = se.selectionStart; render(); const n = $("#crmSearch"); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
    const tl = $("#toggleLost"); if (tl) tl.onclick = () => { showLost = !showLost; render(); };
    $$(".dealc").forEach((c) => {
      c.onclick = () => { const d = data.crm.find((x) => x.id === c.dataset.id); if (d) dealModal(Object.assign({}, d)); };
      c.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", c.dataset.id); });
    });
    $$(".col").forEach((col) => {
      col.addEventListener("dragover", (e) => { e.preventDefault(); col.classList.add("drop"); });
      col.addEventListener("dragleave", () => col.classList.remove("drop"));
      col.addEventListener("drop", (e) => {
        e.preventDefault(); col.classList.remove("drop");
        const d = data.crm.find((x) => x.id === e.dataTransfer.getData("text/plain"));
        if (d && d.etape !== col.dataset.stage) saveDoc("crm", Object.assign({}, d, { etape: col.dataset.stage, maj: new Date().toISOString() })).catch(() => {});
      });
    });
  }

  function openModal(html, bind) {
    $("#modalRoot").innerHTML = `<div class="modal-bg" role="dialog" aria-modal="true"><div class="modal">${html}</div></div>`;
    const bg = $(".modal-bg");
    bg.addEventListener("mousedown", (e) => { if (e.target === bg) closeModal(); });
    document.addEventListener("keydown", escClose);
    bind($(".modal"));
    const first = $(".modal input, .modal select, .modal textarea"); if (first) first.focus();
  }
  function escClose(e) { if (e.key === "Escape") closeModal(); }
  function closeModal() { $("#modalRoot").innerHTML = ""; document.removeEventListener("keydown", escClose); render(); }
  const tin = (id, lab, val, type, extra) => `<div class="f ${extra || ""}"><label for="${id}">${lab}</label><input class="tin" id="${id}" type="${type || "text"}" value="${esc(val == null ? "" : val)}"></div>`;

  function dealModal(d) {
    openModal(`<h2>${d.id ? esc(d.entreprise) : "Nouveau client"}</h2>
      <div class="fgrid">
        ${tin("d-ent", "Entreprise", d.entreprise)}${tin("d-contact", "Contact", d.contact)}
        ${tin("d-email", "E-mail", d.email, "email")}${tin("d-tel", "Téléphone", d.tel, "tel")}
        ${tin("d-val", "Valeur estimée HT (€)", d.valeur, "number")}${tin("d-proba", "Probabilité (%), vide = selon l'étape", d.proba, "number")}
        <div class="f"><label for="d-etape">Étape</label><select class="tin" id="d-etape">${STAGES.concat([["perdu", "Perdu"]]).map(([v, l]) => `<option value="${v}" ${d.etape === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="f"><label for="d-owner">Suivi par</label><select class="tin" id="d-owner">${["Tom", "Remi"].map((o) => `<option ${d.owner === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
        ${tin("d-next", "Prochaine action", d.prochaine)}${tin("d-date", "Date de la prochaine action", d.date, "date")}
        ${tin("d-siren", "SIREN (pour facturer)", d.siren)}${tin("d-adr", "Adresse de facturation", d.adresse)}
        <div class="f wide"><label for="d-drive">Dossier Google Drive (lien)</label><div style="display:flex;gap:8px"><input class="tin" id="d-drive" type="url" placeholder="https://drive.google.com/drive/folders/…" value="${esc(d.drive || "")}">${d.drive && /^https:\/\//.test(d.drive) ? `<a class="btn" href="${esc(d.drive)}" target="_blank" rel="noopener">${ico("folder")}Ouvrir</a>` : ""}</div></div>
        <div class="f wide"><label for="d-notes">Notes</label><textarea class="tin" id="d-notes">${esc(d.notes || "")}</textarea></div>
      </div>
      <div class="modal-actions"><div>${d.id ? `<button class="btn" type="button" id="d-del">Supprimer</button>` : ""}${d.id ? `<button class="btn" type="button" id="d-inv">${ico("file")}Créer une facture</button>` : ""}</div>
      <div><button class="btn" type="button" id="d-cancel">Annuler</button><button class="btn dark" type="button" id="d-save" ${canWrite ? "" : "disabled"}>Enregistrer</button></div></div>`, (m) => {
      const read = () => Object.assign(d, {
        entreprise: $("#d-ent", m).value.trim() || "Sans nom", contact: $("#d-contact", m).value.trim(), email: $("#d-email", m).value.trim(), tel: $("#d-tel", m).value.trim(),
        valeur: +$("#d-val", m).value || 0, proba: $("#d-proba", m).value === "" ? "" : Math.max(0, Math.min(100, +$("#d-proba", m).value)),
        etape: $("#d-etape", m).value, owner: $("#d-owner", m).value, prochaine: $("#d-next", m).value.trim(), date: $("#d-date", m).value,
        siren: $("#d-siren", m).value.replace(/\s/g, ""), adresse: $("#d-adr", m).value.trim(), drive: $("#d-drive", m).value.trim(), notes: $("#d-notes", m).value, maj: new Date().toISOString(),
      });
      $("#d-cancel", m).onclick = closeModal;
      $("#d-save", m).onclick = async () => { read(); try { await saveDoc("crm", d); closeModal(); toast("Client enregistré"); } catch (e) { /* toast shown */ } };
      const del = $("#d-del", m);
      if (del) del.onclick = async () => {
        if (del.dataset.armed) { await deleteDoc("crm", d.id); closeModal(); toast("Client supprimé"); }
        else { del.dataset.armed = "1"; del.textContent = "Confirmer la suppression"; del.style.color = "var(--no)"; }
      };
      const inv = $("#d-inv", m);
      if (inv) inv.onclick = () => { read(); closeModal(); location.hash = "#factures"; setTimeout(() => invoiceModal(newInvoice(d)), 50); };
    });
  }

  // ---------- Factures ----------
  const STATUTS = { brouillon: ["Brouillon", "info"], emise: ["Émise", "acc"], payee: ["Payée", "ok"], retard: ["En retard", "no"] };
  const statutDe = (f) => f.statut === "emise" && f.echeance && f.echeance < todayISO() ? "retard" : f.statut;
  const totaux = (f) => {
    const parTaux = {}; let ht = 0;
    for (const l of f.lignes || []) { const m = (+l.qte || 0) * (+l.pu || 0); ht += m; const t = +l.tva || 0; parTaux[t] = (parTaux[t] || 0) + m; }
    let tva = 0; for (const t in parTaux) tva += parTaux[t] * t / 100;
    return { ht, tva, ttc: ht + tva, parTaux };
  };
  function newInvoice(deal) {
    return { statut: "brouillon", date: todayISO(), echeance: addDays(todayISO(), 30), nature: "services", tvaDebits: false,
      clientNom: deal ? deal.entreprise : "", clientSiren: deal ? deal.siren || "" : "", clientAdresse: deal ? deal.adresse || "" : "", clientTva: "", dealId: deal ? deal.id : "",
      lignes: [{ desc: deal ? "Licence Nexus" : "", qte: 1, pu: deal ? +deal.valeur || 0 : 0, tva: 20 }], notes: "" };
  }
  function nextNumero(dateISO) {
    const y = (dateISO || todayISO()).slice(0, 4);
    const max = data.factures.filter((f) => f.numero && f.numero.startsWith("FAC-" + y)).reduce((m, f) => Math.max(m, parseInt(f.numero.split("-")[2], 10) || 0), 0);
    return `FAC-${y}-${String(max + 1).padStart(4, "0")}`;
  }

  function viewFactures() {
    const fs = data.factures.slice().sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.numero || "").localeCompare(a.numero || ""));
    const year = todayISO().slice(0, 4);
    const aEnc = fs.filter((f) => f.statut === "emise").reduce((s, f) => s + totaux(f).ttc, 0);
    const retard = fs.filter((f) => statutDe(f) === "retard");
    const encaisse = fs.filter((f) => f.statut === "payee" && (f.payeLe || f.date || "").startsWith(year)).reduce((s, f) => s + totaux(f).ttc, 0);
    const soc = data.societe || {};
    const socOk = soc.raison && soc.siren && soc.adresse;
    return `<div class="title-row"><div><h1>Factures</h1><p>Registre partagé, numérotation continue à l'émission, export au format électronique CII (norme EN 16931) pour votre plateforme agréée.</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="socBtn">${ico("gear")}Société émettrice</button><button class="btn dark" type="button" id="newInv" ${canWrite ? "" : "disabled"}>${ico("plus")}Nouvelle facture</button></div></div>
      ${dataBanner()}
      ${socOk ? "" : `<div class="alert" style="margin-bottom:12px"><span class="chip cond">À compléter</span><span>Renseignez la société émettrice (raison sociale, SIREN, adresse, TVA) : ces mentions sont obligatoires sur chaque facture.</span></div>`}
      <div class="kpis" style="margin-bottom:18px">
        <div class="kpi"><span>À encaisser</span><b>${eur(aEnc)}</b><small>factures émises TTC</small></div>
        <div class="kpi"><span>En retard</span><b>${retard.length}</b><small>${eur(retard.reduce((s, f) => s + totaux(f).ttc, 0))}</small></div>
        <div class="kpi"><span>Encaissé en ${year}</span><b>${eur(encaisse)}</b><small>TTC</small></div>
        <div class="kpi"><span>Brouillons</span><b>${fs.filter((f) => f.statut === "brouillon").length}</b><small>sans numéro tant qu'ils ne sont pas émis</small></div>
      </div>
      <div class="panel" style="margin-bottom:18px">
        <div class="panel-head"><h2>Registre</h2></div>
        ${dbStatus === "loading" ? `<div class="empty"><b>Chargement des factures…</b></div>` : fs.length === 0 ? `<div class="empty"><b>Aucune facture</b><span>Créez-en une ici ou depuis un client gagné du CRM.</span></div>` : `
        <div class="tbl-wrap"><table><thead><tr><th>N°</th><th>Client</th><th>Date</th><th>Échéance</th><th style="text-align:right">HT</th><th style="text-align:right">TTC</th><th>Statut</th></tr></thead><tbody>
        ${fs.map((f) => { const t = totaux(f), st = STATUTS[statutDe(f)] || STATUTS.brouillon; return `<tr class="inv-row" data-id="${esc(f.id)}" tabindex="0"><td><b>${esc(f.numero || "—")}</b></td><td>${esc(f.clientNom)}</td><td>${fdate(f.date)}</td><td>${fdate(f.echeance)}</td><td class="m">${eur2(t.ht)}</td><td class="m">${eur2(t.ttc)}</td><td><span class="chip ${st[1]}">${st[0]}</span></td></tr>`; }).join("")}
        </tbody></table></div>`}
      </div>
      <div class="panel"><div class="panel-head"><h2>Facturation électronique obligatoire</h2><span class="sub">Calendrier de la réforme</span></div>
        <div class="timeline">
          <div class="tl now"><b>1er septembre 2026</b><span>Toutes les entreprises doivent pouvoir recevoir des factures électroniques via une plateforme agréée. Grandes entreprises et ETI émettent en électronique.</span></div>
          <div class="tl"><b>1er septembre 2027</b><span>PME et micro-entreprises, donc Nexus, émettent en électronique et transmettent l'e-reporting (ventes aux particuliers, international).</span></div>
          <div class="tl"><b>Formats acceptés</b><span>Factur-X, UBL ou CII. L'export de cette page produit du CII ; la plateforme agréée choisie par Nexus le transmet.</span></div>
          <div class="tl"><b>Nouvelles mentions</b><span>SIREN du client, adresse de livraison si différente, nature biens ou services, option TVA sur les débits.</span></div>
        </div></div>`;
  }

  function bindFactures() {
    const n = $("#newInv"); if (n) n.onclick = () => invoiceModal(newInvoice(null));
    const sb = $("#socBtn"); if (sb) sb.onclick = societeModal;
    $$(".inv-row").forEach((r) => {
      const open = () => { const f = data.factures.find((x) => x.id === r.dataset.id); if (f) invoiceModal(JSON.parse(JSON.stringify(f))); };
      r.onclick = open; r.onkeydown = (e) => { if (e.key === "Enter") open(); };
    });
  }

  function societeModal() {
    const s = Object.assign({ raison: "Nexus Intelligence", forme: "SAS", capital: "", siren: "", tva: "", rcs: "", adresse: "", cp: "", ville: "", iban: "", email: "" }, data.societe);
    openModal(`<h2>Société émettrice</h2><p class="note-s">Mentions imprimées sur chaque facture. Partagées avec Remi.</p>
      <div class="fgrid">${tin("s-raison", "Raison sociale", s.raison)}${tin("s-forme", "Forme", s.forme)}${tin("s-capital", "Capital social (€)", s.capital)}${tin("s-siren", "SIREN", s.siren)}
      ${tin("s-tva", "N° de TVA intracommunautaire", s.tva)}${tin("s-rcs", "Ville du RCS", s.rcs)}${tin("s-adr", "Adresse", s.adresse, "text", "wide")}${tin("s-cp", "Code postal", s.cp)}${tin("s-ville", "Ville", s.ville)}
      ${tin("s-iban", "IBAN (paiement)", s.iban)}${tin("s-email", "E-mail de facturation", s.email, "email")}</div>
      <div class="modal-actions"><div></div><div><button class="btn" type="button" id="s-cancel">Annuler</button><button class="btn dark" type="button" id="s-save" ${canWrite ? "" : "disabled"}>Enregistrer</button></div></div>`, (m) => {
      $("#s-cancel", m).onclick = closeModal;
      $("#s-save", m).onclick = async () => {
        const v = (id) => $(id, m).value.trim();
        await saveSociete({ raison: v("#s-raison"), forme: v("#s-forme"), capital: v("#s-capital"), siren: v("#s-siren").replace(/\s/g, ""), tva: v("#s-tva").replace(/\s/g, ""), rcs: v("#s-rcs"), adresse: v("#s-adr"), cp: v("#s-cp"), ville: v("#s-ville"), iban: v("#s-iban").replace(/\s/g, ""), email: v("#s-email") });
        closeModal(); toast("Société enregistrée");
      };
    });
  }

  function invoiceModal(f) {
    const locked = f.statut !== "brouillon";
    const lineHTML = (l, i) => `<div class="line" data-i="${i}">
      <input class="tin" data-f="desc" placeholder="Désignation" value="${esc(l.desc)}" ${locked ? "disabled" : ""} aria-label="Désignation">
      <input class="tin" data-f="qte" type="number" step="0.01" value="${esc(l.qte)}" ${locked ? "disabled" : ""} aria-label="Quantité">
      <input class="tin" data-f="pu" type="number" step="0.01" value="${esc(l.pu)}" ${locked ? "disabled" : ""} aria-label="Prix unitaire HT">
      <select class="tin tva" data-f="tva" ${locked ? "disabled" : ""} aria-label="Taux de TVA">${[20, 10, 5.5, 2.1, 0].map((t) => `<option value="${t}" ${+l.tva === t ? "selected" : ""}>${String(t).replace(".", ",")} %</option>`).join("")}</select>
      ${locked ? "" : `<button class="x" type="button" data-del="${i}" aria-label="Retirer la ligne">×</button>`}</div>`;
    const st = STATUTS[statutDe(f)] || STATUTS.brouillon;
    openModal(`<div class="panel-head" style="margin:0"><h2>${f.numero ? esc(f.numero) : "Facture brouillon"}</h2><span class="chip ${st[1]}">${st[0]}</span></div>
      ${locked ? `<p class="note-s">Une facture émise ne se modifie plus : en cas d'erreur, émettez un avoir.</p>` : ""}
      <div class="fgrid">
        ${tin("i-client", "Client", f.clientNom)}${tin("i-siren", "SIREN du client", f.clientSiren)}
        ${tin("i-tvacl", "TVA intracom. du client", f.clientTva)}${tin("i-adr", "Adresse du client", f.clientAdresse)}
        ${tin("i-date", "Date d'émission", f.date, "date")}${tin("i-ech", "Échéance (60 jours max.)", f.echeance, "date")}
        <div class="f"><label for="i-nat">Nature</label><select class="tin" id="i-nat">${[["services", "Prestations de services"], ["biens", "Livraison de biens"], ["mixte", "Mixte"]].map(([v, l]) => `<option value="${v}" ${f.nature === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <label class="tog f" style="align-self:end"><span>TVA sur les débits</span><input type="checkbox" id="i-deb" ${f.tvaDebits ? "checked" : ""}></label>
      </div>
      <div class="f"><span class="lbl">Lignes (quantité, prix unitaire HT, TVA)</span><div class="lines" id="i-lines">${(f.lignes || []).map(lineHTML).join("")}</div>
      ${locked ? "" : `<div><button class="btn small" type="button" id="i-add">${ico("plus")}Ajouter une ligne</button></div>`}</div>
      <div class="kv" id="i-tot"></div>
      ${tin("i-notes", "Note", f.notes, "text")}
      <p class="note-s">Mentions ajoutées automatiquement : pénalités de retard au taux BCE + 10 points, indemnité forfaitaire de recouvrement de 40 €, pas d'escompte pour paiement anticipé${f.tvaDebits ? ", TVA acquittée sur les débits" : ""}.</p>
      <div class="modal-actions">
        <div>${f.id && f.statut === "brouillon" ? `<button class="btn" type="button" id="i-del">Supprimer le brouillon</button>` : ""}
          ${f.numero ? `<button class="btn" type="button" id="i-xml">${ico("download")}Export électronique (CII)</button>` : ""}</div>
        <div><button class="btn" type="button" id="i-cancel">Fermer</button>
          ${f.statut === "brouillon" ? `<button class="btn" type="button" id="i-save" ${canWrite ? "" : "disabled"}>Enregistrer le brouillon</button><button class="btn dark" type="button" id="i-emit" ${canWrite ? "" : "disabled"}>Émettre</button>` : ""}
          ${f.statut === "emise" ? `<button class="btn dark" type="button" id="i-paid" ${canWrite ? "" : "disabled"}>Marquer payée</button>` : ""}</div>
      </div>`, (m) => {
      const readLines = () => { f.lignes = $$(".line", m).map((row) => ({ desc: $('[data-f="desc"]', row).value, qte: +$('[data-f="qte"]', row).value || 0, pu: +$('[data-f="pu"]', row).value || 0, tva: +$('[data-f="tva"]', row).value })); };
      const read = () => {
        if (locked) return;
        Object.assign(f, { clientNom: $("#i-client", m).value.trim(), clientSiren: $("#i-siren", m).value.replace(/\s/g, ""), clientTva: $("#i-tvacl", m).value.replace(/\s/g, ""), clientAdresse: $("#i-adr", m).value.trim(),
          date: $("#i-date", m).value, echeance: $("#i-ech", m).value, nature: $("#i-nat", m).value, tvaDebits: $("#i-deb", m).checked, notes: $("#i-notes", m).value });
        readLines();
      };
      const paintTot = () => {
        if (!locked) readLines();
        const t = totaux(f);
        $("#i-tot", m).innerHTML = Object.keys(t.parTaux).map((k) => `<div><span>TVA ${String(k).replace(".", ",")} % sur ${eur2(t.parTaux[k])}</span><b>${eur2(t.parTaux[k] * k / 100)}</b></div>`).join("") +
          `<div><span>Total HT</span><b>${eur2(t.ht)}</b></div><div class="tot"><span>Total TTC</span><b>${eur2(t.ttc)}</b></div>`;
      };
      paintTot();
      const lines = $("#i-lines", m);
      lines.addEventListener("input", paintTot); lines.addEventListener("change", paintTot);
      lines.addEventListener("click", (e) => { const b = e.target.closest("[data-del]"); if (!b) return; readLines(); f.lignes.splice(+b.dataset.del, 1); lines.innerHTML = f.lignes.map(lineHTML).join(""); paintTot(); });
      const add = $("#i-add", m); if (add) add.onclick = () => { readLines(); f.lignes.push({ desc: "", qte: 1, pu: 0, tva: 20 }); lines.innerHTML = f.lignes.map(lineHTML).join(""); paintTot(); };
      $("#i-cancel", m).onclick = closeModal;
      const check = () => {
        const errs = [];
        if (!f.clientNom) errs.push("le nom du client");
        if (!/^\d{9}$/.test(f.clientSiren || "")) errs.push("un SIREN client à 9 chiffres");
        if (!f.lignes.length || f.lignes.some((l) => !l.desc)) errs.push("une désignation sur chaque ligne");
        if (f.echeance && f.date && f.echeance > addDays(f.date, 60)) errs.push("une échéance à 60 jours au plus");
        const s = data.societe || {}; if (!(s.raison && s.siren && s.adresse)) errs.push("les informations de la société émettrice");
        return errs;
      };
      const sv = $("#i-save", m); if (sv) sv.onclick = async () => { read(); try { f.id = await saveDoc("factures", f); closeModal(); toast("Brouillon enregistré"); } catch (e) { /* toast */ } };
      const em = $("#i-emit", m); if (em) em.onclick = async () => {
        read(); const errs = check();
        if (errs.length) { toast("Il manque " + errs.join(", ")); return; }
        if (!em.dataset.armed) { em.dataset.armed = "1"; em.textContent = "Confirmer : numéro " + nextNumero(f.date); return; }
        f.numero = nextNumero(f.date); f.statut = "emise"; f.emiseLe = new Date().toISOString();
        try { f.id = await saveDoc("factures", f); closeModal(); toast("Facture " + f.numero + " émise"); } catch (e) { f.statut = "brouillon"; delete f.numero; }
      };
      const pd = $("#i-paid", m); if (pd) pd.onclick = async () => { f.statut = "payee"; f.payeLe = todayISO(); try { await saveDoc("factures", f); closeModal(); toast("Facture payée"); } catch (e) { /* toast */ } };
      const dl0 = $("#i-del", m); if (dl0) dl0.onclick = async () => {
        if (dl0.dataset.armed) { await deleteDoc("factures", f.id); closeModal(); toast("Brouillon supprimé"); }
        else { dl0.dataset.armed = "1"; dl0.textContent = "Confirmer la suppression"; dl0.style.color = "var(--no)"; }
      };
      const xb = $("#i-xml", m); if (xb) xb.onclick = () => exportXML(f);
    });
  }

  const xe = (s) => esc(s);
  const amt = (n) => (Math.round(n * 100) / 100).toFixed(2);
  const d102 = (iso) => (iso || "").replace(/-/g, "");
  function ciiXML(f) {
    const s = data.societe || {}, t = totaux(f);
    const party = (tag, name, siren, tva, adr, cp, ville) => `<ram:${tag}><ram:Name>${xe(name)}</ram:Name>${siren ? `<ram:SpecifiedLegalOrganization><ram:ID schemeID="0002">${xe(siren)}</ram:ID></ram:SpecifiedLegalOrganization>` : ""}<ram:PostalTradeAddress>${cp ? `<ram:PostcodeCode>${xe(cp)}</ram:PostcodeCode>` : ""}${adr ? `<ram:LineOne>${xe(adr)}</ram:LineOne>` : ""}${ville ? `<ram:CityName>${xe(ville)}</ram:CityName>` : ""}<ram:CountryID>FR</ram:CountryID></ram:PostalTradeAddress>${tva ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${xe(tva)}</ram:ID></ram:SpecifiedTaxRegistration>` : ""}</ram:${tag}>`;
    const lines = (f.lignes || []).map((l, i) => `<ram:IncludedSupplyChainTradeLineItem><ram:AssociatedDocumentLineDocument><ram:LineID>${i + 1}</ram:LineID></ram:AssociatedDocumentLineDocument><ram:SpecifiedTradeProduct><ram:Name>${xe(l.desc)}</ram:Name></ram:SpecifiedTradeProduct><ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>${amt(l.pu)}</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement><ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="C62">${l.qte}</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery><ram:SpecifiedLineTradeSettlement><ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>${+l.tva ? "S" : "E"}</ram:CategoryCode><ram:RateApplicablePercent>${l.tva}</ram:RateApplicablePercent></ram:ApplicableTradeTax><ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>${amt(l.qte * l.pu)}</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation></ram:SpecifiedLineTradeSettlement></ram:IncludedSupplyChainTradeLineItem>`).join("");
    const taxes = Object.keys(t.parTaux).map((k) => `<ram:ApplicableTradeTax><ram:CalculatedAmount>${amt(t.parTaux[k] * k / 100)}</ram:CalculatedAmount><ram:TypeCode>VAT</ram:TypeCode>${+k ? "" : "<ram:ExemptionReason>Exonération</ram:ExemptionReason>"}<ram:BasisAmount>${amt(t.parTaux[k])}</ram:BasisAmount><ram:CategoryCode>${+k ? "S" : "E"}</ram:CategoryCode>${f.tvaDebits ? "<ram:DueDateTypeCode>5</ram:DueDateTypeCode>" : ""}<ram:RateApplicablePercent>${k}</ram:RateApplicablePercent></ram:ApplicableTradeTax>`).join("");
    const notes = ["Pénalités de retard : taux BCE + 10 points. Indemnité forfaitaire pour frais de recouvrement : 40 €. Pas d'escompte pour paiement anticipé.", f.notes].filter(Boolean).map((n) => `<ram:IncludedNote><ram:Content>${xe(n)}</ram:Content></ram:IncludedNote>`).join("");
    return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100">
<rsm:ExchangedDocumentContext><ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>urn:cen.eu:en16931:2017</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter></rsm:ExchangedDocumentContext>
<rsm:ExchangedDocument><ram:ID>${xe(f.numero)}</ram:ID><ram:TypeCode>380</ram:TypeCode><ram:IssueDateTime><udt:DateTimeString format="102">${d102(f.date)}</udt:DateTimeString></ram:IssueDateTime>${notes}</rsm:ExchangedDocument>
<rsm:SupplyChainTradeTransaction>${lines}
<ram:ApplicableHeaderTradeAgreement>${party("SellerTradeParty", s.raison, s.siren, s.tva, s.adresse, s.cp, s.ville)}${party("BuyerTradeParty", f.clientNom, f.clientSiren, f.clientTva, f.clientAdresse, "", "")}</ram:ApplicableHeaderTradeAgreement>
<ram:ApplicableHeaderTradeDelivery/>
<ram:ApplicableHeaderTradeSettlement><ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>${s.iban ? `<ram:SpecifiedTradeSettlementPaymentMeans><ram:TypeCode>58</ram:TypeCode><ram:PayeePartyCreditorFinancialAccount><ram:IBANID>${xe(s.iban)}</ram:IBANID></ram:PayeePartyCreditorFinancialAccount></ram:SpecifiedTradeSettlementPaymentMeans>` : ""}${taxes}<ram:SpecifiedTradePaymentTerms><ram:DueDateDateTime><udt:DateTimeString format="102">${d102(f.echeance)}</udt:DateTimeString></ram:DueDateDateTime></ram:SpecifiedTradePaymentTerms><ram:SpecifiedTradeSettlementHeaderMonetarySummation><ram:LineTotalAmount>${amt(t.ht)}</ram:LineTotalAmount><ram:TaxBasisTotalAmount>${amt(t.ht)}</ram:TaxBasisTotalAmount><ram:TaxTotalAmount currencyID="EUR">${amt(t.tva)}</ram:TaxTotalAmount><ram:GrandTotalAmount>${amt(t.ttc)}</ram:GrandTotalAmount><ram:DuePayableAmount>${amt(t.ttc)}</ram:DuePayableAmount></ram:SpecifiedTradeSettlementHeaderMonetarySummation></ram:ApplicableHeaderTradeSettlement>
</rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;
  }
  async function exportXML(f) {
    const xml = ciiXML(f);
    if (!dl) dl = await useCap("downloads");
    if (dl) {
      try { await dl.save({ filename: f.numero + ".xml", data: new Blob([xml], { type: "application/xml" }) }); toast("Fichier prêt"); return; }
      catch (e) { if (e && e.code === "declined") return; }
    }
    openModal(`<h2>${esc(f.numero)}.xml</h2><p class="note-s">Le téléchargement n'est pas disponible ici : copiez le contenu.</p><textarea class="tin" id="xmlbox" style="min-height:320px;font-family:ui-monospace,Consolas,monospace;font-size:12px" readonly>${esc(xml)}</textarea>
      <div class="modal-actions"><div></div><div><button class="btn" type="button" id="x-copy">Copier</button><button class="btn dark" type="button" id="x-close">Fermer</button></div></div>`, (m) => {
      $("#x-close", m).onclick = closeModal;
      $("#x-copy", m).onclick = () => { const ta = $("#xmlbox", m); navigator.clipboard.writeText(ta.value).then(() => toast("Copié"), () => { ta.select(); }); };
    });
  }

  // ---------- Règles ----------
  function viewRegles() {
    const R = [
      ["Salaire du dirigeant", "ok", "Assimilé salarié (président ou DG de SAS). 600 h × SMIC brut par an valident 4 trimestres (" + eur(4 * E.P.HEURES_TRIMESTRE * E.P.SMIC_H) + "). Retraite de base maximale à partir de 1 PASS (" + eur(E.P.PASS) + ")."],
      ["Dividendes", "ok", "PFU 31,4 % depuis le 01/01/2026 (12,8 % IR + 18,6 % prélèvements sociaux), ou barème avec abattement de 40 %."],
      ["IS à taux réduit", "ok", "15 % jusqu'à 42 500 € de bénéfice si le CA est sous 10 M€ et le capital détenu à 75 % au moins par des personnes physiques, directement ou via des sociétés qui remplissent elles-mêmes ces conditions : vos deux holdings personnelles conviennent."],
      ["Deux associés à 50/50", "ok", "Salaires fixés librement par décision des associés ; dividendes toujours au prorata du capital, sauf actions de préférence prévues dans les statuts. Toute convention entre Nexus et la holding ou la SCI d'un associé est approuvée par l'autre."],
      ["Régime mère-fille", "ok", "5 % du capital au moins, détenu 2 ans : seuls 5 % des dividendes sont taxés à l'IS de la holding."],
      ["Intégration fiscale", "cond", "95 % du capital au moins. Impossible entre Nexus et vos holdings ; possible entre la holding de Remi et son horlogerie si elle la détient à 95 %."],
      ["Apport-cession", "ok", "Report d'imposition de la plus-value d'apport ; revente par la holding dans les 3 ans : réinvestir 60 % sous 2 ans."],
      ["Indemnités kilométriques", "cond", "Voiture personnelle, trajets professionnels réels, journal de bord, barème fiscal. Jamais en plus d'une voiture de fonction."],
      ["Voiture de fonction", "cond", "TVA non récupérable. Déduction plafonnée (30 000 € pour l'électrique). Usage privé = avantage en nature, avec abattement pour l'électrique."],
      ["Repas d'affaires", "cond", "Client ou prospect nommé et objet noté. Vos repas seuls ne sont pas déductibles."],
      ["Cadeaux clients", "cond", "TVA récupérable jusqu'à 73 € TTC par bénéficiaire et par an. Garder la liste des bénéficiaires."],
      ["Téléphone, ordinateur", "ok", "Achetés par la société et inscrits à l'actif. Usage privé raisonnable des outils numériques : pas d'avantage en nature."],
      ["Télétravail", "ok", "Allocation exonérée jusqu'à 2,70 € par jour, 59,40 € par mois (limite URSSAF)."],
      ["Loyer d'une SCI à Nexus", "cond", "Prix du marché, bail écrit, convention réglementée approuvée par les associés de Nexus."],
      ["Logement de fonction", "cond", "Avantage en nature égal au loyer de marché, soumis à cotisations et à l'IR."],
      ["Logement dans la SCI", "cond", "Loyer de marché payé par vous. Occupation gratuite par un associé : acte anormal de gestion."],
      ["Location meublée en SCI à l'IR", "no", "Au-delà de 10 % des recettes, la SCI devient imposable à l'IS."],
      ["Épargne salariale", "later", "Dès que Nexus a un salarié : intéressement sans IR s'il est placé sur le PEE, abondement jusqu'à 8 % du PASS."],
      ["CESU préfinancé", "later", "Ouvert à tous les salariés selon les mêmes règles, dans le plafond annuel. Réservé au dirigeant : avantage en nature."],
      ["Management fees", "cond", "Vraie prestation, contrat, prix de marché. Déconseillé pour vous : Nexus vous paie déjà pour la diriger."],
      ["Prêt entre sociétés", "no", "Seulement entre sociétés liées par le capital, avec convention et intérêts de marché. Nexus ne peut pas prêter à l'horlogerie de Remi."],
      ["Facture électronique", "ok", "Réception obligatoire depuis le 01/09/2026, émission pour les PME le 01/09/2027, via une plateforme agréée."],
    ];
    const lab = { ok: "Légal", cond: "Sous conditions", no: "Interdit", later: "Plus tard" };
    return `<div class="title-row"><div><h1>Règles et limites</h1><p>Ce que le simulateur applique. Chiffres connus au 17/11/2026 : à revérifier chaque année et à faire valider par un expert-comptable avant d'agir.</p></div></div>
      <div class="panel"><div class="tbl-wrap"><table><thead><tr><th>Sujet</th><th>Statut</th><th>Règle</th></tr></thead><tbody>
      ${R.map(([s, c, t]) => `<tr><td><b>${esc(s)}</b></td><td><span class="chip ${c}">${lab[c]}</span></td><td>${esc(t)}</td></tr>`).join("")}</tbody></table></div>
      <p class="note-s src" style="margin-top:14px">Sources : <a href="https://bofip.impots.gouv.fr" target="_blank" rel="noopener">BOFiP</a> · <a href="https://boss.gouv.fr" target="_blank" rel="noopener">BOSS (cotisations, avantages, frais)</a> · <a href="https://www.impots.gouv.fr/professionnel/facturation-electronique" target="_blank" rel="noopener">impots.gouv.fr, facturation électronique</a> · <a href="https://www.legifrance.gouv.fr" target="_blank" rel="noopener">Légifrance</a>. Cotisations du dirigeant : taux moyens estimés (42 % patronal, 22 % salarial jusqu'à 1 PASS).</p></div>`;
  }

  // ---------- render ----------
  function render() {
    renderChrome();
    const v = route(), el = $("#view");
    if (v === "simulateur") {
      renderSim();
    } else if (v === "flux") {
      el.innerHTML = viewFlux();
      const pt = $("#fx-pret");
      pt.onchange = () => { S.pretHorlogerie = Math.max(0, +pt.value || 0); saveSim(); render(); const n = $("#fx-pret"); if (n) n.focus(); };
    } else if (v === "crm") { el.innerHTML = viewCRM(); bindCRM(); }
    else if (v === "factures") { el.innerHTML = viewFactures(); bindFactures(); }
    else el.innerHTML = viewRegles();
  }
  window.addEventListener("hashchange", () => { $("#modalRoot").innerHTML = ""; render(); window.scrollTo(0, 0); });
  if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paintThemeButtons);
  render();
  initData();
})();
