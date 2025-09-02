// garanta que o bootstrap rode e hidrate __ENV antes de tudo
import "./bootstrap.ts";

import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import { config } from "./config.ts";

// groups
import cmde from "./scripts/cmde.ts";
import olinda from "./scripts/olinda.ts";
import open from "./scripts/open-api.ts";
import siscult from "./scripts/siscult.ts";

// =====================================================
// Config e cenários
// =====================================================
const testMode = __ENV.test_mode;
const cenario = config[testMode];
const args = JSON.parse(__ENV.K6_ARGS || "{}");
const selectedGroup = args.group || "";

export let options = {
  scenarios: cenario,
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<2000", "p(99)<3000"],
    http_req_connecting: ["p(95)<500", "p(99)<1000"],
    http_req_tls_handshaking: ["p(95)<800", "p(99)<1500"],
    checks: ["rate>0.95"],
  },
};


export function setup() {
  console.log("Options:", JSON.stringify(options));
  console.log(`test_mode=${testMode} | group=${selectedGroup}`);
}

// =====================================================
// Execução principal
// =====================================================
export default function () {
  switch (selectedGroup) {
    case "olinda":
      olinda();
      break;
    case "cmde":
      cmde();
      break;
    case "open":
      open();
      break;
    case "siscult":
      siscult();
      break;
    default:
      console.log("Por favor, especifique um grupo válido (olinda, cmde, sap, frequencia).");
  }
}



export function handleSummary(data) {
  const durationMs = Number(data?.state?.testRunDurationMs ?? 0);
  const durationSeconds = durationMs > 0 ? durationMs / 1000 : 0;

  const httpReqsCount = Number(data?.metrics?.http_reqs?.values?.count ?? 0);
  const throughput = durationSeconds > 0 ? httpReqsCount / durationSeconds : 0;

  const c = "\x1b[36m";
  const g = "\x1b[32m";
  const r = "\x1b[0m";

  const safePrintMetric = (name) => {
    const metric = data?.metrics?.[name];
    const v = metric?.values;
    if (!v) {
      // Métrica ausente no run atual — apenas informe e siga
      console.log(`${c}${name}:${r} (indisponível)`);
      return;
    }
    const p90 = v["p(90)"];
    const p95 = v["p(95)"];
    const fmt = (x) => (typeof x === "number" ? x.toFixed(2) : "n/a");

    console.log(`${c}${name}:${r}`);
    if (typeof v.avg === "number")   console.log(`  ${g}Média (avg):${r} ${fmt(v.avg)} ms`);
    if (typeof v.med === "number")   console.log(`  ${g}Mediana (med):${r} ${fmt(v.med)} ms`);
    if (typeof v.min === "number")   console.log(`  ${g}Mínimo (min):${r} ${fmt(v.min)} ms`);
    if (typeof v.max === "number")   console.log(`  ${g}Máximo (max):${r} ${fmt(v.max)} ms`);
    if (typeof p90 === "number")     console.log(`  ${g}p(90):${r} ${fmt(p90)} ms`);
    if (typeof p95 === "number")     console.log(`  ${g}p(95):${r} ${fmt(p95)} ms`);
  };

  console.log(`${c}Duração total:${r} ${g}${durationSeconds.toFixed(2)}s${r}`);
  console.log(`${c}Total reqs:${r} ${g}${httpReqsCount}${r}`);
  console.log(`${c}Throughput:${r} ${g}${throughput.toFixed(4)} req/s${r}`);

  // o helper ignora o que não existir aqui
  [
    "http_req_duration",
    "http_req_waiting",
    "http_req_connecting",
    "http_req_tls_handshaking",
    "http_req_sending",
    "http_req_receiving",
    "http_req_blocked",
    "iteration_duration",
    "group_duration",
  ].forEach(safePrintMetric);

  // Geração do HTML protegida; se falhar, ainda retornamos um texto simples
  let files = {};
  try {
    files["summarioTestePerformance.html"] = htmlReport(data);
  } catch (err) {
    console.error("WARN: Falha ao gerar HTML do relatório:", err && err.message ? err.message : err);
    const plain = [
      `Duração: ${durationSeconds.toFixed(2)}s`,
      `Total reqs: ${httpReqsCount}`,
      `Throughput: ${throughput.toFixed(4)} req/s`,
      `Obs: falha ao gerar HTML; veja logs do k6.`,
    ].join("\n");
    files["summarioTestePerformance.txt"] = plain;
  }

  return files;
}

export function teardown() {
  console.log("INFO: Teste de performance concluído.");
}

