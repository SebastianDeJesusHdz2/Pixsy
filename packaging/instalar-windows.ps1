param(
    [switch]$Silent
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$appName = 'Tesela'
$appVersion = '0.2.0.1'
$installDir = Join-Path $env:LOCALAPPDATA 'Programs\Tesela'
$unpackedSource = Join-Path $projectRoot 'release\win-unpacked'
$iconSource = Join-Path $projectRoot 'assets\icon.ico'

if (-not (Test-Path -LiteralPath $unpackedSource)) {
    throw "No se encontro el paquete compilado en $unpackedSource. Ejecuta primero npm run pack:win."
}

Get-Process -Name 'Tesela' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 500

New-Item -ItemType Directory -Force -Path $installDir | Out-Null
Copy-Item -Path (Join-Path $unpackedSource '*') -Destination $installDir -Recurse -Force
if (Test-Path -LiteralPath $iconSource) {
    Copy-Item -LiteralPath $iconSource -Destination (Join-Path $installDir 'icon.ico') -Force
}

$exePath = Join-Path $installDir 'Tesela.exe'
$iconPath = Join-Path $installDir 'icon.ico'
if (-not (Test-Path -LiteralPath $iconPath)) {
    $iconPath = $exePath
}

$shell = New-Object -ComObject WScript.Shell

$startMenuDir = [Environment]::GetFolderPath('Programs')
$startShortcut = $shell.CreateShortcut((Join-Path $startMenuDir 'Tesela.lnk'))
$startShortcut.TargetPath = $exePath
$startShortcut.WorkingDirectory = $installDir
$startShortcut.IconLocation = $iconPath
$startShortcut.Description = 'Tesela - Estudio Nativo de Creacion y Animacion de Sprites y Pixel Art'
$startShortcut.Save()

$desktopDir = [Environment]::GetFolderPath('Desktop')
$desktopShortcut = $shell.CreateShortcut((Join-Path $desktopDir 'Tesela.lnk'))
$desktopShortcut.TargetPath = $exePath
$desktopShortcut.WorkingDirectory = $installDir
$desktopShortcut.IconLocation = $iconPath
$desktopShortcut.Description = 'Tesela - Estudio Nativo de Creacion y Animacion de Sprites y Pixel Art'
$desktopShortcut.Save()

$uninstallKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Tesela'
New-Item -Path $uninstallKey -Force | Out-Null
Set-ItemProperty -Path $uninstallKey -Name 'DisplayName' -Value $appName
Set-ItemProperty -Path $uninstallKey -Name 'DisplayVersion' -Value $appVersion
Set-ItemProperty -Path $uninstallKey -Name 'Publisher' -Value 'SebastianDeJesusHdz2'
Set-ItemProperty -Path $uninstallKey -Name 'DisplayIcon' -Value $iconPath
Set-ItemProperty -Path $uninstallKey -Name 'InstallLocation' -Value $installDir
Set-ItemProperty -Path $uninstallKey -Name 'UninstallString' -Value "cmd.exe /c rmdir /s /q `"$installDir`""
Set-ItemProperty -Path $uninstallKey -Name 'NoModify' -Value 1 -Type DWord
Set-ItemProperty -Path $uninstallKey -Name 'NoRepair' -Value 1 -Type DWord

Write-Output "Tesela v$appVersion instalado en: $installDir"
Write-Output "Accesos directos creados en el Escritorio y en el Menu Inicio."
