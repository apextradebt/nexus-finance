// Petit backend local, branché dans le serveur Vite (npm run dev / npm run preview).
// Les données du CRM, des factures et de la société sont des fichiers JSON dans pilotage/data/,
// versionnés dans le dépôt : on les partage avec Remi par git, comme le code.
import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";

const COLLS = ["crm", "factures"];
const MAX_BODY = 1_000_000;

export default function pilotageApi(dataDir) {
  const file = (name) => path.join(dataDir, name + ".json");

  async function lire(name, vide) {
    try { return JSON.parse(await fs.readFile(file(name), "utf8")); }
    catch (e) { if (e.code === "ENOENT") return vide; throw e; }
  }
  // Écriture atomique (fichier temporaire puis renommage), JSON indenté et trié pour des diffs git lisibles.
  async function ecrire(name, valeur) {
    await fs.mkdir(dataDir, { recursive: true });
    const tri = Array.isArray(valeur) ? valeur.slice().sort((a, b) => String(a.id).localeCompare(String(b.id))) : valeur;
    const tmp = file(name) + "." + process.pid + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(tri, null, 2) + "\n", "utf8");
    await fs.rename(tmp, file(name));
  }

  // Numéro suivant calculé côté serveur, sur le fichier relu à l'instant : pas de doublon dans un même dossier.
  function prochainNumero(factures, dateISO) {
    const y = (dateISO || new Date().toISOString()).slice(0, 4);
    const max = factures.filter((f) => f.numero && f.numero.startsWith("FAC-" + y)).reduce((m, f) => Math.max(m, parseInt(f.numero.split("-")[2], 10) || 0), 0);
    return `FAC-${y}-${String(max + 1).padStart(4, "0")}`;
  }

  const corps = (req) => new Promise((ok, ko) => {
    let s = "";
    req.setEncoding("utf8");
    req.on("data", (c) => { s += c; if (s.length > MAX_BODY) { ko(Object.assign(new Error("trop gros"), { status: 413 })); req.destroy(); } });
    req.on("end", () => { try { ok(s ? JSON.parse(s) : {}); } catch { ko(Object.assign(new Error("JSON invalide"), { status: 400 })); } });
    req.on("error", ko);
  });
  const envoyer = (res, status, obj) => { res.statusCode = status; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(obj)); };

  // Une écriture à la fois, pour ne jamais perdre une modification
  let file_attente = Promise.resolve();
  const enSerie = (fn) => { const p = file_attente.then(fn, fn); file_attente = p.catch(() => {}); return p; };

  async function traiter(req, res) {
    const url = new URL(req.url, "http://local");
    const parts = url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    const m = req.method;

    if (m === "GET" && parts.length === 1 && parts[0] === "data") {
      const [crm, factures, societe] = await Promise.all([lire("crm", []), lire("factures", []), lire("societe", {})]);
      return envoyer(res, 200, { crm, factures, societe });
    }
    if (parts[0] === "societe" && parts.length === 1 && m === "PUT") {
      const body = await corps(req);
      await enSerie(() => ecrire("societe", body));
      return envoyer(res, 200, body);
    }
    const coll = parts[0];
    if (!COLLS.includes(coll)) return envoyer(res, 404, { error: "inconnu" });

    if (m === "POST" && parts.length === 1) {
      const body = await corps(req);
      delete body.id;
      return envoyer(res, 201, await enSerie(async () => {
        const list = await lire(coll, []);
        const row = { id: randomUUID().slice(0, 8), ...body };
        list.push(row);
        await ecrire(coll, list);
        return row;
      }));
    }
    if (m === "PUT" && parts.length === 2) {
      const body = await corps(req);
      return envoyer(res, 200, await enSerie(async () => {
        const list = await lire(coll, []);
        const row = { ...body, id: parts[1] };
        const i = list.findIndex((x) => x.id === row.id);
        if (i >= 0) list[i] = row; else list.push(row);
        await ecrire(coll, list);
        return row;
      }));
    }
    if (m === "DELETE" && parts.length === 2) {
      await enSerie(async () => { const list = await lire(coll, []); await ecrire(coll, list.filter((x) => x.id !== parts[1])); });
      return envoyer(res, 200, { ok: true });
    }
    // Émission : le serveur attribue le numéro et fige la facture
    if (coll === "factures" && m === "POST" && parts.length === 3 && parts[2] === "emettre") {
      const body = await corps(req);
      return envoyer(res, 200, await enSerie(async () => {
        const list = await lire("factures", []);
        const i = list.findIndex((x) => x.id === parts[1]);
        const deja = i >= 0 ? list[i] : null;
        if (deja && deja.statut !== "brouillon") return deja;
        const row = { ...body, id: parts[1], statut: "emise", numero: prochainNumero(list, body.date), emiseLe: new Date().toISOString() };
        if (i >= 0) list[i] = row; else list.push(row);
        await ecrire("factures", list);
        return row;
      }));
    }
    return envoyer(res, 405, { error: "méthode" });
  }

  const middleware = (req, res, next) => {
    if (!req.url.startsWith("/api/")) return next();
    traiter(req, res).catch((e) => envoyer(res, e.status || 500, { error: e.message }));
  };

  return {
    name: "pilotage-api",
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}
