# Nexus ERP sur un Mac (Apple Silicon)

Tout tourne sur un seul Mac, dans Docker :

| Service | Rôle | Adresse |
|---|---|---|
| `web` | l'appli React, servie par Caddy, qui relaie `/api` vers l'API | `http://<nom-du-mac>.local` |
| `api` | serveur NestJS de Rémy (`nexus-erp-api`) | via l'appli, `/api/docs` pour la doc |
| `nextcloud` | fichiers, tâches (Deck), notes | `http://<nom-du-mac>.local:8081` |
| `db`, `redis`, `cron` | Postgres, cache et tâches de fond de Nextcloud | internes |

Les données vivent dans les volumes Docker `nexus_db_data` et `nexus_nextcloud_data` :
elles survivent aux redémarrages et aux mises à jour.

## Prérequis (une seule fois, à la main)

1. **Docker Desktop pour Apple Silicon** : <https://www.docker.com/products/docker-desktop/>.
   L'ouvrir, accepter les conditions, puis dans *Settings > General* cocher
   « Start Docker Desktop when you sign in ». Dans *Settings > Resources*, 4 Go de mémoire suffisent.
2. **Le dépôt** (privé) :
   ```bash
   git clone https://github.com/apextradebt/nexus-finance.git ~/nexus-finance
   cd ~/nexus-finance && git checkout remiGem
   ```

## Installation

```bash
cd ~/nexus-finance
./deploy/mac/install.sh
```

Le script :
1. vérifie Docker ;
2. crée `deploy/mac/.env` avec des mots de passe aléatoires (une seule fois, fichier jamais commité) ;
3. construit et démarre tous les services (5 à 10 minutes la première fois) ;
4. attend l'installation automatique de Nextcloud, puis installe Deck, Notes et Group folders ;
5. vérifie que l'API lit bien les sociétés dans Nextcloud ;
6. affiche les adresses à ouvrir.

Au premier démarrage, l'API crée la société **Nexus Intelligence** (Tom 50 % / Rémy 50 %).
`COMPANIES_SEED=demo` dans `.env` (avant la première installation) donne à la place les données d'exemple de Rémy.

## Au quotidien

| Besoin | Commande |
|---|---|
| Mettre à jour après un `git pull` | `./deploy/mac/install.sh` |
| Sauvegarder (base + fichiers + `.env`) | `./deploy/mac/sauvegarde.sh` ou `./deploy/mac/sauvegarde.sh /Volumes/MonDisque/Nexus` |
| Voir les journaux | `docker compose -f deploy/mac/docker-compose.yml logs -f api` |
| Arrêter | `docker compose -f deploy/mac/docker-compose.yml stop` |
| Redémarrer | `docker compose -f deploy/mac/docker-compose.yml start` |

**Un MacBook qui dort coupe le serveur.** Réglages Système > Batterie > Options :
activer « Empêcher la suspension automatique sur secteur lorsque l'écran est éteint » et laisser le Mac branché.
Capot fermé, il faut un écran externe branché ; sinon laisser le capot ouvert.

**Accès de Rémy** : sur le même réseau, l'adresse `http://<nom-du-mac>.local` suffit.
Depuis ailleurs, installer [Tailscale](https://tailscale.com) sur les deux machines, puis utiliser l'adresse Tailscale du Mac.

**Accès par Internet avec DuckDNS** : l'appli et l'API sont protégées par un identifiant et un mot de passe
(`ERP_USER` / `ERP_PASSWORD` dans `deploy/mac/.env`, créés par `install.sh`).
1. Sur <https://www.duckdns.org>, créer un nom (ex. `nexus-tom`) et noter le jeton (token).
2. Dans `deploy/mac/.env` : `PUBLIC_DOMAIN=nexus-tom.duckdns.org` et `DUCKDNS_TOKEN=<jeton>`, puis relancer `./deploy/mac/install.sh`.
3. Sur la box : IP fixe pour le Mac, et rediriger le port externe **80 vers le port interne 8080**, et **443 vers 8443**
   (Docker Desktop n'accepte les ports 80/443 que depuis le Mac lui-même). Ne pas ouvrir 8081 (Nextcloud).
   Depuis un autre appareil du réseau local, l'appli est sur `http://<nom-du-mac>.local:8080`.
4. Rémy ouvre `https://nexus-tom.duckdns.org` et saisit l'identifiant et le mot de passe.

## Message à donner à Claude Code sur le Mac

Ouvrir Claude Code dans `~/nexus-finance` et coller :

> Installe Nexus ERP sur ce Mac en suivant `deploy/mac/README.md`.
> Lance `./deploy/mac/install.sh` et corrige ce qui bloque, sans jamais afficher ni commiter le contenu de `deploy/mac/.env`.
> Si Docker Desktop manque ou n'est pas démarré, dis-moi quoi faire au lieu de l'installer toi-même.
> À la fin, ouvre l'appli dans le navigateur, vérifie que la société Nexus Intelligence s'affiche dans l'onglet Company,
> lance une première sauvegarde avec `./deploy/mac/sauvegarde.sh`, et donne-moi les adresses pour Rémy.
