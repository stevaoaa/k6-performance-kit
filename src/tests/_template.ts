// TEMPLATE para uma nova API. Copie para src/tests/<nome-da-api>.ts e ajuste.
//
//   cp src/tests/_template.ts src/tests/minha-api.ts
//
// No .env, use o prefixo da API (aqui MINHA_API):
//   MINHA_API_BASE_URL=https://...
//   MINHA_API_TOKEN=...
//   MINHA_API_TIMEOUT_MS=30000   (opcional)
//   MINHA_API_SLA_MS=2000        (opcional, padrão = TIMEOUT_MS)
//   MINHA_API_SLEEP_MIN=1        (opcional, segundos)
//   MINHA_API_SLEEP_MAX=2        (opcional, segundos)
//
// Executar: ./run.sh minha-api smoke
import * as env from "../lib/env.ts"; // precisa ser o primeiro import (carrega o .env)
import http from "k6/http";
import { group } from "k6";
import { buildOptions } from "../lib/options.ts";
import { summaryFor } from "../lib/summary.ts";
import { checkResponse, joinUrl, thinkTime } from "../lib/http.ts";

const PREFIX = "MINHA_API";
env.required(PREFIX, [`${PREFIX}_BASE_URL`, `${PREFIX}_TOKEN`]);

const cfg = env.apiConfig(PREFIX, { timeoutMs: 30000, sleepMin: 1 });
const TOKEN = env.str(`${PREFIX}_TOKEN`);

// Thresholds específicos desta API (sobrescrevem os padrões de src/lib/options.ts)
export const options = buildOptions({
  thresholds: { http_req_duration: ["p(95)<1000"] },
});
export const handleSummary = summaryFor("minha-api");

// Opcional: roda uma vez antes do teste (ex.: obter token). O retorno chega no default().
// export function setup() { return { token: "..." }; }

export default function () {
  group("MINHA API - GET /recurso", () => {
    const res = http.get(joinUrl(cfg.baseUrl, "/recurso"), {
      headers: { Authorization: `Bearer ${TOKEN}` },
      timeout: `${cfg.timeoutMs}ms`,
      tags: { svc: "minha-api", op: "get_recurso" },
    });
    checkResponse(res, cfg.slaMs);
  });
  thinkTime(cfg);
}
