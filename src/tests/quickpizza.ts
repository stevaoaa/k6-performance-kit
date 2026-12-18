// EXEMPLO / MODELO — QuickPizza, API pública de demonstração mantida pela Grafana para k6.
// Para testar uma API nova, copie este arquivo: cp src/tests/quickpizza.ts src/tests/minha-api.ts
//
// Executar: ./run.sh quickpizza smoke
//
// A instância pública (quickpizza.grafana.com) é só para cargas leves. Para perfis pesados,
// suba a instância local (serviço opcional do docker-compose) e aponte para ela:
//   docker compose --profile demo up -d quickpizza
//   ./run.sh quickpizza estresse -- -e QUICKPIZZA_BASE_URL=http://quickpizza:3333
//
// Variáveis (prefixo QUICKPIZZA_, todas opcionais aqui; veja .env-example):
//   QUICKPIZZA_BASE_URL, QUICKPIZZA_TOKEN, QUICKPIZZA_TIMEOUT_MS, QUICKPIZZA_SLA_MS,
//   QUICKPIZZA_SLEEP_MIN, QUICKPIZZA_SLEEP_MAX
import * as env from "../lib/env.ts"; // precisa ser o primeiro import (carrega o .env)
import http from "k6/http";
import { group } from "k6";
import { Rate } from "k6/metrics";
import { buildOptions } from "../lib/options.ts";
import { summaryFor } from "../lib/summary.ts";
import { checkResponse, joinUrl, thinkTime } from "../lib/http.ts";
import { loadJson, pick } from "../lib/data.ts";

const PREFIX = "QUICKPIZZA";

// Numa API real, exija as variáveis obrigatórias: o teste falha logo no início listando o que falta.
// Aqui não há nenhuma, porque o exemplo tem defaults para rodar sem .env.
// env.required(PREFIX, [`${PREFIX}_BASE_URL`, `${PREFIX}_TOKEN`]);

// URL, timeout, SLA e think time no padrão <PREFIX>_*
const cfg = env.apiConfig(PREFIX, {
  baseUrl: "https://quickpizza.grafana.com",
  timeoutMs: 10000,
  slaMs: 1500,
  sleepMin: 1,
  sleepMax: 2,
});
// Token público de demonstração do QuickPizza (qualquer string de 16 caracteres).
const TOKEN = env.str(`${PREFIX}_TOKEN`, "abcdef0123456789");

// Massa de teste: carregada uma vez e compartilhada entre os VUs (veja data/README.md).
type Restricoes = Record<string, unknown>;
const RESTRICOES = loadJson<Restricoes>("quickpizza", env.str(`${PREFIX}_DATA_FILE`, "quickpizza.example.json"));

// Métrica customizada (aparece no relatório e no Grafana).
const pizzasVegetarianas = new Rate("pizzas_vegetarianas");

// Perfil de carga vem de -e PROFILE=...; thresholds daqui sobrescrevem os padrões de src/lib/options.ts.
export const options = buildOptions({
  thresholds: {
    "http_req_duration{op:recomendar_pizza}": ["p(95)<1500"],
  },
});
export const handleSummary = summaryFor("quickpizza");

// Roda uma vez antes da carga. Bom lugar para autenticar e passar o token aos VUs.
export function setup() {
  const res = http.get(joinUrl(cfg.baseUrl, "/api/quotes"), { tags: { op: "setup" } });
  if (res.status !== 200) throw new Error(`API indisponível: ${cfg.baseUrl} (status ${res.status})`);
  console.log(`[quickpizza] ${cfg.baseUrl} | ${RESTRICOES.length} cenários de restrição`);
  return { token: TOKEN };
}

export default function ({ token }: { token: string }) {
  // GET simples, sem autenticação
  group("GET /api/names", () => {
    const res = http.get(joinUrl(cfg.baseUrl, "/api/names"), {
      timeout: `${cfg.timeoutMs}ms`,
      tags: { svc: "quickpizza", op: "listar_nomes" },
    });
    checkResponse(res, cfg.slaMs);
  });

  // POST com JSON, header de autenticação e validação do corpo
  group("POST /api/pizza", () => {
    const restricoes = pick(RESTRICOES);
    const res = http.post(joinUrl(cfg.baseUrl, "/api/pizza"), JSON.stringify(restricoes), {
      headers: { "Content-Type": "application/json", Authorization: `token ${token}` },
      timeout: `${cfg.timeoutMs}ms`,
      tags: { svc: "quickpizza", op: "recomendar_pizza" },
    });

    const ok = checkResponse(res, cfg.slaMs, {
      "retornou uma pizza": (r) => {
        try {
          return !!r.json("pizza.name");
        } catch {
          return false;
        }
      },
    });

    if (ok) {
      const ingredientes = (res.json("pizza.ingredients") as Array<{ vegetarian: boolean }>) ?? [];
      pizzasVegetarianas.add(ingredientes.every((i) => i.vegetarian));
    }
  });

  thinkTime(cfg);
}
