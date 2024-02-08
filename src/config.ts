// definição dos diferentes modos de teste
const stages_smoke = [
    {  
        duration: '1m', 
        target: 1       // 1 user por 1 minuto 
    } 
];

const stages_load = [
    { duration: '1m', target: 30 }, // simula o aumento do tráfego de 1 a 30 usuários em 2 minutos.
    { duration: '1m', target: 30 }, // permanece em 30 usuários por 2 minutos
    { duration: '2m', target: 0 }, // desaceleração para 0 usuários
];

const stages_stress = [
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

const stages_soak = [
    { duration: '2m', target: 25 }, // aumenta para 25 usuários (80% da capacidade normal)
    { duration: '3h56m', target: 25 }, // permanece em 25 por aproximadamente 4 horas
    { duration: '2m', target: 0 }, // diminuir gradativamente. (opcional)
];

const stages_olinda = [
    { duration: '1m', target: 1 }, // 1 minuto -> 1 usuario (maximo de requests que der)
    { duration: '1m', target: 100 }, // 1 minuto -> 100 usuarios (maximo de requests que der)
    { duration: '1m', target: 1000 }, //  1 minuto -> 1000 usuarios (maximo de requests que der)
    { duration: '1m', target: 10000 }, // 1 minutos -> 10000 usuarios (maximo de requests que der)
    { duration: '2m', target: 0 }, // desaceleração para 0 requisições
];


// os limiares de avaliação (thresholds) definem limites para erros em todos os estagios de teste


export const config = {

    smoke: {
        stages: stages_smoke,
    },
    load: {
        stages: stages_load,
    },
    stress: {
        stages: stages_stress,
    },
    soak: {
        stages: stages_soak,
    },
    olinda: {
        stages: stages_olinda,
    }
};