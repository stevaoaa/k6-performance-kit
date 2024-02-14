#!/bin/bash

# Inicia os serviços em segundo plano
docker-compose up -d influxdb grafana

echo "--------------------------------------------------------------"
echo "Loading performance testing with Grafana, dashboard: http://127.0.0.1:3000"
echo "K6-load-testing-results: http://localhost:3000/d/k6/"
echo "--------------------------------------------------------------"

# Altera o diretório de trabalho para o diretório do script .sh
cd "$(dirname "$0")"


# tipos de teste (test_mode), passar como parametro na execução: -e test_mode=tipo
# smoke  = baixa carga (1 minuto, 1 estagio de teste)
# load   = media carga (6 minutos, 3 estagios de teste)
# stress = alta carga (30 minutos, 9 estagios de teste)
# soak   = carga muito alta (4 HORAS, 3 estagios de teste)
# olinda = personalizado para um cenario de teste especifico  
testMode="olinda"

# Variáveis para facilitar a configuração
projectPath="../teds-performance-test"
containerProjectPath="/home/k6/teds-performance-test"
scriptPath="/home/k6/teds-performance-test/src/main.ts"

# Define quais testes de performance serão executados (olinda, frequencia ou plataforma), os testes são especificados em scripts separados
k6Args='{"group": "olinda"}'

# Execução do script de teste do k6
docker-compose run --name k6-container -v "${projectPath}:${containerProjectPath}" k6 run -e "test_mode=${testMode}" -e "K6_ARGS=${k6Args}" "${scriptPath}" 

## OBSERVAÇÕES: 
# "--rm" incluir a flag para deletar o container da img do k6 após a execução
# K6_ARGS='{"group": "sap"}' define quais testes de performance serão executados (frequencia ou sap), os testes são especificados em scripts separados

# copiar o relatorio com metricas de performance
docker cp k6-container:/home/k6/summarioTestePerformance_Frequencia.html .

echo "--------------------------------------------------------------"
echo "Finalizando a execução verifique os resultados no dashboard: http://127.0.0.1:3000"
echo "K6-load-testing-results: http://localhost:3000/d/k6/"
echo "--------------------------------------------------------------"


# Mantém o terminal aberto após a execução do script
bash