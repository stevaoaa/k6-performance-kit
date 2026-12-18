# Executa um teste de performance via docker compose (k6 + InfluxDB + Grafana).
#
# Uso:   .\run.ps1 <teste> [perfil] [args extras do k6]
# Ex.:   .\run.ps1 cmde smoke
#        .\run.ps1 open-api moderado
#        .\run.ps1 olinda estresse -e OLINDA_SLA_MS=1500
param(
  [Parameter(Position = 0)][string]$Test,
  [Parameter(Position = 1)][string]$Profile = "smoke",
  [Parameter(ValueFromRemainingArguments = $true)][string[]]$K6Args = @()
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$tests = Get-ChildItem "src\tests\*.ts" | Where-Object { -not $_.BaseName.StartsWith('_') } | ForEach-Object BaseName
if (-not $Test -or -not (Test-Path "src\tests\$Test.ts")) {
  Write-Output "Uso: .\run.ps1 <teste> [perfil] [args extras do k6]"
  Write-Output "Testes disponíveis: $($tests -join ', ')"
  exit 1
}
if (-not (Test-Path ".env")) { Write-Warning ".env não encontrado (copie de .env-example)." }

docker compose up -d influxdb grafana

Write-Output "--------------------------------------------------------------"
Write-Output "Teste: $Test | Perfil: $Profile"
Write-Output "Dashboard: http://localhost:3000/d/k6/"
Write-Output "--------------------------------------------------------------"

docker compose run --rm k6 run -e "PROFILE=$Profile" @K6Args "src/tests/$Test.ts"

Write-Output "--------------------------------------------------------------"
Write-Output "Relatórios em .\results  |  Dashboard: http://localhost:3000/d/k6/"
Write-Output "--------------------------------------------------------------"
