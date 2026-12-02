$ErrorActionPreference = "Stop"
$projectDir = Split-Path -Parent $PSScriptRoot
$sourceExe = Join-Path $projectDir ".local-data\cloudflared\cloudflared.exe"
$installDir = Join-Path $env:ProgramFiles "cloudflared"
$installedExe = Join-Path $installDir "cloudflared.exe"

$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw "Abra o PowerShell como administrador e execute este script novamente."
}

if (-not (Test-Path -LiteralPath $sourceExe)) {
  throw "O cloudflared nao foi encontrado. Execute preparar-cloudflared.cmd primeiro."
}

$existingService = Get-Service -Name "cloudflared" -ErrorAction SilentlyContinue
if ($existingService) {
  throw "Ja existe um servico cloudflared instalado. Confira-o antes de tentar instalar outro."
}

New-Item -ItemType Directory -Path $installDir -Force | Out-Null
Copy-Item -LiteralPath $sourceExe -Destination $installedExe -Force

$secureToken = Read-Host "Cole o token do tunel do Cloudflare (a digitacao ficara oculta)" -AsSecureString
if ($secureToken.Length -eq 0) {
  throw "O token nao pode ficar vazio."
}

$token = [System.Net.NetworkCredential]::new("", $secureToken).Password
try {
  & $installedExe service install $token
  if ($LASTEXITCODE -ne 0) {
    throw "A instalacao do servico cloudflared falhou ($LASTEXITCODE)."
  }
  Write-Host "Servico cloudflared instalado. Confira se ele aparece como Em execucao nos Servicos do Windows." -ForegroundColor Green
} finally {
  $token = $null
  $secureToken.Dispose()
}
