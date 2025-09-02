// definição dos diferentes modos de teste

const moderado = {
    cargaModerada: {
        executor: 'constant-arrival-rate',
        rate: 5,                            // 5 requisições por segundo
        duration: '10m',                    // Duração de 10 minutos
        startTime: '0s',
        preAllocatedVUs: 50,               // 100 VUs
    },
};


const intensa = {
    cargaIntensa: {
        executor: 'constant-arrival-rate',
        rate: 1000,                           // 2000 requisições por segundo
        duration: '2m',                    // Duração de 15 minutos
        startTime: '0s',
        preAllocatedVUs: 1000,               // 200 VUs
    },
};


const estresse = {
    testeEstresse: {
        executor: 'ramping-arrival-rate',    // Executor que aumenta a taxa de chegada
        startRate: 1,                        // Começa com 1 requisição por segundo
        timeUnit: '1s',                      // Unidade de tempo para o aumento da taxa
        preAllocatedVUs: 300,                // 300 VUs
        maxVUs: 500,                         // Máximo de 500 VUs
        stages: [
            { duration: '5m', target: 50 },   // Aumenta para 50 requisições por segundo em 5 minutos
            { duration: '10m', target: 100 }, // Aumenta para 100 requisições por segundo em 10 minutos
            { duration: '10m', target: 200 }, // Aumenta para 200 requisições por segundo em 10 minutos
            { duration: '5m', target: 0 },    // Reduz a taxa para 0 em 5 minutos
        ],
    },
};


const pico = {
    cargaPico: {
        executor: 'per-vu-iterations',       // Executor baseado em iterações por VU
        vus: 300,                            // 300 VUs
        iterations: 1000,                    // Cada VU executa 1000 iterações
        maxDuration: '20m',                  // Duração máxima do teste
    },
};


const longaDuracao = {
    cargaLongaDuracao: {
        executor: 'constant-arrival-rate',
        rate: 10,                           // 10 requisições por segundo
        duration: '1h',                     // Duração de 1 hora
        startTime: '0s',
        preAllocatedVUs: 150,               // 150 VUs
    },
};


const curtaAltaIntensidade = {
    cargaCurtaAltaIntensidade: {
        executor: 'constant-arrival-rate',
        rate: 50,                           // 50 requisições por segundo
        duration: '10m',                     // Duração de 2 minutos
        startTime: '0s',
        preAllocatedVUs: 400,               // 400 VUs
    },
};


const gradual = {
    cargaGradual: {
        executor: 'ramping-vus',
        startVUs: 10,                       // Começa com 10 VUs
        stages: [
            { duration: '5m', target: 50 },  // Aumenta para 50 VUs em 5 minutos
            { duration: '10m', target: 100 },// Aumenta para 100 VUs em 10 minutos
            { duration: '15m', target: 200 },// Aumenta para 200 VUs em 15 minutos
            { duration: '10m', target: 0 },  // Reduz a 0 VUs em 10 minutos
        ],
    },
};



export const config = {
    moderado,
    intensa,
    estresse,
    pico,
    longaDuracao,
    curtaAltaIntensidade,
    gradual
};