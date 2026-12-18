// CMDE — GET paginado de estudantes.
// Executar: ./run.sh cmde <perfil>   |   k6 run -e PROFILE=smoke src/tests/cmde.ts
import * as env from "../lib/env.ts";
import http from "k6/http";
import { group } from "k6";
import { buildOptions } from "../lib/options.ts";
import { summaryFor } from "../lib/summary.ts";
import { checkResponse, joinUrl, thinkTime } from "../lib/http.ts";

env.required("CMDE", ["CMDE_BASE_URL", "CMDE_API_KEY"]);

const cfg = env.apiConfig("CMDE", { timeoutMs: 20000, sleepMin: 1 });
const PATH = env.str("CMDE_PATH", "/v1/estudantes");
const PAGE = env.num("CMDE_PAGE", 1);
const PER_PAGE = env.num("CMDE_PER_PAGE", 100);
const API_KEY = env.str("CMDE_API_KEY");

export const options = buildOptions();
export const handleSummary = summaryFor("cmde");

export default function () {
  group("CMDE - GET estudantes", () => {
    const url = `${joinUrl(cfg.baseUrl, PATH)}?page=${PAGE}&per_page=${PER_PAGE}`;
    const res = http.get(url, {
      headers: { "X-API-KEY": API_KEY },
      timeout: `${cfg.timeoutMs}ms`,
      tags: { svc: "cmde", op: "list_estudantes", name: "GET /estudantes" },
    });
    checkResponse(res, cfg.slaMs);
  });
  thinkTime(cfg);
}
