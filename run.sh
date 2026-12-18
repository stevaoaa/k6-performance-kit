#!/usr/bin/env bash
# Executa um teste de performance via docker compose (k6 + InfluxDB + Grafana).
#
# Uso:   ./run.sh <teste> [perfil] [-- args extras do k6]
# Ex.:   ./run.sh cmde smoke
#        ./run.sh open-api moderado
#        ./run.sh olinda estresse -- -e OLINDA_SLA_MS=1500
#
# <teste>  = nome de um arquivo em src/tests/ (sem .ts)
# [perfil] = smoke (padrão), moderado, intensa, estresse, pico, longaDuracao, curtaAltaIntensidade, gradual
set -euo pipefail
cd "$(dirname "$0")"

usage() {
  echo "Uso: $0 <teste> [perfil] [-- args extras do k6]"
  echo "Testes disponíveis:"
  for f in src/tests/*.ts; do n=$(basename "$f" .ts); [[ $n == _* ]] || echo "  - $n"; done
  exit 1
}

TEST="${1:-}"; [[ -z $TEST || $TEST == -h || $TEST == --help ]] && usage
shift
PROFILE="smoke"
if [[ $# -gt 0 && $1 != "--" ]]; then PROFILE="$1"; shift; fi
[[ ${1:-} == "--" ]] && shift

[[ -f "src/tests/$TEST.ts" ]] || { echo "Teste não encontrado: src/tests/$TEST.ts"; usage; }
[[ -f .env ]] || echo "AVISO: .env não encontrado (copie de .env-example)."

docker compose up -d influxdb grafana

echo "--------------------------------------------------------------"
echo "Teste: $TEST | Perfil: $PROFILE"
echo "Dashboard: http://localhost:3000/d/k6/"
echo "--------------------------------------------------------------"

# --user: para o k6 conseguir gravar os relatórios em ./results com o seu usuário
docker compose run --rm --user "$(id -u):$(id -g)" k6 \
  run -e "PROFILE=$PROFILE" "$@" "src/tests/$TEST.ts"

echo "--------------------------------------------------------------"
echo "Relatórios em ./results  |  Dashboard: http://localhost:3000/d/k6/"
echo "--------------------------------------------------------------"
