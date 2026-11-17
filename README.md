# Nexus finance

Outils financiers de Nexus (Tom et Remi, associés 50/50, chacun avec sa holding perso).

| Dossier / fichier | Rôle |
|---|---|
| `pilotage/` | Page « Pilotage Nexus » : simulateur rémunération / holding / SCI / avantages, optimiseur, schéma des flux, CRM et registre de factures (CII XML). Publiée en artifact claude.ai. |
| `schema-flux-financiers.html` | Première version statique du schéma des flux du groupe. |
| `build_budget.py`, `recalc.ps1` | Génèrent `Nexus-Budget-12-mois.xlsx` (et le PDF) ; `recalc.ps1` recalcule les formules via Excel. |

## Pilotage en local

`pilotage/engine.js` est le moteur fiscal (navigateur et Node) :

```bash
node -e "const E=require('./pilotage/engine.js'); console.log(E.simuler({}).associes.tom.netPoche)"
```

La page n'a pas de balise charset (le squelette de publication l'ajoute) : pour la tester en local, l'ouvrir via un petit fichier HTML avec `<meta charset="utf-8">`.

Les taux et seuils sont ceux de 2026 et doivent être revus chaque année. Tout montage (holding, SCI, avantages) est à valider par un expert-comptable ou un avocat fiscaliste avant d'agir.
