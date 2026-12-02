param(
  [Parameter(Mandatory = $true)]
  [string] $Path
)

$ErrorActionPreference = "Stop"
$signature = Get-AuthenticodeSignature -LiteralPath $Path
if ($signature.Status -ne "Valid" -or $signature.SignerCertificate.Subject -notlike "*Cloudflare, Inc.*") {
  Write-Error "A assinatura digital do executavel nao e valida ou nao pertence a Cloudflare, Inc."
  exit 1
}

Write-Output $signature.SignerCertificate.Subject
