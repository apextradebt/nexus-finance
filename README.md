# Nexus finance

Outils financiers de Nexus (Tom et Remi, associés 50/50, chacun avec sa holding perso).

| Dossier / fichier | Rôle |
|---|---|
| `pilotage/` | Appli React « Pilotage Nexus » : simulateur rémunération / holding / SCI / avantages, optimiseur, schéma des flux, CRM et registre de factures (CII XML). Publiée en artifact claude.ai. |
| `schema-flux-financiers.html` | Première version statique du schéma des flux du groupe. |
| `build_budget.py`, `recalc.ps1` | Génèrent `Nexus-Budget-12-mois.xlsx` (et le PDF) ; `recalc.ps1` recalcule les formules via Excel. |

## Pilotage (React + Vite)

```bash
cd pilotage
npm install
npm run dev      # http://localhost:5190
npm run build    # dist/ + dist/artifact.html (page unique à publier sur claude.ai)
```

| Fichier | Contenu |
|---|---|
| `src/engine.js` | Moteur fiscal (IS, cotisations, IR, holdings, SCI, avantages, optimiseur). Sans React, testable dans Node. |
| `src/sim/state.jsx` | État du simulateur (sauvegardé dans le navigateur) et contrôles reliés (`Num`, `Tog`, `Seg`, `Sel`). |
| `src/sim/Simulateur.jsx` | Fiches Tom et Remi, bloc Nexus, écarts entre les deux, répartition du bénéfice, SCI, optimisation. |
| `src/views/` | Flux d'argent, CRM, Factures (avec fenêtres client, facture, société), Règles. |
| `src/lib/` | Formats, icônes, montants animés, fenêtres modales, données partagées (`db` claude.ai), règles de facturation et export CII. |

Le moteur se teste sans navigateur :

```bash
node -e "import('./src/engine.js').then(m => console.log(m.default.simuler(m.default.normaliser({})).associes.tom.netPoche))"
```

En local, la page n'a pas accès à `window.claude` : le CRM et les factures restent en mémoire (bandeau « Hors ligne »). Sur claude.ai, ils sont partagés avec Remi via la base de l'artifact.

Les taux et seuils sont ceux de 2026 et doivent être revus chaque année. Tout montage (holding, SCI, avantages) est à valider par un expert-comptable ou un avocat fiscaliste avant d'agir.
