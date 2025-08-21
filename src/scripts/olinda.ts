import "../bootstrap.ts";

import http from "k6/http";
import { Rate } from "k6/metrics";
import { sleep, group } from "k6";
import { randomIntBetween } from "https://jslib.k6.io/k6-utils/1.4.0/index.js";
import { checkErrors } from "./erros.ts";

export let errorRate = new Rate("errors");

// ---- helpers de env ------------------
function envStr(key: string, def = ""): string {
  const v = __ENV[key];
  return v !== undefined && v !== "" ? v : def;
}
function envInt(key: string, def: number): number {
  const v = __ENV[key];
  const n = v !== undefined ? Number(v) : def;
  return Number.isFinite(n) ? n : def;
}

// ---- variáveis controladas por env ------------------
const OLINDA_URL       = envStr("OLINDA_URL", "https://apigatewayolinda.mec.gov.br/api/olinda/consultar-olinda");

const OLINDA_TOKEN     = envStr("OLINDA_TOKEN");
const OLINDA_SERVICO   = envStr("OLINDA_SERVICO");
const OLINDA_COOKIE    = envStr("OLINDA_COOKIE");
const OLINDA_NOME      = envStr("OLINDA_NOME");
const OLINDA_CPF       = envStr("OLINDA_CPF");
const OLINDA_NOME_MAE  = envStr("OLINDA_NOME_MAE");
const OLINDA_DT_NASC   = envStr("OLINDA_DT_NASC");

const OLINDA_TIMEOUT_MS = envInt("OLINDA_TIMEOUT_MS", 3000);
let   OLINDA_SLEEP_MIN  = envInt("OLINDA_SLEEP_MIN", 1);
let   OLINDA_SLEEP_MAX  = envInt("OLINDA_SLEEP_MAX", 1);

// ---- validações mínimas ------------------
const required = [
  "OLINDA_TOKEN",
  "OLINDA_SERVICO",
  "OLINDA_COOKIE",
  "OLINDA_NOME",
  "OLINDA_CPF",
  "OLINDA_NOME_MAE",
  "OLINDA_DT_NASC",
];
const missing = required.filter((k) => !__ENV[k] || String(__ENV[k]).length === 0);
if (missing.length > 0) {
  throw new Error("Faltam variáveis obrigatórias para Olinda: " + missing.join(", "));
}

// normaliza sleep caso venham invertidos
if (OLINDA_SLEEP_MAX < OLINDA_SLEEP_MIN) {
  const t = OLINDA_SLEEP_MIN; OLINDA_SLEEP_MIN = OLINDA_SLEEP_MAX; OLINDA_SLEEP_MAX = t;
}

// ---- script principal ------------------
export default function () {
  group("OLINDA - consulta CPF", function () {
    // headers e params
    const params = {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Cookie": OLINDA_COOKIE,
      },
      timeout: `${OLINDA_TIMEOUT_MS}ms`,
      tags: { svc: "olinda", op: "consultar_olinda" },
    };

    // form body (url-encoded)
    const formData: Record<string, string> = {
      "token_acesso": OLINDA_TOKEN,
      "servico": OLINDA_SERVICO,
      "filtro[@Nome]": OLINDA_NOME,
      "filtro[@CPF]": OLINDA_CPF,
      "filtro[@Nome_Mae]": OLINDA_NOME_MAE,
      "filtro[@Data_Nascimento]": OLINDA_DT_NASC,
    };
    const payload = Object.entries(formData)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join("&");

    const res = http.post(OLINDA_URL, payload, params);

    // SLA / erros
    checkErrors(res, errorRate, OLINDA_TIMEOUT_MS);

    // espera entre requests
    const wait = (OLINDA_SLEEP_MIN === OLINDA_SLEEP_MAX)
      ? OLINDA_SLEEP_MIN
      : randomIntBetween(OLINDA_SLEEP_MIN, OLINDA_SLEEP_MAX);
    sleep(wait);
  });
}
