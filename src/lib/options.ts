import { activeProfile, scenariosFor } from "./profiles.ts";

// Thresholds padrão aplicados a todos os testes. Cada teste pode sobrescrever
// ou acrescentar chaves via buildOptions({ thresholds: {...} }).
export const defaultThresholds: Record<string, string[]> = {
  http_req_failed: ["rate<0.01"],
  http_req_duration: ["p(95)<2000", "p(99)<3000"],
  http_req_connecting: ["p(95)<500", "p(99)<1000"],
  http_req_tls_handshaking: ["p(95)<800", "p(99)<1500"],
  checks: ["rate>0.95"],
  errors: ["rate<0.05"],
};

interface BuildOptions {
  thresholds?: Record<string, string[]>;
  [k: string]: unknown; // qualquer outra opção do k6 (tags, insecureSkipTLSVerify, ...)
}

export function buildOptions(overrides: BuildOptions = {}) {
  const { thresholds = {}, ...rest } = overrides;
  return {
    scenarios: scenariosFor(activeProfile()),
    thresholds: { ...defaultThresholds, ...thresholds },
    ...rest,
  };
}
