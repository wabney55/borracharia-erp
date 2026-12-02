$ErrorActionPreference = "Stop"
$projectDir = Split-Path -Parent $PSScriptRoot
$cloudflared = Join-Path $projectDir ".local-data\cloudflared\cloudflared.exe"
$port = 3001

if (-not (Test-Path -LiteralPath $cloudflared)) {
  throw "O cloudflared nao foi encontrado. Execute preparar-cloudflared.cmd primeiro."
}

if (-not (Test-NetConnection -ComputerName 127.0.0.1 -Port $port -InformationLevel Quiet)) {
  throw "O servidor de producao nao esta ativo na porta $port. Execute iniciar-erp-producao.cmd em outra janela e aguarde a compilacao terminar."
}

Write-Host "Criando um endereco temporario. Ele muda quando o tunel for encerrado."
Write-Host "Mantenha esta janela aberta para conservar o acesso externo."
& $cloudflared tunnel --url "http://127.0.0.1:$port"
if ($LASTEXITCODE -ne 0) {
  throw "O cloudflared terminou com erro ($LASTEXITCODE)."
}
