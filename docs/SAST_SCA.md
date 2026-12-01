<!-- Explica a importação SAST/SCA (SARIF e CycloneDX): uso, regras, API, segurança, limites e a validação com ferramentas reais; consumido pelo time, pela banca e por quem for manter o módulo. -->

# SAST/SCA — importação de relatórios de código

> **ADR:** [ADR-052](Vulnera/07-Decisoes/ADR-052%20-%20Importacao%20SAST%20e%20SCA%20por%20SARIF%20e%20CycloneDX.md) ·
> **Evidências:** [`docs/evidencias/sast-sca/`](evidencias/sast-sca/README.md) ·
> **Branch:** `feat/sast-sca-ingestion` (2026-11-13)

O Vulnera já fazia análise **dinâmica** (DAST, com OWASP ZAP e sensores
passivos). Este módulo cobre o outro lado: o que está **no código** (SAST) e nas
**dependências** (SCA). O Vulnera não executa Semgrep, CodeQL ou Trivy: ele
**importa o relatório que a pipeline do cliente já gera** e aplica a ele o mesmo
fluxo do DAST, que é triagem, promoção para vulnerabilidade com CVSS revisado
por humano, SLA, VRS, remediação e relatório.

## Como usar

1. Rode a ferramenta no repositório da aplicação:

   | Ferramenta | Comando | Formato |
   |---|---|---|
   | Semgrep | `semgrep scan --config p/default --exclude "node_modules" … --exclude ".env*" --sarif --output semgrep.sarif` | SARIF |
   | CodeQL | `codeql database create db --language=javascript --source-root . --codescanning-config=codeql-config.yml` e depois `codeql database analyze db --format=sarif-latest --output=codeql.sarif` | SARIF |
   | Trivy (dependências) | `trivy fs --scanners vuln --skip-dirs "**/node_modules" … --skip-files "**/.env*" --format cyclonedx --output sbom.cdx.json .` | CycloneDX |
   | Trivy (dependências) | idem, com `--format sarif --output trivy.sarif` | SARIF |

   **Somente o necessário para a análise.** Os comandos do guia (botão **?**)
   ignoram `node_modules`, `vendor`, `.venv`, `venv`, `dist`, `build`,
   `coverage`, `.next`, `.env*` e `*.min.js`: por `--exclude` no Semgrep,
   `--skip-dirs`/`--skip-files` no Trivy e `paths-ignore` num
   `codeql-config.yml` no CodeQL. A lista fica em `PASTAS_IGNORADAS` e
   `ARQUIVOS_IGNORADOS` (`app/web/src/lib/code-import-receitas.ts`) e alimenta
   todos os comandos. Os **lockfiles continuam** no scan, porque o SCA depende
   deles. Validado em 2026-11-17 contra este repositório: Semgrep sem nenhum
   achado em `node_modules` ou `.env`, e Trivy lendo os 3 lockfiles.

   **Guia passo a passo (botão ?).** Como a análise depende de ferramentas de
   terceiros rodando na máquina do usuário, o guia não mostra uma lista de
   comandos soltos: a pessoa escolhe **o que analisar** (código → Semgrep,
   dependências → Trivy), o **sistema** (detectado pelo navegador) e **como
   rodar** (Semgrep: instalando, sem instalar via `pipx`, ou Docker; Trivy:
   Docker ou instalando, já que não há pipx/npx para ele). O guia monta **um**
   bloco pronto para colar, com a instalação e as correções daquele sistema
   (`$env:PYTHONUTF8=1` no Windows, aviso de lentidão do Docker no Windows),
   explica como abrir o terminal na pasta, diz qual arquivo deve aparecer e o
   que fazer se ele vier vazio. CodeQL e GitHub Actions ficam em "Outras
   ferramentas". A montagem é a função pura `montarReceita`, testada para as
   15 combinações. O diálogo de importação aponta para o guia, e o erro de
   arquivo vazio explica a causa provável.

   **Windows:** o Semgrep nativo grava o SARIF em `cp1252` e quebra com
   `UnicodeEncodeError` (arquivo vazio) quando algum achado tem caractere fora
   dessa tabela. Rode antes `$env:PYTHONUTF8=1`. Medido neste repositório
   (1.398 arquivos versionados): nativo com `PYTHONUTF8=1` levou de 1min36s a 3min46s; por Docker, com a
   pasta do Windows montada, cerca de 9 min, com ou sem exclusões extras.

   Qualquer ferramenta que emita **SARIF 2.1.0** ou **CycloneDX ≥ 1.4 com a
   seção `vulnerabilities`** funciona (SonarQube, Bandit, ESLint, Grype...).
   Um SBOM **só com componentes** (ex.: `syft`, ou o Trivy sem `--scanners vuln`)
   também serve: o Vulnera consulta o OSV (osv.dev) pelos `purl` na hora da
   importação (CODE-FUT-02, abaixo).

2. No menu, abra **SAST/SCA** (selo *new*), clique em **Importar relatório**,
   escolha o projeto e solte o arquivo. Também dá para importar pela aba
   **SAST/SCA** do projeto. Na dúvida, o botão **?** ao lado de "Importar
   relatório" abre o guia passo a passo descrito acima, que termina em
   "Já tenho o arquivo — importar".
3. A tela de detalhe mostra os números, a distribuição por severidade e a lista
   de achados com filtros (severidade, origem, triagem, busca e "só novos").
4. Em cada achado: **triar** (confirmado / falso-positivo / risco aceito, com
   nota) e **promover para vulnerabilidade**.
5. Na próxima versão do relatório, use **Importar nova versão**. A aba
   **Comparação** mostra o que é novo, o que continua e o que foi resolvido.
6. A aba **Security Graph** desenha onde estão os problemas (pasta, arquivo e
   pacote). Clique num nó para ver os detalhes e use **Ver na lista para triar**.
7. **Baixar PDF** gera o relatório da importação no navegador.

Na primeira visita à página SAST/SCA e na primeira importação aberta, um
**tour guiado** apresenta cada parte, com **Pular tour**. O botão **Ver tour**
repete.

Quem acessa: **ADMIN** (todos os projetos) e **PENTESTER** (só os projetos de
que é membro). CLIENT não vê o módulo, pela mesma razão do DAST: achado de
ferramenta não triado ainda não é finding do produto.

## Regras

### O que é lido

| Formato | Campos usados |
|---|---|
| SARIF 2.1.0 | `tool.driver` (nome/versão), regras do driver **e** das extensões (CodeQL), `ruleId`/`ruleIndex`, `message`, `level`, `properties["security-severity"]`, `tags` (CWE), `locations` (arquivo, linha, trecho), `fingerprints`/`partialFingerprints`, `help`/`helpUri`, `suppressions` |
| CycloneDX | `metadata.tools` (forma 1.4 e 1.5+), `components` (aninhados), `vulnerabilities[]`: `id`, `ratings`, `cwes`, `description`/`detail`, `recommendation`, `affects` (um achado **por componente afetado**), `advisories` |

- **SBOM sem `vulnerabilities` (CODE-FUT-02):** os componentes com `purl` e
  versão de um ecossistema coberto pelo OSV (npm, PyPI, Maven, Go, NuGet,
  RubyGems, crates.io, Packagist) vão num `querybatch` do osv.dev, com o
  mesmo cliente da Threat Intel. Cada aviso vira um achado SCA com o **mesmo
  fingerprint** que o parser daria se o SBOM trouxesse a CVE (o id passa a ser
  a CVE quando o OSV tem o alias), versão corrigida da linha em uso e link do
  OSV. Limites: 1.000 componentes e 200 avisos detalhados por importação, 8
  consultas de detalhe por vez. OSV fora do ar não derruba a importação: ficam
  os componentes, com o motivo no aviso. `SBOM_OSV_LOOKUP=false` desliga
  (ambiente sem internet; a suíte de testes roda desligada). Prova real
  (2026-11-28): `lodash@4.17.15` + `minimist@1.2.5` + `left-pad@1.3.0` deram 6
  achados em 1,5 s (5 CVEs do lodash, CVE-2021-44906 crítica no minimist).

- **Severidade:** `security-severity` (0–10, padrão GitHub/CodeQL/Trivy)
  vence o `level`. No CycloneDX vale a maior entre as fontes (NVD, GHSA,
  distro). As faixas são as do CVSS: ≥ 9 crítica, ≥ 7 alta, ≥ 4 média, > 0 baixa.
- **SAST × SCA:** é SCA quando a regra é um advisory (`CVE-`, `GHSA-`, `GO-`,
  `PYSEC-`, `RUSTSEC-`, `OSV-`, `NSWG-ECO-`) ou quando a mensagem do Trivy
  traz `Installed Version:`. Todo CycloneDX é SCA.
- **Suprimido na origem** (`// nosemgrep`, alerta dispensado) não entra.

### Impressão digital (fingerprint) e deduplicação

É o que permite dizer, numa reimportação, que um achado "já existia":

| Caso | Fingerprint |
|---|---|
| SCA | ferramenta · regra · arquivo · `pacote@versão` |
| SAST com fingerprint da ferramenta que **distingue** as ocorrências | ferramenta · regra · arquivo · fingerprint da ferramenta, **sem a linha**, para que inserir uma linha acima não crie um "achado novo" |
| SAST sem isso | ferramenta · regra · arquivo · linha |
| Colisão restante (duas ocorrências na mesma linha) | acrescenta o número da ocorrência (`#2`) |

O fingerprint da ferramenta só é usado quando **distingue de fato**. O Semgrep
OSS sem login grava o texto literal `"requires login"` nesse campo, e outras
ferramentas hasheiam só o trecho de código (igual em linhas repetidas). Isso
foi descoberto ao importar um relatório real: sem a regra, 13 de 35 achados do
NodeGoat sumiam.

### Reimportação

- A base de comparação é a **importação anterior do mesmo projeto, formato e
  ferramenta**. Semgrep não se compara com CodeQL.
- **Novo** = fingerprint que não estava na anterior. **Continua** = estava.
  **Resolvido** = estava e sumiu.
- O achado que continua **herda a triagem** (status, nota, autor) e ganha o
  selo *herdada*. Triar de novo encerra a herança.
- "Resolvido" **não é "corrigido"**: o achado pode ter saído do escopo da
  análise. Se ele já era uma vulnerabilidade, a comparação mostra o link para
  ela e o PDF marca "retestar". O status da vulnerabilidade **não muda
  sozinho**: fechar é uma decisão humana, com o reteste.
- **Correção não confirmada (CODE-FUT-03, 2026-11-15).** O caminho inverso:
  quando o achado **está** no relatório e a vulnerabilidade promovida dele foi
  marcada `FIXED` **antes** da importação desse relatório, o detalhe mostra o
  aviso "Correção não confirmada" com o botão **Reabrir**. Reabrir pede
  confirmação e usa a transição de retorno `FIXED → IN_PROGRESS` do ADR-033
  ("validação reprovada": SLA recomeça, fica no AuditLog). A API decide quem
  entra (`reopenCandidates` do `GET /code-imports/:id/compare`): o achado pode
  ter sido promovido numa importação antiga (casa por projeto + fingerprint),
  só a importação **mais recente** da ferramenta sugere (uma mais nova pode já
  não ter o achado) e a data comparada é a do **último** `→ FIXED` da trilha.
  Nada é reaberto sozinho.

### Pré-triagem (2026-11-17)

Num relatório real do próprio Vulnera (Semgrep, 207 achados), **175 estavam
fora do código de produção**: 119 em relatórios HTML de evidência, 34 em
artefatos gerados, 13 em testes, 6 em seeds e 3 em fixtures. Os 4 "Altos" eram
todos de fixture ou de saída gerada. A pré-triagem separa isso e cruza o achado
com as outras fontes do Vulnera. **Sugere; não decide** (ADR-032/052, RN10).

- **Contexto pelo caminho** (`utils/code-pretriage.util.ts`, função pura):
  `GERADO` (output, dist, build, coverage, vendor, node_modules, `*.min.js`),
  `FIXTURE` (fixtures, testdata, mocks), `TESTE` (tests, `__tests__`, e2e,
  `*.test.*`, `*.spec.*`, `test_*.py`, `*_test.go`), `DOCUMENTACAO` (docs,
  examples), `SCRIPT` (scripts, seeds, `seed*`/`backfill*`). O primeiro que casa
  vence; o resto é `PRODUCAO`. SCA não tem caminho e conta como produção.
- **Sinais de outras fontes:**
  - **KEV** (forte): a CVE do SCA está no catálogo CISA KEV do Threat Intel.
  - **EPSS ≥ 10%** (forte): alta probabilidade de exploração em 30 dias.
  - **DAST confirmado** (forte): existe `Vulnerability` de origem
    `DAST_IMPORT` **na mesma aplicação** cujo achado DAST tem o mesmo CWE.
    Só vulnerabilidades promovidas (já confirmadas por humano) e só da
    aplicação do projeto: nada de outra empresa entra no sinal.
  - **Threat Intel** (fraco): a mesma CVE foi casada no inventário da empresa.
  - O id do SCA casa pelo id da advisory ou pelos `aliases` (GHSA ↔ CVE).
- **Sugestão** (só para achado ainda *por triar*): fora de produção →
  *falso-positivo* com o motivo; produção com sinal forte → *provável
  vulnerabilidade*. Triagem já feita não recebe sugestão.
- **Calculada na leitura**, não gravada: o contexto é função do caminho e os
  sinais mudam depois da importação (CVE entra no KEV, alguém promove uma
  vulnerabilidade DAST). Uma importação antiga ganha o sinal novo sem
  migration nem reprocessamento.
- **Tela:** painel no topo da aba Achados ("N prováveis vulnerabilidades" com
  *Ver só esses*; "N achados fora do código de produção" com o detalhamento por
  contexto, **Aceitar sugestões** e *Revisar antes*), filtro *Pré-triagem*,
  selos na linha (*provável vulnerabilidade*, contexto) e os sinais no detalhe,
  com link para a vulnerabilidade DAST relacionada.
- **Aceitar sugestões** (`POST /:id/accept-suggestions`): marca como
  falso-positivo, numa transação, só os achados **ainda NEW** com essa
  sugestão. Se alguém triou um deles entre a tela e o clique, a decisão humana
  vence. Quem clicou é o autor; a nota diz "Pré-triagem aceita: fora do código
  de produção (…)"; uma entrada de AuditLog por lote, com os ids. Na
  reimportação, a triagem aceita é herdada como qualquer outra.
- **Promoção:** o rascunho traz os sinais (também na descrição) e, quando o
  relatório não tem vetor, usa o **vetor do NVD** da advisory
  (`cvssVectorSource: "NVD"`), marcado como sugestão. Continua 1 a 1, com o
  humano revisando o vetor.
- **Caminho normalizado:** `\` vira `/` antes do fingerprint. O Semgrep no
  Windows grava `app\src\x.ts`; sem isso, o mesmo arquivo escaneado na CI
  (Linux) virava um achado "novo" e a triagem herdada se perdia. Importações
  feitas no Windows antes desta mudança mostram tudo como novo **uma vez** na
  próxima reimportação (decisão aceita em 2026-11-17).

### Promoção para vulnerabilidade

- O destino é o **projeto da importação**. A API ignora qualquer `projectId`
  enviado (SEC2), e a tela nem pergunta.
- **RN10 intacta:** o score oficial sai do vetor CVSS 3.1 confirmado no
  formulário. O rascunho sugere:
  - o **vetor da ferramenta**, quando houver (ex.: NVD num SBOM do Trivy). Um
    vetor 3.0 tem o prefixo trocado para 3.1, porque as métricas base são as
    mesmas e o score pode variar uma casa decimal. É sugestão, e a tela avisa;
  - senão, um vetor típico da faixa de severidade, marcado como sugestão.
- **OWASP:** SCA é sempre A06 (componente vulnerável); SAST usa o mapa CWE →
  Top 10 do DAST.
- `sourceType` = `SAST_IMPORT` ou `SCA_IMPORT` (proveniência, como o
  `DAST_IMPORT` do ADR-032). O SLA começa **na promoção**.
- **Dedup entre importações:** o mesmo fingerprint já promovido a partir de
  qualquer importação do projeto não vira uma segunda vulnerabilidade (409).
  A linha mostra *promovido* com o link.
- Promover um achado *por triar* marca como **confirmado**.

### PDF

O relatório tem capa, sumário (KPIs + gráfico), triagem e origem, comparação
com a anterior (com os resolvidos que eram vulnerabilidades marcados para
reteste), um bloco por achado e apêndice de metodologia. **Falso-positivo fica
fora da lista e do gráfico, mas é contado**: é o relatório que um cliente lê.
O `pdf-lib` só é baixado quando alguém pede o PDF.

### Security Graph (por importação)

```
Aplicação ─┬─ Código (SAST) ── pasta ── arquivo ── achados
           └─ Dependências (SCA) ── pacote@versão ── CVEs
```

- Mostra **onde** estão os problemas (decisão D17.5). Cada pasta, arquivo e
  pacote tem a cor da pior severidade abaixo dele e o total, e pode ser aberto
  ou recolhido. O diretório comum a todos os caminhos (ex.: `/src/`) sai do
  nome das pastas.
- O motor é o mesmo do CyberGraph do DAST e do Exposure Graph: layouts
  hierárquico, radial, estrela, orgânico e clusters, zoom, minimapa, arrastar,
  teclado, busca e exportação em PNG. Modelo puro em
  `features/security-graph/code-graph-model.ts`; tela em `code-graph.tsx`,
  carregada só quando a aba abre (14 kB).
- **Falsos-positivos ficam ocultos**, com o interruptor "Falsos-positivos (n)"
  para mostrar (D17.8). Os filtros de severidade também valem para o grafo.
- O que começa aberto depende do tamanho: com até 8 pastas ou pacotes e até 30
  achados, tudo aberto; acima disso, só os ramos. A cada filtro o que começa
  aberto é recalculado, e por cima disso valem as escolhas da pessoa (abri /
  recolhi). A busca abre o caminho até o nó achado.
- Teto de **300 nós**, o mesmo do Security Graph do DAST; acima disso o grafo
  avisa e a lista continua tendo todos.
- **Ver na lista para triar** leva o achado para a aba Achados, com os filtros
  limpos e a linha aberta.

### Tour guiado

- Dois tours (D17.6): **lista** (menu, importar, números e importações) e
  **importação** (resumo, abas com o Security Graph, filtros, triagem e
  promoção, nova versão e PDF). Os dois terminam no botão **Ver tour**.
- Abre sozinho na primeira vez, quando a tela já carregou. **Pular tour**, Esc
  ou **Concluir** encerram e lembram, **no navegador e por usuário** (D17.7,
  `localStorage` `vulnera:tour:<tour>:<usuário>`). Em outro navegador aparece
  de novo, uma vez.
- Componente próprio, sem dependência (`components/tour/`): holofote sobre o
  alvo, balão com "2 de 7", foco preso e devolvido, setas para navegar e
  movimento reduzido respeitado. Passo cujo alvo não está na tela (menu fechado
  no celular, lista vazia) é pulado; sem nenhum alvo, o tour não conta como
  visto.

## API

Todas as rotas exigem login e o papel ADMIN ou PENTESTER; a posse do projeto é
verificada no service.

| Método e rota | O que faz |
|---|---|
| `POST /api/code-imports` | multipart: `projectId` + `file` (≤ 10 MB). Importa e compara. Limite de taxa *expensive* |
| `GET /api/code-imports[?projectId=]` | importações do projeto, ou de todos os projetos visíveis ao usuário |
| `GET /api/code-imports/:id` | cabeçalho com `severityCounts` |
| `GET /api/code-imports/:id/findings` | achados, do mais grave ao menos grave, com triagem, promoção e `preTriagem` (contexto, sinais, sugestão) |
| `POST /api/code-imports/:id/accept-suggestions` | `{ contexts? }`: aceita as sugestões de falso-positivo por contexto dos achados ainda NEW. Devolve `{ accepted, byContext }` |
| `GET /api/code-imports/:id/compare` | novos, continuam e resolvidos em relação à anterior |
| `GET /api/code-imports/:id/report/data` | dados do PDF. Limite de taxa *report* |
| `PATCH /api/code-imports/findings/:findingId/triage` | `{ triageStatus, note }` |
| `GET /api/code-imports/findings/:findingId/promotion-draft` | rascunho (vetor sugerido e origem: `TOOL`, `NVD` ou `SEVERITY`) e `sinais` |
| `POST /api/code-imports/findings/:findingId/promote` | `{ title, description, owaspCategory, cvssVector, impact?, recommendation? }` |

### Ingestão pela CI (CODE-FUT-01, 2026-11-28)

> ✅ Validado em 2026-11-28: ING-01..06, suíte completa com as branches da banca
> integradas e teste real na stack (token criado, ingestão no projeto do token,
> `projectId` do corpo ignorado, token inválido e revogado → 401). O job `sbom`
> do workflow só roda no GitHub.

A pipeline envia o relatório sem login, com um **token por projeto**:

| Método e rota | Quem | O que faz |
|---|---|---|
| `POST /api/code-imports/ingest` | token `vit_...` em `Authorization: Bearer` | multipart `file`. Mesma importação, mesmos limites e mesmos erros de `POST /api/code-imports`. O projeto vem **do token**; `projectId` no corpo é ignorado |
| `GET /api/code-imports/ingest-tokens[?projectId=]` | ADMIN | lista com `state` (`ACTIVE`, `EXPIRED`, `REVOKED`), prefixo e último uso. Nunca o valor |
| `POST /api/code-imports/ingest-tokens` | ADMIN | `{ projectId, name, expiresInDays? }` (1 a 365, padrão 90). A resposta traz `token` **uma vez**, com `Cache-Control: no-store` |
| `POST /api/code-imports/ingest-tokens/:id/revoke` | ADMIN | revoga. É idempotente |

- O banco guarda só o SHA-256 do token (256 bits aleatórios) e o prefixo. Nem a
  trilha de auditoria registra o valor.
- Toda falha de autenticação, seja token ausente, malformado, desconhecido,
  revogado, expirado ou de um criador que deixou de ser ADMIN, devolve o mesmo
  `401 INVALID_TOKEN`.
- O ator da importação é o ADMIN que criou o token, reconferido a cada uso.
- O limite `ingest-ip` (10 por minuto, rajada de 5) vale por IP **antes** de olhar o
  token. Depois dele vem o *expensive* de sempre.
- Na web: seção "Integração com a CI" no fim da página SAST/SCA, só para ADMIN.
- Na CI: o job `sbom` do `.github/workflows/build.yml` gera os três SBOMs e os
  publica como artefato. Com os segredos `VULNERA_URL` e
  `VULNERA_INGEST_TOKEN_API`/`_WEB`/`_MOBILE`, envia cada um para o **seu**
  projeto, porque a comparação é por projeto e ferramenta.

```bash
curl -X POST "$VULNERA_URL/api/code-imports/ingest"   -H "Authorization: Bearer $VULNERA_INGEST_TOKEN" -F "file=@semgrep.sarif"
```

Erros: `MISSING_FILE`/`MISSING_PROJECT_ID`/`INVALID_FILE_FORMAT`/`INVALID_CONTEXTS` (400),
`UNSUPPORTED_REPORT_FORMAT`/`UNSUPPORTED_SARIF_VERSION`/`IMPORT_TOO_LARGE`
(422), `FORBIDDEN` (403), `PROJECT_NOT_FOUND`/`IMPORT_NOT_FOUND`/`FINDING_NOT_FOUND`
(404), `FINDING_ALREADY_PROMOTED` (409).

**Dados:** `CodeScanImport` (cabeçalho e contadores da comparação) e
`CodeFinding` (achado + triagem), migration `20261113000000_add_code_scan_imports`,
mais `Vulnerability.sourceCodeFindingId` (único, `SetNull`). Camadas: rota →
`code-scan.factory.ts` → controller → `CodeScanService` → `CodeScanRepository`;
o parser (`utils/code-import.util.ts`) é puro.

## Segurança

- **Tenancy:** `companyId` sempre herdado do projeto; nunca é lido do request.
  O PENTESTER de outro projeto recebe 403 em importar, listar, ler, comparar,
  triar, rascunho e promover. CLIENT recebe 403 em todas as rotas. A lista
  global filtra por membro **no banco**.
- **Arquivo do usuário:** só `JSON.parse` e leitura de campos conhecidos, com
  textos cortados. O teto é de 10 MB e 5.000 achados, e acima disso a
  importação é **recusada**, não truncada. Nada é executado nem salvo em disco.
- **XSS:** nenhum texto do relatório vira HTML. Link externo só para `http(s)`:
  um `helpUri: "javascript:..."` aparece como texto. Isso tem teste.
- **Auditoria:** importar, triar e promover geram `AuditLog`.

## Validação com ferramentas reais (2026-11-13)

Relatórios gerados por **Semgrep 1.184.0** e **Trivy 0.76.2** (imagens Docker
oficiais) contra os projetos vulneráveis de propósito **OWASP NodeGoat**
(`c5cb68a`) e **OWASP Juice Shop** (`266448a`):

| Relatório | Achados | Severidade | Observação |
|---|---|---|---|
| NodeGoat · Semgrep SARIF | 35 | 7 altas · 27 médias · 1 baixa | 35 fingerprints únicos; 35 com CWE |
| NodeGoat · Semgrep SARIF **depois de corrigir os `eval`** | 29 | 4 altas · 24 médias · 1 baixa | 29 continuam, **6 resolvidos**, 0 novos |
| NodeGoat · Trivy CycloneDX | 93 (381 componentes) | 16 críticas · 59 altas · 15 médias · 3 baixas | 90 com versão corrigida, 89 com vetor CVSS |
| NodeGoat · Trivy SARIF | 93 | 11 · 47 · 26 · 9 | 93 SCA (inclusive `NSWG-ECO-*`) |
| Juice Shop · Semgrep SARIF | 71 | 20 altas · 48 médias · 3 baixas | — |
| Juice Shop · Trivy CycloneDX | 0 | — | o repositório não versiona lockfile: importa com **aviso**, sem parecer "nada vulnerável" |

O fluxo inteiro foi feito **pela interface** no navegador, como PENTESTER:
importar, triar (risco aceito com nota), promover SAST com vetor revisado,
reimportar depois da correção (triagem herdada, 6 resolvidos, a vulnerabilidade
promovida aparece para reteste), promover SCA com o vetor do NVD, PDF de 16
páginas, SBOM vazio, página global, aba do projeto, tema claro e 375 px. **Zero
erros de console.** As capturas estão em [`evidencias/sast-sca/`](evidencias/sast-sca/README.md).

### O que a validação real encontrou e corrigiu

| Problema | Correção |
|---|---|
| Semgrep OSS grava `"requires login"` como fingerprint, e as ocorrências se fundiam (35 → 22) | o fingerprint da ferramenta só vale quando distingue; senão, linha + ocorrência |
| Título do Semgrep saía como o id da regra | 1ª frase da mensagem quando a descrição curta e o nome não dizem nada |
| Regras `NSWG-ECO-*` do Trivy viravam SAST | SCA também pelo bloco `Installed Version:` |
| Versão corrigida vazia no SBOM do Trivy | `affects[].versions` "unaffected" ou o texto "Upgrade X to version Y" |
| Vetor 3.0 escolhido mesmo havendo 3.1 | v3.1 tem prioridade; 3.0 tem o prefixo convertido no rascunho |
| SBOM sem componentes parecia "0 vulnerabilidades" | aviso explicando o lockfile ausente |
| Recomendação do Semgrep trazia HTML e a propaganda "Enable cross-file analysis... sg.run/pro" | texto puro da ajuda, sem a linha promocional e descartada quando só repete a descrição |
| PDF: URLs longas passavam da margem; capa com "Empresa" e "Aplicação" trocados | tokens longos quebrados; a API devolve `companyName` e a ferramenta foi para o subtítulo |
| O "×" de fechar de todos os diálogos ficava abaixo da descrição, e não no canto | `.alvo-estendido { position: relative }` (CSS fora de camada, em `base.css`) vencia o utilitário `absolute`; a regra agora só vale para hosts não posicionados, e o painel do `Dialog` é `relative` |
| Guia de importação mais largo que a tela no celular | as linhas longas de comando alargavam o painel; `min-w-0` deixa o `<pre>` rolar |
| Teto de 300 nós do grafo passava em 3 (os ancestrais entravam na conta depois dos filhos) | o nó é contado ao entrar nele (teste com 400 achados) |
| Achado que aparecia ao ligar "falsos-positivos" nascia dentro de um arquivo recolhido | o que começa aberto é recalculado a cada filtro, mantendo as escolhas da pessoa |
| "Salvar nota" logo depois de mudar o status **desfazia a triagem** (AuditLog: `ACCEPTED_RISK → NEW` em 73 ms) | o controle de triagem guarda o último status confirmado pela API. **O mesmo componente atende o DAST, que também é corrigido** |

## Limites

- O Vulnera não executa a ferramenta nem confirma a exploração. A qualidade é
  a do relatório de origem.
- Achado de dependência indica uma versão vulnerável presente, não que o trecho
  seja alcançável.
- Os caminhos aparecem como a ferramenta os gravou (ex.: `/src/...` quando o
  Semgrep rodou num contêiner com o código em `/src`).
- Sem integração direta com CI (webhook/token por projeto) nem consulta
  própria a OSV/NVD para SBOM sem CVEs. Ver backlog `CODE-FUT-*`.
