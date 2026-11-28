<!-- SBOM do próprio Vulnera: o que foi inventariado, como foi gerado, como regenerar, o que ele mostra (vulnerabilidades e licenças), as correções feitas a partir dele e os limites; consumido pelo time, pela banca e por quem for manter a cadeia de suprimentos do projeto. -->

# SBOM — a lista de materiais do próprio Vulnera

> **Evidências:** [`docs/evidencias/sbom/`](evidencias/sbom/README.md) ·
> **Gerado em:** 2026-11-28, depois das correções da branch
> `fix/sbom-criticas-altas` · **Primeira geração:** 2026-11-27, sobre a `dev`
> em `54c6f36` (arquivos no commit `d1acb5e`)

> [!NOTE]
> **Resumo.** A primeira geração (27/11) mostrou 195 achados nos três
> artefatos, 16 deles críticos. Depois das correções (28/11) sobram **9 achados,
> nenhum crítico**. As 4 altas restantes estão aceitas com justificativa
> ([Correções aplicadas](#correções-aplicadas-2026-11-27-e-28)).

Um SBOM (*Software Bill of Materials*) é o inventário de tudo o que entra num
software: cada biblioteca, com versão, origem (`purl`) e licença. O Vulnera já
**consome** SBOMs dos clientes: importa CycloneDX no SAST/SCA
([`SAST_SCA.md`](SAST_SCA.md)) e transforma os componentes em sugestões de
inventário no Threat Intel ([`THREAT_INTEL.md`](THREAT_INTEL.md)). Este
documento trata do outro lado, o **SBOM do próprio Vulnera**: o que o projeto
carrega, quais vulnerabilidades conhecidas isso traz e como refazer o inventário.

## O que foi inventariado

Três SBOMs em **CycloneDX 1.7**, um por artefato entregue:

| Arquivo | Alvo | Como | Componentes | Achados em 28/11 (parser do Vulnera) | Em 27/11 |
|---|---|---|---|---|---|
| [`vulnera-api.cdx.json`](evidencias/sbom/vulnera-api.cdx.json) | imagem Docker `vulnera-tcc-api` | `trivy image` | 957 | 2 (1 alto, 1 médio) | 52 (7 críticos, 19 altos) |
| [`vulnera-web.cdx.json`](evidencias/sbom/vulnera-web.cdx.json) | imagem Docker `vulnera-tcc-web` | `trivy image` | 619 | 4 (1 alto, 3 médios) | 108 (7 críticos, 75 altos) |
| [`vulnera-mobile.cdx.json`](evidencias/sbom/vulnera-mobile.cdx.json) | `app/mobile/package-lock.json` | `trivy fs` | 599 | 3 (2 altos, 1 médio) | 35 (2 críticos, 19 altos) |

"Achados" são os números que o próprio Vulnera mostraria ao importar cada
arquivo: a contagem saiu de `parseCodeReport` (`app/api/src/utils/code-import.util.ts`),
que agrupa repetições e usa a **maior** severidade entre as notas de cada CVE
(ver [Validação](#validação)). O `--severity` do Trivy usa uma fonte só e
costuma mostrar menos altas.

Fora do inventário: as imagens de terceiros do `docker-compose.yml` (MySQL,
Redis, MailHog), que o projeto usa mas não constrói.

## Como foi gerado (e por quê)

### API e web: a imagem, não o lockfile

Os Dockerfiles de `app/api` e `app/web` copiam só o `package.json` e rodam
`npm install` **sem lockfile**. O `package-lock.json` da raiz (workspaces
`app/api` + `app/web`) está no `.gitignore`. Na prática, cada build resolve as
versões de novo, e nenhum lockfile do repositório descreve o que roda. O
inventário fiel é o da **imagem construída**: ela traz o `node_modules` que foi
de fato instalado, os pacotes do Alpine e o npm embutido na imagem base.

> [!NOTE]
> O SBOM anterior do Vulnera (2026-11-15, fixture
> `app/api/prisma/seeds/cenarios/fixtures/vulnera-trivy.cdx.json`, 391
> componentes e 47 vulnerabilidades) foi tirado do `package-lock.json` local.
> Em 27/11 esse lock estava **dessincronizado** do `package.json`
> (`npm ls` acusava `nodemailer` e `@types/nodemailer` faltando). Os números
> dos dois não são comparáveis: muda o método, muda o alvo e muda a base de
> vulnerabilidades.

### Mobile: o lockfile versionado

`app/mobile/package-lock.json` é versionado e o app não tem imagem Docker. Aqui
o lockfile **é** a fonte certa.

### As fixtures do seed ficam de fora

A imagem da API leva `app/api/prisma/` inteira, inclusive
`prisma/seeds/cenarios/fixtures/*.cdx.json` (SBOMs de demonstração). O Trivy
reconhece arquivos CycloneDX dentro da imagem e **incorpora os componentes
deles**. Na primeira geração, 390 dos 1.338 componentes e 48 dos 100 achados da
API vinham da fixture antiga, e não de dependências reais (por exemplo,
`undici@7.29.1`, quando a imagem tem `7.30.2`). Por isso a API é escaneada com
`--skip-dirs app/prisma/seeds`. A mesma armadilha vale para qualquer imagem
futura que carregue um `.cdx.json` ou `.spdx.json`.

### Ferramenta e base

| Item | Valor |
|---|---|
| Scanner | Trivy **0.76.2**, imagem oficial fixada por digest `aquasec/trivy@sha256:8f6bb947dbc528902e11f2f5be52f7b519f6a39d5d148f41166f2040499768fb` (mesma versão do SBOM de 15/11 e das evidências SAST/SCA) |
| Base de vulnerabilidades | trivy-db v2, atualizada em 2026-11-28 13:03 UTC (a de 27/11 era de 07:06 UTC) |
| Scanners ligados | só `vuln`. O de segredos fica desligado: ele leria arquivos como `.env` e não faz parte de um SBOM |
| Dependências de desenvolvimento | entram nas imagens, porque o `npm install` dos Dockerfiles instala tudo (Vite, ESLint, `@typescript-eslint`). No mobile, o Trivy deixa de fora o que o lockfile marca como `dev: true` (o ESLint, por exemplo) e mantém o que vem como `devOptional` (o TypeScript) |

## Como regenerar

Pré-requisito: a stack construída (`docker compose up -d --build`). Os comandos
abaixo são para Git Bash. No Windows, `MSYS_NO_PATHCONV=1` evita que o Git Bash
reescreva os caminhos `/out` e `/src` do container.

```bash
export MSYS_NO_PATHCONV=1
TRIVY="aquasec/trivy@sha256:8f6bb947dbc528902e11f2f5be52f7b519f6a39d5d148f41166f2040499768fb"
OUT="$(pwd -W)/docs/evidencias/sbom"   # em Linux/macOS: $(pwd)/docs/evidencias/sbom

# API — sem as fixtures do seed
docker run --rm -v //var/run/docker.sock:/var/run/docker.sock -v vulnera-trivy-cache:/root/.cache/ \
  -v "$OUT:/out" $TRIVY image --quiet --scanners vuln --skip-dirs app/prisma/seeds \
  --format cyclonedx --output /out/vulnera-api.cdx.json vulnera-tcc-api

# Web
docker run --rm -v //var/run/docker.sock:/var/run/docker.sock -v vulnera-trivy-cache:/root/.cache/ \
  -v "$OUT:/out" $TRIVY image --quiet --scanners vuln \
  --format cyclonedx --output /out/vulnera-web.cdx.json vulnera-tcc-web

# Mobile — o lockfile, montado só leitura
docker run --rm -v vulnera-trivy-cache:/root/.cache/ -v "$(pwd -W)/app/mobile:/src/app/mobile:ro" \
  -v "$OUT:/out" $TRIVY fs --quiet --scanners vuln --skip-dirs /src/app/mobile/node_modules \
  --format cyclonedx --output /out/vulnera-mobile.cdx.json /src/app/mobile
```

O volume `vulnera-trivy-cache` guarda a base de vulnerabilidades entre
execuções. Para ver a data da base usada: `docker run --rm -v
vulnera-trivy-cache:/root/.cache/ $TRIVY --version`.

Depois de regenerar, atualize as tabelas deste documento e os hashes em
[`evidencias/sbom/README.md`](evidencias/sbom/README.md). Um SBOM é uma foto
datada: a lista de componentes só muda com o código, mas a de vulnerabilidades
muda todo dia, junto com a base.

## O que o SBOM mostra (2026-11-28)

| Artefato | Pacote | Versão | Corrigido em | Severidade | CVEs | De onde vem | Situação |
|---|---|---|---|---|---|---|---|
| API e web | `minimatch` | 10.2.5 | 11.0.1 | Alta | 1 (`CVE-2026-118764`) | npm embutido na imagem (`/usr/local/lib/node_modules/npm`) | aceito |
| API e web | `glob` | 13.0.6 | 14.0.2 | Média | 1 | npm embutido na imagem | aceito |
| Web | `react-router` | 6.30.6 | 7.18.0 | Média | 2 | `react-router-dom` (dependência direta) | fora do escopo (média; correção só no major 7) |
| Mobile | `decode-uri-component` | 0.2.2 | 0.5.0 / 0.5.1 | Alta | 2 (`CVE-2026-118664`, `CVE-2026-45822`) | `expo-router` → `query-string` | aceito |
| Mobile | `glob` | 13.0.6 | 14.0.2 | Média | 1 | transitiva do `expo` | fora do escopo (média) |

Nenhum pacote do Alpine nem o binário do `esbuild` aparecem mais. O
`CVE-2026-85393` do `node-forge`, que em 27/11 não tinha correção, também saiu:
o `node-forge` 1.4.4 do lockfile novo não é mais apontado pela base.

### O que isso diz sobre a cadeia de suprimentos

- **Quase todo o risco vinha da imagem, não do código.** Em 27/11, 46 dos 52
  achados da API eram pacotes do Alpine e 83 dos 108 do web eram do binário Go
  do `esbuild`. Um `apk upgrade` no build e a troca do Vite resolveram a maior
  parte. O Dockerfile da API continua com um estágio só, então `python3`, `make`
  e `g++` seguem na imagem final (SBOM-FUT-02).
- **O web roda uma ferramenta de desenvolvimento em produção.** O container
  serve com `npx vite preview` (ADR-022), então as CVEs do Vite são do servidor,
  e não só do build. As do Vite 5 foram corrigidas com a troca de versão, mas a
  exposição continua (SBOM-FUT-03).
- **Ferramentas de lint e build vão para as imagens.** Como o `npm install`
  instala também as devDependencies, ESLint e `@typescript-eslint` estão nas
  duas imagens. Era de lá que vinha o `minimatch@9.0.9` (SBOM-FUT-05).
- **O próprio npm é dependência.** O `minimatch` e o `glob` que sobraram estão
  dentro do npm da imagem, não no `node_modules` do projeto.
- **Builds sem lockfile não se repetem.** A mesma tag pode gerar SBOMs
  diferentes em dias diferentes. Isso enfraquece o próprio SBOM como evidência
  do que foi entregue (SBOM-FUT-04). Exemplo desta branch: o Vite 7 aceita
  `esbuild ^0.27 || ^0.28`, o build no Docker pegou o 0.28.2 e o workspace
  local ficou no 0.28.1.

### Licenças

| Artefato | Licenças mais comuns | Sem licença declarada | Copyleft nas dependências da aplicação |
|---|---|---|---|
| API | MIT 692 · ISC 118 · Apache-2.0 36 · BSD-3 24 · BSD-2 18 | 8 | `jszip` (MIT **ou** GPL-3.0-or-later) |
| Web | MIT 405 · ISC 114 · Apache-2.0 25 · BlueOak-1.0.0 16 · BSD-2 15 | 3 | nenhuma |
| Mobile | MIT 508 · ISC 25 · Apache-2.0 12 · MPL-2.0 12 · BSD-2 11 | 1 (o próprio `package-lock.json`) | `node-forge` (BSD-3-Clause **ou** GPL-2.0-only) |

Os dois casos de copyleft têm licença dupla, e a opção permissiva vale. As
demais licenças GPL/LGPL das imagens (GPL-2.0-or-later, LGPL-2.1-or-later etc.)
são de pacotes do Alpine (toolchain e base), não de bibliotecas do código. Este
levantamento não substitui uma revisão jurídica.

## Correções aplicadas (2026-11-27 e 28)

Branch `fix/sbom-criticas-altas`, a partir da `dev` em `54c6f36`. Pedido:
corrigir as críticas e as altas sem quebrar o projeto.

| Frente | O que mudou | Validação |
|---|---|---|
| Alpine (API e web) | `apk upgrade --no-cache` nos dois Dockerfiles | Imagem da API: Alpine 3.24.4, `docker-cli` 29.9.3, `python3` 3.14.10, `zlib` 1.4, `libssl3`/`libcrypto3` 3.5.9-r1, `libexpat` 2.11.0. Nenhum `pkg:apk` nos SBOMs de 28/11 |
| Web: Vite | `vite` 5.4.21 → 6.4.6 → **7.3.8**. O Dockerfile dá `chown` em `node_modules/.vite-temp/`, onde o Vite 6+ grava o config compilado (sem isso o container caía com `EACCES` como usuário `vulnera`) | Ver a linha abaixo |
| Web: `esbuild` | Sai sozinho com o Vite 7. O Vite 6 só aceita `esbuild ^0.25`, e todo 0.25.x (e o 0.26.0) vem compilado com Go 1.23.12: o `@esbuild/linux-x64@0.25.12` dá 61 entradas no Trivy. O 0.28.2 (Go 1.26.5) dá 0. O Vite 7 aceita `^0.27 \|\| ^0.28` oficialmente, então a correção não precisou de override fora do intervalo | `vite build` OK. Lint com 0 erros e os 9 avisos de antes. Contraste OK. Vitest 865/865 nos testes versionados. Dev server responde e transforma o `main.tsx`. Container: `vite` 7.3.8 + `esbuild` 0.28.2, `/` e `/login` com 200, CSP e `X-Frame-Options` presentes |
| API: `prisma` | `overrides` `effect` 3.22.1 e `deepmerge-ts` 8.0.0 (o `prisma` 6.19.3, última 6.x, fixa as vulneráveis), na raiz e em `app/api` | `prisma generate`/`validate`, build, Jest unitário 34/34 suítes e 456/456 testes. Container saudável, 24 migrações conferidas, login e listagem |
| API: `uuid` | `overrides` `exceljs` → `uuid` 11.1.1 (o `exceljs` 4.4.0, última, pede `uuid` ^8; usa só `require('uuid').v4`, que o `uuid` 11 mantém em CommonJS) | Planilha com formatação condicional `dataBar` (único ponto do `exceljs` que chama `uuidv4`) gravada e relida com `uuid` 8.3.2 e com 11.1.1: o `sheet1.xml` sai idêntico (fora o GUID) e a releitura é igual. No container: `npm explain uuid` mostra o override, e `GET /api/vulnerabilities/export.xlsx` logado devolve 200 com XLSX válido de 5 abas. O export do Vulnera não usa `dataBar` |
| API e web: lint | `@typescript-eslint/parser` e `eslint-plugin` 7.18 → **8.74** (aceita ESLint 8.57 e TypeScript < 6.1; a API usa 6.0.3). Some o `minimatch@9.0.9` | Lint igual ao de antes, sem mudar a config: API com os 4 erros já registrados (`graph-comment.model.ts`, `memory-job-queue.ts`), web com 0 erros e 9 avisos. `tsc` da API sem erro. Jest unitário 34/34 e 456/456 |
| Mobile | `npm update` no lockfile (`shell-quote` 1.12.0, `source-map-js` 1.2.4, `node-forge` 1.4.4, `brace-expansion` 5.1.0, `follow-redirects` 1.16.3, `compression` 1.8.2) e `overrides` com escopo: `xcode` → `uuid` 11.1.1; `@expo/fingerprint` e `glob@13` → `minimatch` 11.0.1 | `npm ci` limpo, `npm ls` sem erro, lint OK, `expo export` web e android OK. Typecheck falha só em `app/mobile/output/**` (cópias de páginas do web versionadas ali), **igual na versão anterior**, pré-existente (SBOM-FUT-07) |

Críticas + altas pelo parser do Vulnera: API **26 → 1**, web **82 → 1**,
mobile **21 → 2**. Críticas: **16 → 0**.

### Aceitos sem correção

- **`minimatch@10.2.5` (alta) e `glob@13.0.6` embutidos no npm das imagens.**
  O npm 11 e o 12 trazem as mesmas versões. Tirar o npm da imagem quebra o
  `npx` do `CMD` e os seeds via `docker compose exec`.
- **`decode-uri-component` 0.2.2 (2 altas) no mobile.** A 0.5 é só ESM e o
  `query-string` faz `require` dela: com o override, o app quebra com
  `decodeComponent is not a function`.

### Observações das correções

- Os `overrides` ficam em dois lugares: no `package.json` da raiz (o workspace
  local) e no de cada app, porque os Dockerfiles usam `app/api` e `app/web` como
  raiz do npm, sem lockfile.
- As 2 falhas que aparecem ao rodar o Vitest do web nesta máquina estão em
  `src/components/findings/findings-table.test.tsx`, arquivo local **não
  versionado** e fora desta branch. Pelo mesmo motivo, o `npm run build` do web
  só passa sem o `e2e/exposure-remediation-lifecycle.spec.ts` local (o
  `vite build` sozinho passa).
- Em 27/11, com o Vite 5 e com o Vite 6, 5 dos 865 testes do Vitest falhavam
  sob carga; os que falhavam mudavam a cada rodada e passavam isolados. Na
  rodada de 28/11 não houve falha nos testes versionados.

## Antes das correções (2026-11-27)

Retrato da primeira geração, sobre a `dev` em `54c6f36`. Os três arquivos estão
no commit `d1acb5e` (`git show d1acb5e:docs/evidencias/sbom/vulnera-web.cdx.json`).

| Artefato | Origem | Críticos | Altos | Médios | Baixos | Total |
|---|---|---|---|---|---|---|
| API | Pacotes do Alpine (`apk`) | 7 | 14 | 25 | – | 46 |
| API | Dependências da aplicação (`/app/node_modules`) | – | 4 | – | – | 4 |
| API | npm embutido na imagem | – | 1 | 1 | – | 2 |
| Web | Binário Go do esbuild (`@esbuild/linux-x64`) | 6 | 70 | 7 | – | 83 |
| Web | Dependências da aplicação | – | 4 | 8 | – | 12 |
| Web | Pacotes do Alpine | 1 | – | 10 | – | 11 |
| Web | npm embutido na imagem | – | 1 | 1 | – | 2 |
| Mobile | Dependências da aplicação | 2 | 19 | 12 | 2 | 35 |

| Artefato | Pacote | Versão | Corrigido em | Maior severidade | CVEs | De onde vem |
|---|---|---|---|---|---|---|
| API | `docker-cli` | 29.8.2-r1 | 29.9.3-r0 | Crítica | 16 | `apk add` do Dockerfile (o DAST fala com o Docker) |
| API | `python3`, `python3-pyc`, `pyc`, `python3-pycache-pyc0` | 3.14.8-r0 | 3.14.10-r0 | Crítica | 3 cada | `apk add python3 make g++` (compilar dependências nativas) |
| API | `libexpat` | 2.9.0-r0 | 2.11.0-r0 | Alta | 7 | dependência do `python3` |
| API e web | `zlib` | 1.3.2-r1 | 1.4-r0 | Crítica | 1 | base `node:22-alpine` |
| API e web | `libcrypto3`, `libssl3` | 3.5.9-r0 | 3.5.9-r1 | Média | 5 cada | base `node:22-alpine` |
| API | `effect`, `deepmerge-ts` | 3.21.0, 7.1.5 | 3.22.1, 8.0.0 | Alta | 1 cada | `prisma` → `@prisma/config` |
| API | `uuid` | 8.3.2 | 11.1.1 | Alta | 1 | `exceljs` |
| API e web | `minimatch` | 9.0.9 | 11.0.1 | Alta | 1 | `@typescript-eslint/parser` (lint, devDependency instalada na imagem) |
| Web | `stdlib` (Go) | v1.20.12 | um `esbuild` compilado com Go recente | Crítica | 82 | binário do `esbuild@0.21.5`, compilado com Go 1.20 |
| Web | `golang.org/x/sys` | v0.0.0-2022… | 0.44.0 | Média | 1 | mesmo binário do `esbuild` |
| Web | `vite` | 5.4.21 | 6.4.4, 7.3.7 ou 8.1.6 (nenhuma na série 5) | Alta | 8 | devDependency direta; o container serve com `vite preview` |
| Web | `react-router` | 6.30.6 | 7.18.0 | Média | 2 | `react-router-dom` (dependência direta) |
| Web | `esbuild` | 0.21.5 | 0.25.0 | Média | 1 | `vite` 5 |
| API e web | `minimatch@10.2.5`, `glob@13.0.6` | – | 11.0.1, 14.0.2 | Alta / Média | 1 cada | npm embutido na imagem (`npm install -g npm@11`) |
| Mobile | `shell-quote` | 1.10.0 | 1.11.0 | Crítica | 1 | `react-native` → `react-devtools-core` |
| Mobile | `source-map-js` | 1.2.1 | 1.2.2 | Crítica | 1 | `expo` → `metro-config` → `postcss` |
| Mobile | `node-forge` | 1.4.0 | 1.4.3 corrige 20; `CVE-2026-85393` sem correção | Alta | 21 | `expo` → `@expo/cli` |
| Mobile | `brace-expansion`, `follow-redirects`, `decode-uri-component`, `minimatch`, `uuid@7.0.3`, `compression` | – | 5.0.12, 1.16.2, 0.5.1, 11.0.1, 11.1.1, 1.8.2 | Alta | 1 a 3 | transitivas do `expo`, `axios` e `expo-router` |

A coluna "Corrigido em" mostra a menor versão que corrige **todas** as CVEs
daquele pacote, segundo o Trivy. O detalhe por CVE está nos arquivos, no campo
`recommendation`.

## Importar no próprio Vulnera

Os três arquivos são CycloneDX com a seção `vulnerabilities`, dentro dos limites
da importação (10 MB, 5.000 achados). Dá para importar cada um num projeto pelo
fluxo normal do SAST/SCA ([`SAST_SCA.md`](SAST_SCA.md#como-usar)). Os
componentes viram sugestões de inventário no Threat Intel, como na evidência de
15/11 ([`evidencias/threat-intel/`](evidencias/threat-intel/README.md)).

Os arquivos de 28/11 não geram nenhum aviso no parser. Os de 27/11 da API e do
web avisavam que havia vulnerabilidades sem `ratings` (CVEs recentes sem nota
no Trivy, que entram como MÉDIA até a triagem, comportamento documentado no
SAST/SCA).

## Segurança

- **Sem segredos no SBOM.** Só o scanner `vuln` roda. Nos três arquivos não há
  variáveis de ambiente da imagem, caminhos da máquina local nem credenciais.
- **O que é público por natureza.** O SBOM da API traz o campo `supplier` dos
  pacotes do Alpine, com nome e e-mail do mantenedor do pacote no índice
  público do Alpine. É metadado padrão do pacote, não dado do projeto.
- **O que ele revela.** Um SBOM publicado mostra a um atacante exatamente quais
  versões vulneráveis existem. Ele é versionado aqui porque o repositório é do
  TCC e as vulnerabilidades são de bibliotecas públicas. Num produto real, ele
  iria para um artefato com acesso controlado.

## Validação

- **Parser do Vulnera.** Os três arquivos passaram por `parseCodeReport` (o
  mesmo código da importação), sem erro e sem aviso. As contagens de achados e
  componentes das tabelas saíram dele, e a divisão por origem foi conferida
  contra os totais do parser (2, 4 e 3; em 27/11, 52, 108 e 35).
- **Fixtures do seed.** Nenhum componente da API sai do caminho
  `prisma/seeds` (em 27/11, antes do `--skip-dirs`, eram 390).
- **Versões reais.** Dentro dos containers de 28/11: `vite` 7.3.8 e `esbuild`
  0.28.2 no web, `npm explain uuid` com `uuid@11.1.1 overridden` na API, e
  nenhum `minimatch@9` no disco das duas imagens (só 3.1.5, 5.1.9, 10.2.5 do
  npm e 11.0.9).
- **Código das imagens.** As imagens de 28/11 (`vulnera-tcc-api`
  `sha256:d71fbace9e1d…`, `vulnera-tcc-web` `sha256:09d01f49d442…`) foram
  construídas da `fix/sbom-criticas-altas` com as mudanças de `package.json` do
  commit que traz esta versão do documento.
- **Não validado:** a importação pela interface (para não misturar o SBOM do
  Vulnera com os dados da demonstração) e o web com Vite 7 aberto no navegador:
  o container foi conferido por HTTP (status, CSP, cabeçalhos), não pela
  interface.

## Limites

- É uma foto de 2026-11-28. Sem geração na CI, envelhece a cada dia (a
  automação ficou como `SBOM-FUT-01`).
- O componente raiz das imagens é a imagem (`pkg:oci`), não o projeto. Os
  pacotes que o Trivy lê do `node_modules` da imagem (`node-pkg`) vêm **sem
  grafo de dependências**. Para API e web, a coluna "De onde vem" foi conferida
  com `npm ls` e `npm explain` dentro dos containers. No container da API,
  `NODE_ENV=production` faz o `npm ls` esconder as devDependencies, embora elas
  estejam no disco: use `npm explain <pacote>@<versão>`. No Alpine e no mobile,
  a coluna vem do grafo do próprio SBOM.
- A severidade é a do Trivy (GHSA, NVD e base do Alpine). Nenhuma CVE daqui foi
  triada: alcance, exploração e contexto continuam em aberto (TI-FUT-05).
- Imagens de terceiros do compose (MySQL, Redis, MailHog) não foram
  inventariadas.
