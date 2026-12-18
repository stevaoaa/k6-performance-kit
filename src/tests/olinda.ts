// Olinda — consulta de CPF (POST form-urlencoded).
// Executar: ./run.sh olinda <perfil>
import * as env from "../lib/env.ts";
import http from "k6/http";
import { group } from "k6";
import { buildOptions } from "../lib/options.ts";
import { summaryFor } from "../lib/summary.ts";
import { checkResponse, formEncode, thinkTime } from "../lib/http.ts";

env.required("OLINDA", [
  "OLINDA_BASE_URL",
  "OLINDA_TOKEN",
  "OLINDA_SERVICO",
  "OLINDA_NOME",
  "OLINDA_CPF",
  "OLINDA_NOME_MAE",
  "OLINDA_DT_NASC",
]);

const cfg = env.apiConfig("OLINDA", { timeoutMs: 3000, sleepMin: 1, sleepMax: 2 });
const COOKIE = env.str("OLINDA_COOKIE");

const body = formEncode({
  token_acesso: env.str("OLINDA_TOKEN"),
  servico: env.str("OLINDA_SERVICO"),
  "filtro[@Nome]": env.str("OLINDA_NOME"),
  "filtro[@CPF]": env.str("OLINDA_CPF"),
  "filtro[@Nome_Mae]": env.str("OLINDA_NOME_MAE"),
  "filtro[@Data_Nascimento]": env.str("OLINDA_DT_NASC"),
});

export const options = buildOptions();
export const handleSummary = summaryFor("olinda");

export default function () {
  group("OLINDA - consulta CPF", () => {
    const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded" };
    if (COOKIE) headers["Cookie"] = COOKIE;

    const res = http.post(cfg.baseUrl, body, {
      headers,
      timeout: `${cfg.timeoutMs}ms`,
      tags: { svc: "olinda", op: "consultar_olinda" },
    });
    checkResponse(res, cfg.slaMs);
  });
  thinkTime(cfg);
}
