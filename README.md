# Nexus finance

Outils financiers de Nexus (Tom et Remi, associés 50/50, chacun avec sa holding perso). Tout tourne en local, sans service externe.

| Dossier / fichier | Rôle |
|---|---|
| `pilotage/` | Appli React « Pilotage Nexus » : simulateur rémunération / holding / SCI / avantages, optimiseur, schéma des flux, CRM et registre de factures (export CII XML). |
| `schema-flux-financiers.html` | Première version statique du schéma des flux du groupe. |
| `build_budget.py`, `recalc.ps1` | Génèrent `Nexus-Budget-12-mois.xlsx` (et le PDF) ; `recalc.ps1` recalcule les formules via Excel. |

## Lancer Pilotage

Il faut Node.js 20 ou plus.

```bash
cd pilotage
npm install
npm run dev
```

Ouvrir http://localhost:5190. `npm start` fait la même chose sur une version compilée (plus rapide, sans rechargement à chaud).

## Où sont les données

| Quoi | Où | Partagé avec Remi ? |
|---|---|---|
| Clients (CRM) | `pilotage/data/crm.json` | Oui, par git |
| Factures | `pilotage/data/factures.json` | Oui, par git |
| Société émettrice | `pilotage/data/societe.json` | Oui, par git |
| Réglages du simulateur, thème | le navigateur de chacun | Non : chacun garde ses propres simulations |

Le serveur de `npm run dev` (fichier `pilotage/server/api.js`) lit et écrit ces fichiers JSON. Pour partager, on les commit et on les pousse comme le code :

```bash
git pull
# … travailler dans l'appli …
git add pilotage/data
git commit -m "CRM et factures"
git push
```

Pour que vos données se rejoignent, travaillez sur la **même branche**. Avant d'émettre une facture, faites un `git pull`, puis un `git push` juste après : le numéro (FAC-AAAA-NNNN) est calculé sur le registre local, et deux factures émises en même temps sur deux ordinateurs pourraient recevoir le même numéro.

## Code

| Fichier | Contenu |
|---|---|
| `src/engine.js` | Moteur fiscal (IS, cotisations, IR, holdings, SCI, avantages, optimiseur). Sans React, testable dans Node. |
| `src/sim/state.jsx` | État du simulateur (sauvegardé dans le navigateur) et contrôles reliés (`Num`, `Tog`, `Seg`, `Sel`). |
| `src/sim/Simulateur.jsx` | Fiches Tom et Remi, bloc Nexus, écarts entre les deux, répartition du bénéfice, SCI, optimisation. |
| `src/views/` | Flux d'argent, CRM, Factures (avec fenêtres client, facture, société), Règles. |
| `src/lib/` | Formats, icônes, montants animés, fenêtres, accès aux données (`data.jsx`), règles de facturation et export CII. |
| `server/api.js` | API locale `/api/...` branchée dans Vite : lecture et écriture de `data/*.json`, numérotation des factures. |

Le moteur se teste sans navigateur :

```bash
node -e "import('./src/engine.js').then(m => console.log(m.default.simuler(m.default.normaliser({})).associes.tom.netPoche))"
```

Les taux et seuils sont ceux de 2026 et doivent être revus chaque année. Tout montage (holding, SCI, avantages) est à valider par un expert-comptable ou un avocat fiscaliste avant d'agir.
