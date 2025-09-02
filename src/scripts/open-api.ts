import "../bootstrap.ts";

import http from "k6/http";
import { check, sleep, group, fail } from "k6";
import { Rate, Trend, Counter } from "k6/metrics";
import { randomItem } from "https://jslib.k6.io/k6-utils/1.4.0/index.js";

// ----------------- helpers ENV -----------------
function envStr(key: string, def = ""): string {
  const v = __ENV[key];
  return v !== undefined && v !== "" ? String(v) : def;
}
function envInt(key: string, def: number): number {
  const v = __ENV[key];
  const n = v !== undefined ? Number(v) : def;
  return Number.isFinite(n) ? n : def;
}
function envFloat(key: string, def: number): number {
  const v = __ENV[key];
  const n = v !== undefined ? parseFloat(String(v)) : def;
  return Number.isFinite(n) ? n : def;
}

// ----------------- ENVs (com defaults onde faz sentido) -----------------
const KEYCLOAK_URL    = envStr("KEYCLOAK_SERVER_URL");
const KEYCLOAK_REALM  = envStr("KEYCLOAK_REALM");
const GRAPHQL_URL     = envStr("GRAPHQL_URL");
const CLIENT_ID       = envStr("KEYCLOAK_CLIENT_ID");
const CLIENT_SECRET   = envStr("KEYCLOAK_CLIENT_SECRET");

const DEFAULT_PAGE     = envInt("OPEN_DEFAULT_PAGE", 1);
const DEFAULT_PER_PAGE = envInt("OPEN_DEFAULT_PER_PAGE", 10);
let   MIN_SLEEP_SECONDS = envFloat("OPEN_MIN_SLEEP_SECONDS", 0.5);
let   MAX_SLEEP_SECONDS = envFloat("OPEN_MAX_SLEEP_SECONDS", 2.0);
const REQUEST_TIMEOUT   = envStr("OPEN_REQUEST_TIMEOUT", "30s");
const KEYCLOAK_ENV   = envStr("KEYCLOAK_ENV", "");

// normaliza sleep
if (MAX_SLEEP_SECONDS < MIN_SLEEP_SECONDS) { const t = MIN_SLEEP_SECONDS; MIN_SLEEP_SECONDS = MAX_SLEEP_SECONDS; MAX_SLEEP_SECONDS = t; }

// valida obrigatórias
const requiredMissing = [
  ["KEYCLOAK_SERVER_URL", KEYCLOAK_URL],
  ["KEYCLOAK_REALM",      KEYCLOAK_REALM],
  ["GRAPHQL_URL",         GRAPHQL_URL],
  ["KEYCLOAK_CLIENT_ID",  CLIENT_ID],
  ["KEYCLOAK_CLIENT_SECRET", CLIENT_SECRET],
].filter(([,v]) => !v || String(v).length===0).map(([k]) => k as string);
if (requiredMissing.length) {
  throw new Error("Variáveis obrigatórias ausentes para OPEN: " + requiredMissing.join(", ") + ". Configure no .env ou -e.");
}

// ----------------- CPFs via CSV (com fallback) -----------------
const CPF_FILE_CANDIDATES = ["../cpfs.csv"];

function loadCpfs(): { list: string[]; source: string } {
  for (const p of CPF_FILE_CANDIDATES) {
    try {
      const raw = open(p);
      const seen = new Set<string>(); const out: string[] = [];
      raw.split(/\r?\n/).forEach(line => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) return;
        const first = trimmed.split(",")[0]?.trim() ?? "";
        const digits = first.replace(/\D+/g, "");
        if (digits.length === 11 && !seen.has(digits)) { seen.add(digits); out.push(digits); }
      });
      if (out.length) return { list: out, source: p };
    } catch { /* tenta próximo */ }
  }
  return {
    list: [
"00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000","00000000000"
    ],
    source: "fallback:built-in",
  };
}
const { list: TEST_CPFS, source: CPF_SOURCE } = loadCpfs();
function getRandomCpf() { return randomItem(TEST_CPFS); }
function maskCpf(cpf: string) { return cpf.replace(/^(\d{3})\d{5}(\d{3})$/, "$1*****$2"); }

// ----------------- Métricas -----------------
export let errorRate            = new Rate("errors");
export let authErrorRate        = new Rate("auth_errors");
export let graphqlErrorRate     = new Rate("graphql_errors");
export let responseTimeGraphQL  = new Trend("graphql_response_time");
export let recordsReturned      = new Trend("records_returned");
export let requestsWithData     = new Rate("requests_with_data");
export let cpfDistribution      = new Counter("cpf_usage");


// ----------------- Token singleton (pega uma vez e cacheia) -----------------
let ACCESS_TOKEN: string | null = null;

function getAccessToken(): string {

  // comentar para pegar token a cada request
  if (ACCESS_TOKEN) return ACCESS_TOKEN; 

  const tokenUrl = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`;
  const params = {
    headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "K6-Performance-Test/1.0" },
    timeout: "10s",
    tags: { svc: "keycloak", op: "client_credentials" },
  };
  const payload = [
    "grant_type=client_credentials",
    `client_id=${encodeURIComponent(CLIENT_ID)}`,
    `client_secret=${encodeURIComponent(CLIENT_SECRET)}`,
  ].join("&");

  const res = http.post(tokenUrl, payload, params);

  const ok = check(res, {
    "Keycloak 200": (r) => r.status === 200,
    "Body com token": (r) => {
      try { const b = JSON.parse(r.body); return !!b.access_token; } catch { return false; }
    },
  });
  if (!ok) {
    console.error("Erro na autenticação Keycloak");
    console.error(`Status: ${res.status}`);
    console.error(`Body  : ${res.body}`);
    fail("Falha na autenticação com Keycloak");
  }

  const body = JSON.parse(res.body);
  ACCESS_TOKEN = body.access_token;

  return ACCESS_TOKEN!;
}

// ----------------- Execução -----------------
export default function () {
  // logs “uma vez só” (VU1, primeira iteração)
  if (__VU === 1 && __ITER === 0) {
    const sample = TEST_CPFS.slice(0, 3).map(maskCpf).join(", ");
    console.log("OPEN-API Config:");
    console.log(`- GraphQL URL         : ${GRAPHQL_URL}`);
    console.log(`- Keycloak URL        : ${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}`);
    console.log(`- Timeout requisição  : ${REQUEST_TIMEOUT}`);
    console.log(`- Sleep (s)           : ${MIN_SLEEP_SECONDS}..${MAX_SLEEP_SECONDS}`);
    console.log(`- CPFs carregados     : ${TEST_CPFS.length} (source: ${CPF_SOURCE})`);
    console.log(`- Amostra CPFs        : ${sample || "(vazio)"}`);
  }

  //const token = getAccessToken();
  const token = KEYCLOAK_ENV; 

  const headers = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`,
    "User-Agent": "K6-Performance-Test/1.0",
  };

  const selectedCpf = getRandomCpf();
  cpfDistribution.add(1, { cpf: selectedCpf });

  const query = `
    query {
      getFrequencias(
        filters: { cpf: ["${selectedCpf}"] }
        pagination: { page: ${DEFAULT_PAGE}, perPage: ${DEFAULT_PER_PAGE} }
      ) {
        data { matricula { idSgpMatricula estudanteNome estudanteNuCpf } }
      }
    }
  `;
  const payload = JSON.stringify({ query, variables: {} });

  const params = { headers, timeout: REQUEST_TIMEOUT, tags: { svc: "open", op: "getFrequencias", cpf: selectedCpf } };

  const start = Date.now();
  const res = http.post(GRAPHQL_URL, payload, params);
  const elapsed = Date.now() - start;
  responseTimeGraphQL.add(elapsed);

  const okHttp = check(res, {
    "HTTP 200": (r) => r.status === 200,
    "Tem body": (r) => !!r.body && r.body.length > 0,
    "RT < 10s": (r) => r.timings.duration < 10000,
  });
  if (!okHttp) { errorRate.add(1); console.error(`Erro HTTP (CPF ${selectedCpf}): ${res.status}`); return; }

  let data: any;
  try { data = JSON.parse(res.body); }
  catch (e: any) { errorRate.add(1); graphqlErrorRate.add(1); console.error(`JSON inválido (CPF ${selectedCpf}): ${e.message}`); return; }

  const okGql = check(data, {
    "GraphQL sem errors": (d) => !d.errors || d.errors.length === 0,
    "Tem data": (d) => d.data !== undefined,
    "Tem getFrequencias": (d) => d.data && d.data.getFrequencias !== undefined,
  });
  if (!okGql) { errorRate.add(1); graphqlErrorRate.add(1); if (data?.errors) console.error(`Erros GraphQL: ${JSON.stringify(data.errors)}`); return; }

  const list = data.data.getFrequencias?.data || [];
  const hasData = Array.isArray(list) && list.length > 0;
  recordsReturned.add(list.length);
  requestsWithData.add(hasData ? 1 : 0);

  // sleep
  const sleepTime = (MIN_SLEEP_SECONDS === MAX_SLEEP_SECONDS)
    ? MIN_SLEEP_SECONDS
    : Math.random() * (MAX_SLEEP_SECONDS - MIN_SLEEP_SECONDS) + MIN_SLEEP_SECONDS;
  sleep(sleepTime);
}
