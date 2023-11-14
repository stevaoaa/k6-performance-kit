import { check } from 'k6';
import http from 'k6/http';

export function checkError(response, errorRate) {

    const result = check(response, {
        'Status OK!': (r) => r.status >= 200 && r.status <= 299,
        'Tempo de transação OK': (r) => r.timings.duration < 3000,
    },
        { endpoint: response.url, status: response.status });

    // "If" aqui porque o gráfico de taxa de erro no grafana não é muito util.
    if (!result) {
        console.warn("Erro na requisição para:", response.url);
        console.warn("Status:", response.status);
        console.warn("Body da resposta:", JSON.stringify(response.body));
        errorRate.add(!result);
    }
}


export function getSecretsFromVault(vaultUrl, secretPath, vaultToken) {

    const url = `${vaultUrl}${secretPath}`;

    // Configuração do cabeçalho com o token de acesso
    const headers = {
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json",
        'X-Vault-Token': vaultToken,
    };

    try {

        // solicitação HTTP usando o Axios
        const response = http.get(url, { headers });

        // converte para json
        const bodyContent = response.json();

        // Retorna a mensagem se a solicitação for bem-sucedida
        return bodyContent.data;

    } catch (error) {
        console.error(`Erro ao acessar o Vault: ${error}`);

        // retorna o erro
        return `Erro ao acessar o Vault: ${error.message}`;
    }
}


export function getAuthTokenFromPlataformaIntegrada(plataformaURL, plataformaUser, plataformaPassword) {
    
    const authEndpoint = '/backend/api/govbr/user/token/';
    const url = `${plataformaURL}${authEndpoint}`;

    // Configuração do cabeçalho com o token de acesso
    const headers = {
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json",
    };

    const body = {
        'cpf': plataformaUser,
        'password': plataformaPassword,
    };

    try {

        // solicitação HTTP 
        const response = http.post(url, body, headers);

        // converte para json
        const bodyContent = response.json();
        
        // formato da mensagem
        //{"refresh":"LA3kQiZ0","access":"HEF8Rb2aQ"}

        // Retorna a mensagem se a solicitação for bem-sucedida
        return bodyContent;

    } catch (error) {

        // retorna o erro
        return `Erro ao acessar o gerar token de autenticação da Plataforma Integrada: ${error.message}`;
    }
}


export function getAuthTokenFromOCR(ocrURL, ocrUser, ocrPassword) {
    const authEndpoint = '/auth'
    const url = `${ocrURL}${authEndpoint}`;

    // Configuração do cabeçalho com o token de acesso
    const headers = {
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json",
    };

    const body = {
        'login': ocrUser,
        'password': ocrPassword,
    };


    try {

        // solicitação HTTP 
        const response = http.post(url, JSON.stringify(body), headers);

        // converte para json
        const bodyContent = response.json();

        // formato da msg recebida
        // {"token":"9128390238190328091328901830918239"}

        // Retorna a mensagem se a solicitação for bem-sucedida
        return bodyContent;


    } catch (error) {

        // retorna o erro
        return `Erro ao acessar o gerar token de autenticação da OCR: ${error.message}`;
    }
}

