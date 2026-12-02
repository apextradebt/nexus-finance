import { invoke } from '@tauri-apps/api/core'

export type HostOs = 'windows' | 'linux' | 'macos'

export interface LocalApiInstallConfig {
  installDir: string
  localZipPath: string
  apiPort: number
  frontendUrl: string
  nextcloudUrl: string
  nextcloudUser: string
  nextcloudPassword: string
  nextcloudRootFolder: string
  pisteClientId: string
  pisteClientSecret: string
  pisteEnv: 'production' | 'sandbox'
  autoStartApi: boolean
}

export const getDefaultInstallConfig = (os: HostOs): LocalApiInstallConfig => ({
  installDir: os === 'windows' ? '%USERPROFILE%\\nexus-erp-api' : '~/nexus-erp-api',
  localZipPath: '',
  apiPort: 3001,
  frontendUrl: 'http://localhost:5173,http://tauri.localhost,https://tauri.localhost',
  nextcloudUrl: 'http://localhost:8080',
  nextcloudUser: 'nextcloud',
  nextcloudPassword: '%AdminAdmin24!%',
  nextcloudRootFolder: '/NEXUS-ERP/Projects',
  pisteClientId: '',
  pisteClientSecret: '',
  pisteEnv: 'production',
  autoStartApi: true,
})

export const isTauriDesktop = (): boolean =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

export const detectBundledApiZipPath = async (): Promise<string | null> => {
  if (!isTauriDesktop()) return null
  try {
    return await invoke<string | null>('get_bundled_api_zip_path')
  } catch {
    return null
  }
}

export const detectHostOs = async (): Promise<HostOs> => {
  if (isTauriDesktop()) {
    try {
      const os = await invoke<string>('get_host_os')
      if (os === 'windows') return 'windows'
      if (os === 'macos') return 'macos'
      return 'linux'
    } catch {
      // Fallback via userAgent
    }
  }
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : ''
  if (ua.includes('win')) return 'windows'
  if (ua.includes('mac')) return 'macos'
  return 'linux'
}

const safeTrim = (value: string | undefined | null, fallback = ''): string =>
  (value ?? '').trim() || fallback

/** Échappe une valeur pour une chaîne littérale PowerShell entre apostrophes ('...') */
const psSingleQuote = (value: string): string => `'${(value ?? '').replace(/'/g, "''")}'`

/** Échappe une valeur pour une chaîne littérale Bash entre apostrophes ('...') */
const shSingleQuote = (value: string): string => `'${(value ?? '').replace(/'/g, `'\\''`)}'`

export const buildPowerShellInstallScript = (config: LocalApiInstallConfig): string => {
  const port = Number.isFinite(config.apiPort) && config.apiPort > 0 ? Math.trunc(config.apiPort) : 3001

  return `<#
  Nexus Finance — Installateur local ERP-API (Windows PowerShell)
  Installation directe depuis l'archive ZIP locale (sans Git, sans SSH, sans token).
#>
$ErrorActionPreference = "Stop"

$RawInstallDir       = ${psSingleQuote(safeTrim(config.installDir, '%USERPROFILE%\\nexus-erp-api'))}
$InstallDir          = [System.Environment]::ExpandEnvironmentVariables($RawInstallDir)
$LocalZipPath        = ${psSingleQuote(safeTrim(config.localZipPath))}
$ApiPort             = ${port}
$FrontendUrl         = ${psSingleQuote(safeTrim(config.frontendUrl, 'http://localhost:5173,http://tauri.localhost,https://tauri.localhost'))}
$NextcloudUrl        = ${psSingleQuote(safeTrim(config.nextcloudUrl, 'http://localhost:8080'))}
$NextcloudUser       = ${psSingleQuote(safeTrim(config.nextcloudUser, 'nextcloud'))}
$NextcloudPassword   = ${psSingleQuote(config.nextcloudPassword ?? '')}
$NextcloudRootFolder = ${psSingleQuote(safeTrim(config.nextcloudRootFolder, '/NEXUS-ERP/Projects'))}
$PisteClientId       = ${psSingleQuote(safeTrim(config.pisteClientId))}
$PisteClientSecret   = ${psSingleQuote(safeTrim(config.pisteClientSecret))}
$PisteEnv            = ${psSingleQuote(config.pisteEnv ?? 'production')}
$AutoStartApi        = $${config.autoStartApi !== false ? 'true' : 'false'}

function Write-Step($msg) {
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor DarkCyan
    Write-Host "  $msg" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor DarkCyan
}
function Write-Ok($msg)   { Write-Host "  [OK] $msg" -ForegroundColor Green }
function Write-Warn($msg) { Write-Host "  [!]  $msg" -ForegroundColor Yellow }
function Write-Err($msg)  { Write-Host "  [X]  $msg" -ForegroundColor Red }

function Refresh-SessionPath {
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
}

function Test-Cmd($name) { return [bool](Get-Command $name -ErrorAction SilentlyContinue) }

function Ensure-Winget($cmd, $wingetId, $label) {
    if (Test-Cmd $cmd) { Write-Ok "$label est déjà installé."; return $true }
    Write-Warn "$label est absent. Installation via winget..."
    if (-not (Test-Cmd "winget")) {
        Write-Err "winget est introuvable. Installez $label manuellement puis relancez."
        return $false
    }
    winget install -e --id $wingetId --accept-package-agreements --accept-source-agreements
    Refresh-SessionPath
    Write-Ok "$label installé."
    return $true
}

Write-Host ""
Write-Host "  NEXUS FINANCE — Installation locale ERP-API (Windows)" -ForegroundColor Magenta
Write-Host "  Dossier : $InstallDir" -ForegroundColor Gray
Write-Host "  API     : http://localhost:$ApiPort/api" -ForegroundColor Gray

Write-Step "1/6 — Vérification des prérequis (Node.js, Docker)"
if (-not (Ensure-Winget "node" "OpenJS.NodeJS.LTS" "Node.js LTS")) { throw "Node.js est requis." }

$dockerJustInstalled = $false
if (-not (Test-Cmd "docker")) {
    $dockerJustInstalled = $true
    Ensure-Winget "docker" "Docker.DockerDesktop" "Docker Desktop" | Out-Null
} else {
    Write-Ok "Docker est déjà installé ($(docker --version))."
}

$dockerReady = $false
try { docker info *> $null; if ($LASTEXITCODE -eq 0) { $dockerReady = $true } } catch {}

if (-not $dockerReady) {
    $dockerExe = Join-Path $env:ProgramFiles "Docker\\Docker\\Docker Desktop.exe"
    if (Test-Path $dockerExe) {
        Write-Warn "Démarrage de Docker Desktop..."
        Start-Process -FilePath $dockerExe
        Write-Host "  Attente du moteur Docker (jusqu'à 120s)..." -ForegroundColor Gray
        for ($i = 0; $i -lt 40; $i++) {
            Start-Sleep -Seconds 3
            try { docker info *> $null; if ($LASTEXITCODE -eq 0) { $dockerReady = $true; break } } catch {}
            Write-Host "." -NoNewline -ForegroundColor Gray
        }
        Write-Host ""
    }
}

if ($dockerReady) {
    Write-Ok "Moteur Docker opérationnel."
} else {
    Write-Warn "Docker n'est pas encore démarré (acceptez les conditions Docker Desktop ou redémarrez Windows si vous venez de l'installer)."
    if ($dockerJustInstalled) { Write-Warn "Relancez l'installation une fois Docker Desktop prêt." }
}

Write-Step "2/6 — Extraction de l'archive ERP-API (ZIP)"
if ([string]::IsNullOrWhiteSpace($LocalZipPath) -or -not (Test-Path $LocalZipPath)) {
    $autoCandidates = @(
        (Join-Path $PSScriptRoot "erp-api.zip"),
        (Join-Path $PSScriptRoot "ERP-API-main.zip"),
        (Join-Path $PSScriptRoot "..\\ERP-API-main.zip")
    )
    foreach ($cand in $autoCandidates) {
        if (Test-Path $cand) { $LocalZipPath = (Resolve-Path $cand).Path; break }
    }
}

if ([string]::IsNullOrWhiteSpace($LocalZipPath) -or -not (Test-Path $LocalZipPath)) {
    Write-Err "Archive ZIP introuvable. Placez 'erp-api.zip' ou 'ERP-API-main.zip' à côté du script ou renseignez son chemin dans les Réglages."
    throw "Archive ERP-API (.zip) introuvable."
}

$tempBase   = Join-Path $env:TEMP ("nexus-erp-api-" + [System.Guid]::NewGuid().ToString("N"))
$extractDir = Join-Path $tempBase "extracted"
New-Item -ItemType Directory -Path $extractDir -Force | Out-Null

try {
    Write-Ok "Archive ZIP détectée : $LocalZipPath"
    Write-Host "  Décompression en cours..." -ForegroundColor Gray
    Expand-Archive -Path $LocalZipPath -DestinationPath $extractDir -Force

    $subDirs = Get-ChildItem -Path $extractDir -Directory
    if ($subDirs.Count -eq 1) { $sourceDir = $subDirs[0].FullName } else { $sourceDir = $extractDir }

    if (-not (Test-Path $InstallDir)) { New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null }
    Copy-Item -Path (Join-Path $sourceDir "*") -Destination $InstallDir -Recurse -Force
    Write-Ok "Fichiers extraits dans $InstallDir."
} finally {
    if (Test-Path $tempBase) { Remove-Item -Path $tempBase -Recurse -Force -ErrorAction SilentlyContinue }
}

Write-Step "3/6 — Installation des dépendances npm"
Push-Location $InstallDir
npm install
Pop-Location
Write-Ok "Dépendances npm installées."

Write-Step "4/6 — Génération du fichier .env"
$envPath = Join-Path $InstallDir ".env"
$envLines = @(
    "# Généré automatiquement par Nexus Finance",
    "PORT=$ApiPort",
    "FRONTEND_URL=$FrontendUrl",
    "",
    "# Nextcloud (Docker Compose local)",
    "NEXTCLOUD_URL=$NextcloudUrl",
    "NEXTCLOUD_USER=$NextcloudUser",
    "NEXTCLOUD_APP_PASSWORD=$NextcloudPassword",
    "NEXTCLOUD_ROOT_FOLDER=$NextcloudRootFolder",
    "",
    "# API officielle Légifrance (PISTE)",
    "PISTE_ENV=$PisteEnv",
    "PISTE_CLIENT_ID=$PisteClientId",
    "PISTE_CLIENT_SECRET=$PisteClientSecret"
)
[System.IO.File]::WriteAllLines($envPath, $envLines, [System.Text.UTF8Encoding]::new($false))
Write-Ok "Fichier .env créé : $envPath"

Write-Step "5/6 — Docker Compose (PostgreSQL, Redis, Nextcloud, Caddy) + Extensions"
$dockerDir = Join-Path $InstallDir "docker"
if ($dockerReady -and (Test-Path (Join-Path $dockerDir "docker-compose.yml"))) {
    Push-Location $dockerDir
    docker compose up -d
    Pop-Location
    Write-Ok "Stack Docker Compose démarrée."

    Write-Host "  Attente de l'initialisation de PostgreSQL et Nextcloud..." -ForegroundColor Gray
    Start-Sleep -Seconds 10

    try {
        $escapedSqlPwd = $NextcloudPassword.Replace("'", "''")
        docker exec nextcloud_db psql -U nextcloud -c "ALTER USER nextcloud WITH PASSWORD '$escapedSqlPwd';" *> $null
        Write-Ok "Mot de passe PostgreSQL synchronisé."
    } catch {
        Write-Warn "Synchronisation PostgreSQL ignorée."
    }

    $ncReady = $false
    for ($i = 0; $i -lt 20; $i++) {
        try { docker exec -u www-data nextcloud_app php occ status *> $null; if ($LASTEXITCODE -eq 0) { $ncReady = $true; break } } catch {}
        Start-Sleep -Seconds 5
        Write-Host "." -NoNewline -ForegroundColor Gray
    }
    Write-Host ""

    if ($ncReady) {
        foreach ($app in @("deck", "notes", "groupfolders")) {
            try {
                docker exec -u www-data nextcloud_app php occ app:install $app *> $null
                Write-Ok "Extension Nextcloud '$app' installée."
            } catch {
                Write-Warn "Extension '$app' déjà installée ou en attente de configuration initiale sur $NextcloudUrl."
            }
        }
        try {
            docker exec -u www-data nextcloud_app php occ background:cron *> $null
            Write-Ok "Tâche cron Nextcloud configurée."
        } catch {}
    } else {
        Write-Warn "Nextcloud est encore en cours d'initialisation. Ouvrez $NextcloudUrl si nécessaire."
    }
} else {
    Write-Warn "Étape Docker ignorée (Docker indisponible ou docker/docker-compose.yml absent)."
}

Write-Step "6/6 — Build et lancement de ERP-API"
Push-Location $InstallDir
npm run build
Write-Ok "ERP-API compilé avec succès."

Write-Host ""
Write-Host "  Installation terminée !" -ForegroundColor Green
Write-Host "  • API locale : http://localhost:$ApiPort/api" -ForegroundColor White
Write-Host "  • Nextcloud  : $NextcloudUrl" -ForegroundColor White
Write-Host "  • Dossier    : $InstallDir" -ForegroundColor White
Write-Host ""

if ($AutoStartApi) {
    Write-Host "  Démarrage de ERP-API (Ctrl+C pour arrêter)..." -ForegroundColor Cyan
    npm run start:prod
}
Pop-Location
`
}

export const buildBashInstallScript = (config: LocalApiInstallConfig): string => {
  const port = Number.isFinite(config.apiPort) && config.apiPort > 0 ? Math.trunc(config.apiPort) : 3001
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

export const launchLocalApiInstallerInTerminal = async (
  config: LocalApiInstallConfig,
  os: HostOs
): Promise<string> => {
  const isWin = os === 'windows'
  const extension = isWin ? 'ps1' : 'sh'
  const scriptContent = isWin
    ? buildPowerShellInstallScript(config)
    : buildBashInstallScript(config)

  return invoke<string>('launch_local_api_installer', {
    scriptContent,
    extension,
  })
}

export const downloadLocalApiInstallScript = (
  config: LocalApiInstallConfig,
  target: 'windows' | 'linux'
): void => {
  const isWin = target === 'windows'
  const content = isWin
    ? `\uFEFF${buildPowerShellInstallScript(config)}`
    : buildBashInstallScript(config)
  const filename = isWin ? 'install-nexus-erp-api.ps1' : 'install-nexus-erp-api.sh'
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
