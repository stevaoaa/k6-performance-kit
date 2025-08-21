// garanta que o bootstrap rode e hidrate __ENV antes de tudo
import "./bootstrap.ts";

import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import { config } from "./config.ts";

// groups
import cmde from "./scripts/cmde.ts";
import olinda from "./scripts/olinda.ts";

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
    default:
      console.log("Por favor, especifique um grupo válido (olinda, cmde, sap, frequencia).");
  }
}

// =====================================================
// Relatório final
// =====================================================
export function handleSummary(data) {
  const duration = data.state.testRunDurationMs;
  const durationSeconds = duration / 1000;
  const httpRequests = data.metrics.http_reqs.values.count;
  const throughput = httpRequests / durationSeconds;

  const c = "\x1b[36m";
  const g = "\x1b[32m";
  const r = "\x1b[0m";

  const printMetric = (name, metric) => {
    console.log(`${c}${name}:${r}`);
    console.log(`  ${g}Média (avg):${r} ${metric.values.avg.toFixed(2)} ms`);
    console.log(`  ${g}Mediana (med):${r} ${metric.values.med.toFixed(2)} ms`);
    console.log(`  ${g}Mínimo (min):${r} ${metric.values.min.toFixed(2)} ms`);
    console.log(`  ${g}Máximo (max):${r} ${metric.values.max.toFixed(2)} ms`);
    console.log(`  ${g}p(90):${r} ${metric.values["p(90)"].toFixed(2)} ms`);
    console.log(`  ${g}p(95):${r} ${metric.values["p(95)"].toFixed(2)} ms`);
  };

  console.log(`${c}Duração total:${r} ${g}${durationSeconds.toFixed(2)}s${r}`);
  console.log(`${c}Total reqs:${r} ${g}${httpRequests}${r}`);
  console.log(`${c}Throughput:${r} ${g}${throughput.toFixed(4)} req/s${r}`);

  printMetric("http_req_duration", data.metrics.http_req_duration);
  printMetric("http_req_waiting", data.metrics.http_req_waiting);
  printMetric("http_req_connecting", data.metrics.http_req_connecting);
  printMetric("http_req_tls_handshaking", data.metrics.http_req_tls_handshaking);
  printMetric("http_req_sending", data.metrics.http_req_sending);
  printMetric("http_req_receiving", data.metrics.http_req_receiving);
  printMetric("http_req_blocked", data.metrics.http_req_blocked);
  printMetric("iteration_duration", data.metrics.iteration_duration);
  printMetric("group_duration", data.metrics.group_duration);

  return { "summarioTestePerformance.html": htmlReport(data) };
}

export function teardown() {
  console.log("INFO: Teste de performance concluído.");
}
