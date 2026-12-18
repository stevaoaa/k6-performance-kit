import { check, sleep } from "k6";
import { Rate } from "k6/metrics";
import type { RefinedResponse, ResponseType } from "k6/http";
import type { ApiConfig } from "./env.ts";

// Uma única métrica de erro compartilhada por todos os testes.
// Rate precisa receber 0 (sucesso) e 1 (erro) para a taxa fazer sentido.
export const errorRate = new Rate("errors");

type Res = RefinedResponse<ResponseType | undefined>;

/**
 * Valida status 2xx e tempo de resposta <= slaMs.
 * Registra o resultado em `checks` e em `errors`, e loga violações.
 * Retorna true se a resposta passou.
 */
export function checkResponse(res: Res, slaMs: number, extra: Record<string, (r: Res) => boolean> = {}): boolean {
  const ok = check(res, {
    "status 2xx": (r) => r.status >= 200 && r.status < 300,
    [`duração <= ${slaMs}ms`]: (r) => r.timings.duration <= slaMs,
    ...extra,
  });
  errorRate.add(!ok);
  if (!ok) {
    console.warn(
      `[violação] ${res.request.method} ${res.url} status=${res.status} ` +
        `tempo=${res.timings.duration.toFixed(0)}ms (sla ${slaMs}ms)` +
        (res.error ? ` erro="${res.error}"` : ""),
    );
  }
  return ok;
}

/** Pausa entre iterações (think time), em segundos, aleatória entre min e max. */
export function thinkTime(cfg: Pick<ApiConfig, "sleepMin" | "sleepMax">): void {
  const { sleepMin, sleepMax } = cfg;
  if (sleepMax <= 0) return;
  sleep(sleepMin === sleepMax ? sleepMin : sleepMin + Math.random() * (sleepMax - sleepMin));
}

/** Junta base + path sem duplicar/omitir "/". */
export function joinUrl(base: string, path: string): string {
  return base.replace(/\/+$/, "") + "/" + path.replace(/^\/+/, "");
}

/** Codifica um objeto como application/x-www-form-urlencoded. */
export function formEncode(data: Record<string, string | number>): string {
  return Object.entries(data)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
}
