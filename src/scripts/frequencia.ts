import http from 'k6/http';

import { Rate } from 'k6/metrics';
import { sleep, group, check } from "k6";

// bundled module remoto
import { randomIntBetween } from "https://jslib.k6.io/k6-utils/1.4.0/index.js";

// modulos locais
import {checkError} from './utils.ts';


// Taxa de erros
export let errorRate = new Rate('errors');


export default function(vaultData){

    group("Teste Generico No Frequencia", function () {

        const endpoint = "https://develop.frequencia-dev.nees.ufal.br/";
        
        //payload na url base
        //const title = 'exampleTitle';
        //const author = 'exampleAuthor';
        //const url = `${base_url}${endpoint}?title=${title}&author=${author}&read=false`;

        /* // exemplo de post 
        const requestBody = {
            key1: "value1",
            key2: "value2",
            nestedObject: {
                nestedKey1: "nestedValue1",
                nestedKey2: "nestedValue2"
            },
            array: [1, 2, 3, 4, 5]
        };
        
        const response = http.post("endpoint", JSON.stringify(requestBody), {
        headers: {
            "Content-Type": "application/json"
        }
        } */

        // Envia uma solicitação HTTP GET para a URL combinando `base_url` e `endpoint`.
        const response = http.get(endpoint, {
            headers: {
                accept: "application/json, text/plain, */*",
                "content-type": "application/json; charset=UTF-8",
                "sec-ch-ua": '"Chromium";v="94", "Google Chrome";v="94", ";Not A Brand";v="99"',
                "sec-ch-ua-mobile": "?0",
                "sec-ch-ua-platform": '"Linux"',
            },
        });

        // verifica se teve erro na resposta a partir da função definida em util.ts
        checkError(response, errorRate);

        // intervalo entre as requisições
        sleep(randomIntBetween(1, 3)); // Esperar de 1 a 3 segundos entre as requisições
    });

}