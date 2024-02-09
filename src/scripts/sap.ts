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
export default function (setupData) {

    // tempo maximo esperado para response em cada request (controla se a api está demorando muito para responder)
    const maxRequestResponse = 1000;

    // Dados que vem do setup
    const vaultData = setupData.vaultData;
    const ocrToken = setupData.ocrToken;
    const plataformaToken = setupData.plataformaToken;

    // outras informações definidas no vault :
    const ID_CICLO = vaultData["PLATAFORMA-INTEGRADA-ID-CICLO"];
    const ID_PROFILE_COORDENADOR = vaultData["PLATAFORMA-INTEGRADA-ID-PROFILE-COORDENADOR"];
    const ID_VERSAO_IAFREE = vaultData["PLATAFORMA-INTEGRADA-ID-VERSAO-IAFREE"];
    const PLATAFORMA_URL = vaultData['PLATAFORMA-INTEGRADA-URL'];

    const endpoint = PLATAFORMA_URL + '/sap-backend/questionario/iafree/';
    
    group("Envia Mensagens Para a Fila da OCR", function () {      

        const SubmeterQuestionarios = () => {
            let id_aluno = randomIntBetween(10000, 30000)
            // valores que podem variar para personalizar a request
            const id_escola = '27036731';
            const id_turma  = '2697';
            //const id_aluno  = '74529';
            const IAFREE_student = 'https://storage.googleapis.com/sap-scanner/5b0c3f84-728b-4c9d-af44-dbc81f82b7b1-outubro_escola3%20%281%29.jpg';
            const IAFREE_sociodem = 'https://storage.googleapis.com/sap-scanner/775f7f00-1083-48f4-a6ae-438aa565880d-outubro_sociodem2.jpg';

            // headers para requisição valida na rota
            const headers = {
                'Authorization': 'Bearer ' + plataformaToken,
                'id-profile': ID_PROFILE_COORDENADOR,
                'access-token_ia': ocrToken,
            };

            // body da requisição
            const requestBody = {
                'id_aluno': id_aluno,
                'id_turma': id_turma,
                'id_escola': id_escola,
                'id_versao_questionario_iafree': ID_VERSAO_IAFREE,
                'id_ciclo': ID_CICLO,
                'url_arquivo': IAFREE_student,
                'url_arquivo2':IAFREE_sociodem,
            };

            
            const response = http.post(endpoint, requestBody, headers);
            return response;
        };

        // executa a chamada ao endpoint
        const response = SubmeterQuestionarios();
        
        // verifica se teve erro na resposta a partir da função definida em util.ts
        checkErrors(response, errorRate, maxRequestResponse);

        // intervalo entre as requisições
        sleep(randomIntBetween(1, 3)); // Esperar de 1 a 3 segundos entre as requisições
    });
}