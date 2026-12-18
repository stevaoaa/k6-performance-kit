// Carrega o .env da raiz do projeto para dentro de __ENV e expõe helpers de leitura.
//
// Precedência: variáveis passadas via `-e KEY=VAL` (ou ambiente do container)
// vencem o que está no .env.
//
// Caminho: relativo a este arquivo (src/lib/) via import.meta.resolve.
// Pode ser sobrescrito com -e ENV_FILE=/caminho/absoluto/.env

function parseDotEnv(content: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const raw of content.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = line.match(/^([^=]+)=(.*)$/);
    if (!m) continue;
    let val = m[2].trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    env[m[1].trim()] = val;
  }
  return env;
}

(function hydrateEnv() {
  const path = __ENV.ENV_FILE || "../../.env";
  let dotenv: Record<string, string> = {};
  try {
    dotenv = parseDotEnv(open(import.meta.resolve(path)));
  } catch {
    console.log(`[env] ${path} não encontrado; usando apenas variáveis passadas via -e`);
  }
  for (const k in dotenv) {
    if (__ENV[k] === undefined || __ENV[k] === "") {
      // @ts-ignore: __ENV é gravável em runtime
      __ENV[k] = dotenv[k];
    }
  }
})();

export function str(key: string, def = ""): string {
  const v = __ENV[key];
  return v !== undefined && v !== "" ? String(v) : def;
}

export function num(key: string, def: number): number {
  const v = __ENV[key];
  if (v === undefined || v === "") return def;
  const n = parseFloat(String(v));
  return Number.isFinite(n) ? n : def;
}

/** Falha cedo (no init) listando todas as variáveis obrigatórias que faltam. */
export function required(prefix: string, keys: string[]): void {
  const missing = keys.filter((k) => !str(k));
  if (missing.length) {
    throw new Error(
      `[${prefix}] variáveis obrigatórias ausentes: ${missing.join(", ")}. ` +
        `Configure no .env ou passe via -e KEY=VAL.`,
    );
  }
}

export interface ApiConfig {
  baseUrl: string;
  timeoutMs: number; // timeout da requisição
  slaMs: number; // tempo máximo aceitável (conta como erro se ultrapassar)
  sleepMin: number; // think time em segundos (aceita decimais)
  sleepMax: number;
}

/**
 * Lê a configuração padrão de uma API a partir de variáveis com prefixo:
 *   <PREFIX>_BASE_URL, <PREFIX>_TIMEOUT_MS, <PREFIX>_SLA_MS,
 *   <PREFIX>_SLEEP_MIN, <PREFIX>_SLEEP_MAX
 */
export function apiConfig(prefix: string, defaults: Partial<ApiConfig> = {}): ApiConfig {
  const timeoutMs = num(`${prefix}_TIMEOUT_MS`, defaults.timeoutMs ?? 30000);
  let sleepMin = num(`${prefix}_SLEEP_MIN`, defaults.sleepMin ?? 1);
  let sleepMax = num(`${prefix}_SLEEP_MAX`, defaults.sleepMax ?? sleepMin);
  if (sleepMax < sleepMin) [sleepMin, sleepMax] = [sleepMax, sleepMin];

  return {
    baseUrl: str(`${prefix}_BASE_URL`, defaults.baseUrl ?? ""),
    timeoutMs,
    slaMs: num(`${prefix}_SLA_MS`, defaults.slaMs ?? timeoutMs),
    sleepMin,
    sleepMax,
  };
}
