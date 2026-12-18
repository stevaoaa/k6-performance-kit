# Massa de teste

Arquivos com dados usados pelos testes. **Ficam fora do git** (podem conter dados pessoais);
só os `*.example.*` são versionados.

| Arquivo               | Usado por             | Formato                                   |
|-----------------------|-----------------------|-------------------------------------------|
| `cpfs.csv`            | `src/tests/open-api.ts` | um CPF por linha (primeira coluna)        |
| `siscult-users.json`  | `src/tests/siscult.ts`  | array de objetos (payload do PUT /login/me) |

Para começar: copie o exemplo e preencha.

```bash
cp data/cpfs.example.csv data/cpfs.csv
cp data/siscult-users.example.json data/siscult-users.json
```

Os testes carregam esses arquivos com `SharedArray` (`src/lib/data.ts`): uma cópia só na memória,
compartilhada entre os VUs.
