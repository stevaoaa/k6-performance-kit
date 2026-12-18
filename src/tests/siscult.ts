// Siscult (CultBR) — PUT /login/me com dados de usuários de teste.
// Executar: ./run.sh siscult <perfil>
//
// ATENÇÃO: este teste ALTERA o cadastro dos usuários em data/siscult-users.json.
import * as env from "../lib/env.ts";
import http from "k6/http";
import { group } from "k6";
import { buildOptions } from "../lib/options.ts";
import { summaryFor } from "../lib/summary.ts";
import { checkResponse, joinUrl, thinkTime } from "../lib/http.ts";
import { loadJson, pick } from "../lib/data.ts";

env.required("SISCULT", ["SISCULT_BASE_URL", "SISCULT_TOKEN"]);

const cfg = env.apiConfig("SISCULT", { timeoutMs: 30000, slaMs: 10000, sleepMin: 0.5, sleepMax: 2 });
const TOKEN = env.str("SISCULT_TOKEN");
const USERS = loadJson<Record<string, string>>("siscult-users", env.str("SISCULT_USERS_FILE", "siscult-users.json"));

// Cabeçalhos copiados do navegador (mantidos caso o backend/WAF dependa deles).
const HEADERS = {
  accept: "application/json, text/plain, */*",
  "accept-language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
  authorization: `Bearer ${TOKEN}`,
  "cache-control": "no-cache",
  "content-type": "application/json",
  origin: cfg.baseUrl,
  pragma: "no-cache",
  referer: cfg.baseUrl + "/",
  "user-agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36",
};

export const options = buildOptions();
export const handleSummary = summaryFor("siscult");

export default function () {
  group("SISCULT - PUT /login/me", () => {
    const user = pick(USERS);
    const res = http.put(joinUrl(cfg.baseUrl, "/login/me"), JSON.stringify(user), {
      headers: HEADERS,
      timeout: `${cfg.timeoutMs}ms`,
      tags: { svc: "siscult", op: "login_me" },
    });

    checkResponse(res, cfg.slaMs, {
      "resposta JSON": (r) => String(r.headers["Content-Type"] || "").includes("application/json"),
      "sem erro no corpo": (r) => {
        try {
          const d: any = r.json();
          return !!d && typeof d === "object" && !d.error && !String(d.message ?? "").includes("erro");
        } catch {
          return false;
        }
      },
    });
  });
  thinkTime(cfg);
}
