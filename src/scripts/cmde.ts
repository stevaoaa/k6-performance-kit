import "../bootstrap.ts";
import { sleep, group } from "k6";
import http from "k6/http";
import { Rate } from "k6/metrics";
import { randomIntBetween } from "https://jslib.k6.io/k6-utils/1.4.0/index.js";
import { URL } from "https://jslib.k6.io/url/1.0.0/index.js"; 
import { checkErrors } from "./erros.ts";

export let errorRate = new Rate("errors");

function envStr(key: string, def = ""): string {
  const v = __ENV[key];
  return v !== undefined && v !== "" ? v : def;
}
function envInt(key: string, def: number): number {
  const v = __ENV[key];
  const n = v !== undefined ? Number(v) : def;
  return Number.isFinite(n) ? n : def;
}

const CMDE_BASE_URL   = envStr("CMDE_BASE_URL");
const CMDE_PATH       = envStr("CMDE_PATH");
const CMDE_PAGE       = envInt("CMDE_PAGE", 1);
const CMDE_PER_PAGE   = envInt("CMDE_PER_PAGE", 100);
const CMDE_API_KEY    = envStr("CMDE_API_KEY");
const CMDE_TIMEOUT_MS = envInt("CMDE_TIMEOUT_MS", 20000);
let   CMDE_SLEEP_MIN  = envInt("CMDE_SLEEP_MIN", 1);
let   CMDE_SLEEP_MAX  = envInt("CMDE_SLEEP_MAX", 1);

const missing: string[] = [];
if (!CMDE_BASE_URL) missing.push("CMDE_BASE_URL");
if (!CMDE_PATH)     missing.push("CMDE_PATH");
if (!CMDE_API_KEY)  missing.push("CMDE_API_KEY");
if (missing.length) {
  throw new Error(`Variáveis obrigatórias ausentes: ${missing.join(", ")}. Configure no .env ou passe via -e KEY=VAL.`);
}

if (CMDE_SLEEP_MAX < CMDE_SLEEP_MIN) {
  const t = CMDE_SLEEP_MIN; CMDE_SLEEP_MIN = CMDE_SLEEP_MAX; CMDE_SLEEP_MAX = t;
}

function buildUrl(): string {
  // URL polyfill do jslib
  const url = new URL(CMDE_PATH, CMDE_BASE_URL.endsWith("/") ? CMDE_BASE_URL : CMDE_BASE_URL + "/");
  url.searchParams.set("page", String(CMDE_PAGE));
  url.searchParams.set("per_page", String(CMDE_PER_PAGE));
  return url.toString();
}

export default function () {
  group("CMDE - GET estudantes", function () {
    const endpoint = buildUrl();

    const params = {
      headers: { "X-API-KEY": CMDE_API_KEY },
      timeout: `${CMDE_TIMEOUT_MS}ms`,
      tags: { svc: "cmde", op: "list_estudantes", page: String(CMDE_PAGE), per_page: String(CMDE_PER_PAGE) },
    };

    const res = http.get(endpoint, params);
    checkErrors(res, errorRate, CMDE_TIMEOUT_MS);

    const wait = (CMDE_SLEEP_MIN === CMDE_SLEEP_MAX)
      ? CMDE_SLEEP_MIN
      : randomIntBetween(CMDE_SLEEP_MIN, CMDE_SLEEP_MAX);
    sleep(wait);
  });
}
