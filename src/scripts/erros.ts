

export function checkErrors(responses, errorRate, maxRequestResponse) {
    if (Array.isArray(responses)) {

        // Lidar com várias respostas
        for (const response of responses) {
            checkError(response, errorRate, maxRequestResponse);
        }
    } else {

        // Lidar com uma única resposta
        const response = responses;
        checkError(response, errorRate, maxRequestResponse);
    }
}

function checkError(response, errorRate, maxRequestResponse) {
    const statusCheck = response.status >= 200 && response.status <= 299;
    const durationCheck = response.timings.duration < maxRequestResponse;

    if (!statusCheck && !durationCheck) {
        console.warn("Violação na requisição para:", response.url);
        console.warn("Status:", response.status);
        console.warn("Tempo de transação:", response.timings.duration, "ms (esperado <= ", maxRequestResponse, "ms)");
        //console.warn("Body da resposta:", JSON.stringify(response.body));
        errorRate.add(1);
        return;
    }

    if (!statusCheck) {
        console.warn("Violação no status da requisição para:", response.url);
        console.warn("Status:", response.status);
        //console.warn("Body da resposta:", JSON.stringify(response.body));
        errorRate.add(1);
    }

    if (!durationCheck) {
        console.warn("Violação no tempo de transação para:", response.url);
        console.warn("Tempo de transação:", response.timings.duration, "ms (esperado <= ", maxRequestResponse, "ms)");
        //console.warn("Body da resposta:", JSON.stringify(response.body));
        errorRate.add(1);
    }
}
