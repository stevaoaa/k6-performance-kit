Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

docker-compose up -d influxdb grafana

Write-Output "--------------------------------------------------------------"
Write-Output "Loading performance testing with Grafana"
Write-Output "Grafana: http://127.0.0.1:3000"
Write-Output "Dashboard: http://localhost:3000/d/k6/"
Write-Output "--------------------------------------------------------------"

Set-Location $PSScriptRoot

# -------------------------
# 1) Detectar o projeto
# -------------------------
# Caso A: este .ps1 está dentro de teds-performance-test
$insideProject = Test-Path -LiteralPath (Join-Path $PSScriptRoot 'src\main.ts')
# Caso B: este .ps1 está fora; projeto está em uma pasta irmã teds-performance-test
$outsideProject = Test-Path -LiteralPath (Join-Path $PSScriptRoot '..\teds-performance-test\src\main.ts')

if ($insideProject) {
  $projectPath = $PSScriptRoot
} elseif ($outsideProject) {
  $projectPath = (Resolve-Path (Join-Path $PSScriptRoot '..\teds-performance-test')).Path
} else {
  throw "Não encontrei 'src\main.ts' nem em `$PSScriptRoot nem em ..\teds-performance-test. Ajuste o script ou a estrutura de pastas."
}

$srcPath = (Resolve-Path (Join-Path $projectPath 'src')).Path
$mainTs  = (Resolve-Path (Join-Path $srcPath 'main.ts')).Path


# -------------------------
# 2) Define onde estar o .env
# -------------------------
$envFile = Join-Path $projectPath '.env'


# Verificação do .env
if (-not (Test-Path -LiteralPath $envFile)) {
  throw "Arquivo .env não encontrado em: $envFile`n" +
        "→ Se o main.ts usa open('.env'), crie em 'src\.env'.`n" +
        "→ Se preferir na raiz, mude no main.ts para open('../.env') e crie em '$projectPath\.env'."
}


# -------------------------
# 3) Parâmetros do k6
# -------------------------
$testMode = "moderado"
$k6ArgsObject = @{ group = "cmde" }   # olinda | frequencia | sap | cmde
$k6Args = ($k6ArgsObject | ConvertTo-Json -Compress)


# -------------------------
# 4) Execução do k6
# -------------------------
$containerProjectPath = "/home/k6/teds-performance-test"
$scriptPath = "$containerProjectPath/src/main.ts"

$timestamp = (Get-Date).ToString("yyyyMMddHHmmss")
$containerName = "k6-container-$timestamp"

try {
  Write-Output "--------------------------------------------------------------"
  Write-Output "Executando testes k6 (container: $containerName)"
  Write-Output "ProjectPath (host) : $projectPath"
  Write-Output "ScriptPath (cont.) : $scriptPath"
  Write-Output "test_mode          : $testMode"
  Write-Output "K6_ARGS            : $k6Args"
  Write-Output "Esperado .env em   : $envFile"
  Write-Output "--------------------------------------------------------------"

  docker-compose run `
    --name $containerName `
    -v "${projectPath}:${containerProjectPath}" `
    k6 run `
    -e test_mode=$testMode `
    -e K6_ARGS=$k6Args `
    $scriptPath


  # -------------------------
  # 5) Copiar relatório (com fallbacks)
  # -------------------------
  $reportTargetsInContainer = @(
    "/home/k6/summarioTestePerformance.html",
    "$containerProjectPath/src/results/summarioTestePerformance.html",
    "$containerProjectPath/results/summarioTestePerformance.html"
  )
  $reportCopied = $false
  foreach ($target in $reportTargetsInContainer) {
    try {
      docker cp "$containerName`:$target" .
      Write-Output "Relatório copiado: $target -> .\summarioTestePerformance.html"
      $reportCopied = $true
      break
    } catch { }
  }
  if (-not $reportCopied) {
    Write-Warning "Não foi possível copiar o relatório. Confirme o caminho emitido pelo handleSummary."
  }

} finally {
  try { docker rm -f $containerName | Out-Null } catch { Write-Warning "Falha ao remover o container $containerName." }
}

Write-Output "--------------------------------------------------------------"
Write-Output "Finalizado. Acesse o dashboard:"
Write-Output "Grafana: http://127.0.0.1:3000"
Write-Output "K6:      http://localhost:3000/d/k6/"
Write-Output "--------------------------------------------------------------"

Read-Host -Prompt "Pressione Enter para sair..."
