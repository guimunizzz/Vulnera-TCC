# ROADMAP_PROMPTS.md — Prompts de execução por fase

> **v4 · 2026-08-03.** Substitui a versão por sprints (8 sprints de 2 semanas, tarefas divididas entre Guilherme e Iann). Agora é **execução solo-delegada**: Rafael supervisiona, Claude Code implementa tudo — backend e frontend.
>
> **Como usar:** abra o Claude Code **na raiz do repositório** e cole o prompt da fase. Cada prompt é autocontido. Se a sessão morrer no meio, cole o **mesmo** prompt — ele lê o `PRD_VIVO.md`, descobre onde parou e continua.
>
> **Entrega: 25/10/2026.** 12 semanas, 6 fases, sem buffer.

---

## Adesão B2B, equipes e segurança de tenants · ✅ Concluída em 2026-11-25, validação local com ressalvas

A mesma aprovação habilita a criação da empresa, do OWNER e da assinatura inicial na ativação. A gestão de equipes delega ao OWNER apenas membros da própria empresa. A API revalida identidade persistida, e a wave exercita autorização e concorrência com dois tenants.

### Histórico

2026-11-25 · Branch `feat/unified-onboarding-tenant-security` a partir de `db91b70`, fundação local `fd4f7a0`. Integração local por commits de responsabilidade. A publicação e as jornadas reais aguardam revisão. Contratos, evidências e desvios da validação no [relatório da wave](UNIFIED-B2B-TENANT-SECURITY.md).

✅ Refinamento local concluído em 2026-11-27 na mesma branch. Central de solicitações, isolamento de sessão e tratamento de acesso direto conferidos em testes focais. A rodada completa no Chrome segue no [roteiro da wave](UNIFIED-B2B-TENANT-SECURITY.md#roteiro-para-a-rodada-autorizada-no-chrome). Publicação e PR aguardam autorização.

## Issue #51 — Etapa 7 · ✅ Validada localmente com ressalvas em 2026-11-25

### Objetivo e contrato do cutover

Substituir o cadastro público direto pelo pedido de acesso e permitir a retomada
do onboarding por usuários ativados sem Company/assinatura. `/api/auth/register`
foi removido (404) e `/register` direciona para `/request-access`. Preservar
login, refresh, logout, ativação transacional, autorização e catálogo de planos.
Company e OWNER são criados com CAS na mesma transação; pedido PENDING do mesmo
plano é reaproveitado, plano diferente recebe 409, e pedido e auditoria ficam
juntos. `GET /api/subscriptions/onboarding-status` é exclusivo do CLIENT OWNER
da própria empresa; `/current` continua disponível apenas para assinatura ACTIVE.
O login deve retomar sem Company/assinatura, com estado PENDING apresentado na
interface. CNPJ continua opcional; aprovação da assinatura é uma decisão
separada da aprovação de acesso.

Exigir hostname e action reais no Siteverify; production agora exige ambos e a
secret fica somente no runtime da API. SMTP externo é trabalho de deploy, não
evidência local desta etapa.

### Checkpoints e gates de evidência

1. Revisar diff da Etapa 7 e preservar os contratos acima; mudanças de código
   pertencem aos owners de API/Web, sem ampliar este recorte por defeitos fora
   de escopo.
2. Fechar validações API/Web focais e regressões, registrando os avisos/falhas
   que permanecerem. API TSC PASS, lint retém dois imports antigos; Auth+Company
   21/21. Full API: 72 suítes, 65 PASS/7 FAIL; 1064 testes PASS/46 FAIL em
   967 s. Reteste das 7: 6/7 suítes e 231/233 testes PASS; em `e5e353c`, o
   harness isolado reproduziu os mesmos dois timeouts de `zap-runner`, sem
   alteração DAST. São 71/72 suítes distintas PASS; não somar contagens de
   testes sobrepostas. Web TSC+Vite PASS, lint 0 erros/9 warnings, contraste
   132/132. Docker Web/API PASS final; Rollup 4.68.5 e CSS scoped servidos.
   Web completa, baixa concorrência: 87 arquivos, 85 PASS/2 FAIL e 708/710
   testes. O finding de nome acessível Code Import é preexistente da `dev`
   antiga e será verificado pós-`dev`; onboarding focal passou 11/11 após
   sincronizar o clique e ADMIN focal 6/6. Playwright mock 9/11 original; CA-01
   e CA-09 passaram separados (2/2), sem transformar a execução original em
   11/11. E2E real de
   projeto 1/1; Vitest focal `/register` 2/2; `min-h-touch` 44 px passou escala.
3. Stack Docker isolada API/Web PASS final; smoke HTTP separado confirma
   registro legado 404, acesso anônimo às rotas admin/empresa 401 e CAPTCHA
   ausente 400. Smoke Chrome de produção isolada confirmou CTA e
   `/register` → `/request-access`, sem POST observado. Padding dos quatro
   inputs sem prefixo computou 12 px em viewport 390 px e 16 px em 1440 px;
   login preservou prefixo e altura 42 px. O E2E real de projeto passou 1/1
   após ajuste do seletor de senha; CLIENT foi provisionado exclusivamente, sem
   regressão de role.
4. Prova manual do widget Turnstile real em stack isolada nova registrada. Prova
   recebida na porta 8186: interface mostrou widget em sucesso e solicitação
   recebida; MySQL agregado indicou `PENDING_EMAIL_VERIFICATION`,
   `VERIFICATION_ISSUED` e zero Users; MailHog recebeu uma verificação.
   Confirmação de e-mail respondeu 200, pedido entrou na fila elegível e
   aprovação ADMIN respondeu 200/`APPROVED`; MailHog recebeu um convite. A
   ativação, login e retomada do onboarding foram concluídos pela UI. Estado
   agregado: `ACTIVATED`, convite usado, uma sessão, um User CLIENT/OWNER, uma
   Company sem CNPJ e Subscription `PENDING_APPROVAL` para o plano escolhido.
   Nenhum endereço, secret, token, usuário ou payload foi copiado. O owner
   aplicou padding 12–16 px a quatro inputs sem prefixo, preservando login;
   TSC e build Vite passaram.
5. O código da Etapa 7 foi implementado em `53d142e`; canários e provas
   pré-integração foram aprovados pelos owners. Merge local concluído em
   `822fa21` (pais `828ec6a` + `effd32a`); branch publicada e
   Rastreabilidade remota: [PR #83](https://github.com/guimunizzz/Vulnera-TCC/pull/83).
   Este registro não afirma merge remoto ou fechamento da Issue.
   O baseline anterior `95f3252` continha três commits SAST/SCA, preservados no BACKLOG. Web
   pós-`dev`: Docker build, TSC, lint focal e contraste 132/132 PASS; Vitest 17
   arquivos, 122/125 na rodada inicial e 124/125 distintos após dois timeouts
   aprovados isoladamente. A falha Code Import/Security Graph foi reproduzida
   na base pura `effd32a` (7/8), com os arquivos iguais byte a byte à `dev`.
   Compose DEV/real PASS; secret somente na API, sem literal no diff. Lint API
   focal PASS; global conserva dois args unused herdados de `memory-job-queue.ts`
   (igual à `dev`). API pós-`dev`: Docker build, TSC, Prisma generate, lint focal
   e migrate deploy 23/23 em schema novo restrito passaram; `prisma validate`
   passou e `migrate status` indicou 23 atualizadas. Jest inicial 20/21 suítes,
   338/339; reteste final 1/1 suíte, 9/9 testes, exit explícito Jest 0/Docker 0.
   Asserções distintas finais: 21/21 suítes, 339/339 testes. Lint global mantém
   dois args unused herdados de `memory-job-queue.ts`; `npm install` reportou
   12 advisories (8 moderate/4 high), sem `audit fix`. SMTP externo, Turnstile
   em produção e deploy não foram exercitados. Não há fechamento remoto
   registrado.

### Histórico — Issue #51, Etapa 7 (validação local com ressalvas)

- 2026-11-25: código de cutover/onboarding implementado em `53d142e`; merge local
  concluído em `822fa21` (pais `828ec6a` + `effd32a`); branch publicada e
  Rastreabilidade remota: [PR #83](https://github.com/guimunizzz/Vulnera-TCC/pull/83).
  Evidências
  registradas são pré-integração. A suíte API completa e o reteste têm
  interseção: 65/72 suítes e 1064/1110 testes na primeira execução; reteste
  6/7 suítes e 231/233 testes, com dois timeouts do `zap-runner` reproduzidos no
  controle `e5e353c`; 71/72 suítes distintas PASS, sem somar testes. Web
  708/710; onboarding 11/11, ADMIN 6/6, mock 9/11 e CA-01/CA-09 separados 2/2.
  Smoke/Docker/canários e prova manual até Subscription PENDING_APPROVAL foram
  confirmados antes da integração. Validação local concluída com ressalvas. O
  registro de abertura da PR e o estado remoto são consultáveis em [PR #83](https://github.com/guimunizzz/Vulnera-TCC/pull/83).
  [Registro](SECURITY-AUTH-ETAPA-7.md).
- 2026-11-25, atualização Web pós-`dev`: Docker build, TSC, lint focal e
  contraste 132/132 passaram. Vitest em 17 arquivos/125 testes: 122/125 na
  rodada inicial; dois timeouts passaram isoladamente, total 124/125 distintos.
  A falha Code Import/Security Graph reproduziu em `effd32a` puro (7/8); os
  arquivos CodeImport/grafo são byte a byte iguais à `dev`. Compose config
  DEV/real passou, secret somente na API, sem literal no diff. Lint API focal
  passou; global falha nos dois args unused de `memory-job-queue.ts`, iguais à
  `dev`. API build/TSC/Prisma generate/lint focal/migrate 23/23 e `prisma
  validate` passaram; `migrate status` indicou 23 atualizadas. Jest inicial
  20/21 suítes, 338/339; reteste final 1/1 suíte, 9/9 testes, exit explícito
  Jest 0/Docker 0. Total distinto: 21/21 suítes, 339/339 testes. `npm install`
  reportou 12 advisories (8 moderate/4 high), sem `audit fix`; SMTP externo,
  Turnstile em produção e deploy não foram exercitados. Sem fechamento remoto
  registrado.
- 2026-11-19: contrato de cutover, baseline parcial e prova manual até
  ativação/login/onboarding e resultados confirmados antes da integração
  registrados em [`SECURITY-AUTH-ETAPA-7.md`](SECURITY-AUTH-ETAPA-7.md).
  `origin/dev` observado em `95f3252` com três commits SAST/SCA; só BACKLOG
  sobrepunha arquivos naquele marco. Canários aprovados; sem integração/merge. Web
  708/710; onboarding focal 11/11 e ADMIN 6/6; Playwright mock 9/11, com CA-01/
  CA-09 passando separados (2/2), não 11/11 agregado. Este marco não é aceite
  da etapa nem fechamento da issue.

---

## Issue #51 — Etapa 6 · ✅ Concluída em 2026-11-18 (aprovada com ressalvas)

Integrar à interface web os fluxos de ativação e revisão ADMIN. Abrange
componentes e páginas, rotas, CTAs, sidebar e onboarding, seguindo as APIs
existentes. O cadastro `/auth/register` e o cutover legado não fazem parte deste
recorte. As evidências de Playwright com mocks validam a UI isoladamente e não
devem ser apresentadas como teste full-stack.

Validação focal recebida: 101/101 testes distintos em 19 suítes — A 32/32 em 7
suítes (primeira rodada 30/32; repetição somente das três afetadas 14/14 em
25 s), clientes HTTP ADMIN+ativação 6/6 em 2, ativação UI 9/9, ADMIN UI 6/6 e
integração central D 48/48 em 8 suítes (59,29 s). Não houve suíte global/API.
Lint A16, B/C10, D16 e E2 PASS; contraste 132 pares, zero falhas, 77 primitivos;
21 hashes do backend comparados sem diferenças. `npm run build` falhou com
TS2688 ambiental por tipos herdados incompletos. TSC focal com
`--typeRoots ./node_modules/@types` passou após correção do fixture E e `vite
build` passou (2.892 módulos, 1m32s). Playwright iniciou 11 casos no Chrome
instalado contra Vite isolado, com APIs mockadas e sem backend real; as duas
tentativas anteriores foram interrompidas por defeitos das fixtures, já
corrigidos. Resultado E2E final pendente. Trusted RPC do Chrome não conectou.
Playwright só comprova UI, não full-stack. Não concluir antes do resultado E2E.

### Histórico — Issue #51, Etapa 6 (concluída em 2026-11-18; iniciada em 17/11)

- Owners A/B/C: validações focais acima recebidas; correções de teste A reportadas completas.
- Owner D integrou rotas, CTAs, sidebar, login/onboarding; testes centrais 48/48.
- Owner E executou E2E mockado de UI: 8/11 PASS, três casos sem PASS final após rerun interrompida.
- [Acompanhamento e limites](SECURITY-AUTH-ETAPA-6.md).

---

## Issue #51 — Etapa 5 · ✅ Concluída em 2026-11-17

Validar publicamente convites aprovados e ativar a conta consumindo o convite
uma única vez, criando o `User` e encerrando `AccessRequest` na mesma transação.
Endpoints públicos `POST /api/account-activation/validate` e
`POST /api/account-activation/activate`; sem PII na validação, com `no-store`,
limites independentes por operação/IP/hash de token, e respostas neutras para
convites sem elegibilidade. A validação é consultiva; somente a ativação decide
sob locks e hora atual. Sem migration/schema, alteração de `AuthService`,
`Company`, `Subscription`, JWT ou sessão nesta etapa. `/auth/register` segue
ativo; cutover e UI ficam fora do escopo. Login, refresh e logout existentes
após ativação passaram na suíte HTTP. Contratos e evidências em
[`SECURITY-AUTH-ETAPA-5.md`](SECURITY-AUTH-ETAPA-5.md).

Build, lint focal, 36/36 testes focais da etapa, matriz final de domínio 23/23 e execução completa API (70/70 suítes, 1152/1152 testes) passaram. A suíte completa foi executada antes dos dois casos finais; 1152 é o total da execução completa, sem somar os casos focais adicionais. Cobertura dos dois services: 84,68% statements, 76,62% branches, 93,33% functions e 94,25% lines. A etapa está concluída no recorte, aprovada com ressalvas.

### Histórico — Issue #51, Etapa 5 (concluída, 2026-11-17)

- Branch/worktree de integração: commit local `44feabe` com pais `27d7b59` e
  `aafbc2b`; sem push. Ownership de documentação: PRD, backlog, ADR-057,
  changelog e relatório da Etapa 5.
- Build/lint focal, 36/36 testes da etapa, domínio final 23/23 e 70/70 suítes/1152 testes completos passaram; a suíte completa antecedeu os dois casos adicionais. Branch/worktree de integração `integration/issue51-dev-20261117`; PR não aberta; data 2026-11-17.
- Desvios/limites: uma asserção canário antiga da própria Issue #51 foi ajustada
  em teste; full API usou override process-local de timeout DAST; lint global
  conserva dois imports antigos; sem UI/cutover. [Relatório](SECURITY-AUTH-ETAPA-5.md).

---

## Issue #51 — Etapa 4 · ✅ Concluída em 2026-10-23

Implementar fila administrativa de `AccessRequest`, decisões de aprovação/rejeição
e reenvio de convite. Rotas somente para ADMIN com JWT, limiter autenticado,
`requireRole("ADMIN")` e revalidação do papel persistido. Factory Method e
`routes/routes.ts` como único ponto de registro. Sanitizar todos os DTOs; nunca
retornar token/hash. Aprovação e preparo do convite devem compartilhar a
transação; SMTP ocorre após commit. Consultas/rejeição não podem exigir env SMTP.

Não criar User/JWT/Company/Subscription, não consumir convite nem migrar o
cadastro legado. Sem schema/migration: registrar transições de estado em
`AccessRequestEvent` e eventos `ISSUED`/`REISSUED`/`DELIVERY_FAILED` no AuditLog,
pois o CHECK de `AccessRequestEvent` não permite os eventos de convite. Validar
com suites de consulta/autorização, decisões, convite e HTTP, build/lint e banco
descartável identificado conforme ownership. Relatório inicial e contratos em
`SECURITY-AUTH-ETAPA-4.md`; build, lint focal, Prisma e Jest completo passaram:
57/57 suítes, 995/995 testes, 454,05 s. Coverage dos quatro services: 88,26%
statements, 68,49% branches, 96,77% functions e 95,03% lines.

### Histórico — Issue #51, Etapa 4 (2026-10-23)

- Branch: `refactor/security-auth-gated-access`; PR não aberta. Merge de
  `origin/dev` concluído em `9f7e23a` (pais `c9f731f` e `44f9c58`); Etapas 2–4
  reunidas em commit local separado, sem push. Os três outputs das Issues #19/#20
  ficaram fora da consolidação.
- Ownership, contratos e desvios: [relatório](SECURITY-AUTH-ETAPA-4.md).
- Validação: 57/57 suítes, 995/995 testes, exit 0; build, lint focal e Prisma
  validate/generate também aprovados. `npm run check` continua exit 1 por dois
  imports anteriores antes de Jest; a suíte passou separadamente.
- Ressalvas: branches dos quatro services 68,49%; sem outbox; cadastro legado
  permanece ativo e cutover/ativação estão na Etapa 5+.

---

## Issue #51 — Etapa 3 · ✅ Concluída em 2026-10-23

Expor o fluxo de solicitação pública por `POST /api/access-requests`, reenvio
por `POST /api/access-requests/resend-verification` e confirmação por
`POST /api/access-requests/verify-email`. Usar Factory Method e o centralizador
de rotas; exigir Turnstile fail-closed em solicitação/reenvio e limites próprios
que continuem ativos com o limiter global desligado. Pedido/reenvio precisam
ter status/corpo neutros idênticos; confirmação nunca retorna detalhes do pedido.
Não alterar cadastro/login existentes, schema ou endpoints admin/ativação.

Antes de código, registrar o Ownership Registry em
`SECURITY-AUTH-ETAPA-3.md`. Conferir schema e contratos dos services existentes;
validar SMTP por harness local autorizado, nunca inferir inbox real. Encerrar
com testes HTTP/service/proteção, build/lint e banco descartável identificado;
documentar os resultados observados, falhas ambientais e limites. Manter a
colisão de numeração ADR-047 registrada e sem renumeração naquele marco histórico. Na integração de 2026-11-17, a decisão de acesso passou a ADR-056 naquele marco e foi renumerada para ADR-057 em 2026-11-25; o ADR-047 de exportação foi preservado.

### Histórico — Issue #51, Etapa 3 (2026-10-23)

- Branch: `refactor/security-auth-gated-access`; no encerramento da Etapa 3,
  merge local de `origin/dev` permanecia aberto (`MERGE_HEAD=44f9c58`). Foi
  concluído posteriormente na Etapa 4 em `9f7e23a`; sem push ou PR.
- Ownership exclusivo, decisões e limitações: [relatório da Etapa 3](SECURITY-AUTH-ETAPA-3.md).
- Validação: build aprovado; Jest completo **53/53 suítes, 960/960 testes**.
  Coverage dos três services do recorte: 91,52% statements, 80% branches,
  93,33% functions e 94,87% lines. Smoke MailHog executado duas vezes,
  11/11 por rodada e 24 mensagens confirmadas.
- Desvios/limites: `npm run check` para no lint por dois imports antigos em
  `vulnerability.service.ts:46` e não executa Jest; a suíte passou separada.
  Não houve chamada real à Cloudflare. Cadastro legado e corrida entre tabelas,
  tempo constante e outbox permanecem fora do recorte. Naquele marco a colisão
  ADR-047 permanecia sem renumeração; a integração posterior a resolveu movendo
  a decisão de acesso para ADR-056 naquela integração (hoje ADR-057 após a
  renumeração de 2026-11-25). Etapa 4 não iniciada.

## Issue #51 — Etapa 2 · ✅ Concluída em 2026-10-22

Recorte atual: emissão/reenvio e confirmação de e-mail de `AccessRequest`, com
configuração SMTP, adapter e eventos de entrega. Não inclui endpoints HTTP,
frontend, revisão administrativa, convite/ativação, criação de User/JWT, nem
mudança no cadastro público. Consulte [relatório e ownership](SECURITY-AUTH-ETAPA-2.md).

Emissão inicial, reenvio e confirmação de e-mail de `AccessRequest`, com
configuração e adapter SMTP. Não inclui endpoints HTTP, frontend, revisão
administrativa, convite/ativação, criação de User/JWT nem mudança do cadastro
público. Suíte completa API **46/46 suítes, 844/844 testes PASS**; build,
lint focal, Prisma e migrations também aprovados em banco descartável. `npm run
check` continua bloqueado por dois imports antigos; o Jest desse script não
rodou. Veja [relatório e ownership](SECURITY-AUTH-ETAPA-2.md).

## Histórico — Issue #51, Etapa 2 (2026-10-22)

- Branch: `refactor/security-auth-gated-access`, HEAD inicial `0e0c59b`.
- PR/commit/push: não realizados; pronta para revisão e consolidação.
- Ownership exclusivo por agente, contratos, resultados e limites:
  `docs/SECURITY-AUTH-ETAPA-2.md`.
- Validação: 46/46 suítes, 844/844 testes, exit 0; instalação inicial resolvida
  pelo diagnóstico do Arborist e `--prefer-dedupe`.
- Desvios/limites: check global ainda aponta dois imports anteriores; SMTP
  exercitado apenas por fixture local, sem provedor externo ou inbox real.

---

## Issue #51 — Etapa 1.1 · ✅ Concluída em 2026-10-22

Hardening limitado ao domínio/persistência: lifecycle com EXPIRED/ACTIVATED,
prazos e recuperação, reserva Unicode compatível com User, rotação/revogação
dos tokens e concorrência transacional. Sem envio, endpoints ou ativação com User.

## Histórico — Issue #51, Etapa 1.1 (2026-10-22)

- Branch: `refactor/security-auth-gated-access`; base `28c48ef`.
- Data: 2026-10-22. PR/commit/push: não realizados por instrução explícita.
- Migration incremental `20261022160000_harden_access_request_lifecycle`;
  inicial intacta. Upgrade, pré-check de collation e preservação de dados
  comprovados somente em MySQL descartável identificado, sem reset/seed.
- Domínio final 112/112; regressões Auth/User/Company/Subscription 32/32.
  Prisma validate/generate, build, lint focal e diff do schema aprovados.
- Pendências: check global bloqueado pelos dois imports preexistentes de
  vulnerability.service.ts:45; suíte global não reexecutada nesta etapa.
  Expiração automática, envio e transação de ativação continuam futuros.
- Decisões, contratos e falhas transitórias: ADR-057 e relatório da fundação.
  Sem avanço para Etapa 2. O lifecycle inicial abaixo é histórico, substituído
  pela decisão vigente da Etapa 1.1; seus resultados não representam esta rodada.

## Issue #51 — Etapas 0 e 1 · ✅ Concluída em 2026-10-22

Recorte adicional ao cronograma original: preflight/baseline e fundação do
domínio de acesso controlado. Máquina de quatro estados, reserva de e-mail
protegida no MySQL, tokens por hash e trilha anônima própria. Sem endpoints,
serviços de fluxo ou mudança de register. Próximas etapas aguardam revisão.

## Histórico — Issue #51 (2026-10-22)

- Branch: `refactor/security-auth-gated-access`; base `origin/dev` em `28c48ef`,
  atualizada por fast-forward durante o preflight a pedido do usuário.
- Data: 2026-10-22. PR/commit/push: não realizados, por instrução explícita.
- Migration: `20261022120000_add_access_request_foundation`, somente em MySQL
  descartável identificado; sem ALTER em tabelas anteriores ou backfill de User.
- Decisões, validações e limites: ADR-057 e `docs/SECURITY-AUTH-ETAPAS-0-1.md`.
- Validação: domínio 49/49; baseline 32/32; suíte completa 692/697, com cinco
  falhas DAST ambientais/configuração local aprovadas na repetição 104/104.
  Prisma validate/generate, migration isolada, build e lint focal aprovados.
- Desvios/pendências: lint global anterior ainda falha em dois imports não usados
  de `vulnerability.service.ts:45`; testes globais executados separadamente.
  Nenhuma Etapa 2 iniciada e nenhuma promessa de jornada completa concorrente.

## Cronograma

| Fase  | Escopo                                         | Semanas | Período       | Status         |
| ----- | ---------------------------------------------- | ------- | ------------- | -------------- |
| 0–2   | Refactor · Fundação · Auth + User (backend)    | —       | até 15/06     | ✅             |
| 3     | Refactor plural + Subscription + bootstrap web | 1–2     | 04/08 → 17/08 | ✅ Concluída em 2026-08-04 |
| 4     | Application + Project + Member + telas         | 3–4     | 18/08 → 31/08 | ✅ Concluída em 2026-08-04 |
| **5** | **Vulnerability + Evidence** ⭐                | 5–7     | 01/09 → 21/09 | 📋 **próxima** |
| 6     | Relatórios (pdf-lib) + Dashboards              | 8–9     | 22/09 → 05/10 | 📋             |
| 7     | Mobile enxuto + Push                           | 10–11   | 06/10 → 15/10 | 📋             |
| 8     | Maturidade (checklist) + fechamento TCC        | 12      | 16/10 → 25/10 | 📋             |

**Cortado do escopo:** IA / Gemini · chat · tickets · e-mail transacional · Prometheus/Grafana.

> **Evolução de escopo — 2026-10-23 (registro da Fase 0):** o pedido do Assistente Vulnera reintroduz exclusivamente orientação contextual na web protegida, com Gemini opcional e ajuda local. A Fase 0 desse novo plano está concluída; implementação pendente. A lista de corte acima permanece como registro do planejamento original, incluindo sugestão de findings/IA mobile, que continuam fora do escopo. Ver ADR-048 e a seção Assistente Vulnera ao fim deste documento.

> **Fechamento da continuação — 2026-10-23:** Fases 1–6 também entregues e aplicadas localmente. O guia atual é `docs/ASSISTENTE_VULNERA.md`; Gemini ao vivo depende de configuração privada e permanece não validado. Ressalvas das verificações estão registradas no relatório final.

**Enxugado:** mobile (só o essencial pra demo) · maturidade (checklist de perguntas, não SAMM completo).

> ⚠️ Sem buffer. Se acumular mais de uma semana de atraso até o fim da Fase 6, **a Fase 7 encolhe primeiro** — mobile vira demonstração de telas com dados de seed, sem push funcional.

---

## Leitura obrigatória em toda sessão

Todo prompt assume que você leu, nesta ordem:

1. `PRD_VIVO.md` — onde o projeto parou
2. `CLAUDE.md` — §0.1 (docs vivos), §0.2 (modo solo), §2 (pastas), §5 (padrão de código)
3. `docs/Vulnera/00-Hub/Contexto Mestre v4.md` — fonte de verdade do domínio
4. `app/api/prisma/schema.prisma` — **os campos reais** (o schema vence qualquer suposição)

Ignore `docs/Vulnera/repomix-output.xml`. Ignore `docs/Vulnera/vulnera.md` e `docs/Vulnera/00-Hub/Fonte Original - MVP Vulnera.md` — são histórico (NestJS, PostgreSQL, 7 meses) e não valem mais.

---

# FASE 3 — Refactor plural + Subscription + bootstrap web ✅ Concluída em 2026-08-04

**Branch:** `feat/fase-3-empresas` (de `develop`) · **Período:** 04/08 → 17/08

```
Execute a Fase 3 do Vulnera. Sessão aberta na raiz do repositório.

LEITURA OBRIGATÓRIA antes de tocar em qualquer arquivo:
- PRD_VIVO.md
- CLAUDE.md (§0.1, §0.2, §2 estrutura de pastas, §5 walkthrough)
- docs/Vulnera/00-Hub/Contexto Mestre v4.md
- docs/Vulnera/07-Decisoes/ADR-009 - Pastas no plural e cadeia de camadas.md
- app/api/prisma/schema.prisma  ← campos REAIS

CHECKPOINT 0 — Auditoria (faça ANTES de escrever código)
Me diga, sem alterar nada:
a) Quais models existem em schema.prisma? Liste. Faltam Vulnerability, Evidence,
   VulnerabilityComment, AuditLog, Notification, Report, MaturityDomain,
   MaturityControl, MaturityAssessment, MaturityScore?
b) Os arquivos de company e plan (model/service/repository/controller/factory)
   estão completos ou são stubs? Abra e confira.
c) Existe subscription em algum lugar? Existe require-role.middleware?
d) O que `npm run check` retorna hoje em app/api?
PARE e reporte antes do Checkpoint 1.

CHECKPOINT 1 — Refactor para plural
Renomeie as pastas de recurso em app/api/src:
  controller/ → controllers/
  model/      → models/
  repository/ → repositories/
  service/    → services/
  factory/    → factories/
  middleware/ → middlewares/
Mantenha config/ e database/ no singular (convenção fixa do CLAUDE.md §2).
Use `git mv` para preservar histórico. Atualize TODOS os imports.
Atualize também docs/architecture.md, que documenta a convenção antiga.
Critério: `npm run build` e `npm run test` passam igual antes do rename.

CHECKPOINT 2 — Schema completo
Se faltarem models (ver Checkpoint 0), complete o schema.prisma com os 19 do
domínio — a especificação de cada um está em docs/Vulnera/02-Dominio/Entidades/.
Rode `npx prisma migrate dev --name complete_domain_models`.
⚠️ Isso é alteração de schema: me mostre o diff e ESPERE minha confirmação
antes de rodar a migration.

CHECKPOINT 3 — Backend: require-role, AuditLog, Subscription
1. middlewares/require-role.middleware.ts — requireRole(...roles), 403 FORBIDDEN
2. repositories/audit-log.repository.ts — create(actorUserId, entity, entityId,
   action, metadata), append-only. Confira no schema se metadata é Json ou String.
3. Plan: complete o que faltar. GET / e GET /:id PÚBLICOS (sem authMiddleware);
   POST/PUT/DELETE com authMiddleware + requireRole("ADMIN").
   Planos: BASIC, PRO, Enterprise (NÃO PRO_PLUS — nome antigo).
4. Company: complete o que faltar. Criador vira owner (User.companyId setado na
   criação). CNPJ único, regex de formato apenas (14 dígitos ou máscara), SEM
   dígito verificador. GET /companies/me ANTES de /:id no router.
   CLIENT vê/edita só a própria; ADMIN vê todas.
5. Subscription completa (5 camadas + factory + routes):
   - POST /subscriptions → cria PENDING + AuditLog SUBSCRIPTION_REQUESTED
   - GET /subscriptions/pending → admin-only, ANTES de /:id
   - GET /subscriptions/current → a ACTIVE da company do usuário
   - POST /:id/approve → ACTIVE + activatedAt + AuditLog
   - POST /:id/reject → REJECTED + AuditLog
   REGRA DE OURO: 1 subscription ACTIVE por company, validada NO REQUEST E DE
   NOVO NO APPROVE (o estado pode mudar entre os dois).
   Erros: ALREADY_HAS_ACTIVE_SUBSCRIPTION 409, INVALID_STATUS_TRANSITION 400.
6. Plugue tudo em routes/routes.ts.
NÃO IMPLEMENTAR: notificação por e-mail / Nodemailer (fora de escopo).

CHECKPOINT 4 — Testes backend
tests/integration/{plan,company,subscription}.test.ts cobrindo:
- PLAN: GET público sem token 200; POST sem admin 403; maxApplications<1 400;
  nome duplicado 409; update admin 200; delete admin 204
- COMP: criar vincula owner; CNPJ inválido 400; CNPJ duplicado 409;
  CLIENT não vê company de outro 404; GET /me devolve a própria; ADMIN lista todas
- SUB: cria PENDING; segunda ACTIVE 409; approve muda estado e gera AuditLog;
  approve de REJECTED 400; reject funciona; não-admin approve 403; /pending admin-only
Estenda cleanDatabase() em tests/setup.ts na ordem de FK do CLAUDE.md §12.
`npm run check` verde, cobertura ≥80% nos três services.

CHECKPOINT 5 — Bootstrap do frontend web
app/web hoje só tem package.json. Monte do zero:
1. Vite + React + TypeScript + Tailwind + Radix + TanStack Query + Zustand + Axios
2. Tema dark: bg #0a0a0a, accent emerald #10b981. Severidades (usar da Fase 5 em
   diante): critical #dc2626, high #ea580c, medium #f59e0b, low #10b981, info #3b82f6
3. components/ui/: Button, Input, Card, Badge, Table, Modal, Spinner, Layout
4. api/client.ts — Axios com interceptor de refresh e FILA de requisições
   concorrentes (se dois requests recebem 401 juntos, só um refresh dispara)
5. store/auth.store.ts — Zustand com persist em localStorage
6. pages/Login.tsx, pages/Register.tsx, ProtectedRoute, pages/Dashboard.tsx (stub)
7. hooks/useApiError.ts — mapeia código SCREAMING_SNAKE para mensagem PT-BR

CHECKPOINT 6 — Telas da Fase 3
1. pages/Plans.tsx — PÚBLICA, 3 cards comparativos, PRO destacado.
   CTA → /onboarding?plan=<id> se logado, /register se não
2. pages/Onboarding.tsx — wizard de 3 passos com useState (SEM lib de wizard):
   dados da empresa → escolha de plano (pré-seleciona ?plan=) → confirmação.
   Ao confirmar: createCompany + requestSubscription → /dashboard com aviso
   "assinatura pendente de aprovação"
3. pages/admin/PendingSubscriptions.tsx — só ADMIN (redireciona senão).
   TanStack Query em /subscriptions/pending, botões Aprovar/Rejeitar com Modal
   de confirmação + invalidation. Estado vazio amigável.
4. Rotas no App.tsx + item "Aprovações" na Sidebar visível só pra ADMIN

CHECKPOINT 7 — Smoke E2E e encerramento
Roteiro manual: abrir /plans deslogado → registrar CLIENT → onboarding cria
company + subscription PENDING → logar como admin do seed → aprovar → some da
lista → tentar segunda subscription → 409 tratado na UI → CLIENT não acessa
/admin/subscriptions → conferir AuditLog no Prisma Studio.
Depois: protocolo CLAUDE.md §0.1 completo (PRD_VIVO, BACKLOG, este arquivo com
badge + Histórico, Changelog do vault) + relatório §0.2 S5 + PR
"[Fase 3] Refactor plural + Subscription + bootstrap web" para develop.

NÃO FAZER NESTA FASE: e-mail, dígito verificador de CNPJ, zod, qualquer coisa
de Application/Project (Fase 4), IA (cortada do escopo).
```

## Histórico

**Branch:** `feat/fase-3-empresas` · **Data:** 2026-08-04 · **PR:** aberto manualmente pelo Rafael (ver mensagem sugerida no fim desta sessão)

Todos os 8 checkpoints concluídos em uma única sessão contínua (com pausas de confirmação nos Checkpoints 0→1 e 1→3; do Checkpoint 3 em diante o Rafael autorizou seguir sem pausar).

Desvios do prompt original:
- **Checkpoint 0 revelou que o Checkpoint 2 (schema completo) era desnecessário** — os 19 models do domínio já estavam completos em `schema.prisma` desde antes (a documentação do vault, incluindo o Changelog da sessão 20, afirmava o contrário — 9 models, arquivos vazios — mas isso já não era verdade no código; a divergência doc-vs-código foi corrigida nesta sessão, ver `docs/Vulnera/08-Operacao/Mudancas/Changelog do Projeto.md`).
- **AuditLog**: o schema usa `actorId`/`entityType`/`diffJson: String?` (não `actorUserId`/`entity`/`metadata: Json` como o prompt supunha). Implementado conforme o schema real.
- **Subscription**: `status` default é `"PENDING_APPROVAL"` (não `"PENDING"`); não existe campo `activatedAt` — o approve reutiliza `startDate`. `reject` reaproveita o campo `approvedBy` pra guardar quem rejeitou (schema não tem `rejectedBy` separado).
- **CORS foi adicionado ao backend** (`cors` + env `CORS_ORIGIN`, não estava no prompt) — sem isso a SPA não conseguiria chamar a API a partir do navegador; tratado como bug bloqueante da própria task (CLAUDE.md §0.2 S6).
- **Stack do frontend diverge da descrição legada do vault** (`Front-end Web React.md`/`Estrutura - Web React.md`, que ainda descreviam Next.js App Router + shadcn/ui CLI + Socket.IO + Recharts, herdados da era pré-pivô Express/Vite). Implementado: Vite SPA + React Router (não Next.js), Radix primitives direto + Tailwind (não shadcn CLI), TanStack Query + Zustand juntos (não "ou"), sem Socket.IO/Recharts nesta fase (não usados em nenhuma tela da Fase 3). Ver ADR-020 e correção nas duas notas do vault.
- Dev DB tinha uma linha órfã `PRO_PLUS` de seed anterior à correção do `seed.ts` — limpa manualmente durante o Checkpoint 6.
- Testes cobrem 31/31 (13 pré-existentes + 18 novos de PLAN/COMP/SUB), cobertura de linha nos 3 services novos entre 94% e 100%.
- Smoke E2E do Checkpoint 7 foi feito com navegador real (Chrome via extensão) contra backend+frontend rodando, não só roteiro manual descrito em texto — cobriu registro → onboarding → aprovação admin → bloqueio de rota admin pra CLIENT → console sem erros.

---

# FASE 4 — Application + Project + ProjectMember ✅ Concluída em 2026-08-04

**Branch:** `feat/fase-4-projetos` · **Período:** 18/08 → 31/08 · **Depende de:** Fase 3

```
Execute a Fase 4 do Vulnera. Sessão na raiz do repositório.
Leituras de sempre (PRD_VIVO, CLAUDE.md, Contexto Mestre v4, schema.prisma).
Regras de domínio: docs/Vulnera/02-Dominio/Regras de Negocio/RN03..RN08.

CHECKPOINT 1 — Application
CRUD completo (models → repositories → services → controllers → factories → routes).
Regra crítica no service.create:
  - buscar subscription ACTIVE da company; se não houver → 422 NO_ACTIVE_SUBSCRIPTION
  - contar applications da company; se count >= plan.maxApplications
    → 422 PLAN_LIMIT_REACHED
  - companyId vem do req.user, NUNCA do body
URL validada por regex. Isolamento: CLIENT só a própria company; ADMIN todas.

CHECKPOINT 2 — Project
CRUD + máquina de estados.
  - 1-para-1 com Application → 409 APPLICATION_ALREADY_HAS_PROJECT
  - companyId SEMPRE herdado da Application, nunca do body (RN06)
  - POST /projects/:id/transition {toStatus}
    PENDING → IN_PROGRESS → IN_REVIEW → COMPLETED, e IN_REVIEW → IN_PROGRESS
    Qualquer outra → 400 INVALID_STATUS_TRANSITION
  - PENTESTER lista só projetos onde é membro (RN17)
Toda transição gera AuditLog STATUS_CHANGE.

CHECKPOINT 3 — ProjectMember
Subrota dentro de routes/project.routes.ts:
  router.use("/:projectId/members", projectMemberRoutes)
Endpoints: POST / · GET / · DELETE /:userId
  - só ADMIN gerencia
  - usuário alvo precisa ter role PENTESTER → 400 USER_NOT_PENTESTER
  - par (projectId, userId) único → 409 MEMBER_ALREADY_EXISTS

CHECKPOINT 4 — Testes
APP-01..04: gate de limite estoura no plano BASIC; sem subscription ativa 422;
URL inválida 400; TEN-01..03 isolamento entre companies.
PROJ-01..05: 1-para-1; companyId herdado da Application (não do body);
máquina completa feliz; transição inválida 400; TEN-04..05 pentester não-membro.
Estenda cleanDatabase(): projectMember → project → application antes de subscription.
Cobertura ≥80% nos services novos.

CHECKPOINT 5 — Frontend
1. pages/Applications.tsx — tabela por company, filtro, botão "Nova aplicação"
   (modal com nome + URL + descrição). Erro PLAN_LIMIT_REACHED renderizado de
   forma amigável, com o limite do plano atual.
2. pages/NewAnalysis.tsx — wizard: escolher aplicação → tipo (PENTEST/DAST/SAST)
   → nível e escopo → flag de remediação → cria Project em PENDING
3. pages/ProjectDetail.tsx — header com badge de status e botão de transição
   (respeitando a máquina e a role); abas:
   Visão geral (metadados + membros, com gestão de membros se ADMIN) /
   Findings (placeholder "Fase 5") / Relatórios (placeholder "Fase 6")
4. Sidebar: "Aplicações" e "Projetos" ativos. Breadcrumb company → app → projeto
   (ajuda muito na demo).

CHECKPOINT 6 — Smoke e encerramento
Criar aplicações até estourar o limite do BASIC → 422 amigável → criar projeto →
transitar estados pela UI → adicionar pentester como membro (e confirmar que
CLIENT não consegue) → logar como pentester e ver só o projeto atribuído.
Protocolo §0.1 + relatório §0.2 S5 + PR para develop.

NÃO FAZER: vulnerabilities (Fase 5), upload, chat.
```

## Histórico

**Branch:** `feat/fase-4-projetos` · **Data:** 2026-08-04 · **PR:** aberto manualmente pelo Rafael

Todos os 6 checkpoints concluídos numa sessão contínua, sem pausas intermediárias (autorização já dada nas fases anteriores para seguir sem parar a cada checkpoint quando o trabalho está indo bem).

Desvios do prompt original:
- **ProjectMember GET foi aberto além de ADMIN.** O prompt dizia "só ADMIN gerencia", e a primeira implementação gateou o subrouter inteiro (GET+POST+DELETE) com `requireRole("ADMIN")`. Isso quebrava o requisito do Checkpoint 5 de a aba "Visão geral" do ProjectDetail mostrar os membros pra CLIENT e PENTESTER também — só a *gestão* (adicionar/remover) é ADMIN-only, a *leitura* segue a mesma regra de visibilidade do próprio Project (RN16/RN17). Corrigido antes de escrever o frontend; `ProjectMemberService.list()` agora recebe o actor e valida com a mesma lógica de `assertCanView` do ProjectService.
- **Tipo de análise**: o prompt do frontend dizia "tipo (PENTEST/DAST/SAST)", mas `analysisType` no schema é `SAST | DAST | MATURITY | COMBO` (sem "PENTEST"). Segui o schema — é a fonte de verdade (CLAUDE.md R5) — e usei os 4 valores reais no wizard.
- **PENTESTER não gerencia Applications** (list/create bloqueados com FORBIDDEN) — não estava explícito no prompt pra esse recurso; decisão por analogia com RN17 (pentester interage via Project, não diretamente com o catálogo de aplicações da company).
- **Application.delete() é soft delete** (`isActive=false`), não `DELETE` físico — exigido pela RN04, não estava no texto literal do Checkpoint 1 mas é regra de negócio pré-existente.
- **Sem DELETE para Project** — não pedido explicitamente no Checkpoint 2, e apagar um engagement de segurança em andamento não faz sentido de produto; anotado, não implementado.
- Testes: 20 novos (6 Application + 11 Project + 3 ProjectMember), total 51/51. Cobertura de linha: application 85.4%, project 100%, project-member 100%.
- Smoke E2E do Checkpoint 6 foi feito com navegador real, cobrindo os 3 roles: CLIENT criando aplicação e projeto, ADMIN transicionando status e atribuindo pentester, PENTESTER vendo só o projeto atribuído (RN17 confirmada visualmente), e o gate visual de `PLAN_LIMIT_REACHED` com uma empresa de teste no plano BASIC (mensagem "Limite de 2 aplicações do plano BASIC atingido..." confirmada na tela).
- Durante o smoke E2E, dois processos `vite`/`node` órfãos de sessões anteriores ficaram presos nas portas 3000/3001 (um deles chegou a fazer o Vite cair pra 3001, colidindo com a API) — identificados via `netstat` e finalizados via `taskkill`. Não é um bug do código, só higiene de ambiente de dev local no Windows.

---

# FASE 5 — Vulnerability + Evidence ⭐ NÚCLEO ✅ Concluída em 2026-08-05 · 🔒 Endurecida em 2026-08-07

**Branch:** `feat/fase-5-findings` · **Período:** 01/09 → 21/09 (3 semanas) · **Depende de:** Fase 4

```
Execute a Fase 5 do Vulnera — o núcleo do produto e a fase mais pesada.
Leituras de sempre. Regras: docs/Vulnera/02-Dominio/Regras de Negocio/RN09..RN12,
RN20, RN21 e docs/Vulnera/02-Dominio/Conceitos/CVSS.md.
Instalar no backend: multer + @types/multer.

CONCEITO CRÍTICO: cada Vulnerability é INSTÂNCIA INDIVIDUAL, ligada a 1 Project,
1 Application e 1 Company. NÃO existe catálogo compartilhado de CVEs. A mesma SQL
Injection em duas empresas são dois registros independentes.

CHECKPOINT 1 — CVSS
utils/cvss.util.ts — calculateCvss(vector: string) → { score, severity }
Parser MANUAL do vector CVSS 3.1 (AV/AC/PR/UI/S/C/I/A) com as fórmulas oficiais
da FIRST, comentadas em PT-BR (a banca vai perguntar como calcula).
Faixas: 0.1–3.9 LOW · 4.0–6.9 MEDIUM · 7.0–8.9 HIGH · 9.0–10 CRITICAL.
Vector inválido → INVALID_CVSS_VECTOR.
Teste com pelo menos 4 vectors conhecidos. Canônico:
  AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H = 9.8 CRITICAL

CHECKPOINT 2 — Vulnerability
CRUD completo. Service:
  - create/update recalcula score e severidade a partir do vector
  - applicationId e companyId desnormalizados, herdados do Project
  - owaspCategory obrigatória (OWASP Top 10 2021) — RN11
  - POST /:id/transition: OPEN → IN_PROGRESS → FIXED → CLOSED + AuditLog
  - POST /:id/override-severity {newSeverity, justification}
    justification ≥ 20 caracteres, senão 400 MISSING_JUSTIFICATION
    gera AuditLog SEVERITY_OVERRIDE com valores antes/depois no metadata
Quem escreve: PENTESTER membro do projeto ou ADMIN. CLIENT é read-only.

CHECKPOINT 3 — Evidence e Comment
1. Evidence: POST /vulnerabilities/:vulnId/evidences (multipart)
   multer memoryStorage → validação → gravação manual
   - MIME whitelist: image/png, image/jpeg, application/pdf, text/plain
   - MAGIC NUMBER nos primeiros bytes (não confiar no header declarado):
     PNG 89 50 4E 47 · JPEG FF D8 FF · PDF 25 50 44 46 · txt valida UTF-8
   - máximo 10MB → 400 FILE_TOO_LARGE; tipo errado → 400 INVALID_FILE_TYPE
   - renomear para UUID + extensão, salvar em uploads/{companyId}/{vulnId}/
   - GET autenticado que valida o acesso do ator à company antes de servir
2. VulnerabilityComment: POST/GET /vulnerabilities/:id/comments (GET paginado),
   DELETE só do autor ou admin

CHECKPOINT 4 — Testes
BIZ-03: CVSS calculado corretamente · BIZ-04: severidade derivada do score
BIZ-05: override sem justificativa 400 · BIZ-06: justificativa curta (<20) 400
BIZ-07: override válido gera AuditLog · BIZ-08: transição inválida 400
BIZ-09: upload .exe 400 INVALID_FILE_TYPE + upload PNG válido 201
TEN-06: vulnerability da company A invisível para B
Estenda cleanDatabase(): evidence → vulnerabilityComment → vulnerability antes
de projectMember. Cobertura ≥80%.

CHECKPOINT 5 — Frontend
1. ProjectDetail aba Findings: tabela com filtros (severidade, status, OWASP),
   badges coloridos por severidade, paginação, contador "X críticos abertos"
   no header do projeto
2. pages/FindingEditor.tsx:
   - título, campo de vector CVSS com cálculo EM TEMPO REAL (espelhe o cvss.util
     em TypeScript no front — não faça round-trip ao servidor a cada tecla)
   - select de OWASP Top 10 2021
   - descrição, impacto, recomendação (textarea)
   - upload drag-drop multi-arquivo com preview e barra de progresso
   - timeline de comentários
   - botões de transição de status e de override (modal pedindo justificativa
     com contador de caracteres, desabilitado abaixo de 20)
3. pages/FindingDetail.tsx — versão read-only para o CLIENT

CHECKPOINT 6 — Smoke e encerramento
Pentester cria finding com vector real → severidade calcula sozinha → sobe duas
evidências (uma PNG válida, um .exe bloqueado) → comenta → faz override com
justificativa → CLIENT abre e vê read-only → conferir AuditLog no Studio.
Protocolo §0.1 + relatório + PR.

NÃO FAZER: relatórios (Fase 6), IA (cortada), antivírus no upload (anote como
limitação conhecida na documentação).
```

## Histórico

**Branch:** `feat/fase-5-findings` · **Data:** 2026-08-05 · **PR:** a abrir pelo Rafael

Todos os 6 checkpoints concluídos numa sessão contínua, com "esforço adicional" pedido explicitamente pelo Rafael — cada checkpoint foi validado com testes reais antes de seguir pro próximo (13 vectors CVSS conferidos à mão, 97 testes automatizados, smoke E2E completo no navegador com upload de arquivo real e conferência do AuditLog no Prisma Studio).

Desvios do prompt original:
- **Máquina de estados simplificada (4 estados, igual ao Project na Fase 4).** O vault documenta uma máquina de 6 estados pra Vulnerability (OPEN/IN_PROGRESS/FIXED/REVALIDATION/CLOSED/RISK_ACCEPTED — `Maquina - Vulnerability.md`) com transições que dependem de `project.hasRemediation` (RN13/RN14: quem move pra FIXED muda se o projeto tem serviço de remediação). O Checkpoint 2 pediu literalmente `OPEN → IN_PROGRESS → FIXED → CLOSED`, então segui isso — mesma decisão e mesmo racional da simplificação do Project. REVALIDATION/RISK_ACCEPTED e a bifurcação por `hasRemediation` ficam como trabalho futuro.
- **DELETE de Vulnerability é ADMIN-only, físico (hard delete).** "CRUD completo" não detalhava quem podia apagar. Diferente de Application (RN04 exige soft-delete explícito), Vulnerability não tem `isActive` no schema — o comentário do schema.prisma já diz "soft-delete não-implementado" como padrão do projeto. Restringi a ADMIN (não PENTESTER) porque apagar um finding é mais sensível que editá-lo num produto de auditoria de segurança; sempre gera AuditLog DELETE.
- **PUT com novo cvssVector reseta o override anterior.** RN21 fala em auditar `SEVERITY_CHANGE` quando o vetor muda; não estava explícito o que acontece com um override manual pré-existente. Decidi que mudar o vetor invalida o override (a justificativa foi escrita pro score antigo) — `severityFinal` volta a acompanhar `severityCalculated` e `severityOverrideReason` é limpo. Gera AuditLog `SEVERITY_CHANGE` com from/to.
- **VulnerabilityComment: qualquer ator que pode VER o finding pode comentar**, não só ADMIN/PENTESTER-membro (que é a regra de escrita do finding em si). CLIENT comenta normalmente — é canal de comunicação, testado no smoke (CLIENT comentando funcionou). DELETE continua restrito ao autor ou ADMIN, como pedido.
- **Validação do upload ignora o `Content-Type` declarado por completo** — não só como "dupla checagem", é a ÚNICA fonte de verdade pro tipo aceito (a whitelist e a detecção por magic number são a mesma função). Testado explicitamente no smoke: um `.exe` disfarçado de `.png` (Content-Type: image/png) foi bloqueado do mesmo jeito.
- **Bug pré-existente corrigido (bloqueava o Checkpoint 6):** o `.gitignore` da raiz apontava pra `apps/api/uploads/*` (plural, resquício de estrutura antiga) — nunca bateu com o caminho real `app/api/uploads/`. Corrigido nos dois `.gitignore` (raiz e `app/api/`), senão evidências reais de upload seriam commitadas por engano.
- **UPLOADS_DIR nova env var** (`EnvKeys`/`EnvVar`, como manda o CLAUDE.md §6) — testes gravam em `uploads-test/` em vez de `uploads/`, pra nunca poluir o volume real de dev com arquivo de teste.
- Testes: 24 novos (13 unitários de CVSS + 11 de integração: vulnerability/evidence/vulnerability-comment), total 97/97. Cobertura de linha nos 3 services novos: vulnerability 97.6%, evidence 95%, vulnerability-comment 96.4% (todos ≥80% em statements também).
- Smoke E2E do Checkpoint 6 feito com navegador real e arquivos binários de verdade (PNG com assinatura válida + "executável" com cabeçalho MZ): pentester criou o finding com o vetor canônico (score calculado em tempo real no cliente = 9.8 CRITICAL, igual ao backend), subiu as duas evidências (PNG aceito, .exe bloqueado por magic number mesmo com Content-Type forjado), comentou, fez override pra MEDIUM com justificativa — CLIENT abriu a mesma URL e viu tudo read-only (sem botão Editar, sem zona de upload, com o override e a severidade calculada original visíveis). AuditLog conferido no Prisma Studio: 3 registros (Project STATUS_CHANGE + Vulnerability CREATE + Vulnerability SEVERITY_OVERRIDE), todos com o actor e o diff corretos.
- ⚠️ **Limitação conhecida (documentar no README/DEMO, conforme pedido):** não há varredura antivírus/malware no upload — a validação é de tipo (magic number) e tamanho, não de conteúdo malicioso embutido num arquivo do tipo aceito (ex: polyglot files, exploit em parser de imagem).
- Observação de bibliotecas (não bloqueou nada, só registro): `npm audit` no backend aponta 4 vulnerabilidades pré-existentes (2 baixas, 2 altas) em dependências de ferramenta (`eslint`/`jest`/`esbuild` transitivos) — nenhuma nova, nenhuma em dependência de runtime além do `body-parser` do Express. Não corrigido nesta sessão (fora do escopo da Fase 5); considerar `npm audit fix` numa sessão de manutenção.

### Sessão de endurecimento — 2026-08-07

**Branch:** `fix/fase-5-hardening` (a partir de `fix/revisao-endurecimento-Fase5`) · **PR:** a abrir pelo Rafael

Sessão de hardening, sem features novas: o critério foi "o que uma banca de TCC em segurança atacaria neste código, e o que quebraria numa demo ao vivo". Testes 107 → **225**, todos verdes. Cobertura dos services da Fase 5 toda ≥90%.

**Vulnerabilidades encontradas e corrigidas**

- **[Média] Validação de texto aceitava binário.** O fallback `text/plain` do upload aprovava qualquer buffer cujos bytes fossem code points UTF-8 válidos — e bytes de controle **são** UTF-8 válido, então `Buffer.from([0x00,0x01,0x02])` passava como texto e era gravado como `.txt`. Substituído por `isPlainText()`, que rejeita controles fora de TAB/LF/CR.
- **[Baixa] 500 em nome de arquivo longo.** `originalName` é `VARCHAR(191)` e era gravado cru; nome de 300 caracteres estourava a coluna e virava `500 INTERNAL_ERROR`. Novo `sanitizeOriginalName()` (basename + remoção de controles + truncamento).
- **[Baixa] 500 em título longo.** Mesmo problema em `Vulnerability.title` (`VARCHAR(191)`). Novos `FIELD_LIMITS` no model, aplicados no POST e no PUT.
- **[Baixa] Duplicata de métrica CVSS não detectada.** `if (parsed[key])` é falsy para string vazia, então `C:/C:H` passava sem ser flagrado. Trocado por `key in parsed`.
- **[Baixa] Sem limites de partes no multipart.** Adicionados `files: 1`, `fields: 5`, `parts: 10` — sem eles o upload aceita quantidade arbitrária de partes mesmo com `fileSize` baixo.

**Endurecimentos sem falha correspondente** (defesa em profundidade / prova do que já funcionava)

- `resolveDentroDeUploads()` valida contenção do caminho sob `UPLOADS_ROOT` na leitura **e** na escrita. O caminho já derivava 100% do registro no banco; isto cobre registro adulterado por outra via.
- `X-Content-Type-Options: nosniff` no download (o `attachment` do `res.download` já existia).
- Rejeição **explícita** de versão do vetor CVSS (`assertSupportedVersion`). `CVSS:3.0/` já era recusado, mas **por acidente** — sem teste, e quebraria se alguém mexesse no parser. Métricas temporais/ambientais idem.
- Teto na justificativa de override (1000, novo `JUSTIFICATION_TOO_LONG`) e no conteúdo de comentário — os dois vão inteiros pro `diffJson` do AuditLog e pro PDF Técnico.

**Auditoria — buraco na trilha, corrigido**

O `PUT` com vetor novo descartava o override manual (decisão correta da Fase 5) mas registrava só um `SEVERITY_CHANGE` genérico. Na trilha do PDF Técnico, um `SEVERITY_OVERRIDE` simplesmente sumia sem explicação. Agora emite evento próprio **`SEVERITY_OVERRIDE_RESET`** com `reason: "CVSS_VECTOR_CHANGED"`, severidade descartada, **a justificativa que deixou de valer** e a severidade recalculada. O `SEVERITY_CHANGE` passou a registrar também vetor e score de origem/destino.

**CVSS — o parser estava correto**

Nenhum erro de cálculo. Validado contra **13 vetores oficiais** do FIRST/NVD (5 com Scope Changed): 13/13. Duas divergências na primeira rodada eram erro do vetor de teste (escrevi `S:C` onde o NVD publica `S:U`), não do código.

Achado que virou evidência: o arredondamento **já usava** a aritmética inteira do Apêndice A do 3.1. Enumerando os **2592 vetores base possíveis**, a aritmética do 3.1 e o `Math.ceil(x*10)/10` do 3.0 **coincidem em todos** — a diferença só aparece em valores intermediários, provada com o exemplo canônico do Apêndice A (`0.1+0.2` → 0.3 vs. 0.4). A mesma varredura prova que nenhum vetor legítimo gera NaN/Infinity ou sai de [0,10]. Para permitir o teste direto, `roundUp` passou a ser exportada.

**Paridade front/back:** teste novo importa `app/web/src/lib/cvss.ts` na suíte da API e roda os mesmos 2592 vetores nos dois — **0 divergências**, e ambos recusam as mesmas entradas malformadas.

**Isolamento multi-tenant:** existia só o TEN-06 (leitura de Vulnerability). Adicionados **TEN-07 a TEN-13** cobrindo Evidence, Comment e escrita de Vulnerability, nos dois vetores (CLIENT cross-tenant e PENTESTER não-membro), cada bloco com controle positivo e verificação de efeito colateral no banco. Nenhum furo encontrado — o valor é a prova, que não existia. TEN-13 prova que `companyId`/`projectId`/`severityFinal` forjados no corpo são ignorados (mass assignment).

**Alinhamento com a Fase 6:** novo `app/web/src/lib/font-safety.ts` + aviso **não-bloqueante** no `FindingEditorPage` listando os caracteres que virarão `?` no PDF. O `sanitizeForFont()` da Fase 6 continua sendo a rede de segurança; o aviso é a prevenção na origem.

**Máquina de estados:** escrito o [[ADR-021 - Maquina de Vulnerability com 4 estados]]. Argumento central encontrado na investigação: os dois estados faltantes dependem de regras que **também** não existem no código (RN13/RN14 para `REVALIDATION`; alçada de aceite de risco para `RISK_ACCEPTED`). Nota `Maquina - Vulnerability` reestruturada em "Implementado no MVP" × "Modelo conceitual"; RN12/RN13/RN14 com callouts.

**Validação no navegador real** — a extensão do Chrome conectou (não conectara na Fase 6), fechando as duas pendências herdadas:

- ✅ **Embed de evidência no PDF Técnico CONFIRMADO.** PNG 480×240 subido, PDF gerado pela UI e aberto no Chrome: imagem embutida e renderizada. Bytes: `/Subtype /Image`, `/Width 480 /Height 240`. **O fallback não foi acionado** — `axios` com `responseType: "blob"` produz Blob real no adapter XHR, como suspeitado na Fase 6.
- ✅ PDFs Executivo e Técnico e os 3 dashboards conferidos visualmente. Zero erros de console.
- ✅ CLIENT read-only testado via `fetch` no console (não só UI): PUT/transition/override/DELETE/upload todos **403**; GET 200; comentar 201 (permitido por design).
- ✅ Path traversal ao vivo (`../`, `%2e%2e%2f`, `....//`, caminho absoluto): todos 404.
- ✅ AuditLog conferido no banco de dev, incluindo o `SEVERITY_OVERRIDE_RESET` novo no fluxo real.

**Ambiente (o `npm run check` não rodava do zero):** `.env`/`.env.test` não existiam (ambos no `.gitignore`) e `jest.config.ts` em TypeScript exige `ts-node`, que não estava nas devDependencies — **adicionado ao `package.json`**. Sem ele, um clone limpo não roda a suíte.

**`DOTENV_CONFIG_QUIET`:** o banner do dotenv 17.x foi silenciado **no código versionado** (`quiet: true` em `tests/setup.ts` e `EnvVar.ts`), não numa variável de ambiente — `.env*` está no `.gitignore`, então quem clonasse o repo veria o banner de volta.

**⚠️ Bug encontrado fora do escopo (não corrigido, §0.2 S6):** no **PDF Executivo**, seção "Top 5 riscos", um título longo **sobrepõe** o texto `CVSS x.x · Axx · Categoria` — falta truncamento/reserva de espaço em `app/web/src/lib/pdf/executive.ts`. Preexistente, não causado pelo endurecimento.

**⚠️ Divergência de documentação sinalizada:** `CLAUDE.md` §2 exigia pastas **singulares**, contra o [[ADR-009 - Pastas no plural e cadeia de camadas]], o Contexto Mestre v4 e o código real. Rafael confirmou **plural** nesta sessão; `CLAUDE.md` §2 atualizado (R4 exige confirmação humana antes de editar regra eterna).

**⚠️ Colisão de numeração de ADR:** o `docker-compose.yml` referenciava um "ADR-021 - Stack completa no Docker Compose" que **nunca foi escrito** (commit `c131aef`, "não finalizado"). ADR-021 foi usado para a máquina de estados; o comentário do compose foi ajustado para registrar que o ADR do Docker deve ser **ADR-022**.

---

# FASE 6 — Relatórios + Dashboards ✅ Concluída em 2026-08-07

**Branch:** `feat/fase-6-relatorios` · **Período:** 22/09 → 05/10 · **Depende de:** Fase 5

```
Execute a Fase 6 do Vulnera. Leituras de sempre.
Instalar no app/web: pdf-lib  (⚠️ NÃO @react-pdf/renderer — decisão revertida)

CHECKPOINT 1 — Backend
1. GET /api/projects/:id/report-data — JSON consolidado num único request:
   { project, company, application,
     vulnerabilities: [...],
     stats: { total, bySeverity{...}, byStatus{...}, byOwasp{...} },
     topRisks: [5 maiores por score],
     maturity: <null até a Fase 8> }
   Permissão: CLIENT da company, PENTESTER membro, ADMIN. Senão 403/404.
2. Report metadata (5 camadas): POST /api/reports {projectId, type:
   EXECUTIVE|TECHNICAL} registra a geração + AuditLog REPORT_GENERATED.
   GET /api/reports?projectId= lista o histórico.
3. Testes RPT-01..03: números batem com o banco; isolamento cross-company;
   pentester não-membro 403.

CHECKPOINT 2 — PDFs com pdf-lib
⚠️ A API do pdf-lib é IMPERATIVA: você cria o PDFDocument, adiciona páginas e
desenha texto/retângulos por coordenada. Não existem componentes React como no
@react-pdf/renderer. Reserve tempo para isso.
1. lib/pdf/base.ts — helpers reutilizáveis: página A4, cabeçalho com nome da
   empresa, rodapé paginado, fontes StandardFonts.Helvetica, paleta de severidade,
   função drawText com quebra de linha automática e função drawBarChart
   (retângulos proporcionais — o gráfico é desenhado à mão)
2. lib/pdf/executive.ts — 3 a 5 páginas: capa, sumário executivo, gráfico de
   barras por severidade, top 5 riscos com recomendação curta, conclusão.
   Seção de maturidade fica como placeholder condicional (chega na Fase 8).
3. lib/pdf/technical.ts — capa, sumário, uma seção por finding (título,
   severidade, vector + score, OWASP, descrição, impacto, recomendação,
   evidências PNG/JPEG embutidas via embedPng/embedJpg, comentários),
   apêndice com glossário
4. Botões "Gerar PDF Executivo" e "Gerar PDF Técnico" na aba Relatórios do
   ProjectDetail: busca report-data → gera o PDF → download via Blob →
   registra POST /api/reports

CHECKPOINT 3 — Dashboards
Dashboard.tsx roteia o conteúdo pela role do Zustand.
- CLIENT: cards de KPI (total de findings, % remediados = FIXED+CLOSED/total,
  críticos abertos) + donut Recharts por severidade + 5 findings mais recentes
- PENTESTER: projetos atribuídos com status, findings registrados na semana
- ADMIN: companies ativas, subscriptions pendentes (link pra tela da Fase 3),
  findings críticos abertos globais, top companies por volume

CHECKPOINT 4 — Smoke e encerramento
Gerar os dois PDFs de um projeto com findings reais, abrir e conferir o visual;
dashboards corretos nos três perfis; Report registrado no banco.
Protocolo §0.1 + relatório + PR.

NÃO FAZER: agendamento de relatório, export CSV, envio por e-mail.
```

## Histórico

**Branch:** `feat/fase-6-relatorios` · **Data:** 2026-08-07 · **PR:** a abrir pelo Rafael

Todos os 4 checkpoints concluídos numa sessão contínua. Cada checkpoint foi validado antes de seguir pro próximo — inclusive um smoke headless dos dois PDFs (rodando `lib/pdf/*` fora do browser via `vite.ssrLoadModule`, já que a extensão do Chrome não conectou nesta sessão) que pegou e corrigiu um bug real antes de qualquer usuário ver.

Desvios do prompt original:
- **RN18 aplicada nos dois pontos do fluxo de relatório** (`GET report-data` e `POST /reports`), não só mencionada — o prompt não detalhava o gate de status, mas `docs/Vulnera/02-Dominio/Regras de Negocio/RN18` é explícita ("Relatórios só podem ser gerados com Project em IN_REVIEW ou superior") e `report-data` é o primeiro passo do próprio fluxo de geração (não existe outro consumidor hoje). Novo código de erro `PROJECT_NOT_READY_FOR_REPORT` → 422.
- **`GET /projects/:id/report-data` é montado em `project.routes.ts`** (não em `report.routes.ts`), porque a URL exigida pelo enunciado é aninhada em `/projects/:id` — a lógica continua 100% em `ReportService`/`ReportController`, só o *mount point* da rota é que segue a URL pedida em vez do recurso "dono" da lógica. Documentado em comentário no próprio arquivo.
- **Quem pode GERAR relatório inclui o CLIENT**, não só ADMIN/PENTESTER-membro. Diferente da escrita de Vulnerability (CLIENT é sempre read-only lá), aqui faz sentido porque o PDF é gerado no browser do próprio usuário — "gerar" e "baixar" são o mesmo clique, e a Matriz de Permissões lista "baixar relatório" como ação do Client Owner/Member.
- **Nenhum endpoint novo de agregação pros dashboards.** Reutilizei os endpoints já escopados por role da Fase 4/5 (`GET /vulnerabilities` e `GET /projects` sem filtro já retornam ADMIN=tudo/CLIENT=própria company/PENTESTER=projetos-membro) e computei os KPIs no frontend. Única adição real: `GET /subscriptions/active` (admin-only, mesma forma de `/pending`) porque `Company` não tem campo `isActive` no schema — "empresas ativas" só existe via `Subscription.status === ACTIVE`.
- **`sanitizeForFont()` em `lib/pdf/base.ts`** — não estava no prompt, descoberto durante o smoke: `StandardFonts.Helvetica` do pdf-lib só codifica WinAnsi/cp1252 (cobre acento PT-BR e pontuação tipográfica de sobra, mas não emoji nem setas unicode). Sem sanitizar, um finding com emoji no título ou comentário derrubaria a geração do PDF inteiro com uma exceção do pdf-lib. Corrigido testando caractere a caractere via `font.widthOfTextAtSize` (pergunta pro próprio pdf-lib em vez de manter tabela cp1252 à mão) e trocando por `?` o que não tem glifo — aplicado em `wrapText()` (cobre a maioria do texto de usuário) e nos ~5 pontos que desenham título direto sem quebra de linha.
- **Paleta do PDF: capa em tema escuro (replica a UI), corpo em fundo branco.** O enunciado pediu "layout temático"; usei a cor de destaque (`#10b981`) e a paleta de severidade EXATAMENTE iguais ao `tailwind.config.ts` do app/web (mesma fonte, `lib/severity-colors.ts` no frontend), mas não repliquei os tokens escuros de UI (`background`/`border`/`muted`) nas páginas de conteúdo — um relatório técnico de 20+ páginas em tema escuro seria ruim de imprimir e cansativo de ler. Capa dark + corpo claro com acentos de marca é o padrão de mercado pra esse tipo de documento.
- Testes: 10 novos (9 report + 1 subscription/active), total 107/107. Cobertura de `report.service.ts`: 89% statements / 97% lines.
- Smoke: dados sintéticos primeiro (pegou o bug do WinAnsi), depois PDFs gerados com dados REAIS do banco de dev (mesmo finding da TechNova da Fase 5, incluindo a evidência PNG real e o comentário do Bruno Pentester) via login programático + `report-data` real — conferido visualmente com o Read tool (que renderiza PDF). Dashboards validados via chamadas diretas à API nos 3 perfis (ADMIN/CLIENT/PENTESTER) contra o banco de dev real, já que a extensão do Chrome não conectou.
- ⚠️ **Não verificado no browser real:** o embed da evidência PNG no PDF Técnico (`embedPng`) usa `axios` com `responseType: "blob"`, que só produz um `Blob` de verdade no adapter XHR do browser — em Node (ambiente do smoke headless) isso não funciona e cai no fallback gracioso já previsto no código ("evidência não pôde ser carregada", sem derrubar o PDF). Arquitetura revisada e é o mesmo padrão já usado (e correto) desde a Fase 5 pro download de evidência; mesmo assim, vale um clique de confirmação visual da Rafael quando abrir o app de verdade.
- Efeito colateral do smoke: o projeto de demo da TechNova (`Análise DAST — Portal do Cliente`) foi transicionado de `IN_PROGRESS` para `IN_REVIEW` via API (ADMIN, RN15) pra poder testar `report-data`/RN18 com dado real — fica assim de propósito, pra Rafael já conseguir clicar em "Gerar PDF" na demo sem precisar mexer no status primeiro.

---

# FASE 7 — Mobile enxuto + Push ✅ Concluída em 2026-08-10

**Branch:** `feat/fase-7-mobile` · **Período:** 06/10 → 15/10 · **Depende de:** Fase 5

```
Execute a Fase 7 do Vulnera. Leituras de sempre.
Instalar no app/mobile: expo, expo-router, expo-secure-store, expo-notifications,
@tanstack/react-query, axios. No backend: expo-server-sdk.

ESCOPO DELIBERADAMENTE ENXUTO. O mobile é read-only, exclusivo do CLIENT, e
existe para a demo. NÃO construa paridade com o web. Se algo estourar o prazo,
corte funcionalidade do mobile, nunca do backend.

CHECKPOINT 1 — Mobile base
app/mobile hoje só tem package.json. Bootstrap Expo + TypeScript + Expo Router.
Tema dark igual ao web. api/client.ts espelhando o interceptor do web, mas com
SecureStore no lugar de localStorage.
Telas (só estas cinco):
  1. Login
  2. Home — lista de projetos da company (TanStack Query)
  3. ProjectDetail — metadados + lista de findings
  4. FindingDetail — read-only: badge de severidade, descrição, evidências em
     carrossel, comentários
  5. Configurações — logout e status de notificações
NÃO FAZER no mobile: criar/editar nada, upload, geração de PDF, telas de admin,
telas de pentester.

CHECKPOINT 2 — Push
1. Migration: coluna expoPushToken (String?) no model User
   → npx prisma migrate dev --name add_expo_push_token
   (me mostre o diff e espere confirmação antes de rodar)
2. POST /api/notifications/register-push — autenticado, salva o token no usuário
3. Mobile: pede permissão no startup, captura o token, registra no backend
4. utils/push.util.ts — sendPushToUsers(userIds, title, body, data?) usando
   expo-server-sdk
5. Hook em VulnerabilityService.create: se severidade final é CRITICAL, dispara
   push para os CLIENT da company com token registrado.
   ⚠️ try/catch com log — falha de push NUNCA quebra a criação do finding.

CHECKPOINT 3 — Testes e smoke
PUSH-01: register-push salva o token no usuário
PUSH-02: criar finding CRITICAL chama o disparo (mock do envio; não bater na API
da Expo dentro do CI)
Smoke manual: abrir no Expo Go, logar, navegar até um finding, e criar um finding
CRITICAL pelo web para ver o push chegar no aparelho.
Protocolo §0.1 + relatório + PR.

NÃO FAZER: Firebase, mobile para PENTESTER ou ADMIN, viewer de PDF (cortado —
se sobrar tempo, um botão que abre o PDF no navegador do sistema resolve).
```

## Histórico

**Branch:** `feat/fase-7-mobile` · **Data:** 2026-08-10 · **PR:** a abrir pelo Rafael

Todos os 3 checkpoints concluídos numa sessão contínua. O pedido explícito de "atenção no CSS, deixe intuitivo" foi resolvido portando os tokens do design system da Fase 6.5 (`tokens.css`, que já previa isso em `docs/DESIGN_SYSTEM.md` §8) em vez de inventar uma paleta nova — o app herda a mesma identidade visual do web (cor, escala tipográfica, espaçamento, raio, vocabulário `-ink`/`-surface`), mais navegação por abas (Projetos/Configurações), pull-to-refresh, estados de carregamento/vazio/erro consistentes e alvo de toque mínimo de 44px em todo controle interativo.

Desvios do prompt original:

- **Migration com confirmação explícita, como pedido.** Gerei o diff via `prisma migrate dev --create-only` (não aplica), rodei `prisma generate` (só local, não toca o banco) pra poder escrever e tipar o resto do Checkpoint 2 enquanto esperava, e só apliquei (`prisma migrate dev` de verdade, no banco de dev E no de teste) depois do Rafael confirmar explicitamente. Diff era de uma linha: `ALTER TABLE User ADD COLUMN expoPushToken VARCHAR(191) NULL`.
- **`sendPushToUsers(userIds, ...)` do prompt virou `sendPushToUsers(recipients, ...)`**, onde `recipients` é `{userId, expoPushToken}[]` já resolvido, não `string[]` de IDs crus. Um `util` puro (mesma família de `cvss.util`/`jwt.util`) não pode tocar banco — só `repositories/` importa Prisma (CLAUDE.md P1). Quem resolve userId→token é `VulnerabilityService`, que já tem `UserRepository` injetado (novo método `findClientsWithPushToken`).
- **Recurso `notification` sem `model`/DTO dedicado.** Só existe um campo novo em `User` (`expoPushToken`), nenhuma entidade nova sendo serializada — criar um `notification.model.ts` vazio só por convenção pareceu ceremonial. `service`/`controller`/`factory`/`routes` seguem o padrão normal.
- **`expo-server-sdk` publica ESM puro** (`import ... from "node:assert"` sem transpilar) — quebrava TODOS os 247 testes existentes ao ser importado (a cadeia `app.ts → routes.ts → vulnerability.routes.ts → vulnerability.factory.ts → vulnerability.service.ts → push.util.ts` já carrega em qualquer teste que sobe o Express). Resolvido com mock manual global (`jest.config.ts` → `moduleNameMapper` → `tests/mocks/expo-server-sdk.ts`), que também cumpre o "mock do envio; não bater na API da Expo" pedido no PUSH-02 — uma correção só, não uma por arquivo de teste.
- **Sem paridade total com `docs/DESIGN_SYSTEM.md` §8** — a seção escrita especificamente pra esta fase recomendava portar também motion/`prefers-reduced-motion` e as fontes customizadas (Archivo/JetBrains Mono via `expo-font`). Não portei nenhum dos dois: sem transição animada em lugar nenhum, fonte é a padrão do sistema. Decisão consciente pelo "escopo deliberadamente enxuto" do próprio prompt da fase — motion e fonte customizada são polish, não correção. Contrato de acessibilidade recebeu um pass básico (`accessibilityRole`/`accessibilityLabel`/`accessibilityState` em `Button` e `Card`), sem o rigor de teste automatizado que a Fase 6.5 tem no web.
- **Sem Chrome, sem device físico — validação em duas camadas headless.** A extensão do Chrome não conecta com um app React Native de qualquer forma (não é uma página web); a validação real foi: (1) `npx tsc --noEmit` + eslint limpos; (2) `npx expo-doctor` (achou e corrigiu 3 problemas reais: `expo-font` faltando como peer dependency do `@expo/vector-icons`, versão errada do `@expo/vector-icons` pro SDK 57, campos inválidos em `app.json` — `newArchEnabled`/`splash` não existem mais nesse schema); (3) `npx expo export --platform android` compilou os 1441 módulos do bundle sem erro, provando que toda a árvore de rotas/componentes resolve de verdade. **Smoke manual no Expo Go fica pendente pro Rafael** — exige aparelho físico, fora do alcance do agente. Ambiente deixado pronto: API+web locais rodando (não os containers Docker, que estavam com build antigo sem o endpoint de push — trocado pro modo "Desenvolvimento" do ADR-022), `npx expo start` ativo, `.env` do mobile já com o IP da rede Wi-Fi da máquina (`10.87.169.58`).
- Testes: 259/259 (13 novos — PUSH-01 com 4 casos incluindo 401/400, PUSH-02 com 3 casos incluindo "não-CRITICAL não dispara" e "CLIENT sem token não quebra a criação", mais 5 unitários de `push.util.ts` cobrindo skip de token inválido, ticket de erro e exceção do SDK sem propagar).

---

# FASE 8 — Maturidade (checklist) + fechamento do TCC

**Branch:** `feat/fase-8-maturidade-tcc` · **Período:** 16/10 → 25/10 · **Depende de:** Fase 6

```
Execute a Fase 8 do Vulnera — a última. Leituras de sempre.

ESCOPO DA MATURIDADE — SIMPLIFICADO (decisão de 2026-08-03):
É um CHECKLIST DE PERGUNTAS para avaliar o ambiente do cliente, não uma avaliação
SAMM completa. Estrutura: domínios → perguntas → resposta em escala simples.
NÃO implemente scoring ponderado, níveis de maturidade por domínio, nem
comparativo histórico. Média simples por domínio basta.

CHECKPOINT 1 — Maturidade backend
1. Estender prisma/seed.ts com os domínios e perguntas. Sugestão (ajuste se o
   Rafael tiver preferência): Gestão de Acesso · Backup e Recuperação ·
   Segurança de Rede · Gestão de Vulnerabilidades · Monitoramento e Logs ·
   Conscientização · Segurança no Código. 3 a 4 perguntas objetivas por domínio,
   respondíveis por quem conhece o ambiente. Ex. em Gestão de Acesso:
   "Existe MFA obrigatório para acessos administrativos?"
2. CRUD de MaturityAssessment (5 camadas):
   - POST /api/maturity/assessments — cria avaliação vazia para uma company
   - POST /api/maturity/assessments/:id/scores — batch [{controlId, score 1-5,
     notes?}]; recalcula a média geral
   - GET /api/maturity/assessments/:companyId/latest
   Só ADMIN preenche (RN19).
3. Testes MAT-01..03: batch persiste; latest devolve a mais recente;
   isolamento por company.

CHECKPOINT 2 — Maturidade frontend
pages/MaturityAssessment.tsx — lista de domínios na lateral, perguntas do domínio
ativo no centro com seletor 1–5 e campo de observação, média por domínio e média
geral, botão salvar (batch).
Radar Recharts de 7 eixos com a média por domínio.
Seção de maturidade no PDF executivo: tabela de médias por domínio + radar
desenhado à mão com pdf-lib (linhas e polígono por coordenada — o Recharts não
renderiza dentro do PDF).

CHECKPOINT 3 — Seed de demo TechNova
Esta é a demo que a banca vai ver. Estender o seed com dados verossímeis:
- 5 aplicações realistas (e-commerce, app mobile, API B2B, sistema interno,
  portal do cliente)
- 10 findings distribuídos: 2 CRITICAL, 3 HIGH, 3 MEDIUM, 2 LOW — descrições
  plausíveis, vectors CVSS reais, categorias OWASP variadas, pelo menos uma
  evidência anexada e comentários em alguns
- 1 avaliação de maturidade preenchida com respostas variadas
- 2 pentesters e 2 usuários CLIENT
O seed precisa ser idempotente (upsert) ou documentar o reset limpo.

CHECKPOINT 4 — Evidências de qualidade
1. Rodar o pipeline do SonarQube no GitHub Actions; capturar Quality Gate,
   cobertura e security hotspots em docs/evidencias/sonarqube/
2. OWASP ZAP baseline contra a stack local; relatório HTML em
   docs/evidencias/zap/
3. Corrigir o que for grave E barato. O que não for, listar como "limitações
   conhecidas" no README — isso RENDE na banca, demonstra maturidade de engenharia.

CHECKPOINT 5 — Documentação final
1. docs/DEMO.md — roteiro passo a passo da demo nos três perfis, com tempo
   estimado por passo (~10 min no total): landing → planos → onboarding →
   aprovação do admin → aplicação e projeto → pentester registra finding CRITICAL
   (push chega no celular) → evidência → relatórios PDF → maturidade → dashboards
2. README.md na raiz — pitch, stack, setup do zero (clone → docker → migrate →
   seed → três apps rodando), screenshots, diagrama de arquitetura em Mermaid,
   limitações conhecidas, trabalho futuro (IA, chat, tickets, observabilidade)
3. PRD_VIVO.md: todas as features ✅, progresso 100%, marco final
4. Atualizar docs/Vulnera/00-Hub/Contexto Mestre v4.md com o estado final

CHECKPOINT 6 — Encerramento
Rodar o docs/DEMO.md inteiro, do zero, cronometrando. Cada passo tem que
funcionar sem improviso — se algo falhar, conserte antes de seguir.
Depois: relatório final + PR para develop + PR develop → main + tag v1.0.0.
Sugira no relatório uma estrutura de slides (problema → solução → arquitetura →
demo → qualidade → lições aprendidas). Os slides o Rafael monta.

NÃO FAZER: qualquer feature nova. A Fase 8 é fechamento — bug fix, polimento,
documentação e demo. Escopo novo vira "trabalho futuro" no README.
```

---

## Prompt de retomada (sessão interrompida)

```
Retomando o Vulnera. Sessão na raiz do repositório.
1. Leia PRD_VIVO.md, rode `git status` e `git log --oneline -15`.
2. Abra o prompt da fase atual em docs/ROADMAP_PROMPTS.md e compare os
   checkpoints com o que existe de fato no código.
3. Me diga: checkpoints concluídos, checkpoint em andamento, próximo passo
   concreto. Não refaça o que já está pronto.
4. Continue de onde parou.
```

## Prompt de fechamento de fase

```
Fechar a fase atual do Vulnera:
1. cd app/api && npm run check ; cd ../web && npm run build
2. Rodar o smoke E2E do último checkpoint do prompt da fase
3. Protocolo CLAUDE.md §0.1 completo: PRD_VIVO (✅ + marco + %), docs/BACKLOG.md
   (tasks ✅), docs/ROADMAP_PROMPTS.md (badge + seção Histórico), Changelog do
   vault, ADR novo se houve decisão
4. Relatório §0.2 S5
5. Commits organizados + PR para develop com checklist na descrição.
   Liste as KANs do Jira correspondentes para eu mover para Done.
```

---

_Este arquivo é estável durante a execução. Quem rastreia o avanço é o `PRD_VIVO.md`. Ao concluir cada fase, acrescente aqui badge e histórico (CLAUDE.md §0.1 R3)._

---

# Fase 6.5 — Design System + Dashboards analíticos ✅ Concluída em 2026-08-09

> Fase inserida **entre a 6 e a 7**, de propósito: o mobile da Fase 7 herda os
> tokens definidos aqui em vez de inventar os próprios.

**Objetivo do prompt:** transformar o frontend utilitário em produto. Quatro
entregas: design system próprio com temas, biblioteca de componentes sem Radix,
camada de movimento, e dashboards analíticos por aplicação.

## Histórico

| Campo | Valor |
|---|---|
| Branch | `feat/fase-6.5-design-system` |
| PR | — (o prompt pediu explicitamente para **não** commitar nem abrir PR) |
| Data | 2026-08-09 |
| Testes | backend 225 → **247** · frontend 0 → **24** |

### O que foi entregue

- **CP0** auditoria com números: 11 componentes / 257 linhas, 3 importações de
  Radix (uma delas morta), zero agregação no backend.
- **CP1** `tokens.css` com 7 rampas OKLCH, escalas de tipografia/espaçamento/
  raio/elevação/movimento, 3 temas sem flash, `check-contrast.mjs` e
  `/styleguide`.
- **CP2** ~30 componentes próprios, Radix removido, contrato de acessibilidade
  por componente.
- **CP3** `motion` 13 com hook central de `prefers-reduced-motion` e 8 padrões.
- **CP4** 4 endpoints de métricas, histórico reconstruído do `AuditLog`,
  agregação no banco, 22 testes novos.
- **CP5** dashboard de 4 abas com 5 gráficos tematizados.
- **CP6** filtros na URL com filtragem cruzada e chips.
- **CP7** migração das 13 telas (parcial — ver desvios).
- **CP8** 24 testes de frontend; **validação no navegador bloqueada**.
- **CP9** ADRs 022-025, `DESIGN_SYSTEM.md` e docs vivos.

### Desvios do plano

1. **O prompt mandava `cd app/api && docker compose up`.** Não existe compose em
   `app/api` — o arquivo sempre esteve na raiz. Adaptado e registrado no ADR-022.
2. **CP7 ficou parcial.** As 13 telas usam os tokens e os componentes novos, e o
   build e os tipos estão limpos. Login, Register, Plans e o layout foram
   **reescritos** com skeleton, estado vazio e estado de erro. As demais
   receberam a migração mecânica (tokens, variantes, API dos componentes) mas
   **não** o polimento tela a tela que o CP7 pedia. Registrado como task 6.5.11
   em `docs/BACKLOG.md`.
3. **CP8 parcialmente bloqueado.** A extensão do Chrome não conectou (mesmo
   bloqueio da Fase 6). Substituído por validação headless: 24 testes com
   jsdom + `axe-core`, mais a medição matemática de contraste. Isso cobre
   acessibilidade e contraste, mas **não** cobre aparência real, responsividade
   nem console do navegador. Limitações L-10 e L-09 no `BACKLOG.md`.
4. **`Field` e `Label` coexistem.** O plano previa só `Field`; o `Label` avulso
   foi mantido para formulários que já controlam os próprios ids — igualmente
   correto em acessibilidade, só mais manual.

### Bugs encontrados e corrigidos durante a execução

| Onde | O quê |
|---|---|
| `tailwind.config.ts` | `borderWidth` e `borderColor` com a mesma chave `strong` faziam `border-strong` emitir largura **e** cor: todo `border border-strong` virava 2px em silêncio |
| `metrics.service.ts` | `{ applicationId, de, ate, ...opcoes }` — o spread sobrescrevia as datas com `undefined`. O Prisma ignora `undefined`, mas em SQL cru `>= NULL` não casa nada: risk score e aging zeravam sem erro |
| `metrics.service.ts` | lia `actor.companyId`, que **não existe no JWT** (`authMiddleware` popula só `{userId, role}`). Todo CLIENT recebia 403 |
| `use-focus-trap.ts` | usava `offsetParent === null` para checar visibilidade — errado para todo elemento `position: fixed`, ou seja, todo overlay |
| `tabs.tsx` | não funcionava sem controle externo nem `paramUrl`: os cliques chamavam um `aoMudar` inexistente |

---

# FASE 9 — DAST (OWASP ZAP) ✅ Concluída em 2026-09-05

**Branch:** `feat/dast-zap` · **Depende de:** Fase 6 (design system), Fase 5 (padrão de camadas)

Módulo novo fora da numeração original do BACKLOG v4 (Fases 3-8) — entrada
posterior, prompt dado diretamente ao agente numa sessão dedicada. Resumo do
escopo pedido (prompt completo na sessão que gerou este módulo, não
reproduzido aqui por extensão): dar ao PENTESTER um fluxo de "um campo e um
botão" que sobe um container OWASP ZAP por scan, roda spider + active scan
contra uma URL, persiste os alertas normalizados, e serve três saídas —
findings na interface, HTML original do ZAP, e PDF client-side. Nove fases
internas (0-9): reconhecimento do ZAP, schema, runner Docker, pipeline de
findings, API+RBAC, testes, UI, PDF, validação end-to-end, documentação.

## Histórico

**Branch:** `feat/dast-zap` (renomeada de `feat/scan-dast-OWASP`, sem commits — decisão reversível registrada no relatório da Fase 0) · **Data:** 2026-09-05 · **PR:** não aberta (instrução explícita do prompt: não commitar, não abrir PR)

Todas as 9 fases internas concluídas numa sessão contínua, com checkpoints
reportados ao final de cada uma. Nenhuma delas exigiu parar e perguntar pelas
condições listadas no prompt (falha de verificação, schema além do previsto,
Docker indisponível, contrato público quebrado) — a única pausa real foi a
decisão do enum nativo (abaixo), resolvida com uma pergunta direta.

Desvios do prompt original:

- **Enum nativo em vez de String.** O prompt pedia `enum DastScanStatus`/`enum DastRisk` nativos do Prisma; o `schema.prisma` documenta como filosofia "sem enums nativos" (String + validação em TS). Divergência sinalizada explicitamente ao Rafael antes de aplicar a migration (pergunta direta, não decisão unilateral) — escolhida a via do prompt, registrada como exceção consciente em `schema.prisma` e no `ADR-028`.
- **`DAST_FORCE_SIMULATE` (env var nova, não estava no prompt).** Sem ela, a suíte de testes ficaria refém de o Docker "por acaso" estar indisponível no ambiente de CI — um dia em que alguém rodasse os testes com Docker instalado, os testes de ciclo de vida passariam a tentar um scan real (lento, de rede). O flag força o fallback determinístico sempre, independente do ambiente.
- **`simulateScan` ganhou suporte a `timeoutMs`** (não pedido explicitamente) — sem isso, `DAST-LIFE-03` (timeout marca FAILED) não seria testável sem Docker real, já que o fallback simulado sempre completava em ~3s fixos.
- **`requestedByName` adicionado ao payload de `/report/data`** (não estava no prompt) — a capa do PDF pede "quem executou", e o endpoint original só devolvia `requestedById` (um cuid cru). Pequeno join a mais no service, sem migration.
- **`StatusBadge` (componente compartilhado do design system) ganhou 4 entradas novas** (QUEUED/RUNNING/FAILED/CANCELLED) — extensão de um componente usado pelo resto do app, sinalizada aqui por afetar superfície compartilhada (mesma lógica de S3/R4 do CLAUDE.md, embora reversível e de baixo risco).
- **Tabela HTML manual em vez do componente `<Table>` do design system**, tanto na lista de scans quanto na tabela de findings — decisão de consistência com o padrão real predominante no código (`applications-page.tsx`, `project-detail-page.tsx` já usam `<table>` manual), e porque `<Table>` não tem suporte nativo a linha expansível (necessária pro detalhe de finding), que teve que ser construída do zero de qualquer forma.
- **Descrição/solução/reference do ZAP passam por `stripHtml()` antes de persistir** (não pedido) — o ZAP devolve esses campos em HTML (`<p>`); sem limpar, a tela e o PDF mostrariam tags cruas.

Bugs reais encontrados e corrigidos durante a execução:

| Onde | O quê |
|---|---|
| `dast-scan.service.ts` (`runInBackground`) | Corrida genuína: cancelar um scan simulado não interrompe de verdade o `setTimeout` interno (só o Docker real morre na hora via `killContainer`) — o scan cancelado ainda tentava, ~3s depois, persistir findings e marcar conclusão num registro que já não era mais `RUNNING`. Corrigido com checagem de estado antes de persistir findings E antes de marcar conclusão. Bug de produção real, não só de teste — a mesma corrida existiria com Docker real numa janela menor. |
| `zap-runner.service.ts` (`isDockerAvailable`) | Timeout de 5s pro `docker info` classificava Docker como indisponível nesta máquina (Docker Desktop/WSL2 levou ~6s na primeira chamada "fria"), derrubando scans reais pro fallback simulado por engano. Subido pra 10s. |
| Ambiente (pré-existente, não causado pelo módulo) | `npm run check` do backend já estava quebrado no branch antes de qualquer código do DAST: Prisma Client desatualizado (faltava `expoPushToken`) + `expo-server-sdk` ausente do `node_modules` + migration `add_expo_push_token` nunca aplicada no banco de teste. Resolvido como pré-requisito (`prisma generate`, `npm install` na raiz, `prisma migrate deploy` no banco de teste). |

**Validação em navegador real:** a extensão do Chrome não conectou nesta
sessão (mesmo bloqueio recorrente de todas as fases anteriores). Resolvido
com o fallback já comprovado do projeto: Playwright instalado ad-hoc no
scratchpad, Chromium baixado na hora, dois scripts cobrindo 26 checks contra
a stack de dev real rodando de verdade (`npm run dev` nos dois workspaces,
não headless/mock) — login real, RBAC visual (CLIENT sem item de menu e
redirecionado ao forçar `/dast`), scan RUNNING com polling e cronômetro
reais, scan COMPLETED com tabela/filtro/busca/expansão de linha, download de
PDF via clique real na UI (arquivo validado depois com `pdf-lib`), abertura
do relatório HTML do ZAP em nova aba com iframe sandboxed, responsivo em
375/768/1440, console limpo em toda a navegação. Screenshots e o PDF real
ficam com o Rafael.

Testes: 269 → 315 no backend (42 novos: SEC-01..05, RBAC-01..09, PIPE-01..05,
LIFE-01..04, mais o fluxo feliz completo), cobertura 89-96% nos 3 services
novos, zero dependência de Docker na suíte. Frontend: build e lint limpos
(nenhum teste automatizado novo — a validação foi via Playwright real, ver
acima).

---

# FASE 9.1 + 9.2 — DAST: scan real na stack, e o que fazer com o resultado

Duas sessões consecutivas em 2026-09-09, na mesma branch `feat/dast-zap`.
A 9.1 fez o scan real funcionar dentro do `docker compose` (ADR-031); a 9.2
verificou se aquilo era mesmo verdade e deu ao pentester o que fazer com o
resultado (ADR-032).

## Histórico

**Branch:** `feat/dast-zap` (sem commits — mesma decisão de todas as fases
anteriores: trabalho completo em working tree, o Rafael decide quando
commitar) · **Data:** 2026-09-09 · **PR:** não aberta

### 9.1 — o que foi entregue

ZAP em **modo daemon por scan** conduzido pela API HTTP dele (spider →
passivo → ativo → relatórios), DooD na stack (`docker-cli` na imagem +
socket do host montado), watchdog de concorrência com fila FIFO, e as
colunas que tornam um resultado simulado distinguível de um real. Fecha as
três causas e a lacuna de produto de `docs/DAST-DOCKER-GAP.md`.

### 9.2 — o que foi entregue

**Primeiro, verificação.** O prompt pedia para *garantir* que o watchdog
respeita os limites e que o scan funciona de verdade — então nada foi aceito
no papel. Medido na stack real: `which docker` dentro do container da API
responde; três scans disparados juntos produziram **exatamente dois
containers do ZAP** no `docker ps` e um na fila com alerta; o terceiro entrou
sozinho ao abrir vaga; três scans reais concluíram com `simulated: false` em
39-52s.

**A verificação achou o que a leitura não acharia.** O watchdog limitava
*quantos* scans rodam, mas **nada limitava quanto cada um consome**: dois
scans reais ocupavam ~960% de 1200% de CPU e cresciam sem teto de RAM
(`936MiB / 7.7GiB` e `1.39GiB / 7.7GiB` — 7.7GiB é a VM inteira do Docker).
Respeitar "no máximo 2 scans" e ainda assim travar a máquina não é respeitar
limite nenhum, e o cenário em que isso dói é a apresentação. Corrigido com
`DAST_ZAP_MEMORY`/`DAST_ZAP_CPUS` e um `-Xmx` derivado — os dois **têm** de
andar juntos, porque o `zap.sh` calcula o heap a partir da RAM do *host*, não
do limite do cgroup, e sozinho o `--memory` só transformaria "sem teto" em
"morre por OOM no meio do active scan". Depois: `912MiB / 2GiB | 64%`.

Também foram tapados dois buracos de heartbeat que abortariam scans
legítimos: o `docker run` na primeira execução de uma máquina (pull de
~3.7GB, sem pulso, e o watchdog corta em 2min — justamente o primeiro scan de
uma máquina nova) e o download dos relatórios (dois `httpGet` de 120s contra
um limite de silêncio de 120s).

**Depois, as três frentes escolhidas pelo Rafael:** triagem no silo, promoção
para `Vulnerability` e comparação entre execuções. Detalhe e racional no
ADR-032; o ponto que mais importa é que a promoção **não inventa vetor
CVSS** — ela sugere e o humano revisa, que é o que mantém a RN10 intacta e
responde a objeção que tinha feito o ADR-029 recusar a integração.

### Desvios do plano

- **`npm install --save-dev @playwright/test` no `app/web`** (mexe no
  `package.json`, aprovado explicitamente pelo Rafael na abertura da sessão,
  entre três opções oferecidas). Playwright deliberadamente **fora** do
  `npm run check`: os E2E exigem a stack de pé, e o `check` precisa continuar
  rodando sem Docker.
- **`tsconfig.json` do web passou a incluir `e2e` e `playwright.config.ts`** —
  sem isso, erro de tipo em teste E2E não seria pego por `npm run build`.
- **Dois erros de lint pré-existentes corrigidos** em
  `tests/integration/maturity.test.ts` (`token` desestruturado e nunca usado,
  do commit `ebcae32`, Sprint 8). Fora do escopo pelo S6, mas **bloqueavam o
  `npm run check`**, que o §11 exige antes de PR — é a exceção que o próprio
  S6 prevê. Correção trivial de duas linhas, sem mudança de comportamento.
- **ADR-031 e ADR-032 indexados em `docs/DECISIONS.md`.** O ADR-031 tinha
  ficado só como arquivo, sem entrada no índice — corrigido por R5 (o doc se
  ajusta ao que existe), sem reescrever nada do passado.

### Bugs encontrados e corrigidos durante a execução

| Onde | O quê |
|---|---|
| `zap-runner.service.ts` | Sem `--memory`/`--cpus`, dois scans simultâneos consumiam quase toda a CPU da máquina e RAM sem teto. Achado ao **medir** a stack, não ao ler o código. |
| `zap-runner.service.ts` | `docker run` e download de relatórios ficavam fora de qualquer loop de polling e podiam passar dos 2min de silêncio — o watchdog abortaria scans legítimos, inclusive o primeiro scan de qualquer máquina nova. |
| `dast-scan-detail-page.tsx` / `dast-promote-dialog.tsx` | Link para `/vulnerabilities/:id`, rota que **não existe** (a do produto é `/findings/:id`). **Pego pelo Playwright** — é exatamente a classe de bug que passa por teste de componente e por teste de endpoint, porque cada metade funciona isolada. |

### Validação em navegador real

Desta vez com Playwright versionado no repositório em vez de ad-hoc no
scratchpad (a extensão do Chrome segue sem conectar, como em todas as fases
anteriores). Seis casos E2E contra a stack real, incluindo um que prova que
**a barra de progresso mede em vez de estimar**: ele exige que o percentual
suba *e* que as fases nomeadas do ZAP apareçam na tela — uma barra baseada em
tempo decorrido passaria na primeira asserção e falharia na segunda.

Testes: 333 → **353** no backend (`dast-triage.test.ts` com 16 casos, mais 4
unitários de limite de recurso), 34 no frontend, 6 E2E. `lint` verde nos dois
workspaces.

### Adendo — 2026-09-10: o vault entrou no dia (sessão de documentação)

Sessão só de documentação, sem uma linha de código tocada. O módulo DAST
estava documentado no repositório (`docs/DAST.md`, ADRs 028-032, PRD,
BACKLOG, DECISIONS) mas **não no vault** (`docs/Vulnera/`), que o `CLAUDE.md`
§0 define como fonte de verdade do domínio — o changelog do vault parava em
2026-08-18 e nenhuma nota de entidade, módulo, fluxo ou enum conhecia o DAST.

Criadas: `02-Dominio/Entidades/DastScan.md` e `DastFinding.md`,
`03-Produto/Modulos/DAST.md`, `03-Produto/Fluxos/Fluxo - Scan DAST.md`,
`06-Dados/Enum - DAST.md`.

Atualizadas: `Changelog do Projeto` (sessões 28, 29 e 30),
`Contexto Mestre v4`, `Vulnerability`, `MER Conceitual`,
`Entidades e Relacionamentos`, `Matriz de Permissoes`, `Jornada - Pentester`,
`OWASP ZAP`, `Docker Compose`, `Dockerfiles`, `Roadmap Fases`,
`Decisoes Recentes`, `Status de Preenchimento do Vault`, `Testes`,
`Evidencias para Banca` e os MOCs de Domínio, Produto e Vulnera.

Correções por R5 (o código é a verdade), listadas para não passarem em branco:

- `docs/DAST.md` §1 e §10 ainda afirmavam que o módulo **não** importa achados
  para `Vulnerability` — falso desde o §11 do mesmo arquivo (Fase 9.2). §6
  também não tinha as colunas de triagem nem a proveniência.
- `09-TCC/Testes.md` dizia que Playwright estava fora do escopo — voltou em
  2026-09-09.
- `05-Infra-DevSecOps/OWASP ZAP.md` descrevia só o ZAP manual do
  [[ADR-007 - Sonar informativo e ZAP manual]]; agora separa os **dois papéis**
  (ferramenta de DevSecOps × motor do módulo DAST).
- `05-Infra-DevSecOps/Docker Compose.md` listava MySQL/SonarQube/Mailhog e
  "código roda local"; a stack inteira sobe no compose desde o ADR-022.
- `08-Operacao/Backlog/Roadmap Fases.md` estava congelado em 2026-07-26 (Fases
  3-8 como backlog) e tinha `\n` literais que impediam a tabela de renderizar.
- `ADR-001` (plataforma **não** executa ataque real) ganhou um aviso de tensão
  com o que o DAST faz. **Status não alterado** — rebaixar ADR é decisão do
  Rafael (§0.2 S3).

---

# INICIATIVA — Exposure & Remediation Management ✅ CP-0 a CP-7 concluídos em 2026-09-16

> Branch `feat/exposure-remediation-management`, a partir de `dev` @ `84e1518`.
> Documento técnico: `docs/EXPOSURE_REMEDIATION.md`.

## O que foi entregue

Sete checkpoints, na ordem em que a pergunta operacional aparece na vida de
quem usa o produto:

| CP | Entrega | ADR |
|----|---------|-----|
| CP-0 | Baseline: build do web destravado, decisões D1–D10 | ADR-033 |
| CP-1 | Contexto de risco da aplicação | — |
| CP-2 | SLA de remediação — persiste o prazo, deriva o estado | ADR-034 |
| CP-3 | Vulnera Risk Score aditivo | ADR-035 |
| CP-4 | Aceite formal de risco como entidade | ADR-036 |
| CP-5 | Playbooks + OWASP Top 10 por CLI, com snapshot offline | ADR-037 |
| CP-6 | Buscas salvas e watchlists | ADR-038 |
| CP-7 | Quadro de remediação por menu + `assignedTo` ponta a ponta | ADR-039 |

**CP-8 (Exposure Graph) NÃO foi implementado.** Era condicional e fica para uma
próxima rodada; as decisões D8/D9 continuam registradas.

## Histórico

- **Branch:** `feat/exposure-remediation-management`
- **PR:** a abrir — a entrega foi validada localmente, sem commit (pedido
  explícito do Rafael em todas as sessões da iniciativa)
- **Commits anteriores da branch:** `3e67abc` (CP-0), `fbd8027` (CP-1 a CP-3 +
  scaffold do CP-4)

### Desvios do plano

1. **A fórmula do VRS mudou antes da implementação.** O relatório de mapeamento
   propunha multiplicativa; a implementação é **aditiva**, por
   explicabilidade — ver ADR-035.
2. **CP-8 não entrou.** Era condicional a todos os gates anteriores estarem
   verdes; eles estão, mas o orçamento da rodada foi para o endurecimento e a
   documentação dos sete CPs entregues, que é o que a banca lê.
3. **Um ADR a mais que o previsto.** O plano falava em ADR-034 a 038; saíram
   **034 a 039**, porque separar "buscas salvas" de "quadro sem arrastar" num
   ADR só teria misturado duas decisões independentes.

### Bugs encontrados no caminho (e corrigidos)

| O quê | Como apareceu |
|---|---|
| `where()` do Prisma: uma chave `AND` por filtro composto, e a última apagava as anteriores — SLA + aceite perdia o SLA **em silêncio** | ao acrescentar o terceiro filtro composto (responsável) |
| Tradução pt-BR do A10 com três headings divergentes (`## Como Previnir`) — o A10 entrava no catálogo **sem remediação** | no primeiro seed real, conferindo o conteúdo gravado |
| `IndexTopTen.md` tem uma 11ª seção ("A11 – Next Steps") que não é categoria | teste OWASP-P-07 |
| `config/` faltando no `COPY` do Dockerfile do web — build quebrava só **dentro** do container | `docker compose build --no-cache` |
| `SavedQuery` era o único model com `@default(uuid())`; e o validador de id rejeitava os **cuid** reais do produto, descartando em silêncio o filtro por empresa/projeto | teste SQ-10 |

### O que ficou de fora, de propósito

- CP-8 (Exposure Graph).
- Pesos do VRS configuráveis por tenant.
- Conteúdo das ~122 Cheat Sheets (a v1 guarda o link).
- CSP no servidor de desenvolvimento (ver ADR-037).
- Notificação ao ser atribuído — a tabela `Notification` continua inativa.


## DAST — correção operacional solicitada diretamente (2026-09-28)

✅ Concluída em 2026-09-29 — modos explícitos, confirmação de execução real, retry e falhas tratadas, baseline GET/passivo e validação em alvo local. Relatório: `docs/DAST-VALIDACAO-2026-09-28.md`.

### Histórico

- Branch: `feat/dast-real-explicit-mode`; commit local detalhado solicitado, sem PR/push nesta sessão.
- Pedido: análise da simulação involuntária em WSL 4 GB, implementação e revisão de todos os critérios.
- Decisão autônoma: interpretar baixo impacto como análise passiva com GET restrito; não existe POST universalmente seguro. Retry de leituras, sem repetir ações de navegação. ADR-042 registra a redução explícita de cobertura em relação ao pipeline ativo anterior.
- Trabalho futuro separado do aceite: relatório parcial, digest fixo, telemetria de pico, retenção e isolamento de egress. Sem alteração de schema/AGENTS.md.

- Fechamento em 2026-09-29: estados reais/de demonstração/falha reconferidos, relatório atualizado, alvo descartável removido e commit local solicitado. Fila existente mantida sem mensageria externa.


# CORREÇÃO — Issue #19: criação administrativa de Application

✅ **Concluída em 2026-09-30** — implementação e validação funcional (100%, CP-0 a CP-3).

**Data:** 2026-09-30 | **Branch:** `fix/19-admin-create-application` | **Base:** `fecacab3` | **Commit local:** `7b847c4` (`7b847c473e10ed1ca93e787704ed9a91dd1f70ab`), `fix(application): complete admin company selection flow` | **Push:** usuario fara o push final; ainda nao ocorreu | **PR:** nao aberta.

## Checkpoints

| CP | Estado | Resumo |
| --- | --- | --- |
| CP-0 — Baseline | ✅ | Confirmada a branch e comparada a `dev` em `f301fd0`; serviço já resolvia o alvo ADMIN, mas a UI não enviava a seleção. |
| CP-1 — Contratos web | ✅ | `CreateApplicationInput` aceita `companyId` opcional; `UpdateApplicationInput` exclui o campo; mensagem contextual para `MISSING_COMPANY_ID`. |
| CP-2 — Modal por papel | ✅ | ADMIN seleciona explicitamente empresa; CLIENT não recebe seletor. Proteção contra envio duplicado/resposta tardia, reset, invalidação e smoke Chrome real 44/44. |
| CP-3 — Validação final | ✅ | Web serial 257/257 em 21 suítes (54,59 s), focal 20/20, lint 0 erros/9 avisos preexistentes, contraste 66/66 e build `tsc + vite` aprovados. API full 588/588 em 43 suítes, focal 42/42 e build aprovado. Ressalva: check global da API ainda acusa dois imports preexistentes não usados em `vulnerability.service.ts:45`; gate global API não está verde. |

## Decisão e desvio do plano

ADR-043 registra a exceção estreita: somente ADMIN informa empresa no POST de criação; a API valida existência e gates de assinatura ativa/limite. CLIENT continua usando a empresa do banco e body forjado não altera o escopo; PENTESTER continua sem criar. `companyId` não entra em update. Sem alteração de schema, migration ou JWT; mobile não tem consumidor de criação.

O plano previa o `Select` customizado dentro do modal. Seu popover sai em portal para fora do conteúdo do Dialog e conflita com o `inert`/dismiss do overlay. O modal usa `<select>` nativo estilizado por `CLASSES_CONTROLE`, preservando teclado nativo e foco dentro do diálogo. A limitação geral ficou como L-19 no BACKLOG; componentes globais não foram ampliados nesta issue.

## Histórico

- **Branch/base:** `fix/19-admin-create-application`, base `fecacab3`; comparação com `dev` em `f301fd0`.
- **Data:** 2026-09-30.
- **Marco administrativo posterior:** commit local `7b847c4` (`7b847c473e10ed1ca93e787704ed9a91dd1f70ab`), mensagem `fix(application): complete admin company selection flow`; push final pelo usuario, ainda nao ocorreu; PR nao aberta.
- **Validação final:** smoke Chrome 44/44; Web serial 257/257 (21 suítes, 54,59 s), focal 20/20, lint sem erros (9 avisos preexistentes), contraste 66/66 e build aprovado com aviso conhecido de tamanho do bundle. API 588/588 (43 suítes), focal 42/42, cobertura de `application.service` 100% linhas/funções, 85,71% branches e 94,44% statements; build aprovado.
- **Ressalva de gate:** `npm run check` global da API não está verde por dois imports não usados preexistentes em `vulnerability.service.ts:45` (`UserEntity` e `UserResponseDTO`).
- **Resultado que substitui o snapshot intermediário:** os testes Remediação/SLA passaram na execução serial final; as falhas do baseline paralelo 237/240 não persistiram, sem causa comprovada para as falhas anteriores.
- **Desvio:** Select nativo em vez do Select customizado devido ao conflito de portal/foco dentro do Dialog (L-19).

### Marco intermediário preservado — 75%, supersedido pela conclusão acima

O registro anterior reportava CP-0 a CP-2 concluídos e testes Web finais pendentes. Esse estado foi substituído após CP-3, sem apagar o histórico da evolução.

### Marco administrativo posterior - 2026-09-30

Commit local `7b847c4` (`7b847c473e10ed1ca93e787704ed9a91dd1f70ab`), mensagem `fix(application): complete admin company selection flow`. O usuario fara o push final; nenhum push ocorreu e PR nao aberta.


# CORREÇÃO — Issue #20: fluxo de criação de Project pela interface

✅ **Concluída em 2026-10-01** — CP-0 a CP-4 validados (100%, 5/5).

**Branch:** `fix/20-create-project-flow` | **Commit/push:** não realizados | **PR:** não aberta.

## Checkpoints

| CP | Estado | Resultado |
| --- | --- | --- |
| CP-0 — Baseline e decisão comercial | ✅ | Decisão registrada no ADR-044 e nas notas de RN07, Plan e Remediation Service. Sem alteração de schema ou migration. |
| CP-1 — Entrada visível | ✅ | CTA permanente em Projetos para ADMIN/CLIENT, sem criação para PENTESTER; state de retorno seguro para `/projects` e `/applications`. Projects 11/11; Applications 21/21. |
| CP-2 — Wizard compartilhado | ✅ | Elegibilidade, pré-seleção, nome, revisão, cancelamento sem POST, foco e cache validados. Wizard 32/32; Web 297/297 em 22 suítes. |
| CP-3 — Regras de negócio | ✅ | API focal Project 24/24; cobertura do service 100% linhas/funções, 84,31% branches e 93,2% statements; builds host/Docker aprovados. |
| CP-4 — Aceite integrado | ✅ | Smoke CLI Playwright real 1/1 sem mocks/trace; Prisma somente leitura confirmou exatamente dois Projects do marcador e igualdade dos vínculos Company/Application/Project; screenshots e critérios de role, lista, cancelamento, keyboard/foco e mobile aprovados. |

## Decisão e desvios

O wizard existente “Nova análise” foi reutilizado como fluxo de criação de Project. A origem de cancelamento fica restrita a `/projects` ou `/applications`; a pré-seleção de Application não se perde. O nome após trim aceita de 1 a 191 code points. Regras comerciais usam assinatura ACTIVE e Plan da empresa da Application, capacidade de estados abertos e remediação opt-in. RN05 segue sendo um Project por Application, incluindo COMPLETED.

Não houve alteração de schema, migration, dependências, lockfile, commit, push ou PR. A checagem concorrente de RN05 e `maxProjects` continua separada e não é serializada com create; a entrega não promete proteção contra corridas.

## Histórico

- **Branch:** `fix/20-create-project-flow`; PR não aberta; commit/push não realizados.
- **Data de conclusão:** 2026-10-01.
- **Web:** 297/297 testes em 22 suítes; lint com 0 erros e 9 avisos preexistentes; contraste 66/66; builds TypeScript/Vite/Docker aprovados.
- **API:** Project focal 24/24; builds host/Docker aprovados. Full API 598/601 em 43 suítes devido a três falhas ambientais `spawn EPERM` no DAST; repetição isolada/escalada 17/17. `npm run check` global continua não verde pelos dois imports preexistentes não usados em `vulnerability.service.ts:45`.
- **Smoke/evidências:** CLI Playwright 1/1 contra stack real, sem mocks e sem trace; duas criações 201; consulta Prisma somente leitura confirmou exatamente os Projects `cmupi93xj002low01w0huund3` e `cmupi9pm3002pow016ngfsa20`, ambos com `companyId` `cmupi8tnb0025ow018s67pn70`, igual ao da Application escolhida. JSON e screenshots em `output/issue-20/`; matriz de dez critérios em `output/issue-20-qa-report.md`.
- **Desvios/limitações:** Browser RPC recusado por trusted path, substituído por CLI Playwright em Chromium no container temporário. A primeira rodada expôs 429 legítimo após burst do dashboard; o spec respeitou `Retry-After` e retomou pela ação da UI, sem desativar o limiter ou repetir POST. Falhas ambientais DAST e lint global API permanecem documentados, sem correção fora do escopo. A corrida de capacidade/RN05 permanece como trabalho futuro.
## Correção — carregamento na navegação (2026-10-01)

✅ Concluída em 2026-10-01 — 100% (4/4 tasks).

Pedido do Rafael: investigar erro ao entrar/trocar de tela, que só recuperava
com “Tentar novamente”; alinhar dúvidas antes de trabalhar e criar branch
partindo de `dev`, com espera visual fluida quando necessária.

- NAV-01: ✅ Branch de origem validada; diagnóstico HTTP 200/200/200/429 e
  recuperação depois de seis segundos. APIs já retornam Promises corretamente.
- NAV-02: ✅ Retry central respeitando a API, cache 30 s, invalidações após
  gravações e limpeza de sessão. Falhas definitivas/mutations sem retry.
- NAV-03: ✅ Métricas por aba, janela estável, contexto da transição e spinner
  acessível após 200 ms, respeitando movimento reduzido.
- NAV-04: ✅ Web 286/286, lint sem erros, contraste 66/66, build e Chrome 17/17;
  PRD/BACKLOG/FRONTEND_WEB/Changelog e ADR-044 atualizados.

## Histórico

- **Branch/base:** `codex/fix-page-loading` ← `origin/dev` em `36fcaec`.
- **Data:** 2026-10-01; commit local, sem push/PR.
- **Validação:** Web no contêiner com dependências existentes; 286/286 em 27
  suítes, lint 0 erros/9 avisos anteriores, contraste 66/66 e build aprovado.
  Chrome dev/StrictMode/API real: 17/17, incluindo 429 real recuperado em
  6,276 s e painel com dados em 375 px/movimento reduzido.
- **Decisão:** ADR-044; relatório `output/page-loading-validation.md`.
- **Desvios:** causa é rate limiting + política de carregamento, sem falta de
  await. Build do host limitado pelas dependências preexistentes ausentes;
  contêiner validou fonte atual sem instalar pacotes. Não é uma nova fase de
  produto; limites da API, schema e dependências foram preservados.


## Histórico — refatoração autenticada do mobile (2026-10-06)

**✅ 2026-10-06 — Refatoração autenticada do mobile e integração real (100%).** Branch `mobile/api`: Home, ProjectDetail, FindingDetail, Minha conta e navegação redesenhados com violeta/liquid glass, conforme autorização visual do usuário; login e seus tokens/componentes preservados. Projetos, perfil, vulnerabilidades, evidências e comentários usam a API real; paginação de findings/comentários, facetas do servidor, estados de erro separados de vazio e limpeza de cache por sessão. Refresh concorrente/conta trocada e Retry-After tratados. Typecheck/lint aprovados, exports Android/web aprovados, **30/30 checks** (10 API real, 6 cliente HTTP, 14 UI). Sem mudanças na API/schema/migrations ou manifestos/lockfiles. Validação visual em preview 390/320 px; aparência nativa e push no aparelho continuam pendentes. Relatório: `app/mobile/output/mobile-refactor-report.md`; ADR-045.

- Branch: `mobile/api`; sem commit, push ou PR.
- Escopo: continuidade da Fase 7; não cria uma fase nova nem altera seu histórico de conclusão.
- Desvio autorizado: visual livre nas telas após o login; roxo/liquid glass preservados.
- Detalhes da API, autorização e fluxo read-only seguem a documentação funcional vigente.
- As menções antigas a testar push no Expo Go Android são históricas: o código atual trata esse ambiente como indisponível. O teste de push exige um build compatível e aparelho.
- Evidências e limites: `app/mobile/output/mobile-refactor-report.md`.

---

# Assistente Vulnera — orientação contextual (pedido de 2026-10-23)

### Histórico de fluidez e modo discreto — ✅ Concluída em 2026-11-16 (código)

- **Fechamento de aplicação AI-UI-09 — ✅ Concluído em 2026-11-16:** Web de `330d5ff` aplicada exclusivamente em 8086; smoke real de gestos/painel/modo discreto/rascunho, zero POST do assistente/erros de página/CSP. API/DB/Mailhog/volumes, contagens, atlas e `.env` preservados; zero scans. Backup e artefatos brutos locais; sem seed/reset ou Gemini adicional.

- **Branch/base:** `refactor/assistant-ui`, `9504cd9`; PR #77/dev intactos. Usuário escolheu somente quatro melhorias, excluindo as demais sugestões.
- **Resultado:** entrada/saída do chat, olhar amortecido/misturado, reações locais de resultado e modo discreto, com conversa/rascunho/posição na sessão. ADR-065 registra a decisão.
- **Validação:** Web 690/690, contraste 132/132, build; 11 regressões e cinco novos cenários de navegador, zero erros de página/CSP/axe. Ensaio de cadência estável, sem alegar FPS universal.
- **Limites:** sem backend/schema/dependência nova, Gemini adicional, persistência após reload ou promessa de arquivo salvo no disco. Aplicação exclusiva da Web principal no checkpoint AI-UI-09. [Relatório](QA_VUVU_FLUIDEZ_2026-11-16.md).

### Histórico da evolução de interação — ✅ Concluída em 2026-11-16

- **Aplicação posterior autorizada (AI-UI-07):** Web de `6e7e467` construída e aplicada exclusivamente em `localhost:8086`. Smoke real de gestos/atlas/painel e Web/API HTTP 200; sem POST do assistente ou erros de página/CSP. API/DB/Mailhog/volumes, contagens e `.env` preservados; nenhum seed/reset. Backup de imagem e artefatos de QA apenas locais. Este registro supera o estado de prévia sem aplicação indicado no checkpoint inicial abaixo.

- **Branch/base:** `refactor/assistant-ui`, `2abbd9b`; sem PR novo ou alteração do PR #77.
- **Pedido/escolha:** retirar passeio/pausa, arrastar com reação e limpar o chat; usuário escolheu duplo clique para o six seven. Alternativa por Shift+Enter, sem execução automática.
- **Validação:** 43/43 focais, Web 677/677, contraste 132/132, build e navegador de produção/axe 11/11; mouse, toque por CDP, teclado e texto 200%.
- **Desvios/limites:** prévia antiga com CSS incompleto substituída por preview de produção separado; roteiro adaptado ao Escape já existente. Sem API, schema, configuração privada ou deploy em 8086. [Relatório](QA_VUVU_INTERACOES_2026-11-16.md).

### Histórico da revisão PR #77 — ✅ Concluída em 2026-11-16

- **Branches/PR:** `feature/agent-ai` → [#77](https://github.com/guimunizzz/Vulnera-TCC/pull/77), base dev `e6a445c`; propagação separada para `refactor/assistant-ui` por `f31b678`, sem visual novo no PR #77.
- **Resultado:** oito comentários conferidos; 29 tópicos de domínio/produto, artefatos fora do índice e configuração concreta privada. Histórico e fontes de testes preservados.
- **Validação:** feature API 922/922 e Web 659/659; Vuvu API 923/923 e Web 671/671; contraste 132/132, builds e smoke aprovados; chamada Gemini real HTTP 200.
- **Desvios/limites:** permissão de diretório temporário ajustada apenas na imagem local de QA; uma espera Web intermitente passou isolada e na repetição completa com dois processos. Sem schema, dependências, guias protegidos, seed/reset ou deploy. Aprovação do revisor permanece pendente. [Relatório](REVISAO_PR77_2026-11-16.md).

> **Revisão PR #77 — ✅ Concluída em 2026-11-16 na feature.** Catálogo ampliado para 29 tópicos exclusivamente de domínio/produto; artefatos retirados do índice e configuração concreta mantida privada. API 922/922, Web 659/659, contraste 132/132, builds e smoke de três perfis aprovados; chamada Gemini real HTTP 200. [Matriz dos oito pedidos e limites](REVISAO_PR77_2026-11-16.md). A propagação à branch visual é registrada separadamente no fechamento.

> **Identificação atual da decisão:** ADR-064; criada como ADR-048 na feature em 23/10/2026. A ADR-048 da dev pertence ao grafo DAST. Os marcos numéricos abaixo preservam o histórico original; links atuais e integração em [INTEGRACAO_AGENT_AI_DEV_2026-11-15.md](INTEGRACAO_AGENT_AI_DEV_2026-11-15.md).

Este plano tem numeração própria de 0 a 6; não renumera as fases originais do MVP. A Fase 0 seguiu a pausa de AGENTS §0.2 S1; na continuação de 23/10/2026 o usuário autorizou executar todas as fases sem pausas, mantendo relatórios de checkpoint em atualizações. Os guias protegidos não foram editados. Preservar o escopo detalhado e as fronteiras registradas no [plano](ASSISTENTE_VULNERA_PLANO.md) e no ADR-048.

| Fase | Prompt de execução / resultado exigido | Status |
| --- | --- | --- |
| 0 — Investigar | Ler documentos/schema, preservar Git, conferir scripts, mapear rotas/perfis/overlays/tokens e propor integração sem persistência nova | ✅ Concluída em 2026-10-23 |
| 1 — Ajuda e contratos | 14 tópicos versionados, recuperação por termos/tela/continuação limitada, DTOs e nove ações fechadas por perfil | ✅ Concluída em 2026-10-23 |
| 2 — Backend e Gemini | Endpoint por factory, gateway `fetch`, configuração opcional, fallback local e limites de usuário/instância com 429 vigente; 47 focais | ✅ Concluída em 2026-10-23 |
| 3 — Mascote e painel | Instância autenticada única, SVG/CSS/Motion, pausas, reduced motion, painel estável, teclado, foco, inert e impressão | ✅ Concluída em 2026-10-23 |
| 4 — Contexto e sessão | POST explícito sem retry de geração, screen capturado, atalhos por clique, memória e descarte de sessão encerrada; 45 focais web | ✅ Concluída em 2026-10-23 |
| 5 — Validação e demo | Web 400/400, builds host/Docker, navegador produção 12/12, HTTP/UI locais e ressalvas API registradas; Gemini ao vivo pendente de configuração | ✅ Concluída em 2026-10-23 |
| 6 — Documentação e entrega | Guia Free Tier/Docker/local, limites/dados fictícios/roteiro, docs vivos, ADR e diff local revisável | ✅ Concluída em 2026-10-23 |

## Histórico

- **Branch/base:** `feature/agent-ai`, `44f9c58`.
- **PR:** não aberta; sem commit/push neste checkpoint.
- **Continuação/fechamento:** 2026-10-23, fases 1–6 entregues; 7/7 fases, 100% da implementação e validação local previstas. Autorização do usuário substituiu as pausas nesta execução; checkpoints relatados durante o trabalho.
- **Validação final:** API focal 47/47 e 100% de linhas nos serviços novos; web 400/400, contraste 66/66, builds host/Docker; navegador produção 12/12 sem erros/CSP; 13/13 HTTP sintético, três perfis autenticados reais e CLIENT UI sem fixtures. API combinado Node 22/CVSS 772/773, assertion anterior Excel falha; check API mantém dois imports anteriores de lint. Detalhes, ajustes de ambiente e limites em `docs/VALIDACAO_ASSISTENTE_2026-10-23.md`.
- **Aplicação/guia:** `http://localhost:8086`, modo local, dados/volumes anteriores preservados. `docs/ASSISTENTE_VULNERA.md`, ADR-048 vigente e ADR-006/011/017 com evolução histórica. Sem chave/modelo no runtime consultado, sem chamada Google; prova Gemini ao vivo explicitamente pendente.
- **Data/checkpoint:** 2026-10-23, Fase 0 concluída; 1/7 fases, 14% do plano. Fases 1–6 pendentes, sem código de produto novo.
- **Entrega:** `docs/ASSISTENTE_VULNERA_PLANO.md`, ADR-048, PRD/BACKLOG/ROADMAP/Changelog e nota de evolução no Contexto Mestre. Nove ações confirmadas; onboarding e relatório DAST ficam fora de AppLayout, exigindo contêiner autenticado compartilhado.
- **Validação:** web e health API HTTP 200. Lint API, builds API/web e check web bloqueados por dependências npm ausentes no host (`eslint`/`tsc`); testes não executados. Conta Free Tier e integração ao vivo com Gemini não validadas.
- **Decisões/desvios:** retorno da IA restrito à orientação por pedido explícito, modelo recomendado conforme documentação oficial atual, ajuda local padrão e nenhuma migration/dependência nova planejada. Riscos de TTL/evicção do limiter e banco de teste registrados. Histórico do corte de IA e alterações anteriores preservados; nenhum arquivo protegido, `.env`, schema, container ou dado alterado.

## Integração com a dev — ✅ Concluída em 2026-11-15

Resolução e validação na própria feature, sem alterar os marcos das fases originais. Contexto das telas novas e remoção dos dois imports não usados autorizados explicitamente. Todas as rotas e funcionalidades dos dois lados preservadas; decisão do assistente identificada agora como ADR-054.

### Histórico da integração

- **Branch/base:** `feature/agent-ai`, original `69af46c`, dev incorporada `ac96859`.
- **Commits de código:** `2e2ead6`, `da21fc7`, `05735a7`; autor/committer `iannxz`.
- **PR:** nenhuma aberta nesta tarefa; feature preparada para comparação com dev. Merge na dev e deploy são posteriores.
- **Validação:** check API Node 22 com lint sem erros e 905/905 testes; check Web 659/659, contraste 132/132; builds aprovados. Chrome: 12/12 originais e 11 verificações com login/API reais, sem erros de página/CSP.
- **Preservação/desvios:** backups só locais; sem schema, migrations, dependências declaradas, mobile ou guias protegidos alterados. Bancos novos temporários por indisponibilidade do Docker; execução completa Node 24 sem relatório, integração validada no Node 22. Gemini ao vivo não executado.
- **Relatório:** [INTEGRACAO_AGENT_AI_DEV_2026-11-15.md](INTEGRACAO_AGENT_AI_DEV_2026-11-15.md); registros antigos com ADR-048 do assistente correspondem à atual ADR-064, sem substituir a ADR-048 do grafo DAST.

### Complemento Docker — ✅ Concluído em 2026-11-15

- **Branch/base:** `feature/agent-ai`, rodada iniciada em `be93212`; publicação somente da feature com identidade `iannxz`, sem merge na dev ou deploy existente.
- **Validação Linux:** API 905/905, Web 659/659, lint/contraste e builds reais aprovados em stack isolada.
- **Achados e autorização:** dois nomes acessíveis divergentes do texto visível; descrições e separador textual corrigidos após explicação e aprovação, preservando visual/ações. Asserção do portal estabilizada somente no teste.
- **Validação final:** Web 659/659, focal Linux 36/36, e2e acessibilidade/Exposure Graph 7/7; smoke real de três perfis e seis etapas de importação/triagem/grafo/PDF.
- **Histórico e limites:** relato anterior de Docker indisponível preservado como primeira rodada; não é mais bloqueio. Sem Gemini ao vivo ou scans externos. [QA_DOCKER_AGENT_AI_2026-11-15.md](QA_DOCKER_AGENT_AI_2026-11-15.md).

## 2026-11-17 — Integração Issue #51 com `dev` (em andamento)

Merge local aberto em `integration/issue51-dev-20261117`. A conciliação documental
preserva o histórico das Etapas 0–4 e as funcionalidades novas de `dev`; não
representa o fechamento de uma fase de produto. Validações API e frontend e
revisão final ainda pendem. `/auth/register` permanece ativo; ativação, cutover e
outbox seguem ausentes. A renumeração do ADR de acesso de 047 para 056 resolve a
colisão com o ADR-047 de exportação Excel já existente em `dev`.

### Histórico — integração (2026-11-17, preliminar)

- Branch: `integration/issue51-dev-20261117`; sem commit, push ou PR.
- HEAD `27d7b5912be026403d6c78a23fc27641fbf99d89`, `origin/dev`
  `aafbc2ba769efa67be366d209e5f4286407bac9f`, base
  `44f9c58f969125927d6bd379335f2cfa0b84d5e6`.
- Ver [relatório técnico preliminar](SECURITY-AUTH-INTEGRACAO-DEV-2026-11-17.md).
### Atualização de escopo — 2026-11-17

O objetivo desta execução foi reduzido pelo usuário ao diagnóstico do merge. Os
cinco conflitos (`PRD_VIVO.md`, schema, `EnvKeys`, routes e `docs/BACKLOG.md`)
foram resolvidos e staged; `git ls-files -u` está vazio. O merge segue aberto,
sem commit. A validação ampliada foi cancelada a pedido do usuário; resultados
parciais e limites estão no relatório, sem declaração de aprovação integral.


## Resolução dos conflitos do PR #77 — ✅ Concluída em 2026-11-26

### Histórico

- Branch `feature/agent-ai`, partindo de `4193c00`, com a base `dev` em `65a792d`. [PR #77](https://github.com/guimunizzz/Vulnera-TCC/pull/77).
- Oito conflitos resolvidos. O roteador da dev com injeção de dependências monta também o assistente e o layout autenticado da feature envolve as rotas da dev respeitando seus controles de acesso.
- A decisão do assistente passou a ADR-064. A decisão da pintura da landing mantém ADR-054.
- Validação final com o merge `d048eaf`: API 1.393/1.393 (90 suítes), Web 865/865 (104 arquivos), contraste 132/132 e builds API/Web aprovados. O lint integral da API continua com quatro erros herdados da dev, e o lint dos 16 arquivos da integração passou.

## Vuvu — refatoração visual e personalidade — ✅ Concluída em 2026-11-15

Pedido executado: analisar o visual do site, usar a personagem fornecida em `output/visual-agent-ai`, animá-la em tempo real no hover e durante a conversa e adaptar seu painel. Aplicação da personalidade ao Gemini e atualização local em 8086 autorizadas explicitamente pelo usuário.

- [x] CP-0 — Branch própria, investigação e plano.
- [x] CP-1 — Direção pela Vuvu fornecida e prévias desktop/celular.
- [x] CP-2 — Atlas original, nove animações/16 olhares, painel e personalidade.
- [x] CP-3 — Responsividade, teclado, modais, pausas e texto ampliado.
- [x] CP-4 — Checks/builds, navegador com CSP e Gemini real.
- [x] CP-5 — Docs, evidências, commits e aplicação local autorizada.

### Histórico

- **Branch/base:** `refactor/assistant-ui`, originada de `feature/agent-ai` em `63c4696`; plano `ccab3a8`, personalidade `4661baf`, visual `201c05f`. Identidade Git `iannxz`.
- **PR:** não aberto nesta tarefa; revisar inicialmente contra a feature de origem se o PR anterior ainda estiver pendente. Não houve merge na dev/agent-ai.
- **Desvio autorizado:** prompts estavam fora do plano visual inicial; usuário aprovou incorporar `personalidade.md`. Dois termos exatos de identidade permitem a apresentação da Vuvu no tópico já existente, sem ampliar permissões/cotas.
- **Validação:** API 906/906, focal final 59/59; Web 671/671, contraste 132/132, focal pós-ajuste 48/48; build de produção e navegador/CSP 10/10. Docker API/Web aprovado; smoke real em 8086 com Gemini/Vuvu e atlas carregado.
- **Aplicação local:** API/Web recriados depois de confirmar zero scans ativos; banco/Mailhog, volumes e contagens de negócio preservados. Imagens anteriores somente locais. Sem schema/dependências novas, seed/reset ou scans reais.
- **Documentação:** [plano](ASSISTENTE_VISUAL_PLANO.md), [guia](ASSISTENTE_VULNERA.md) e [relatório com prévias](QA_VUVU_UI_2026-11-15.md). Ressalvas de aparelho/leitor de tela físico, atlas de 1,9 MB e limitações anteriores mantidas no backlog.

## Vuvu — conhecimento de produto e fluxos — ✅ Concluída em 2026-11-16

Pedido executado: aprofundar conceitos, regras e fluxos completos do Vulnera,
conforme escolha explícita do usuário; manter personalidade, permissões e visual.

- [x] AI-CONTEXT-01 — Curar 15 aprofundamentos, conferir regras vigentes,
  seleção por perfil/expressão, limites e regressões; fonte de 29 para 44 tópicos.
- [x] AI-CONTEXT-02 — Aplicar somente API principal e verificar catálogo,
  uma resposta real e preservação do ambiente.

### Histórico

- **Branch/base:** `refactor/assistant-ui`, iniciada esta rodada em `813d07a`;
  código `7d195d1`, autor/committer `iannxz`; data 2026-11-16.
- **PR:** nenhuma nova nesta tarefa; PR #77/feature/dev não modificados.
- **Validação:** API `npm run check` 942/942, 58 suítes; build Docker aprovado.
  Navegador real em 8086: uma pergunta fictícia HTTP 200/Gemini em 1.925 ms,
  explicando jornada/aprovação pelo ADMIN; zero erros de página/CSP.
- **Aplicação:** principal antes com 17 tópicos, agora com 44. Zero scans,
  migrations pendentes ou variáveis divergentes antes do restart exclusivo da
  API; Web/DB/Mailhog, volumes/portas, contagens e `.env` preservados. Backup
  de imagem e artefatos brutos só locais, sem seed/reset ou nova dependência.
- **Decisões/desvios:** arquitetura existente mantida (ADR-064); empates na
  seleção preferem expressões específicas. Notas antigas de onboarding e
  contratação contextualizadas, sem apagar histórico. Web não alterada nem
  revalidada integralmente nesta rodada. Sem promessa de custo zero/novas ações.
- **Relatório:** [QA_VUVU_CONTEXTO_2026-11-16.md](QA_VUVU_CONTEXTO_2026-11-16.md).

## Vuvu — conversa, cota e teclado — ✅ Concluída em 2026-11-16

Pedido executado: corrigir a sequência informal relatada, reconhecer perguntas
básicas, pedir esclarecimento apropriado, separar proteção HTTP de geração e
melhorar espera/acessibilidade, incluindo envio por Enter.

- [x] AI-CHAT-01 — Três respostas básicas locais, abreviações e esclarecimento.
- [x] AI-CHAT-02 — Reserva somente de tentativa externa, mantendo cotas e
  proteção HTTP; ajuda local disponível ao esgotar o orçamento de geração.
- [x] AI-CHAT-03 — Enter/Shift+Enter/Tab, composição IME, foco, contagens manuais
  e cabeçalho legível com texto a 200%.
- [x] AI-CHAT-04 — Checks/builds, navegador, aplicação principal e publicação.

### Histórico

- **Branch/base:** `refactor/assistant-ui`, base `9cc38bf`; código `7388ba0`,
  autor/committer `iannxz`, data 2026-11-16. Nenhuma nova PR ou mudança em
  feature/dev/PR #77.
- **Validação:** API 957/957 em 58 suítes; Web final 697/697 em 78 arquivos,
  contraste 132/132, focal Web 40/40, builds e navegador final 11/11.
- **Aplicação:** somente API/Web após zero scans/migrations/variáveis
  divergentes. Quatro perguntas reais pela tecla Enter, três locais e uma
  Gemini (HTTP 200, 1.297 ms); foco/Escape e origem corretos, zero erros de
  página/CSP. Banco/Mailhog/QA pré-existente, volumes/portas, contagens e `.env`
  preservados. Imagens anteriores e QA bruto somente locais.
- **Decisão/desvios:** ADR-066 substitui parte da ADR-064 relativa à cota por
  mensagem. Valores existentes preservados; sem seed/reset, schema, dependências
  novas, reenvio automático ou garantia de gratuidade. Conferência visual motivou
  layout do cabeçalho para texto ampliado. Falhas iniciais do harness por relógio
  compartilhado/prontidão da prévia corrigidas sem enfraquecer testes de produto.
- **Relatório:** [QA_VUVU_CONVERSA_2026-11-16.md](QA_VUVU_CONVERSA_2026-11-16.md).

## 2026-11-17 — Integração Issue #51 com `dev` (em andamento)

Merge local aberto em `integration/issue51-dev-20261117`. A conciliação documental
preserva o histórico das Etapas 0–4 e as funcionalidades novas de `dev`; não
representa o fechamento de uma fase de produto. Validações API e frontend e
revisão final ainda pendem. `/auth/register` permanece ativo; ativação, cutover e
outbox seguem ausentes. A renumeração do ADR de acesso de 047 para 056 resolve a
colisão com o ADR-047 de exportação Excel já existente em `dev`.

### Histórico — integração (2026-11-17, preliminar)

- Branch: `integration/issue51-dev-20261117`; sem commit, push ou PR.
- HEAD `27d7b5912be026403d6c78a23fc27641fbf99d89`, `origin/dev`
  `aafbc2ba769efa67be366d209e5f4286407bac9f`, base
  `44f9c58f969125927d6bd379335f2cfa0b84d5e6`.
- Ver [relatório técnico preliminar](SECURITY-AUTH-INTEGRACAO-DEV-2026-11-17.md).
### Atualização de escopo — 2026-11-17

O objetivo desta execução foi reduzido pelo usuário ao diagnóstico do merge. Os
cinco conflitos (`PRD_VIVO.md`, schema, `EnvKeys`, routes e `docs/BACKLOG.md`)
foram resolvidos e staged; `git ls-files -u` está vazio. O merge segue aberto,
sem commit. A validação ampliada foi cancelada a pedido do usuário; resultados
parciais e limites estão no relatório, sem declaração de aprovação integral.


## Resolução dos conflitos do PR #77 — ✅ Concluída em 2026-11-26

### Histórico

- Branch `feature/agent-ai`, partindo de `4193c00`, com a base `dev` em `65a792d`. [PR #77](https://github.com/guimunizzz/Vulnera-TCC/pull/77).
- Oito conflitos resolvidos. O roteador da dev com injeção de dependências monta também o assistente e o layout autenticado da feature envolve as rotas da dev respeitando seus controles de acesso.
- A decisão do assistente passou a ADR-064. A decisão da pintura da landing mantém ADR-054.
- Validação final com o merge `d048eaf`: API 1.393/1.393 (90 suítes), Web 865/865 (104 arquivos), contraste 132/132 e builds API/Web aprovados. O lint integral da API continua com quatro erros herdados da dev, e o lint dos 16 arquivos da integração passou.


## Integração da Vuvu com a dev — ✅ Concluída em 2026-11-26

### Histórico

- Branch `refactor/assistant-ui` em `07dcb5c` e integração da `dev` em `65a792d` pela resolução já validada no [PR #77](https://github.com/guimunizzz/Vulnera-TCC/pull/77), commit `31f5c06`. [PR #88](https://github.com/guimunizzz/Vulnera-TCC/pull/88).
- Cinco conflitos de documentação resolvidos. ADR-065, ADR-066 e ADR-067 identificam as decisões da Vuvu que usavam ADR-055, ADR-056 e ADR-057 na branch visual.
- API 1.492/1.492, Web 903/903, contraste 132/132, builds, Compose e smoke com API simulada aprovados. O lint integral da API mantém quatro erros herdados da dev.

## Hardening da Vuvu — ✅ Concluída em 2026-11-27

### Histórico

- Branch `refactor/assistant-ui`, a partir de `4b1dac0`. [PR #88](https://github.com/guimunizzz/Vulnera-TCC/pull/88).
- H1–H12 entregues. Cotas em memória divididas pelo máximo configurado de processos. `LOW` fica disponível como opção nos modelos compatíveis. A ADR-064 explicita a fronteira de privacidade e a ADR-068 registra a política de operação.
- Testes focais aprovados em 199/199 na API e 103/103 na Web. Builds da API e da Web, lint dos arquivos de API alterados, contraste e Compose aprovados. O lint integral da API ainda aponta quatro erros preexistentes. O gateway foi validado com transporte simulado.
- H13 permanece no backlog para avaliação de Docker secrets.
