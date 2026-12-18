# Massa de teste

Arquivos com dados usados pelos testes (CPFs, usuários, payloads...). **Ficam fora do git**, porque
podem conter dados pessoais; só os `*.example.*` são versionados.

| Arquivo                    | Usado por                  | Formato                                         |
|----------------------------|----------------------------|-------------------------------------------------|
| `quickpizza.example.json`  | `src/tests/quickpizza.ts`  | array de objetos (corpo do `POST /api/pizza`)   |

Para dados reais, crie um arquivo sem `.example` (ex.: `minha-api.json` ou `cpfs.csv`) e aponte o
teste para ele. Helpers em `src/lib/data.ts`:

- `loadJson(nome, arquivo)`: arquivo JSON com um array
- `loadColumn(nome, arquivo, transform?)`: primeira coluna de um CSV, uma entrada por linha
  (ex.: `loadColumn("cpfs", "cpfs.csv", onlyCpf)`)

Os dois usam `SharedArray`: uma cópia só na memória, compartilhada entre os VUs.
