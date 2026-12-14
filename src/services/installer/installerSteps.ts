import {
  psSingleQuote,
  safeTrim,
  type LocalApiInstallConfig,
} from './installerTypes'

export { buildBashInstallScript } from './bashInstallScript'

export const buildPowerShellInstallScript = (config: LocalApiInstallConfig): string => {
  const port =
    Number.isFinite(config.apiPort) && config.apiPort > 0 ? Math.trunc(config.apiPort) : 3001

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
