import http from "k6/http";
import { check, fail } from "k6";
import { formEncode } from "../http.ts";

export interface KeycloakClient {
  serverUrl: string;
  realm: string;
  clientId: string;
  clientSecret: string;
}

/**
 * Obtém um access_token via client_credentials.
 * Chame em setup() para gerar um único token para o teste inteiro
 * (atenção à expiração do token em testes longos).
 */
export function clientCredentialsToken(kc: KeycloakClient): string {
  const url = `${kc.serverUrl.replace(/\/+$/, "")}/realms/${kc.realm}/protocol/openid-connect/token`;
  const res = http.post(
    url,
    formEncode({ grant_type: "client_credentials", client_id: kc.clientId, client_secret: kc.clientSecret }),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      timeout: "10s",
      tags: { svc: "keycloak", op: "client_credentials" },
    },
  );

  let token = "";
  try {
    token = (res.json("access_token") as string) || "";
  } catch {
    /* corpo não é JSON */
  }

  const ok = check(res, {
    "keycloak 200": (r) => r.status === 200,
    "keycloak retornou access_token": () => !!token,
  });
  if (!ok) fail(`Falha na autenticação Keycloak: status=${res.status} body=${String(res.body).slice(0, 300)}`);
  return token;
}
