// Construit dist/artifact.html : la page publiée sur claude.ai (sans doctype ni <head>, le squelette de publication les ajoute).
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const dir = new URL("../dist/assets/", import.meta.url);
const files = readdirSync(dir);
const read = (ext) => files.filter((f) => f.endsWith(ext)).map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
const js = read(".js").replace(/<\/script/gi, "<\/script");
const css = read(".css").replace(/<\/style/gi, "<\/style");

const page = `<title>Pilotage Nexus</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap">
<style>${css}</style>
<div id="root"></div>
<script type="module">${js}</script>
`;
writeFileSync(new URL("../dist/artifact.html", import.meta.url), page);
console.log(`dist/artifact.html ${(page.length / 1024).toFixed(0)} Ko`);
