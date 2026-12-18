// Perfis de carga (cenários do k6). Selecionados com -e PROFILE=<nome>.
//
// Atenção: nos executores *-arrival-rate, `rate` é ITERAÇÕES por segundo
// (cada iteração pode fazer mais de uma requisição), e o think time dentro da
// iteração não reduz a taxa: só aumenta a quantidade de VUs necessária.

const profiles = {
  // validação rápida do script: 1 VU, 1 iteração
  smoke: {
    smoke: {
      executor: "shared-iterations",
      vus: 1,
      iterations: 1,
      maxDuration: "1m",
    },
  },

  // 5 it/s por 10 min
  moderado: {
    cargaModerada: {
      executor: "constant-arrival-rate",
      rate: 5,
      timeUnit: "1s",
      duration: "10m",
      preAllocatedVUs: 50,
    },
  },

  // 1000 it/s por 2 min
  intensa: {
    cargaIntensa: {
      executor: "constant-arrival-rate",
      rate: 1000,
      timeUnit: "1s",
      duration: "2m",
      preAllocatedVUs: 1000,
    },
  },

  // rampa 1 → 50 → 100 → 200 it/s e volta a 0 (30 min no total)
  estresse: {
    testeEstresse: {
      executor: "ramping-arrival-rate",
      startRate: 1,
      timeUnit: "1s",
      preAllocatedVUs: 300,
      maxVUs: 500,
      stages: [
        { duration: "5m", target: 50 },
        { duration: "10m", target: 100 },
        { duration: "10m", target: 200 },
        { duration: "5m", target: 0 },
      ],
    },
  },

  // 300 VUs x 1000 iterações cada, no máximo 20 min
  pico: {
    cargaPico: {
      executor: "per-vu-iterations",
      vus: 300,
      iterations: 1000,
      maxDuration: "20m",
    },
  },

  // 10 it/s por 1 h
  longaDuracao: {
    cargaLongaDuracao: {
      executor: "constant-arrival-rate",
      rate: 10,
      timeUnit: "1s",
      duration: "1h",
      preAllocatedVUs: 150,
    },
  },

  // 50 it/s por 10 min
  curtaAltaIntensidade: {
    cargaCurtaAltaIntensidade: {
      executor: "constant-arrival-rate",
      rate: 50,
      timeUnit: "1s",
      duration: "10m",
      preAllocatedVUs: 400,
    },
  },

  // rampa de VUs 10 → 50 → 100 → 200 → 0 (40 min no total)
  gradual: {
    cargaGradual: {
      executor: "ramping-vus",
      startVUs: 10,
      stages: [
        { duration: "5m", target: 50 },
        { duration: "10m", target: 100 },
        { duration: "15m", target: 200 },
        { duration: "10m", target: 0 },
      ],
    },
  },
};

export type ProfileName = keyof typeof profiles;
export const profileNames = Object.keys(profiles) as ProfileName[];

/** Perfil ativo: -e PROFILE=... (aceita o antigo -e test_mode=...). Padrão: smoke. */
export function activeProfile(): ProfileName {
  const name = (__ENV.PROFILE || __ENV.test_mode || "smoke") as ProfileName;
  if (!(name in profiles)) {
    throw new Error(`PROFILE inválido: "${name}". Opções: ${profileNames.join(", ")}`);
  }
  return name;
}

export function scenariosFor(name: ProfileName) {
  return profiles[name];
}
