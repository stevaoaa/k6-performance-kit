# teds-performance-test

Testes de performance de APIs com [k6](https://k6.io/), com métricas enviadas para InfluxDB e
visualizadas no Grafana. Os scripts são TypeScript e rodam direto no k6 (sem build).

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

Sem Docker (k6 instalado localmente):

```bash
k6 run -e PROFILE=smoke src/tests/cmde.ts
```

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

## Métricas Avaliadas


1. **http_req_duration:** Esta métrica representa a duração total de todas as solicitações HTTP feitas durante o teste. O valor médio (Average) é 405.30 ms, indicando o tempo médio necessário para completar uma solicitação.

2. **http_req_waiting:** Representa o tempo que uma solicitação passa aguardando uma resposta do servidor, excluindo o tempo de envio e recebimento. Exemplo: o valor médio é 397.19 ms, indicando o tempo médio que uma solicitação passa esperando pelo processamento no servidor.

3. **http_req_connecting:** Indica o tempo gasto para estabelecer a conexão com o servidor. Exemplo: o valor médio é muito baixo (0.03 ms), indicando uma conexão rápida.

4. **http_req_tls_handshaking:** Representa o tempo necessário para estabelecer a conexão segura (TLS/SSL) com o servidor. Exemplo: o valor médio é 7.33 ms, o que é aceitável para uma negociação segura.

5. **http_req_sending:** Refere-se ao tempo gasto para enviar os dados da solicitação para o servidor. Exemplo: o valor médio é 0.14 ms, indicando um processo rápido de envio.

6. **http_req_receiving:** Indica o tempo necessário para receber a resposta do servidor. Exemplo: o valor médio é 7.96 ms, mostrando o tempo médio para receber os dados de resposta.

7. **http_req_blocked:** Indica o tempo total que as solicitações estiveram bloqueadas (em espera) antes de serem enviadas. Exemplo: o tempo médio é de 8.95 ms.

8. **iteration_duration:** Representa a duração média de uma iteração completa do seu teste de carga. Exemplo: o valor médio é 2784.07 ms, mostrando o tempo médio para executar uma iteração completa do script de teste.

9. **group_duration:** Indica o tempo médio gasto para executar o grupo de testes. 


## Contribuidores

Ccontribuidores que ajudam neste projeto: 


- [Stevao Andrade](https://gitlab.ufal.br/stevao)
- Rafael Durelli
- [Misael Junior](https://gitlab.ufal.br/misaeljr)

Se você também deseja fazer parte deste esforço colaborativo, siga as etapas abaixo:

- **Crie uma Branch:** Crie uma nova branch para suas contribuições usando `git checkout -b sua-nova-feature`.
- **Faça Suas Modificações:** Realize as modificações desejadas no código ou na documentação.
- **Commit e Push:** Faça commit das suas alterações com `git commit -m "Descrição das alterações"` e envie para sua branch no GitHub usando `git push origin sua-nova-feature`.
- **Abra um Merge Request:** Abra um Merge Request para a branch principal do repositório original, descrevendo suas alterações.


## Contato

Se você tiver alguma dúvida ou precisar de assistência, entre em contato com o criador: stevao.andrade@gmail.com