import {
  safeTrim,
  shSingleQuote,
  type LocalApiInstallConfig,
} from './installerTypes'

export const buildBashInstallScript = (config: LocalApiInstallConfig): string => {
  const port =
    Number.isFinite(config.apiPort) && config.apiPort > 0 ? Math.trunc(config.apiPort) : 3001
  const rawDir = safeTrim(config.installDir, '~/nexus-erp-api').replace(/^~(?=\/|$)/, '$HOME')

  return `#!/usr/bin/env bash
# ==============================================================================
# Nexus Finance — Installateur local ERP-API (Linux / macOS)
# Installation directe depuis l'archive ZIP locale (sans Git, sans SSH, sans token).
# ==============================================================================
set -euo pipefail

RAW_INSTALL_DIR=${shSingleQuote(rawDir)}
INSTALL_DIR="\${RAW_INSTALL_DIR/\\$HOME/$HOME}"
LOCAL_ZIP_PATH=${shSingleQuote(safeTrim(config.localZipPath))}
API_PORT=${port}
FRONTEND_URL=${shSingleQuote(safeTrim(config.frontendUrl, 'http://localhost:5173,http://tauri.localhost,https://tauri.localhost'))}
NEXTCLOUD_URL=${shSingleQuote(safeTrim(config.nextcloudUrl, 'http://localhost:8080'))}
NEXTCLOUD_USER=${shSingleQuote(safeTrim(config.nextcloudUser, 'nextcloud'))}
NEXTCLOUD_PASSWORD=${shSingleQuote(config.nextcloudPassword ?? '')}
NEXTCLOUD_ROOT_FOLDER=${shSingleQuote(safeTrim(config.nextcloudRootFolder, '/NEXUS-ERP/Projects'))}
PISTE_CLIENT_ID=${shSingleQuote(safeTrim(config.pisteClientId))}
PISTE_CLIENT_SECRET=${shSingleQuote(safeTrim(config.pisteClientSecret))}
PISTE_ENV=${shSingleQuote(config.pisteEnv ?? 'production')}
AUTO_START_API=${config.autoStartApi !== false ? '1' : '0'}

step() {
  echo ""
  echo "============================================================"
  echo "  $1"
  echo "============================================================"
}
ok()   { echo "  [OK] $1"; }
warn() { echo "  [!]  $1"; }
err()  { echo "  [X]  $1" >&2; }
has_cmd() { command -v "$1" >/dev/null 2>&1; }

SUDO=""
if [ "$(id -u)" -ne 0 ] && has_cmd sudo; then
  SUDO="sudo"
fi

echo ""
echo "  NEXUS FINANCE — Installation locale ERP-API (Linux / macOS)"
echo "  Dossier : $INSTALL_DIR"
echo "  API     : http://localhost:$API_PORT/api"

step "1/6 — Vérification des prérequis (unzip, Node.js, Docker)"
if ! has_cmd unzip; then
  warn "Installation de unzip..."
  if has_cmd apt-get; then $SUDO apt-get update -y && $SUDO apt-get install -y unzip curl ca-certificates
  elif has_cmd dnf; then $SUDO dnf install -y unzip curl
  elif has_cmd pacman; then $SUDO pacman -Sy --noconfirm unzip curl
  elif has_cmd brew; then brew install unzip
  else err "Installez unzip manuellement."; exit 1; fi
fi
ok "unzip disponible."

if ! has_cmd node || ! has_cmd npm; then
  warn "Installation de Node.js LTS..."
  if has_cmd apt-get; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | $SUDO -E bash -
    $SUDO apt-get install -y nodejs
  elif has_cmd dnf; then $SUDO dnf install -y nodejs npm
  elif has_cmd pacman; then $SUDO pacman -Sy --noconfirm nodejs npm
  elif has_cmd brew; then brew install node
  else err "Installez Node.js 20+ manuellement."; exit 1; fi
fi
ok "Node.js disponible ($(node -v)) / npm ($(npm -v))."

if ! has_cmd docker; then
  warn "Docker absent. Installation de Docker + Docker Compose..."
  if [ "$(uname -s)" = "Darwin" ]; then
    has_cmd brew && brew install --cask docker || warn "Installez Docker Desktop depuis docker.com."
  else
    curl -fsSL https://get.docker.com | $SUDO sh
    has_cmd systemctl && $SUDO systemctl enable --now docker || true
    [ -n "\${USER:-}" ] && [ "$(id -u)" -ne 0 ] && $SUDO usermod -aG docker "$USER" || true
  fi
else
  ok "Docker disponible ($(docker --version))."
fi

DOCKER_CMD="docker"
if has_cmd docker && ! docker info >/dev/null 2>&1; then
  if [ -n "$SUDO" ] && $SUDO docker info >/dev/null 2>&1; then
    DOCKER_CMD="$SUDO docker"
  fi
fi

DOCKER_READY=0
if has_cmd docker && $DOCKER_CMD info >/dev/null 2>&1; then
  DOCKER_READY=1
  ok "Moteur Docker opérationnel."
else
  warn "Le démon Docker ne répond pas encore."
fi

step "2/6 — Extraction de l'archive ERP-API (ZIP)"
SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
if [ -z "$LOCAL_ZIP_PATH" ] || [ ! -f "$LOCAL_ZIP_PATH" ]; then
  for cand in "$SCRIPT_DIR/erp-api.zip" "$SCRIPT_DIR/ERP-API-main.zip" "$SCRIPT_DIR/../ERP-API-main.zip"; do
    if [ -f "$cand" ]; then
      LOCAL_ZIP_PATH="$cand"
      break
    fi
  done
fi

if [ -z "$LOCAL_ZIP_PATH" ] || [ ! -f "$LOCAL_ZIP_PATH" ]; then
  err "Archive ZIP introuvable. Placez 'erp-api.zip' ou 'ERP-API-main.zip' à côté du script ou renseignez son chemin dans les Réglages."
  exit 1
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
EXTRACT_DIR="$TMP_DIR/extracted"
mkdir -p "$EXTRACT_DIR"

ok "Archive ZIP détectée : $LOCAL_ZIP_PATH"
unzip -q -o "$LOCAL_ZIP_PATH" -d "$EXTRACT_DIR"

SOURCE_DIR="$EXTRACT_DIR"
SUBDIRS=("$EXTRACT_DIR"/*)
if [ "\${#SUBDIRS[@]}" -eq 1 ] && [ -d "\${SUBDIRS[0]}" ]; then
  SOURCE_DIR="\${SUBDIRS[0]}"
fi

mkdir -p "$INSTALL_DIR"
cp -a "$SOURCE_DIR"/. "$INSTALL_DIR"/
ok "Fichiers extraits dans $INSTALL_DIR."

step "3/6 — Installation des dépendances npm"
(cd "$INSTALL_DIR" && npm install)
ok "Dépendances npm installées."

step "4/6 — Génération du fichier .env"
ENV_FILE="$INSTALL_DIR/.env"
{
  printf '# Généré automatiquement par Nexus Finance\\n'
  printf 'PORT=%s\\n' "$API_PORT"
  printf 'FRONTEND_URL=%s\\n\\n' "$FRONTEND_URL"
  printf '# Nextcloud (Docker Compose local)\\n'
  printf 'NEXTCLOUD_URL=%s\\n' "$NEXTCLOUD_URL"
  printf 'NEXTCLOUD_USER=%s\\n' "$NEXTCLOUD_USER"
  printf 'NEXTCLOUD_APP_PASSWORD=%s\\n' "$NEXTCLOUD_PASSWORD"
  printf 'NEXTCLOUD_ROOT_FOLDER=%s\\n\\n' "$NEXTCLOUD_ROOT_FOLDER"
  printf '# API officielle Légifrance (PISTE)\\n'
  printf 'PISTE_ENV=%s\\n' "$PISTE_ENV"
  printf 'PISTE_CLIENT_ID=%s\\n' "$PISTE_CLIENT_ID"
  printf 'PISTE_CLIENT_SECRET=%s\\n' "$PISTE_CLIENT_SECRET"
} > "$ENV_FILE"
ok "Fichier .env créé : $ENV_FILE"

step "5/6 — Docker Compose (PostgreSQL, Redis, Nextcloud, Caddy) + Extensions"
if [ "$DOCKER_READY" -eq 1 ] && [ -f "$INSTALL_DIR/docker/docker-compose.yml" ]; then
  (cd "$INSTALL_DIR/docker" && $DOCKER_CMD compose up -d)
  ok "Stack Docker Compose démarrée."

  echo "  Attente de l'initialisation de PostgreSQL et Nextcloud..."
  sleep 10

  ESCAPED_SQL_PWD="\${NEXTCLOUD_PASSWORD//\\'/\\'\\'}"
  $DOCKER_CMD exec nextcloud_db psql -U nextcloud -c "ALTER USER nextcloud WITH PASSWORD '\${ESCAPED_SQL_PWD}';" >/dev/null 2>&1 \\
    && ok "Mot de passe PostgreSQL synchronisé." \\
    || warn "Synchronisation PostgreSQL ignorée."

  NC_READY=0
  for _ in $(seq 1 20); do
    if $DOCKER_CMD exec -u www-data nextcloud_app php occ status >/dev/null 2>&1; then
      NC_READY=1
      break
    fi
    sleep 5
    printf '.'
  done
  echo ""

  if [ "$NC_READY" -eq 1 ]; then
    for app in deck notes groupfolders; do
      $DOCKER_CMD exec -u www-data nextcloud_app php occ app:install "$app" >/dev/null 2>&1 \\
        && ok "Extension Nextcloud '$app' installée." \\
        || warn "Extension '$app' déjà installée ou en attente de configuration sur $NEXTCLOUD_URL."
    done
    $DOCKER_CMD exec -u www-data nextcloud_app php occ background:cron >/dev/null 2>&1 \\
      && ok "Tâche cron Nextcloud configurée." || true
  else
    warn "Nextcloud est encore en cours d'initialisation. Ouvrez $NEXTCLOUD_URL si nécessaire."
  fi
else
  warn "Étape Docker ignorée (Docker indisponible ou docker/docker-compose.yml absent)."
fi

step "6/6 — Build et lancement de ERP-API"
(cd "$INSTALL_DIR" && npm run build)
ok "ERP-API compilé avec succès."

echo ""
echo "  Installation terminée !"
echo "  • API locale : http://localhost:\${API_PORT}/api"
echo "  • Nextcloud  : \${NEXTCLOUD_URL}"
echo "  • Dossier    : \${INSTALL_DIR}"
echo ""

if [ "$AUTO_START_API" = "1" ]; then
  echo "  Démarrage de ERP-API (Ctrl+C pour arrêter)..."
  cd "$INSTALL_DIR"
  exec npm run start:prod
fi
`
}
