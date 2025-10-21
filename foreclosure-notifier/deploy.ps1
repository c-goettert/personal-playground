# Deployment script for Synology DS224+
# Copies files directly via network drive (simplest method)
# Usage: npm run deploy

param()

function Read-EnvFile {
    param([string]$FilePath)
    $envVars = @{}
    if (Test-Path $FilePath) {
        Get-Content $FilePath | ForEach-Object {
            $line = $_.Trim()
            if ($line -and -not $line.StartsWith('#')) {
                $parts = $line -split '=', 2
                if ($parts.Count -eq 2) {
                    $envVars[$parts[0].Trim()] = $parts[1].Trim()
                }
            }
        }
    }
    return $envVars
}

Write-Host "Simple Deployment to Synology" -ForegroundColor Blue
Write-Host "==============================" -ForegroundColor Blue
Write-Host ""

# Read Synology path from .env
$env = Read-EnvFile ".env"
$RemotePath = $env['SYNOLOGY_PATH']

if (-not $RemotePath) {
    Write-Host "Error: SYNOLOGY_PATH not found in .env" -ForegroundColor Red
    exit 1
}

# Convert to Windows network path
# /volume1/Galway/GIT/foreclosure-notifier -> G:\GIT\foreclosure-notifier
$networkPath = $RemotePath -replace '^/volume1/Galway/', 'G:\'
$networkPath = $networkPath -replace '/', '\'

Write-Host "Target: $networkPath" -ForegroundColor Cyan
Write-Host ""

# Check if network path exists
if (-not (Test-Path $networkPath)) {
    Write-Host "Error: Network path not found: $networkPath" -ForegroundColor Red
    Write-Host "Please make sure your Synology is mounted as network drive G:\" -ForegroundColor Yellow
    exit 1
}

Write-Host "Copying files..." -ForegroundColor Blue
Write-Host ""

# Copy directories
Write-Host "  Copying: src/" -ForegroundColor Gray
Copy-Item -Path "src" -Destination "$networkPath\" -Recurse -Force

# Copy individual files
$files = @(
    "package.json",
    "package-lock.json",
    "env.example",
    ".env",
    "run-once.js",
    "Dockerfile",
    "docker-compose.yml",
    ".dockerignore",
    "test-email.js",
    "test-new-auctions-only.js",
    "test-all-auctions.js",
    ".gitignore",
    ".npmrc",
    "README.md",
    "QUICKSTART.md",
    "DEPLOYMENT.md",
    "DEPLOY-GUIDE.md",
    "DOCKER-SETUP.md",
    "SETUP-SSH-KEYS.md",
    "SCRIPTS.md",
    "CHANGELOG.md",
    "CRON-SETUP.md",
    "LICENSE"
)

foreach ($file in $files) {
    if (Test-Path $file) {
        Write-Host "  Copying: $file" -ForegroundColor Gray
        Copy-Item -Path $file -Destination "$networkPath\" -Force
    }
}

Write-Host ""
Write-Host "Files copied successfully!" -ForegroundColor Green
Write-Host ""

# Show next steps
Write-Host "Next steps:" -ForegroundColor Blue
Write-Host "==============================" -ForegroundColor Blue
Write-Host ""
Write-Host "1. Connect via SSH:" -ForegroundColor Cyan
Write-Host "   ssh christoph@192.168.178.61" -ForegroundColor Yellow
Write-Host ""
Write-Host "2. Navigate to project:" -ForegroundColor Cyan
Write-Host "   cd $RemotePath" -ForegroundColor Yellow
Write-Host ""
Write-Host "3. Install dependencies:" -ForegroundColor Cyan
Write-Host "   /usr/local/bin/npm install --production" -ForegroundColor Yellow
Write-Host ""
Write-Host "4. Test email:" -ForegroundColor Cyan
Write-Host "   /usr/local/bin/npm run test-email" -ForegroundColor Yellow
Write-Host ""
Write-Host "5. Install PM2:" -ForegroundColor Cyan
Write-Host "   sudo /usr/local/bin/npm install -g pm2" -ForegroundColor Yellow
Write-Host ""
Write-Host "6. Start service:" -ForegroundColor Cyan
Write-Host "   pm2 start src/index.js --name foreclosure-notifier" -ForegroundColor Yellow
Write-Host "   pm2 save" -ForegroundColor Yellow
Write-Host "   pm2 startup" -ForegroundColor Yellow
Write-Host ""
Write-Host "Deployment complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Note: .env file was copied with your local configuration" -ForegroundColor Cyan
Write-Host "      Make sure to remove SYNOLOGY_* lines from .env on the NAS" -ForegroundColor Yellow

