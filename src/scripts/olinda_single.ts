import http from 'k6/http';

import { Rate } from 'k6/metrics';
import { sleep, group, batch } from "k6";

// bundled module remoto
import { randomIntBetween } from "https://jslib.k6.io/k6-utils/1.4.0/index.js";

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

                
        // uma unica requisição
        const response = http.post(url, formData, headers);

        // verifica se teve erro na resposta a partir da função definida em util.ts
        checkErrors(response, errorRate, maxRequestResponse);

        // intervalo entre as requests
        sleep(randomIntBetween(0.3, 1));
            
   
    });  

}