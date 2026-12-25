<#
.SYNOPSIS
    Rebuilds all watch face assets, WFF watch face APK, and Chiefs Complication Provider APK into dist/.
#>
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$bt = "$sdk\build-tools\34.0.0"
$platformJar = "$sdk\platforms\android-34\android.jar"
$jdk = "$env:LOCALAPPDATA\jdk17"
$gradle = "$env:LOCALAPPDATA\gradle-8.7\bin\gradle.bat"
$keystore = "$root\keys\allenhart-watchface.jks"

$env:JAVA_HOME = $jdk
$env:ANDROID_HOME = $sdk
$env:Path = "$jdk\bin;$bt;$sdk\platform-tools;$env:Path"

Write-Host "1/4 Generating 450x450 watch face artwork..." -ForegroundColor Cyan
node "$root\scripts\generate-watch-assets.mjs"
if ($LASTEXITCODE -ne 0) { throw "Asset generation failed" }

Write-Host "2/4 Generating watchface.xml..." -ForegroundColor Cyan
node "$root\scripts\generate-watchface-xml.mjs"
if ($LASTEXITCODE -ne 0) { throw "XML generation failed" }

Write-Host "3/4 Building & signing Watch Face Format APK..." -ForegroundColor Cyan
$buildDir = "$root\build\wff"
$distDir = "$root\dist"
New-Item -ItemType Directory -Force -Path $buildDir, $distDir | Out-Null
& "$bt\aapt2.exe" compile --dir "$root\watchface-wff\res" -o "$buildDir\res.zip"
& "$bt\aapt2.exe" link -I $platformJar --manifest "$root\watchface-wff\AndroidManifest.xml" -o "$buildDir\unaligned.apk" "$buildDir\res.zip" --auto-add-overlay
& "$bt\zipalign.exe" -f -p 4 "$buildDir\unaligned.apk" "$buildDir\aligned.apk"
& "$bt\apksigner.bat" sign --ks $keystore --ks-pass pass:allenhart2026 --key-pass pass:allenhart2026 --ks-key-alias allenhart --out "$distDir\climber-midnight-neon-watchface.apk" "$buildDir\aligned.apk"

Write-Host "4/4 Building & signing Chiefs Complication Provider APK..." -ForegroundColor Cyan
Push-Location "$root\chiefs-provider"
try {
    & $gradle assembleRelease --no-daemon
    if ($LASTEXITCODE -ne 0) { throw "Gradle build failed" }
    Copy-Item "$root\chiefs-provider\app\build\outputs\apk\release\app-release.apk" "$distDir\chiefs-uniform-provider.apk" -Force
} finally {
    Pop-Location
}

Write-Host "Done! Built APKs in $distDir" -ForegroundColor Green
Get-ChildItem "$distDir\*.apk" | Select-Object Name, @{N='SizeMB';E={[Math]::Round($_.Length/1MB,2)}}
