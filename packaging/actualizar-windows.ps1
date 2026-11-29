param(
    [string]$Repo = 'SebastianDeJesusHdz2/Tesela'
)

$ErrorActionPreference = 'Stop'
$apiUrl = "https://api.github.com/repos/$Repo/releases/latest"

Write-Output "Consultando GitHub Releases para $Repo..."
$headers = @{ 'User-Agent' = 'Tesela-Updater-Script/0.1.0' }
$release = Invoke-RestMethod -Uri $apiUrl -Headers $headers
$asset = $release.assets | Where-Object { $_.name -match '\.exe$' } | Select-Object -First 1

if (-not $asset) {
    throw "No se encontro un instalador .exe en el ultimo release de $Repo."
}

$tempFile = Join-Path $env:TEMP $asset.name
Write-Output "Descargando $($asset.name)..."
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $tempFile -Headers $headers
Write-Output "Iniciando instalador de actualizacion..."
Start-Process -FilePath $tempFile
