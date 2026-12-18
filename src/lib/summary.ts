import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/3.0.4/dist/bundle.js";
import { activeProfile } from "./profiles.ts";

const METRICS = [
  "http_req_duration",
  "http_req_waiting",
  "http_req_connecting",
  "http_req_tls_handshaking",
  "http_req_sending",
  "http_req_receiving",
  "http_req_blocked",
  "iteration_duration",
  "group_duration",
];

const C = "\x1b[36m";
const G = "\x1b[32m";
const R = "\x1b[0m";
const fmt = (x: unknown) => (typeof x === "number" ? x.toFixed(2) : "n/a");

function timestamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function consoleSummary(data: any): string {
  const durationS = Number(data?.state?.testRunDurationMs ?? 0) / 1000;
  const reqs = Number(data?.metrics?.http_reqs?.values?.count ?? 0);
  const lines = [
    `${C}Duração total:${R} ${G}${durationS.toFixed(2)}s${R}`,
    `${C}Total reqs:${R} ${G}${reqs}${R}`,
    `${C}Throughput:${R} ${G}${(durationS > 0 ? reqs / durationS : 0).toFixed(4)} req/s${R}`,
  ];
  for (const name of METRICS) {
    const v = data?.metrics?.[name]?.values;
    if (!v) continue;
    lines.push(`${C}${name}:${R}`);
    for (const [label, key] of [["avg", "avg"], ["med", "med"], ["min", "min"], ["max", "max"], ["p(90)", "p(90)"], ["p(95)", "p(95)"]]) {
      if (typeof v[key] === "number") lines.push(`  ${G}${label}:${R} ${fmt(v[key])} ms`);
    }
  }
  return lines.join("\n") + "\n";
}

/**
 * Gera o handleSummary de um teste: resumo no terminal + relatório HTML em
 * results/<teste>-<perfil>-<timestamp>.html (diretório configurável com -e RESULTS_DIR=...).
 */
export function summaryFor(testName: string) {
  return function handleSummary(data: any) {
    const dir = (__ENV.RESULTS_DIR || "results").replace(/\/+$/, "");
    const base = `${dir}/${testName}-${activeProfile()}-${timestamp()}`;
    const files: Record<string, string> = { stdout: consoleSummary(data) };
    try {
      files[`${base}.html`] = htmlReport(data, { title: `${testName} (${activeProfile()})` });
    } catch (err: any) {
      console.error(`Falha ao gerar HTML do relatório: ${err?.message ?? err}`);
    }
    files[`${base}.json`] = JSON.stringify(data, null, 2);
    return files;
  };
}
