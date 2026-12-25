<#
.SYNOPSIS
    Installs Allen's Climber Midnight Neon Watch Face + Chiefs Uniform Provider onto
    a Samsung Galaxy Watch6 Classic over Wi-Fi (Wireless Debugging / ADB).
#>
param(
    [string]$WatchAddress,
    [string]$PairAddress,
    [string]$PairCode
)

$ErrorActionPreference = "Stop"
$adb = Join-Path $env:LOCALAPPDATA "Android\Sdk\platform-tools\adb.exe"
if (-not (Test-Path $adb)) {
    throw "adb.exe not found at $adb. Run 'android sdk install platform-tools' first."
}

$distDir = Join-Path $PSScriptRoot "dist"
$providerApk = Join-Path $distDir "chiefs-uniform-provider.apk"
$watchfaceApk = Join-Path $distDir "climber-midnight-neon-watchface.apk"

if (-not (Test-Path $providerApk)) { throw "Missing $providerApk" }
if (-not (Test-Path $watchfaceApk)) { throw "Missing $watchfaceApk" }

Write-Host ""
Write-Host "=== Allen's Watch6 Classic Installer (Climber Midnight Neon + Chiefs Mode) ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "On your Galaxy Watch6 Classic:" -ForegroundColor Yellow
Write-Host "  1. Settings -> About watch -> Software info -> tap 'Software version' 5 times (enables Developer options)"
Write-Host "  2. Settings -> Developer options -> turn ON 'ADB debugging' and 'Wireless debugging'"
Write-Host "  3. Tap 'Wireless debugging' (make sure watch & PC are on the same Wi-Fi)"
Write-Host ""

if (-not $PairAddress -and -not $WatchAddress) {
    $doPair = Read-Host "First time pairing this PC to your watch? (y/n)"
    if ($doPair -match '^[yY]') {
        Write-Host "  On the watch, tap 'Pair new device' inside Wireless debugging." -ForegroundColor Cyan
        $PairAddress = Read-Host "Enter Pairing IP:Port (e.g. 192.168.1.42:37421)"
        $PairCode = Read-Host "Enter 6-digit Pairing Code"
    }
}

if ($PairAddress -and $PairCode) {
    Write-Host "Pairing with $PairAddress..." -ForegroundColor Cyan
    & $adb pair $PairAddress $PairCode
    if ($LASTEXITCODE -ne 0) { throw "ADB pairing failed." }
}

if (-not $WatchAddress) {
    Write-Host "  Back on the 'Wireless debugging' screen, read the main IP address & port." -ForegroundColor Cyan
    $WatchAddress = Read-Host "Enter Watch IP:Port (e.g. 192.168.1.42:41235)"
}

Write-Host "Connecting to $WatchAddress..." -ForegroundColor Cyan
& $adb connect $WatchAddress
if ($LASTEXITCODE -ne 0) { throw "ADB connect failed." }

Write-Host ""
Write-Host "1/2 Installing Chiefs Uniform Data Provider (com.allenhart.chiefsdata)..." -ForegroundColor Green
& $adb -s $WatchAddress install -r $providerApk
if ($LASTEXITCODE -ne 0) { throw "Failed installing chiefs-uniform-provider.apk" }

Write-Host ""
Write-Host "2/2 Installing Climber Midnight Neon Watch Face (com.allenhart.watchface.climber)..." -ForegroundColor Green
& $adb -s $WatchAddress install -r $watchfaceApk
if ($LASTEXITCODE -ne 0) { throw "Failed installing climber-midnight-neon-watchface.apk" }

Write-Host ""
Write-Host "SUCCESS! Both APKs installed on your Galaxy Watch6 Classic!" -ForegroundColor Cyan
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  - Open the Galaxy Wearable app on your phone -> Watch faces -> Downloaded -> select 'Climber Midnight Neon'"
Write-Host "  - Tap Customize to switch between Midnight Neon, Cyan Focus, Neon Spectrum, and Chiefs Mode"
Write-Host "  - Open the 'Chiefs Mode' app on your watch anytime to sync or preview all 4 Chiefs uniforms live!"
Write-Host "  - (Recommended) Turn OFF Wireless debugging when finished to save watch battery."
