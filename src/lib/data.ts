import { SharedArray } from "k6/data";

// Massa de teste fica em /data (fora do git). Caminho relativo a este arquivo
// (src/lib/) via import.meta.resolve; sobrescreva com -e DATA_DIR=/caminho/absoluto.
const DATA_DIR = __ENV.DATA_DIR || "../../data";

function readFile(file: string): string {
  const path = `${DATA_DIR}/${file}`;
  try {
    return open(import.meta.resolve(path));
  } catch {
    throw new Error(`Arquivo de massa de teste não encontrado: ${path} (veja data/README.md)`);
  }
}

/**
 * Lê a primeira coluna de um CSV (uma entrada por linha; ignora vazias e "#").
 * Usa SharedArray: o arquivo é carregado uma vez e compartilhado entre os VUs.
 */
export function loadColumn(name: string, file: string, transform: (v: string) => string | null = (v) => v): string[] {
  return new SharedArray(name, () => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const line of readFile(file).split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const v = transform(t.split(",")[0].trim());
      if (v && !seen.has(v)) {
        seen.add(v);
        out.push(v);
      }
    }
    if (!out.length) throw new Error(`Nenhuma entrada válida em ${DATA_DIR}/${file}`);
    return out;
  }) as unknown as string[];
}

/** Lê um arquivo JSON contendo um array. */
export function loadJson<T>(name: string, file: string): T[] {
  return new SharedArray(name, () => {
    const parsed = JSON.parse(readFile(file));
    if (!Array.isArray(parsed) || !parsed.length) throw new Error(`${DATA_DIR}/${file} deve ser um array não vazio`);
    return parsed;
  }) as unknown as T[];
}

export function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export const onlyCpf = (v: string): string | null => {
  const d = v.replace(/\D+/g, "");
  return d.length === 11 ? d : null;
};
