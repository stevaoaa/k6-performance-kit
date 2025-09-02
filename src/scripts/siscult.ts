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
const API_BASE_URL        = envStr("API_BASE_URL", "https://back.hmg-cultbr.cultura.gov.br");
const BEARER_TOKEN        = envStr("BEARER_TOKEN");
const REQUEST_TIMEOUT     = envStr("REQUEST_TIMEOUT", "30s");

let   MIN_SLEEP_SECONDS = envFloat("MIN_SLEEP_SECONDS", 0.5);
let   MAX_SLEEP_SECONDS = envFloat("MAX_SLEEP_SECONDS", 2.0);

// normaliza sleep
if (MAX_SLEEP_SECONDS < MIN_SLEEP_SECONDS) { 
  const t = MIN_SLEEP_SECONDS; 
  MIN_SLEEP_SECONDS = MAX_SLEEP_SECONDS; 
  MAX_SLEEP_SECONDS = t; 
}

// valida obrigatórias
const requiredMissing = [
  ["BEARER_TOKEN", BEARER_TOKEN],
].filter(([,v]) => !v || String(v).length===0).map(([k]) => k as string);

if (requiredMissing.length) {
  throw new Error("Variáveis obrigatórias ausentes para LOGIN/ME: " + requiredMissing.join(", ") + ". Configure no .env ou -e.");
}

// ----------------- Dados de teste -----------------
const TEST_USERS = [
  {
    email: "usuario1@example.com",
    celular: "00000000000",
    cep: "00000000",
    logradouro: "Rua das Flores",
    numero: "123",
    complemento: "apto 1",
    bairro: "Lagoa Seca",
    municipio: "Maceió",
    uf: "AL"
  },
  {
    email: "usuario2@example.com",
    celular: "00000000000",
    cep: "00000000",
    logradouro: "Rua de teste",
    numero: "727",
    complemento: "31",
    bairro: "Jardim Cidade",
    municipio: "São Carlos",
    uf: "SP"
  }
];

function getRandomUser() { 
  return randomItem(TEST_USERS); 
}

function maskEmail(email: string) {
  const [user, domain] = email.split('@');
  if (!user || !domain) return email;
  const maskedUser = user.length > 2 ? user[0] + '*'.repeat(user.length - 2) + user[user.length - 1] : user;
  return `${maskedUser}@${domain}`;
}


// ----------------- Métricas -----------------
export let errorRate             = new Rate("errors");
export let successRate           = new Rate("success");
export let responseTimeApi       = new Trend("api_response_time");
export let requestsPerUser       = new Counter("requests_per_user");
export let httpStatusDistribution = new Counter("http_status");
export let userDistribution      = new Counter("user_usage");


// ----------------- Execução -----------------
export default function () {
  // logs "uma vez só" (VU1, primeira iteração)
  if (__VU === 1 && __ITER === 0) {
    const sampleEmails = TEST_USERS.slice(0, 3).map(u => maskEmail(u.email)).join(", ");
    console.log("LOGIN/ME API Config:");
    console.log(`- API Base URL        : ${API_BASE_URL}`);
    console.log(`- Request Timeout     : ${REQUEST_TIMEOUT}`);
    console.log(`- Sleep (s)           : ${MIN_SLEEP_SECONDS}..${MAX_SLEEP_SECONDS}`);
    console.log(`- Test Users          : ${TEST_USERS.length}`);
    console.log(`- Sample Users        : ${sampleEmails || "(vazio)"}`);
  }

  const selectedUser = getRandomUser();
  userDistribution.add(1, { email: selectedUser.email });
  requestsPerUser.add(1);

  const loginMeUrl = `${API_BASE_URL}/login/me`;
  
  const headers = {
    "accept": "application/json, text/plain, */*",
    "accept-language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
    "authorization": `Bearer ${BEARER_TOKEN}`,
    "cache-control": "no-cache",
    "content-type": "application/json",
    "origin": `${API_BASE_URL}`,
    "pragma": "no-cache",
    "priority": "u=1, i",
    "referer": `${API_BASE_URL}` + "/",
    "sec-ch-ua": '"Not;A=Brand";v="99", "Google Chrome";v="139", "Chromium";v="139"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"macOS"',
    "sec-fetch-dest": "empty",
    "sec-fetch-mode": "cors",
    "sec-fetch-site": "same-site",
    "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36"
  };

  const payload = JSON.stringify(selectedUser);

  const params = { 
    headers, 
    timeout: REQUEST_TIMEOUT, 
    tags: { 
      svc: "cultbr", 
      op: "login_me", 
      user: maskEmail(selectedUser.email),
      uf: selectedUser.uf 
    } 
  };

  const start = Date.now();
  const res = http.put(loginMeUrl, payload, params);
  const elapsed = Date.now() - start;
  responseTimeApi.add(elapsed);

  // Registra status HTTP
  httpStatusDistribution.add(1, { status: res.status.toString() });

  const okHttp = check(res, {
    "HTTP 200-299": (r) => r.status >= 200 && r.status < 300,
    "Tem body": (r) => !!r.body && r.body.length > 0,
    "RT < 10s": (r) => r.timings.duration < 10000,
    "Content-Type JSON": (r) => {
      const ct = r.headers["Content-Type"] || r.headers["content-type"] || "";
      return ct.includes("application/json");
    }
  });

  if (!okHttp) { 
    errorRate.add(1); 
    console.error(`Erro HTTP (User ${maskEmail(selectedUser.email)}): ${res.status} - ${res.body}`); 
    return; 
  }

  let data: any;
  try { 
    data = JSON.parse(res.body); 
  }
  catch (e: any) { 
    errorRate.add(1); 
    console.error(`JSON inválido (User ${maskEmail(selectedUser.email)}): ${e.message}`); 
    return; 
  }

  const okResponse = check(data, {
    "Resposta válida": (d) => typeof d === 'object' && d !== null,
    "Sem erro interno": (d) => !d.error && !d.message?.includes("erro"),
  });

  if (okResponse) {
    successRate.add(1);
  } else {
    errorRate.add(1);
    if (data?.error || data?.message) {
      console.error(`Erro na resposta: ${JSON.stringify(data)}`);
    }
  }

  // sleep
  const sleepTime = (MIN_SLEEP_SECONDS === MAX_SLEEP_SECONDS)
    ? MIN_SLEEP_SECONDS
    : Math.random() * (MAX_SLEEP_SECONDS - MIN_SLEEP_SECONDS) + MIN_SLEEP_SECONDS;
  sleep(sleepTime);
}