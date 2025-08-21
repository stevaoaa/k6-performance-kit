// Hidrata __ENV a partir de ../.env e mostra logs da operação
function loadEnv(path = "../.env") {
  const content = open(path);
  const env: Record<string, string> = {};
  content.split(/\r?\n/).forEach((raw) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const m = line.match(/^([^=]+)=(.*)$/);
    if (!m) return;
    const key = m[1].trim();
    let val = m[2].trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  });
  return env;
}

(function bootstrapEnv() {
  let dotenv: Record<string, string> = {};
  try {
    dotenv = loadEnv("../.env");
  } catch {
    console.log(".env não encontrado, usando apenas variáveis passadas via -e");
  }

  // mescla .env -> __ENV (não sobrescreve o que já veio via -e)
  for (const k in dotenv) {
    if (!__ENV[k] || __ENV[k] === "") {
      // @ts-ignore
      __ENV[k] = dotenv[k];
    }
  }

  // snapshot truncado para debug
  const snapshot: Record<string, string> = {};
  for (const k in __ENV) {
    if (Object.prototype.hasOwnProperty.call(__ENV, k)) {
      const v = String(__ENV[k]);
      snapshot[k] = v.length > 20 ? v.slice(0, 10) + `...(len=${v.length})` : v;
    }
  }
})();
