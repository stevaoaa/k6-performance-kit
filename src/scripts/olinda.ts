import http from 'k6/http';

import { Rate } from 'k6/metrics';
import { sleep, group, batch } from "k6";


// modulos locais
import {checkErrors} from './erros.ts';


// Taxa de erros
export let errorRate = new Rate('errors');


export default function(setupData){

    // tempo maximo esperado para response em cada request (controla se a api está demorando muito para responder)
    const maxRequestResponse = 3000;

    // Dados que vem do setup
    const vaultData = setupData.vaultData;

    // Dados do olinda
    const OLINDA_TOKEN = vaultData["OLINDA-TOKEN"];
    const OLINDA_SERVICO = vaultData["OLINDA-SERVICO"];
    const OLINDA_COOKIE = vaultData["OLINDA-COOKIE"];
    const OLINDA_NOME = vaultData["OLINDA-NOME"];
    const OLINDA_CPF = vaultData["OLINDA-CPF"];
    const OLINDA_NOME_MAE = vaultData["OLINDA-NOME-MAE"];
    const OLINDA_DT_NASC = vaultData["OLINDA-DT-NASC"];

    group("Teste Generico No Frequencia", function () {

        // Variáveis da requisição
        const url = 'https://apigatewayolinda.mec.gov.br/api/olinda/consultar-olinda';
        
        const headers = {
        'Cookie': OLINDA_COOKIE,
        };

        // Dados do formulário (formData)
        const formData = {
        'token_acesso': OLINDA_TOKEN,
        'servico': OLINDA_SERVICO,
        'filtro[@Nome]': OLINDA_NOME,
        'filtro[@CPF]': OLINDA_CPF,
        'filtro[@Nome_Mae]': OLINDA_NOME_MAE,
        'filtro[@Data_Nascimento]': OLINDA_DT_NASC
        };


        // cenarios definidos no contexto do teste do Olinda
        const cenarios = [
            { rps: 1, totalRequests: 100 }, // 1 request por segundo até atingir 100 requests
            { rps: 10, totalRequests: 1000 }, // 10 request por segundo até atingir 1000 requests
            { rps: 100, totalRequests: 10000 }, // 100 request por segundo até atingir 10000 requests
            { rps: 1000, totalRequests: 20000 } // 1000 request por segundo até atingir 20000 requests
        ];
        
        // controla o total de requests realizados
        let totalRequestsFeitos = 0;
        
        // quebra as chamadas do K6 de acordo com cada cenario
        for (const cenario of cenarios) {
            
            // quantidade de requests por segundo e total
            const { rps, totalRequests } = cenario;
            
            // intervalo entre as requisições
            const batchInterval = 1 / rps;
            
            // quantidade de batches necessários para atingir o total de requests
            const numBatches = Math.ceil(totalRequests / rps);
        
            // loop para controlar a execução do cenario de acordo com os batches
            for (let batchIndex = 0; batchIndex < numBatches; batchIndex++) {
                

                // log de controle de execução (tamanho do batch e log)
                const batchSize = Math.min(totalRequests - (batchIndex * rps), rps);
                totalRequestsFeitos += batchSize;
                console.log(`Batch ${batchIndex + 1} do cenário ${rps} RPS - Tamanho do batch: ${batchSize} - Total de requests feitos: ${totalRequestsFeitos}`);

                const responses = http.batch(Array(rps).fill(['POST', url, formData, { headers }]));

                // verifica se teve erro na resposta a partir da função definida em util.ts
                checkErrors(responses, errorRate, maxRequestResponse);

                // intervalo entre as requests
                sleep(batchInterval);
            }
        }   
    });  

}