import { sleep, group, check } from "k6";
import http from 'k6/http';
import { Rate } from 'k6/metrics';

// bundled module remoto
import { randomIntBetween } from "https://jslib.k6.io/k6-utils/1.4.0/index.js";

// modulos locais 
import { checkErrors } from './erros.ts';

// Taxa de erros
export let errorRate = new Rate('errors');

// Ponto de execução do K6
export default function () {

    // tempo em ms para violar a restrição imposta
    const maxRequestResponse = 20000;

    group("Envia Mensagens Para a Fila da OCR", function () {      

        const RequisicaoCMDE = () => {
            
            //const endpoint = 'https://api-cmde.api.pedemeia-dev.nees.ufal.br/v1/elegibilidades';
            const endpoint = 'https://api-cmde.api.pedemeia-dev.nees.ufal.br/v1/estudantes?page=1&per_page=100';
            //const endpoint = 'http://127.0.0.1:8000/v1/estudantes?page=1&per_page=1000';
            
            // headers para requisição valida na rota
            const headers = {
                'X-API-KEY': '***REMOVED_API_KEY***',
            };

            const response = http.get(endpoint,{headers});

            return response;
        };

        // executa a chamada ao endpoint
        const response = RequisicaoCMDE();
        
        // verifica se teve erro na resposta a partir da função definida em util.ts
        checkErrors(response, errorRate, maxRequestResponse);

        // intervalo entre as requisições
        //sleep(randomIntBetween(1,3)); // Esperar de 1 a 3 segundos entre as requisições
        sleep(1);
    });
}