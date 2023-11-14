// bundled module armazenado remotamente no GitHub
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

// config.js local
import { config } from "./config.ts";

// setup
import { getSecretsFromVault, getAuthTokenFromOCR, getAuthTokenFromPlataformaIntegrada } from './scripts/utils.ts';

// groups de teste
import frequencia from "./scripts/frequencia.ts";
import sap from "./scripts/sap.ts";

//Define constantes usadas no teste com base nas configurações
const test_mode = __ENV.test_mode;    // essa informação é recebida por parametro [smoke, load, stress, soak]
const stage = config[test_mode]["stages"] // definindo os estágios usados

// Obtém o    argumento a partir da linha de comando (qual teste será executado)
const args = JSON.parse(__ENV.K6_ARGS || '{}');
const selectedGroup = args.group || '';


// Opções de teste de carga com k6
export let options = {
    stages: stage,
    thresholds: {
        http_req_failed: ['rate<0.01'], // Taxa de falha menor que 1%
        http_req_duration: ['p(95)<2000', 'p(99)<3000'], // 95% das solicitações em menos de 2 segundos, 99% em menos de 3 segundos
        http_req_connecting: ['p(95)<500', 'p(99)<1000'], // 95% das conexões em menos de 500 ms, 99% em menos de 1 segundo
        http_req_tls_handshaking: ['p(95)<800', 'p(99)<1500'], // 95% do handshake TLS em menos de 800 ms, 99% em menos de 1.5 segundos
        checks: ['rate>0.95'], // Mais de 95% das verificações devem passar
    },
};



// Vault setings
const VAULT_ADDR  = 'https://vault.example.invalid'
const SECRET_PATH_PERFORMANCE = '/v1/secret/performance-test'
const VAULT_TOKEN = '***REMOVED_VAULT_TOKEN***'  


// Configuração global
export function setup() {

    // log info
    console.log("Configuração do teste:", JSON.stringify({ test_mode, stage }));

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
        case 'frequencia':
            frequencia(data);
            break;
        case 'sap':
            sap(data);
            break;
        default:
            console.log('Por favor, especifique no comando de execução um grupo de teste válido (frequencia, plataforma).');
    }
}

// relatório estático
export function handleSummary(data) {
    return {
        "summarioTestePerformance_Frequencia.html": htmlReport(data),
    };
}


export function teardown() {
    console.log("INFO: Teste de performance concluído.")
}
