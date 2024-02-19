# Inicia os serviços em segundo plano
docker-compose up -d influxdb grafana

Write-Output "--------------------------------------------------------------"
Write-Output "Loading performance testing with Grafana, dashboard: http://127.0.0.1:3000"
Write-Output "K6-load-testing-results: http://localhost:3000/d/k6/"
Write-Output "--------------------------------------------------------------"

# Altera o diretório de trabalho para o diretório do script .ps1
Set-Location $PSScriptRoot

# tipos de teste ($testMode), passar como parametro na execução: -e test_mode=tipo, ou ajustar o valor da variavel ($testMode)
# smoke  = baixa carga (1 VU, 1 minuto, 1 estágio de teste))
# load   = média carga (30 VUs, 6 minutos, 3 estágios de teste)
# stress = alta carga (200 VUs, 30 minutos, 9 estágios de teste)
# soak   = carga muito alta (50 VUs, 4 HORAS, 3 estágios de teste)
# olinda_batch  = personalizado para um cenario de teste especifico em batch (lote)  
# olinda_single = personalizado para um cenario de teste especifico 
$testMode="olinda_single"

# variaveis para facilitar a configuração
$projectPath = "..\teds-performance-test"
$containerProjectPath = "/home/k6/teds-performance-test"
$scriptPath = "/home/k6/teds-performance-test/src/main.ts"


# define quais testes de performance serão executados (olinda_batch, olinda_single frequencia ou sap), os testes são especificados em scripts separados
$k6Args = '{"group": "olinda_single"}'

# Execução do script de teste do k6
docker-compose run --name k6-container -v ${projectPath}:${containerProjectPath} k6 run -e test_mode=$testMode -e K6_ARGS=$k6Args $scriptPath

# copiar o relatorio com metricas de performance
docker cp k6-container:/home/k6/summarioTestePerformance_Frequencia.html .

# deleta o container ao final da execução
docker rm -f k6-container


Write-Output "--------------------------------------------------------------"
Write-Output "Finalizando a execução, verifique os resultados no dashboard: http://127.0.0.1:3000"
Write-Output "K6-load-testing-results: http://localhost:3000/d/k6/"
Write-Output "--------------------------------------------------------------"


# Mantém o terminal aberto após a execução do script PowerShell
Read-Host -Prompt "Pressione Enter para sair..."
