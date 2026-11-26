#!/usr/bin/env bash
# Sauvegarde complète : base Postgres + fichiers Nextcloud + .env, dans deploy/mac/sauvegardes/<date>/
# (ou dans le dossier passé en argument, par exemple un disque externe : ./sauvegarde.sh /Volumes/Disque/Nexus)
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE=(docker compose -f "$DIR/docker-compose.yml" --env-file "$DIR/.env")
DEST="${1:-$DIR/sauvegardes}/$(date '+%Y-%m-%d_%H%M')"
mkdir -p "$DEST"

occ() { "${COMPOSE[@]}" exec -T -u www-data nextcloud php occ "$@"; }
fin_maintenance() { occ maintenance:mode --off >/dev/null 2>&1 || true; }
trap fin_maintenance EXIT

echo "Mode maintenance Nextcloud…"
occ maintenance:mode --on >/dev/null

echo "Base de données…"
"${COMPOSE[@]}" exec -T db pg_dump -U nextcloud -d nextcloud | gzip > "$DEST/postgres.sql.gz"

echo "Fichiers Nextcloud…"
docker run --rm -v nexus_nextcloud_data:/data:ro -v "$DEST":/sauvegarde alpine \
  tar czf /sauvegarde/nextcloud.tar.gz -C /data .

cp "$DIR/.env" "$DEST/env.txt"
chmod 600 "$DEST/env.txt"

fin_maintenance
echo "Sauvegarde terminée : $DEST ($(du -sh "$DEST" | cut -f1))"
