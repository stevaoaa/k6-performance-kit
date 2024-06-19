import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

import { config } from "./config.ts";
import { getSecretsFromVault, getAuthTokenFromOCR, getAuthTokenFromPlataformaIntegrada } from './scripts/utils.ts';

// groups de teste
import cmde from "./scripts/cmde.ts";
import sap from "./scripts/sap.ts";
import olinda from "./scripts/olinda.ts";
import frequencia from "./scripts/frequencia.ts";


//Define constantes usadas no teste com base nas configurações
const testMode = __ENV.test_mode;    // essa informação é recebida por parametro [smoke, load, stress, soak]

// configs de teste com base no test_mode (definidas no config.txt)
const cenario = config[testMode];

// Obtém o argumento a partir da linha de comando (qual teste será executado)
const args = JSON.parse(__ENV.K6_ARGS || '{}');
const selectedGroup = args.group || '';


// Opções de teste de carga com k6
export let options = {
    scenarios: cenario,
    thresholds: {
        http_req_failed: ['rate<0.01'], // Taxa de falha menor que 1%
        http_req_duration: ['p(95)<2000', 'p(99)<3000'], // 95% das solicitações em menos de 2 segundos, 99% em menos de 3 segundos
        http_req_connecting: ['p(95)<500', 'p(99)<1000'], // 95% das conexões em menos de 500 ms, 99% em menos de 1 segundo
        http_req_tls_handshaking: ['p(95)<800', 'p(99)<1500'], // 95% do handshake TLS em menos de 800 ms, 99% em menos de 1.5 segundos
        checks: ['rate>0.95'], // Mais de 95% das verificações devem passar
    },
};

console.log(options)

// Vault setings
const VAULT_ADDR  = 'https://vault.example.invalid'
const SECRET_PATH_PERFORMANCE = '/v1/secret/performance-test'
const VAULT_TOKEN = '***REMOVED_VAULT_TOKEN***'  


// Configuração global
export function setup() {

    // pega os dados do vault
    console.log('INFO: Obtendo segredos do Vault...');
    const vaultData = getSecretsFromVault(VAULT_ADDR, SECRET_PATH_PERFORMANCE, VAULT_TOKEN);
    
    // autentica na ocr
    console.log('INFO: Obtendo token de autenticação da OCR...');
    const OCR_URL = vaultData["OCR-URL"];
    const OCR_USER = vaultData["OCR-USER"];
    const OCR_PASSWORD = vaultData["OCR-PASSWORD"];

    const ocrData   = getAuthTokenFromOCR(OCR_URL, OCR_USER, OCR_PASSWORD); 
    const ocrToken  = ocrData['token'];

    // autentica na plataforma integrada
    console.log('INFO: Obtendo token de autenticação da Plataforma Integrada...')
    const PLATAFORMA_URL = vaultData["PLATAFORMA-INTEGRADA-URL"];
    const PLATAFORMA_USER = vaultData["PLATAFORMA-INTEGRADA-USER"];
    const PLATAFORMA_PASSWORD = vaultData["PLATAFORMA-INTEGRADA-PASSWORD"];

    const plataformaData = getAuthTokenFromPlataformaIntegrada(PLATAFORMA_URL, PLATAFORMA_USER, PLATAFORMA_PASSWORD);
    const plataformaToken = plataformaData['access'];

    // os dados processados serão utilizados nos grupos da função principal
    return {vaultData, ocrToken, plataformaToken};
}

// ponto de execução do teste de performance
export default function (data) {

    switch (selectedGroup) {
        case 'olinda':
            olinda(data);
            break;
        case 'frequencia':
            frequencia(data);
            break;
        case 'sap':
            sap(data);
            break;
        case 'cmde':
            cmde();
            break;
        default:
            console.log('Por favor, especifique no comando de execução um grupo de teste válido (frequencia, plataforma).');
    }
}


export function handleSummary(data) {
    // extrai as métricas para calcular o Throughput
    const duration = data.state.testRunDurationMs;
    const durationSeconds = duration / 1000;
    const httpRequests = data.metrics.http_reqs.values.count;
    const throughput = httpRequests / durationSeconds;

    // cores
    const cyan = "\x1b[36m";
    const green = "\x1b[32m";
    const reset = "\x1b[0m";

    // Função auxiliar para imprimir métricas de forma legível
    const printMetric = (name, metric) => {
        console.log(`${cyan}${name}:${reset}`);
        console.log(`  ${green}Média (avg):${reset} ${metric.values.avg.toFixed(2)} ms`);
        console.log(`  ${green}Mediana (med):${reset} ${metric.values.med.toFixed(2)} ms`);
        console.log(`  ${green}Mínimo (min):${reset} ${metric.values.min.toFixed(2)} ms`);
        console.log(`  ${green}Máximo (max):${reset} ${metric.values.max.toFixed(2)} ms`);
        console.log(`  ${green}p(90):${reset} ${metric.values["p(90)"].toFixed(2)} ms`);
        console.log(`  ${green}p(95):${reset} ${metric.values["p(95)"].toFixed(2)} ms`);
    };

    // print das métricas gerais
    console.log(`${cyan}Duração total do teste:${reset} ${green}${durationSeconds.toFixed(2)} segs${reset}`);
    console.log(`${cyan}Número total de solicitações:${reset} ${green}${httpRequests}${reset}`);
    console.log(`${cyan}Throughput (vazão):${reset} ${green}${throughput.toFixed(4)} req/seg${reset}`);

    // print das métricas padrão do k6
    printMetric("http_req_duration", data.metrics.http_req_duration);
    printMetric("http_req_waiting", data.metrics.http_req_waiting);
    printMetric("http_req_connecting", data.metrics.http_req_connecting);
    printMetric("http_req_tls_handshaking", data.metrics.http_req_tls_handshaking);
    printMetric("http_req_sending", data.metrics.http_req_sending);
    printMetric("http_req_receiving", data.metrics.http_req_receiving);
    printMetric("http_req_blocked", data.metrics.http_req_blocked);
    printMetric("iteration_duration", data.metrics.iteration_duration);
    printMetric("group_duration", data.metrics.group_duration);

    // relatório estático
    return {
        "summarioTestePerformance.html": htmlReport(data),
    };
}



export function teardown() {
    console.log("INFO: Teste de performance concluído.")
}
