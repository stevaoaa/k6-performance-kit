// Open API (GraphQL) — getFrequencias por CPF aleatório.
// Executar: ./run.sh open-api <perfil>
//
// Autenticação: se OPEN_ACCESS_TOKEN estiver definido, ele é usado direto.
// Caso contrário, um token é obtido no setup() via Keycloak (client_credentials).
import * as env from "../lib/env.ts";
import http from "k6/http";
import { group } from "k6";
import { Rate, Trend } from "k6/metrics";
import { buildOptions } from "../lib/options.ts";
import { summaryFor } from "../lib/summary.ts";
import { checkResponse, thinkTime } from "../lib/http.ts";
import { loadColumn, onlyCpf, pick } from "../lib/data.ts";
import { clientCredentialsToken } from "../lib/auth/keycloak.ts";

const STATIC_TOKEN = env.str("OPEN_ACCESS_TOKEN");
env.required("OPEN", STATIC_TOKEN
  ? ["OPEN_BASE_URL"]
  : ["OPEN_BASE_URL", "KEYCLOAK_SERVER_URL", "KEYCLOAK_REALM", "KEYCLOAK_CLIENT_ID", "KEYCLOAK_CLIENT_SECRET"]);

const cfg = env.apiConfig("OPEN", { timeoutMs: 30000, slaMs: 10000, sleepMin: 0.5, sleepMax: 2 });
const PAGE = env.num("OPEN_PAGE", 1);
const PER_PAGE = env.num("OPEN_PER_PAGE", 10);
const CPFS = loadColumn("cpfs", env.str("OPEN_CPF_FILE", "cpfs.csv"), onlyCpf);

const graphqlErrors = new Rate("graphql_errors");
const recordsReturned = new Trend("records_returned");
const requestsWithData = new Rate("requests_with_data");

export const options = buildOptions();
export const handleSummary = summaryFor("open-api");

const query = (cpf: string) => `
  query {
    getFrequencias(filters: { cpf: ["${cpf}"] }, pagination: { page: ${PAGE}, perPage: ${PER_PAGE} }) {
      data { matricula { idSgpMatricula estudanteNome estudanteNuCpf } }
    }
  }
`;

export function setup() {
  console.log(`[open-api] ${cfg.baseUrl} | ${CPFS.length} CPFs carregados`);
  const token = STATIC_TOKEN || clientCredentialsToken({
    serverUrl: env.str("KEYCLOAK_SERVER_URL"),
    realm: env.str("KEYCLOAK_REALM"),
    clientId: env.str("KEYCLOAK_CLIENT_ID"),
    clientSecret: env.str("KEYCLOAK_CLIENT_SECRET"),
  });
  return { token };
}

export default function ({ token }: { token: string }) {
  group("OPEN - getFrequencias", () => {
    const res = http.post(
      cfg.baseUrl,
      JSON.stringify({ query: query(pick(CPFS)), variables: {} }),
      {
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        timeout: `${cfg.timeoutMs}ms`,
        tags: { svc: "open", op: "getFrequencias" },
      },
    );

    let body: any = null;
    try {
      body = res.json();
    } catch {
      /* tratado no check abaixo */
    }
    const gqlOk = !!body && !body.errors?.length && body.data?.getFrequencias !== undefined;

    const ok = checkResponse(res, cfg.slaMs, { "graphql sem errors": () => gqlOk });
    graphqlErrors.add(!gqlOk);
    if (!gqlOk && body?.errors) console.error(`Erros GraphQL: ${JSON.stringify(body.errors).slice(0, 500)}`);

    if (ok) {
      const list = body.data.getFrequencias?.data ?? [];
      recordsReturned.add(list.length);
      requestsWithData.add(list.length > 0);
    }
  });
  thinkTime(cfg);
}
