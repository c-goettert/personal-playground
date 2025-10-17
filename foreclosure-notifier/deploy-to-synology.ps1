# Deployment script for Synology DS224+ (PowerShell)
# Reads configuration from .env file including password
# Usage: .\deploy-to-synology.ps1

param(
    [Parameter(Mandatory=$false)]
    [switch]$SkipTests = $false
)

# Function to read .env file
function Read-EnvFile {
    param([string]$FilePath)
    
    $envVars = @{}
    
    if (Test-Path $FilePath) {
        Get-Content $FilePath | ForEach-Object {
            $line = $_.Trim()
            if ($line -and -not $line.StartsWith('#')) {
                $parts = $line -split '=', 2
                if ($parts.Count -eq 2) {
                    $key = $parts[0].Trim()
                    $value = $parts[1].Trim()
                    $envVars[$key] = $value
                }
            }
        }
    }
    
    return $envVars
}

Write-Host "Reading configuration from .env..." -ForegroundColor Blue

if (-not (Test-Path ".env")) {
    Write-Host "Error: .env file not found!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please create .env file first with:" -ForegroundColor Yellow
    Write-Host "  SYNOLOGY_IP=192.168.1.100" -ForegroundColor Yellow
    Write-Host "  SYNOLOGY_USER=admin" -ForegroundColor Yellow
    Write-Host "  SYNOLOGY_PASSWORD=your-password" -ForegroundColor Yellow
    Write-Host "  SYNOLOGY_PATH=/volume1/docker/foreclosure-notifier" -ForegroundColor Yellow
    exit 1
}

$env = Read-EnvFile ".env"

$SynologyIP = $env['SYNOLOGY_IP']
$Username = $env['SYNOLOGY_USER']
$Password = $env['SYNOLOGY_PASSWORD']
$RemotePath = $env['SYNOLOGY_PATH']

if (-not $SynologyIP) {
    Write-Host "Error: SYNOLOGY_IP not found in .env file!" -ForegroundColor Red
    exit 1
}

if (-not $Username) {
    $Username = "admin"
}

if (-not $Password) {
    Write-Host "Error: SYNOLOGY_PASSWORD not found in .env file!" -ForegroundColor Red
    Write-Host "Please add: SYNOLOGY_PASSWORD=your-password" -ForegroundColor Yellow
    exit 1
}

if (-not $RemotePath) {
    $RemotePath = "/volume1/docker/foreclosure-notifier"
}

Write-Host ""
Write-Host "Deploying Foreclosure Notifier to Synology DS224+" -ForegroundColor Blue
Write-Host "===================================================" -ForegroundColor Blue
Write-Host ""
Write-Host "Configuration:" -ForegroundColor Cyan
Write-Host "  IP Address: $SynologyIP" -ForegroundColor Gray
Write-Host "  Username: $Username" -ForegroundColor Gray
Write-Host "  Remote Path: $RemotePath" -ForegroundColor Gray
Write-Host ""

# Check if scp is available
$scpAvailable = Get-Command scp -ErrorAction SilentlyContinue
if (-not $scpAvailable) {
    Write-Host "Error: SCP not found!" -ForegroundColor Red
    Write-Host "Please install OpenSSH Client" -ForegroundColor Yellow
    exit 1
}

# Check for plink (PuTTY)
$plinkAvailable = Get-Command plink -ErrorAction SilentlyContinue
$pscpAvailable = Get-Command pscp -ErrorAction SilentlyContinue

if (-not $plinkAvailable -and -not $pscpAvailable) {
    Write-Host "Warning: PuTTY not found. You may need to enter password multiple times." -ForegroundColor Yellow
    Write-Host "Install PuTTY from https://www.putty.org/ for automated password entry" -ForegroundColor Cyan
    Write-Host ""
}

# Create remote directory
Write-Host "Creating remote directory..." -ForegroundColor Blue

if ($plinkAvailable) {
    echo y | plink -pw $Password "$Username@$SynologyIP" "mkdir -p $RemotePath" 2>&1 | Out-Null
} else {
    ssh "$Username@$SynologyIP" "mkdir -p $RemotePath"
}

if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to create remote directory!" -ForegroundColor Red
    exit 1
}

Write-Host "Remote directory ready" -ForegroundColor Green
Write-Host ""

# Transfer files
Write-Host "Transferring files to Synology..." -ForegroundColor Blue
Write-Host ""

$itemsToTransfer = @(
    "src",
    "scripts",
    "package.json",
    "package-lock.json",
    "env.example",
    "test-email.js",
    "test-new-auctions-only.js",
    "test-all-auctions.js",
    "README.md",
    "QUICKSTART.md",
    "DEPLOYMENT.md",
    "DEPLOY-GUIDE.md",
    "SETUP-SSH-KEYS.md",
    "SCRIPTS.md",
    "CHANGELOG.md",
    "LICENSE",
    ".gitignore",
    ".npmrc"
)

$transferredCount = 0

foreach ($item in $itemsToTransfer) {
    if (Test-Path $item) {
        Write-Host "  Transferring: $item" -ForegroundColor Gray
        
        try {
            if ($pscpAvailable) {
                if (Test-Path $item -PathType Container) {
                    pscp -r -pw $Password "$item" "${Username}@${SynologyIP}:${RemotePath}/" 2>&1 | Out-Null
                } else {
                    pscp -pw $Password "$item" "${Username}@${SynologyIP}:${RemotePath}/" 2>&1 | Out-Null
                }
            } else {
                if (Test-Path $item -PathType Container) {
                    scp -r "$item" "${Username}@${SynologyIP}:${RemotePath}/"
                } else {
                    scp "$item" "${Username}@${SynologyIP}:${RemotePath}/"
                }
            }
            
            if ($LASTEXITCODE -eq 0) {
                $transferredCount++
            }
        } catch {
            Write-Host "  Failed: $item" -ForegroundColor Red
        }
    }
}

Write-Host ""
Write-Host "Transfer complete!" -ForegroundColor Green
Write-Host "Transferred: $transferredCount items" -ForegroundColor Gray
Write-Host ""

Write-Host "Next steps:" -ForegroundColor Blue
Write-Host "===================================================" -ForegroundColor Blue
Write-Host ""
Write-Host "1. Connect to Synology:" -ForegroundColor Cyan
Write-Host "   ssh $Username@$SynologyIP" -ForegroundColor Yellow
Write-Host ""
Write-Host "2. Navigate to project:" -ForegroundColor Cyan
Write-Host "   cd $RemotePath" -ForegroundColor Yellow
Write-Host ""
Write-Host "3. Install dependencies:" -ForegroundColor Cyan
Write-Host "   npm install --production" -ForegroundColor Yellow
Write-Host ""
Write-Host "4. Configure environment:" -ForegroundColor Cyan
Write-Host "   cp env.example .env" -ForegroundColor Yellow
Write-Host "   nano .env" -ForegroundColor Yellow
Write-Host ""
Write-Host "5. Test email:" -ForegroundColor Cyan
Write-Host "   npm run test-email" -ForegroundColor Yellow
Write-Host ""
Write-Host "6. Start as service:" -ForegroundColor Cyan
Write-Host "   sudo npm install -g pm2" -ForegroundColor Yellow
Write-Host "   pm2 start src/index.js --name foreclosure-notifier" -ForegroundColor Yellow
Write-Host "   pm2 save" -ForegroundColor Yellow
Write-Host "   pm2 startup" -ForegroundColor Yellow
Write-Host ""
Write-Host "Deployment preparation complete!" -ForegroundColor Green
