param([switch]$Silent)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$config = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw | ConvertFrom-Json
$installer = Join-Path $root ("release\Pixsy Setup {0}.exe" -f $config.build.buildVersion)
if (!(Test-Path -LiteralPath $installer)) {
    throw "Falta el instalador de Pixsy. Ejecuta npm run pack:win."
}
$options = @{FilePath=$installer; Wait=$true; PassThru=$true}
if ($Silent) { $options.ArgumentList = '/S' }
$result = Start-Process @options
exit $result.ExitCode
