#!/usr/bin/env bash
# Installe (ou met à jour) Nexus ERP sur ce Mac : appli web + API + Nextcloud, le tout dans Docker.
# Usage : ./deploy/mac/install.sh            (depuis la racine du dépôt ou depuis deploy/mac)
# Relancer le script met à jour l'installation sans toucher aux données ni aux mots de passe.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"
COMPOSE=(docker compose -f "$DIR/docker-compose.yml" --env-file "$DIR/.env")

etape() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
ok()    { printf '\033[0;32m✓ %s\033[0m\n' "$*"; }
avert() { printf '\033[0;33m! %s\033[0m\n' "$*"; }
stop()  { printf '\033[0;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------- 1. Vérifications
etape "Vérification du Mac"
[[ "$(uname -s)" == "Darwin" ]] || stop "Ce script est prévu pour macOS."
[[ "$(uname -m)" == "arm64" ]] || avert "Mac Intel détecté : prévu pour Apple Silicon, mais devrait fonctionner."
ok "macOS $(sw_vers -productVersion) ($(uname -m))"

command -v docker >/dev/null 2>&1 || stop "Docker n'est pas installé.
   Installez Docker Desktop pour Apple Silicon : https://www.docker.com/products/docker-desktop/
   Ouvrez-le une fois, acceptez les conditions, puis relancez ce script."
docker info >/dev/null 2>&1 || stop "Docker Desktop n'est pas démarré. Ouvrez l'application Docker, attendez la baleine verte, puis relancez."
docker compose version >/dev/null 2>&1 || stop "La commande « docker compose » est introuvable : mettez Docker Desktop à jour."
ok "Docker $(docker version --format '{{.Server.Version}}' 2>/dev/null || echo '?') démarré"

# ---------------------------------------------------------------- 2. Fichier .env (mots de passe générés une seule fois)
etape "Configuration"
MAC_HOSTNAME="$(scutil --get LocalHostName 2>/dev/null || hostname -s)"
MAC_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo 127.0.0.1)"

if [[ ! -f "$DIR/.env" ]]; then
  secret() { openssl rand -hex 16; }
  cat > "$DIR/.env" <<EOF
# Généré par install.sh le $(date '+%d/%m/%Y %H:%M'). Ne jamais commiter ce fichier.
POSTGRES_PASSWORD=$(secret)
NEXTCLOUD_ADMIN_USER=admin
NEXTCLOUD_ADMIN_PASSWORD=$(secret)
MAC_HOSTNAME=$MAC_HOSTNAME
MAC_IP=$MAC_IP
APP_PORT=80
NEXTCLOUD_PORT=8081
# nexus = Nexus Intelligence (Tom 50 % / Rémy 50 %), demo = données d'exemple, vide = aucune société
COMPANIES_SEED=nexus
EOF
  chmod 600 "$DIR/.env"
  ok ".env créé avec des mots de passe aléatoires (deploy/mac/.env)"
else
  # Met à jour le nom et l'adresse du Mac s'ils ont changé, sans toucher aux mots de passe
  sed -i '' -e "s/^MAC_HOSTNAME=.*/MAC_HOSTNAME=$MAC_HOSTNAME/" -e "s/^MAC_IP=.*/MAC_IP=$MAC_IP/" "$DIR/.env"
  ok ".env existant conservé"
fi

# Mot de passe de l'appli (ajouté une seule fois, y compris sur une installation existante)
if ! grep -q '^ERP_PASSWORD_HASH=' "$DIR/.env"; then
  erp_pass="$(openssl rand -base64 24 | tr -d '/+=' | cut -c1-20)"
  erp_hash="$(docker run --rm caddy:2-alpine caddy hash-password --plaintext "$erp_pass")"
  [[ "$erp_hash" == \$2* ]] || stop "Impossible de générer le mot de passe de l'appli."
  cat >> "$DIR/.env" <<EOF

# Accès à l'appli (local et Internet) : identifiant et mot de passe à donner à Rémy
ERP_USER=nexus
ERP_PASSWORD=$erp_pass
# Entre guillemets simples : le hash contient des « \$ »
ERP_PASSWORD_HASH='$erp_hash'
# Adresse publique, ex. nexus-tom.duckdns.org (vide = accès local seulement)
PUBLIC_DOMAIN=
# Jeton DuckDNS (affiché sur duckdns.org une fois connecté) : met l'adresse à jour quand l'IP change
DUCKDNS_TOKEN=
EOF
  ok "Mot de passe de l'appli créé (ERP_PASSWORD dans deploy/mac/.env)"
fi
# shellcheck disable=SC1091
set -a; source "$DIR/.env"; set +a
if [[ -n "${PUBLIC_DOMAIN:-}" && -n "${DUCKDNS_TOKEN:-}" ]]; then
  COMPOSE+=(--profile duckdns)
  ok "Mise à jour DuckDNS activée pour $PUBLIC_DOMAIN"
fi

# ---------------------------------------------------------------- 3. Construction et démarrage
etape "Construction des images et démarrage (la première fois : 5 à 10 minutes)"
"${COMPOSE[@]}" up -d --build
ok "Conteneurs démarrés"

# ---------------------------------------------------------------- 4. Nextcloud : installation et applis
occ() { "${COMPOSE[@]}" exec -T -u www-data nextcloud php occ "$@"; }

etape "Attente de l'installation de Nextcloud"
for i in $(seq 1 120); do
  if occ status --output=json 2>/dev/null | grep -q '"installed":true'; then
    ok "Nextcloud installé"
    break
  fi
  [[ $i -eq 120 ]] && stop "Nextcloud ne répond pas après 10 minutes. Voir : docker compose -f deploy/mac/docker-compose.yml logs nextcloud"
  sleep 5
done

etape "Applis Nextcloud utilisées par l'ERP"
for app in deck notes groupfolders; do
  if occ app:list --output=json 2>/dev/null | grep -q "\"$app\""; then
    occ app:enable "$app" >/dev/null 2>&1 || true
    ok "$app déjà présent"
  elif occ app:install "$app" >/dev/null 2>&1; then
    ok "$app installé"
  else
    avert "$app n'a pas pu être installé (connexion à l'App Store Nextcloud ?)"
  fi
done
occ background:cron >/dev/null 2>&1 && ok "Tâches de fond : cron"
# Adresses autorisées, au cas où le nom ou l'IP du Mac auraient changé
occ config:system:set trusted_domains 2 --value="$MAC_HOSTNAME.local" >/dev/null
occ config:system:set trusted_domains 3 --value="$MAC_IP" >/dev/null
occ config:system:set trusted_domains 4 --value="nextcloud" >/dev/null

# ---------------------------------------------------------------- 5. Vérification de l'API
etape "Vérification de l'API"
"${COMPOSE[@]}" restart api >/dev/null
for i in $(seq 1 60); do
  code="$(curl -s -o /dev/null -w '%{http_code}' -u "$ERP_USER:$ERP_PASSWORD" "http://localhost:${APP_PORT:-80}/api/companies" || true)"
  if [[ "$code" == "200" ]]; then ok "API opérationnelle (sociétés lues dans Nextcloud)"; break; fi
  [[ $i -eq 60 ]] && avert "L'API répond « $code ». Voir : docker compose -f deploy/mac/docker-compose.yml logs api"
  sleep 3
done

# ---------------------------------------------------------------- 6. Récapitulatif
PORT_SUFFIXE=""; [[ "${APP_PORT:-80}" != "80" ]] && PORT_SUFFIXE=":${APP_PORT}"
cat <<EOF

$(printf '\033[1;32m')Nexus ERP est en ligne.$(printf '\033[0m')

  Appli (Tom et Rémy)      http://$MAC_HOSTNAME.local$PORT_SUFFIXE
                           http://$MAC_IP$PORT_SUFFIXE
$( [[ -n "${PUBLIC_DOMAIN:-}" ]] && echo "                           https://$PUBLIC_DOMAIN   (depuis Internet)" )
                           identifiant « $ERP_USER », mot de passe ERP_PASSWORD dans deploy/mac/.env
  Nextcloud (admin)        http://$MAC_HOSTNAME.local:${NEXTCLOUD_PORT:-8081}
                           identifiant « ${NEXTCLOUD_ADMIN_USER:-admin} », mot de passe dans deploy/mac/.env
  Documentation de l'API   http://$MAC_HOSTNAME.local$PORT_SUFFIXE/api/docs

  À faire une fois :
  - Réglages Système > Batterie > Options : activer « Empêcher la suspension automatique
    sur secteur lorsque l'écran est éteint », et laisser le Mac branché.
  - Docker Desktop > Settings > General : cocher « Start Docker Desktop when you sign in ».
  - Pour Rémy hors du réseau local : installer Tailscale sur les deux machines.

  Sauvegarde : ./deploy/mac/sauvegarde.sh     Mise à jour : git pull && ./deploy/mac/install.sh
EOF
