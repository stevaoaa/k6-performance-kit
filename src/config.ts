// definição dos diferentes modos de teste

const smoke = [
    { duration: '1m', target: 1 }       // 1 user por 1 minuto  
];

const load = [
    { duration: '1m', target: 30 }, // simula o aumento do tráfego de 1 a 30 usuários em 2 minutos.
    { duration: '1m', target: 30 }, // permanece em 30 usuários por 2 minutos
    { duration: '2m', target: 0 }, // desaceleração para 0 usuários
];

const stress = [
    { duration: '2m', target: 20 }, // abaixo da carga normal
    { duration: '2m', target: 20 },
    { duration: '2m', target: 50 }, // em torno da carga normal
    { duration: '5m', target: 50 },
    { duration: '2m', target: 120 }, // avançando até o pico
    { duration: '5m', target: 120 },
    { duration: '2m', target: 200 }, //além do ponto de ruptura
    { duration: '5m', target: 200 },
    { duration: '5m', target: 0 }, // diminuir gradativamente. Estágio de recuperação.
];

const soak = {
    scenarios: {
        stages: [
            { duration: "2m", target: 25 },    // aumenta para 25 usuários (80% da capacidade normal)
            { duration: "3h56m", target: 25 }, // permanece em 25 por aproximadamente 4 horas
            { duration: "2m", target: 0 }      // diminuir gradativamente. (opcional)
        ],
    }
}


const olinda_constante = {
    
    carga_constante: {
        executor: 'constant-vus',   // Taxa de requisições constante
        duration: '20m',            // Duração do teste
        startTime: '0s',            // Tempo de início do teste
    },

};


const olinda_moderado = {
           
    carga_moderado: {
        executor: 'constant-arrival-rate',   // Taxa de requisições com base na taxa de recebimentos 
        rate: 1,                            // Taxa de solicitações por segundo (metade da taxa anterior)
        duration: '40m',                    // Duração do teste (o dobro da duração anterior)
        startTime: '0s',                    // Tempo de início do teste
        preAllocatedVUs: 1,                 // Número de usuários virtuais (VUs)
    },
};


const olinda_suave = {
           
    carga_moderado: {
        executor: 'constant-arrival-rate',   // Taxa de requisições com base na taxa de recebimentos 
        rate: 1,                            // Taxa de solicitações por segundo (metade da taxa anterior)
        duration: '120m',                    // Duração do teste (o dobro da duração anterior)
        startTime: '0s',                    // Tempo de início do teste
        preAllocatedVUs: 1,                 // Número de usuários virtuais (VUs)
    },
};

export const config = {

    smoke: {
        scenarios: smoke,
    },
    load: {
        scenarios: load,
    },
    stress: {
        scenarios: stress,
    },
    soak: {
        scenarios: soak,
    },
    olinda: {
        scenarios: olinda_suave // olinda possui mais de um cenario
    }
};