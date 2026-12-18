# teds-performance-test

Testes de performance de APIs com [k6](https://k6.io/), com métricas enviadas para InfluxDB e
visualizadas no Grafana. Os scripts são TypeScript e rodam direto no k6 (sem build).

## Requisitos

- Docker com o plugin `docker compose` (v2), para rodar via `run.sh`/`run.ps1`
- Opcional: [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) v1+ instalado localmente, para rodar sem Docker
- Opcional: Node.js, só para o typecheck (`npm run typecheck`)

## Início rápido

```bash
cp .env-example .env                # preencha as variáveis da API que vai testar
cp data/cpfs.example.csv data/cpfs.csv   # se o teste usar massa de dados (veja data/README.md)

./run.sh cmde smoke                 # Linux/macOS
.\run.ps1 cmde smoke                # Windows
```

- Dashboard: http://localhost:3000/d/k6/
- Relatórios (HTML + JSON): `results/<teste>-<perfil>-<data>.html`

Sempre rode primeiro com o perfil `smoke` (1 requisição) para validar a configuração.

## Uso

```
./run.sh <teste> [perfil] [-- args extras do k6]

./run.sh open-api moderado
./run.sh olinda estresse -- -e OLINDA_SLA_MS=1500

.\run.ps1 olinda estresse -e OLINDA_SLA_MS=1500   # Windows: sem o "--"
```

- **teste**: nome de um arquivo em `src/tests/` (sem `.ts`): `cmde`, `olinda`, `open-api`, `siscult`
- **perfil**: definido em `src/lib/profiles.ts`

| Perfil                 | Carga                                                       |
|------------------------|-------------------------------------------------------------|
| `smoke` (padrão)       | 1 VU, 1 iteração (validação)                                |
| `moderado`             | 5 it/s por 10 min                                           |
| `intensa`              | 1000 it/s por 2 min                                         |
| `estresse`             | rampa 1 → 50 → 100 → 200 it/s → 0 (30 min)                  |
| `pico`                 | 300 VUs × 1000 iterações (máx. 20 min)                      |
| `longaDuracao`         | 10 it/s por 1 h                                             |
| `curtaAltaIntensidade` | 50 it/s por 10 min                                          |
| `gradual`              | rampa de VUs 10 → 50 → 100 → 200 → 0 (40 min)               |

O perfil também pode ser fixado no `.env` com `PROFILE=...`.

Sem Docker (k6 instalado localmente; as métricas não vão para o Grafana, só para o terminal e `results/`):

```bash
k6 run -e PROFILE=smoke src/tests/cmde.ts
```

### Observações por teste

- **open-api**: usa `OPEN_ACCESS_TOKEN` se definido; senão obtém um token no Keycloak
  (`KEYCLOAK_*`) uma vez no início do teste. CPFs vêm de `data/cpfs.csv`.
- **siscult**: faz `PUT /login/me`, ou seja, **altera o cadastro** dos usuários listados em
  `data/siscult-users.json` a cada iteração.

## Estrutura

```
src/
├── tests/              # um arquivo por API = um ponto de entrada do k6
│   ├── _template.ts    # modelo para novas APIs
│   ├── cmde.ts
│   ├── olinda.ts
│   ├── open-api.ts
│   └── siscult.ts
└── lib/                # código compartilhado
    ├── env.ts          # carrega o .env e lê variáveis (<API>_BASE_URL, _TIMEOUT_MS, ...)
    ├── options.ts      # monta options do k6: perfil + thresholds padrão
    ├── profiles.ts     # perfis de carga
    ├── http.ts         # checkResponse (status + SLA + métrica errors), thinkTime, helpers
    ├── data.ts         # leitura de massa de teste (CSV/JSON) com SharedArray
    ├── summary.ts      # resumo no terminal + relatório HTML/JSON em results/
    └── auth/keycloak.ts
data/                   # massa de teste (fora do git; só *.example.* é versionado)
results/                # relatórios gerados (fora do git)
dashboards/             # provisionamento do Grafana
```

## Adicionando uma nova API

1. `cp src/tests/_template.ts src/tests/minha-api.ts`
2. Ajuste o prefixo (`MINHA_API`), o endpoint e as validações.
3. Adicione as variáveis no `.env` (e no `.env-example`, sem valores sensíveis):
   ```
   MINHA_API_BASE_URL=https://...
   MINHA_API_TOKEN=...
   MINHA_API_SLA_MS=2000
   ```
4. `./run.sh minha-api smoke`

Convenção das variáveis por API (todas opcionais, exceto a URL):

| Variável            | Significado                                                        |
|---------------------|--------------------------------------------------------------------|
| `<API>_BASE_URL`    | URL base / endpoint                                                |
| `<API>_TIMEOUT_MS`  | timeout da requisição                                              |
| `<API>_SLA_MS`      | tempo máximo aceitável; acima disso a requisição conta como erro   |
| `<API>_SLEEP_MIN`   | think time mínimo entre iterações (segundos)                       |
| `<API>_SLEEP_MAX`   | think time máximo (segundos)                                       |

Qualquer variável do `.env` pode ser sobrescrita na execução com `-e CHAVE=valor`.

Thresholds padrão ficam em `src/lib/options.ts`; cada teste pode sobrescrever com
`buildOptions({ thresholds: {...} })`. Se algum threshold falhar, o k6 termina com código 99.

## Desenvolvimento

```bash
npm install
npm run typecheck
```

O projeto também tem um DevContainer (`.devcontainer/`) para VS Code.

## Métricas

Principais métricas do k6 exibidas no terminal e no relatório:

| Métrica                    | O que mede                                                                 |
|----------------------------|----------------------------------------------------------------------------|
| `http_req_duration`        | tempo total da requisição (envio + espera + recebimento)                   |
| `http_req_waiting`         | tempo esperando a resposta do servidor (TTFB), o principal indicador do backend |
| `http_req_connecting`      | tempo para abrir a conexão TCP                                             |
| `http_req_tls_handshaking` | tempo do handshake TLS                                                     |
| `http_req_sending`         | tempo enviando a requisição                                                |
| `http_req_receiving`       | tempo recebendo a resposta                                                 |
| `http_req_blocked`         | tempo esperando uma conexão livre antes de enviar                          |
| `http_req_failed`          | taxa de requisições com falha (status fora de 2xx/3xx ou erro de rede)    |
| `iteration_duration`       | duração de uma iteração completa do script (inclui o think time)          |
| `group_duration`           | duração de cada `group()` do teste                                         |
| `checks`                   | taxa de validações (`check`) que passaram                                  |
| `errors`                   | taxa de respostas que falharam no `checkResponse` (status 2xx + SLA)      |

Alguns testes têm métricas próprias, como `graphql_errors`, `records_returned` e
`requests_with_data` no open-api.

## Contribuidores

Contribuidores que ajudam neste projeto:

- [Stevao Andrade](https://gitlab.ufal.br/stevao)
- Rafael Durelli
- [Misael Junior](https://gitlab.ufal.br/misaeljr)

Se você também deseja fazer parte deste esforço colaborativo, siga as etapas abaixo:

- **Crie uma Branch:** Crie uma nova branch para suas contribuições usando `git checkout -b sua-nova-feature`.
- **Faça Suas Modificações:** Realize as modificações desejadas no código ou na documentação.
- **Commit e Push:** Faça commit das suas alterações com `git commit -m "Descrição das alterações"` e envie para sua branch no GitHub usando `git push origin sua-nova-feature`.
- **Abra um Pull Request:** Abra um Pull Request para a branch `main`, descrevendo suas alterações.

## Contato

Se você tiver alguma dúvida ou precisar de assistência, entre em contato com o criador: stevao.andrade@gmail.com