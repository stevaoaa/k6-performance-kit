# teds-performance-test

## Descrição

O projeto teds-performance-test é um teste de performance que utiliza a ferramenta **K6**. Ele é projetado para avaliar o desempenho de sistemas por meio de simulações de carga. Este projeto integra o K6 com o InfluxDB e Grafana para fornecer insights detalhados sobre o desempenho das aplicações.

## Requisitos

- Node.js (^17.0.21)
- npm ou yarn (para instalar as dependências do package.json)
- Docker ou Docker Desktop (para execução via docker-compose)

## Configuração do Ambiente de Desenvolvimento

Para facilitar o desenvolvimento, o projeto inclui suporte para o uso do Visual Studio Code e DevContainer. Isso permite criar um ambiente de desenvolvimento isolado pronto para uso com as configurações necessárias.

## Instalação e Execução Local

1. Clone o repositório:

   ```bash
   git clone https://gitlab.ufal.br/nees/frequencia-escolar/test/teds-performance-test.git
   ```

2. Instale as dependências do projeto:

   ```bash
   npm install
   ```

   ou

   ```bash
   yarn install
   ```

3. Execute localmente com o k6:

   ```bash
   k6 run src/main.js
   ```

   Certifique-se de fornecer os parâmetros necessários conforme especificado no seu script de execução (verifique a chamada dentro do `run.ps1` ou `run.sh`).

3.1 Parâmetros

Os valores possíveis para `testMode` são:

- `smoke` (baixa carga): 1 VU, 1 minuto, 1 estágio de teste
- `load` (média carga): 30 VUs, 6 minutos, 3 estágios de teste
- `stress` (alta carga): 200 VUs, 30 minutos, 9 estágios de teste
- `soak` (carga muito alta): 50 VUs, 4 HORAS, 3 estágios de teste

O valor para `k6Args` especifica quais testes de performance serão executados:

- `sap`: executa os testes de performance relacionados ao SAP
- `frequencia`: executa os testes de performance relacionados ao Frequência

Exemplo com parâmetros válidos:

```bash
k6 run -e test_mode=smoke -e K6_ARGS='{"group": "sap"}' /src/main.ts
```


## Execução via Docker-Compose

1. Certifique-se de ter o Docker ou Docker Desktop instalado e executando no seu sistema operacional.

2. Execute o script correspondente ao seu sistema:

   Para sistemas Windows:

   ```bash
   .\run.ps1
   ```

   Para sistemas Unix (Linux ou macOS):

   ```bash
   ./run.sh
   ```

   O script usa docker-compose para criar os containers necessários, disponibilizar uma UI para acompanhar o estado do teste e fornecer um relatório HTML após a finalização da execução.

## Resultados

Os resultados dos testes de performance serão exibidos no terminal. Além disso, você pode visualizar gráficos detalhados usando Grafana. Acesse [http://localhost:3000/d/k6/](http://localhost:3000/d/k6/) para visualizar os resultados de maneira gráfica caso a execução do teste seja feita via docker-compose.

Após a execução do teste também é gerado um relatório HTML na raiz do projeto com detalhes dos resultados.

**Observação:** Certifique-se de que o Docker esteja ativo antes de rodar os scripts de execução via docker-compose.

Para obter mais informações sobre o k6, consulte [https://k6.io/](https://k6.io/).

## Estrutura do projeto

A estrutura do projeto:

```
/src
|-- main.ts
|-- config.ts
|-- /scripts
|   |-- erros.ts
|   |-- frequencia.ts
|   |-- olinda.ts
|   |-- sap.ts
|   |-- util.ts
```

Explicações:

- **main.ts**: Controla a execução principal do teste de carga.
- **config.ts**: Define os estágios de teste de carga.
- **/scripts/sap.ts**: Contém scripts específicos para testes de performance do SAP.
- **/scripts/frequencia.ts**: Contém scripts específicos para testes de performance do Frequência.
- **/scripts/frequencia.ts**: Contém scripts específicos para testes de performance da API Olinda, focando a execução dos testes em lotes.
- **/scripts/util.ts**: Contém funções úteis, como autenticação, acesso ao Vault, etc.
- **/scripts/erros.ts**: Contém funções úteis para o gerenciamento de relatórios de erros.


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