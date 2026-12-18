# k6-performance-kit

Testes de performance de APIs com [k6](https://k6.io/), com métricas enviadas para InfluxDB e
visualizadas no Grafana. Os scripts são TypeScript e rodam direto no k6 (sem build).

## Requisitos

- Docker com o plugin `docker compose` (v2), para rodar via `run.sh`/`run.ps1`
- Opcional: [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) v1+ instalado localmente, para rodar sem Docker
- Opcional: Node.js, só para o typecheck (`npm run typecheck`)

## Início rápido

O repositório vem com um teste de exemplo, `quickpizza`, contra a
[QuickPizza](https://quickpizza.grafana.com), uma API pública de demonstração mantida pela Grafana.
Ele roda sem nenhuma configuração:

```bash
./run.sh quickpizza smoke           # Linux/macOS
.\run.ps1 quickpizza smoke          # Windows
```

- Dashboard: http://localhost:3000/d/k6/
- Relatórios (HTML + JSON): `results/<teste>-<perfil>-<data>.html`

Sempre rode primeiro com o perfil `smoke` (1 requisição) para validar a configuração.

## Uso

```
./run.sh <teste> [perfil] [-- args extras do k6]

./run.sh quickpizza moderado
./run.sh quickpizza smoke -- -e QUICKPIZZA_SLA_MS=1000

.\run.ps1 quickpizza smoke -e QUICKPIZZA_SLA_MS=1000   # Windows: sem o "--"
```

- **teste**: nome de um arquivo em `src/tests/` (sem `.ts`)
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
k6 run -e PROFILE=smoke src/tests/quickpizza.ts
```

### Carga pesada no exemplo

A instância pública do QuickPizza é só para cargas leves (`smoke`). Para os outros perfis, suba a
instância local, que é um serviço opcional do docker-compose:

```bash
docker compose --profile demo up -d quickpizza
./run.sh quickpizza estresse -- -e QUICKPIZZA_BASE_URL=http://quickpizza:3333
```

## Estrutura

```
src/
├── tests/              # um arquivo por API = um ponto de entrada do k6
│   └── quickpizza.ts   # exemplo comentado; serve de modelo para novas APIs
└── lib/                # código compartilhado
    ├── env.ts          # carrega o .env e lê variáveis (<API>_BASE_URL, _TIMEOUT_MS, ...)
    ├── options.ts      # monta options do k6: perfil + thresholds padrão
    ├── profiles.ts     # perfis de carga
    ├── http.ts         # checkResponse (status + SLA + métrica errors), thinkTime, helpers
    ├── data.ts         # leitura de massa de teste (CSV/JSON) com SharedArray
    ├── summary.ts      # resumo no terminal + relatório HTML/JSON em results/
    └── auth/keycloak.ts # token via client_credentials (para usar no setup())
data/                   # massa de teste (fora do git; só *.example.* é versionado)
results/                # relatórios gerados (fora do git)
dashboards/             # provisionamento do Grafana
```

## Adicionando uma nova API

1. `cp src/tests/quickpizza.ts src/tests/minha-api.ts`
2. Ajuste o prefixo (`PREFIX = "MINHA_API"`), os defaults, os endpoints, as validações e o nome
   em `summaryFor("minha-api")`. Exija as variáveis obrigatórias com `env.required(...)`.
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

Cada teste pode criar métricas próprias, como a `pizzas_vegetarianas` do exemplo.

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

## Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE).

## Contato

Se você tiver alguma dúvida ou precisar de assistência, entre em contato com o criador: stevao.andrade@gmail.com