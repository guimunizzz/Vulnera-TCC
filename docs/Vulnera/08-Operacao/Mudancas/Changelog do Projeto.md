---
type: changelog
tags: [core]
status: ativo
---

> [!info] Nota refatorada em 2026-07-26
> Stack e convenções atualizadas conforme [[Contexto Mestre v4]]. Referências a NestJS, PostgreSQL, Next.js e `@react-pdf/renderer` foram substituídas por Express, MySQL, React + Vite e `pdf-lib`.

# Changelog do Projeto

## 2026-11-28 — Integração e QA real da Wave B2B

Issue #84 integrada à `dev` em `54c6f36` por `0d669f4`, com nove conflitos resolvidos. O QA da versão `c4a3ff7` confirmou adesão com Turnstile real, aprovação única e assinatura ativa, além da separação de Alpha/Beta. A revisão independente aprovou com ressalvas e confirmou a minimização do diretório e das notificações de grafo após correção. [Relatório de QA integrado](../../../UNIFIED-B2B-QA-2026-11-28.md).

## 2026-11-27 — Refinamentos finais da wave B2B

A Central de solicitações reúne adesão e decisões comerciais para ADMIN. Páginas protegidas apresentam uma mensagem neutra para recursos indisponíveis, e as consultas dependentes aguardam a leitura principal. O frontend descarta dados e refresh da sessão anterior. Os testes focais e a preparação da rodada no Chrome constam no [relatório da wave](../../../UNIFIED-B2B-TENANT-SECURITY.md#refinamentos-finais-de-2026-11-27).

## 2026-11-27 — Hardening da Vuvu no PR #88

H1–H12 atendidos em `refactor/assistant-ui`. Cota de geração independente da proteção HTTP, com rajadas de 5/20 e divisão conservadora entre processos. Gateway com limite de corpo e raciocínio explícito por modelo. Guias operacionais filtrados por papel, com aviso local para telas restritas. Web encerra a conversa ao trocar de empresa, alinha a saída a 4.000 caracteres e testa a paridade dos 12 atalhos com os guards reais. `MINIMAL` segue como padrão e `LOW` é configurável nos modelos compatíveis. Ver ADR-064 e ADR-068.

## 2026-11-26 — Integração do PR #88

**✅ 2026-11-26 — Integração do PR #88 concluída (5/5 conflitos, 100%).** A refactor/assistant-ui incorporou a resolução do PR #77 em `31f5c06`, que já integra a dev em `65a792d`. As rotas e permissões da dev foram preservadas junto com o atlas da Vuvu, a ajuda com 56 tópicos e o contrato público do chat. Os históricos dos dois lados foram preservados. As decisões da Vuvu sobre reações e modo discreto, conversa e cotas, e prioridade do Gemini passaram respectivamente para ADR-065, ADR-066 e ADR-067. Na integração, passaram 1.492/1.492 testes da API em 90 suítes, 903/903 testes Web em 107 arquivos, 132/132 checks de contraste, builds API/Web e validação do Compose. O smoke do build Web em Chrome com API simulada validou login público, atlas, envio por teclado, foco e bloqueio de CLIENT na rota administrativa. O lint de 15 arquivos da API alterados pela Vuvu passou. O lint integral conserva quatro erros preexistentes em `graph-comment.model.ts` e `memory-job-queue.ts`. O cenário Web de redirecionamento foi estabilizado ajustando o tempo de espera do teste pela rota carregada sob demanda.

## 2026-11-26 — Resolução dos conflitos do PR #77

**✅ 2026-11-26 — Conflitos do PR #77 resolvidos (8/8, 100%).** A feature/agent-ai integrou a dev em `65a792d`, com o assistente autenticado, o fluxo de acesso controlado e as permissões de triagem, agendamentos, conformidade e administração. Conferidas 26 montagens da API, 39 rotas Web e 92 chaves de configuração. As 27 combinações de rota e perfil exercitadas verificam permissões e uma instância do assistente. Builds API/Web, check Web (865/865 testes e 132/132 pares de contraste) e lint de 16 arquivos da API da integração aprovados. Os 112 testes focais de assistente, solicitação, ativação e administração de acesso passaram no MySQL descartável. A primeira execução integral do Jest foi interrompida pelo processo Node no Windows (código 3221226505). A segunda execução, com um worker reciclado por limite de memória, passou em 1.393/1.393 testes (90/90 suítes). O lint integral da API aponta quatro erros herdados de `graph-comment.model.ts` e `memory-job-queue.ts`. A decisão do assistente passou a ADR-064 para preservar o número da decisão da landing na dev.

## 2026-11-25 — Adesão B2B, equipes e segurança de tenants

Registrada a decisão [[ADR-058 - Adesao B2B, equipes e revogacao de sessoes]]. A primeira migration acrescenta condições comerciais da adesão, convites próprios de equipe e estado de sessão. A segunda permite registrar o encerramento administrativo de uma adesão aprovada e incompatível. Ambas foram aplicadas em MySQL isolado. O gate local foi aprovado com ressalvas após a revisão independente. Build, resultados e roteiro manual em [Adesão B2B, equipes e segurança de tenants](../../../UNIFIED-B2B-TENANT-SECURITY.md).

## 2026-11-25 — Issue #51, Etapa 7: validada localmente com ressalvas

O código do cutover e retomada do onboarding foi implementado em `53d142e`.
Merge local concluído em `822fa21` (pais `828ec6a` + `effd32a`); branch publicada.
Rastreabilidade remota: [PR #83](https://github.com/guimunizzz/Vulnera-TCC/pull/83).
Este registro não afirma merge remoto nem fechamento da Issue. Os resultados API, Web, Docker, canários,
smokes e a prova manual descritos no relatório da Etapa 7 são pré-integração.
A API teve 65/72 suítes e 1064/1110 testes na execução completa; o reteste teve
6/7 suítes e 231/233 testes. Os dois timeouts `zap-runner` foram reproduzidos
no baseline `e5e353c`; 71/72 suítes distintas passaram, sem somar testes das
execuções sobrepostas. A Web teve 708/710; onboarding focal 11/11, ADMIN 6/6 e
Playwright mock 9/11, com CA-01/CA-09 em execução separada 2/2. A prova manual
na stack 8186 terminou com User CLIENT/OWNER, Company sem CNPJ e Subscription
`PENDING_APPROVAL`. Pós-`dev`, o build Docker Web com tag exclusiva, TSC, lint
focal e contraste 132/132 passaram; nenhum container foi criado. Vitest em 17
arquivos teve 122/125 na rodada inicial; dois timeouts passaram isoladamente,
resultando em 124/125 testes distintos. A falha de nome acessível
Code Import/Security Graph foi reproduzida na base `effd32a` pura (7/8), e os
arquivos correspondentes são byte a byte iguais à `dev`. Compose config DEV/real
passou; segredo somente na API e sem literal no diff. Lint API focal passou; o
global conserva dois args unused herdados de `memory-job-queue.ts`, igual à
`dev`; imports antigos de VulnerabilityService saíram. API pós-`dev`: Docker
build, TSC, Prisma generate, lint focal e migrate deploy 23/23 em schema novo
restrito passaram. Jest inicial 21 suítes, 20/21 e 338/339 (131,6 s); única
falha em `admin-access-request-http`, por fixture fixa de 23/10/2026 vencida em
25/11 e DI real ausente. `prisma validate` passou e `migrate status` indicou 23
atualizadas. Reteste final 1/1 suíte, 9/9 testes, exit explícito Jest 0/Docker
0; asserções distintas 21/21 suítes e 339/339 testes. `npm install` reportou
12 advisories (8 moderate/4 high), sem `audit fix`; Prisma/BullMQ do host estão
desatualizados e a execução usa infraestrutura descartável existente. A
validação local está concluída com ressalvas. Rastreabilidade remota:
[`PR #83`](https://github.com/guimunizzz/Vulnera-TCC/pull/83). Este registro não
afirma merge remoto ou fechamento da Issue. Ver
[`SECURITY-AUTH-ETAPA-7.md`](../../../SECURITY-AUTH-ETAPA-7.md).

## 2026-11-19 — Issue #51, Etapa 7 iniciada (cutover em andamento)

Registro preliminar do cutover: `/api/auth/register` retorna 404 e `/register`
direciona para `/request-access`; login/refresh/logout, ativação transacional,
autorização e planos são preservados. Company+OWNER usa CAS transacional; pedido
PENDING do mesmo plano é retomado, plano diferente recebe 409 e pedido/auditoria
são atômicos. O onboarding-status é restrito ao CLIENT OWNER da própria empresa;
`/current` permanece ACTIVE. CNPJ é opcional e aprovação comercial continua
separada do acesso. Production exige hostname e action reais de CAPTCHA, com
secret somente na API. SMTP externo está reservado para deploy.

API TSC PASS, lint com dois imports antigos e Auth+Company 21/21. Full API: 72
suítes, 65 passaram/7 falharam; 1064 testes passaram/46 falharam em 967 s.
Reteste das sete: 6/7 suítes e 231/233 testes passaram; controle isolado em
`e5e353c` reproduziu os mesmos dois timeouts de `zap-runner`, sem mudança DAST.
São 71/72 suítes distintas PASS; resultados de testes sobrepostos permanecem
separados. Web TSC+Vite PASS, lint 0 erros/9 avisos, contraste 132/132, Rollup
4.68.5 e CSS scoped servido; API/Web Docker final PASS, E2E real de projeto
1/1, Vitest focal `/register` 2/2 e `min-h-touch` 44 px aprovado na escala.
Web completa em baixa concorrência: 87 arquivos, 85 PASS/2 FAIL, 708/710;
finding de nome acessível Code Import preexistente da `dev` antiga, teste local
de transição imediata onboarding em correção/reteste. Playwright mock original
9/11; CA-01/CA-09 passaram separados 2/2, sem declarar 11/11 agregado. Smoke
Chrome isolado confirmou CTA, `/register` → `/request-access`, nenhum POST;
padding computado 12 px nos quatro campos a 390 px e 16 px a 1440 px; login
preservou 42 px e prefixo. Smoke HTTP separado: register
404, rotas protegidas anônimas 401 e CAPTCHA ausente 400. Prova manual na stack
isolada (porta 8186) mostrou widget em sucesso e solicitação recebida; MySQL
agregado confirmou a trilha `PENDING_EMAIL_VERIFICATION` → `PENDING_REVIEW` →
`APPROVED` → `ACTIVATED`, e-mail verificado e convite usado. Verificação e
aprovação responderam 200; ativação/login/onboarding concluídos pela UI. Leitura
agregada confirmou uma sessão, User CLIENT/OWNER, Company sem CNPJ e
Subscription `PENDING_APPROVAL`; MailHog recebeu uma verificação e um convite.
Owner aplicou padding 12–16 px a quatro inputs sem prefixo, preservando login;
TSC/Vite build passaram. `origin/dev` observado em `95f3252` (3 commits
SAST/SCA); sem integração/merge. Após aprovação dos canários, pendem gates de
integração e validações pós-`dev`/remotas. O rascunho em
[`SECURITY-AUTH-ETAPA-7.md`](../../../SECURITY-AUTH-ETAPA-7.md) registra limites
e follow-ups. Este marco não é aceite, merge ou encerramento da issue.

## 2026-11-17 — Issue #51, Etapa 6 iniciada (integração web)

Recebidos resultados focais A/B/C/D: 101/101 testes distintos em 19 suítes;
lint A16, B/C10, D16 e E2 PASS; contraste 132 pares sem falhas; 21 hashes de
backend comparados sem diferenças. D passou 48/48 em 8 suítes (59,29 s).
`npm run build` falhou com TS2688 por tipos herdados incompletos; TSC focal com
typeRoots local e `vite build` passaram (2.892 módulos, 1m32s). Playwright
iniciou 11 casos no Chrome contra Vite isolado e APIs mockadas; duas tentativas
anteriores foram interrompidas por defeitos de fixtures, corrigidos por E. Não
há backend real no roteiro; trusted RPC do Chrome não conectou. Resultado E2E
final aguarda; etapa segue sem aceite. [Acompanhamento](../../../SECURITY-AUTH-ETAPA-6.md).

## 2026-11-17 — Integração Issue #51 com `dev` (merge local concluído)

**✅ Merge local concluído em `44feabe9021ebf970b4388801687a15527b01230`**, pais `27d7b59` e `aafbc2b`; sem push. A validação documentada da Etapa 5 concluiu 100% do recorte com ressalvas. A validação global ampliada do merge foi cancelada a pedido e não equivale a aprovação integral do merge.
Históricos de autenticação Etapas 0–4 e funcionalidades novas de `dev` foram
preservados. Colisão entre ADR-047 Excel e ADR-047 de acesso resolvida pela
renumeração do ADR de acesso para ADR-056 naquele marco; nova colisão em 2026-11-25 levou à numeração ADR-057. `/auth/register` continua
ativo; ativação, cutover e outbox não foram implementados. Relatório preliminar:
`docs/SECURITY-AUTH-INTEGRACAO-DEV-2026-11-17.md`.
## 2026-10-23 — Issue #51: Etapa 4 concluída

**✅ 100% do recorte, aprovada com ressalvas e pronta para revisão.**
Concluída a fila administrativa de AccessRequest, autorização pelo papel ADMIN
persistido, decisões de aprovação/rejeição e emissão/reenvio de convites. Sem
schema/migration; transições de estado ficam em `AccessRequestEvent` e eventos
de convite em `AuditLog`. Sem consumo de convite, criação de User/JWT ou cutover
do cadastro legado. A Etapa 5+ continua futura.

Suíte completa: **57/57 suítes, 995/995 testes PASS, 454,05 s**. Build,
lint focal, Prisma validate/generate aprovados. Coverage dos quatro services:
88,26% statements, 68,49% branches, 96,77% functions e 95,03% lines.
`npm run check` termina com exit 1 apenas por dois imports não usados anteriores em
`vulnerability.service.ts:46`, antes de Jest; a suíte passou separadamente.
Testes SMTP usaram FakeEmailSender. Testes de integração/DB foram executados
pelo orquestrador em `vulnera_test`, MySQL descartável em tmpfs na porta 33354;
o banco de app na 3307 não foi tocado.

Branch `refactor/security-auth-gated-access`; merge de `origin/dev` concluído em
`9f7e23a`. Etapas 2–4 foram consolidadas em um commit local separado, sem push
ou PR; os três outputs das Issues #19/#20 ficaram fora. Dos 35 hashes protegidos
do premerge, 25 permaneceram iguais e 10 mudaram por owners autorizados; seis
itens alheios permaneceram inalterados. Limites: não há outbox; o cadastro legado segue ativo
e há corrida cross-table até cutover; não há ativação nesta etapa. Ownership,
contratos e detalhes de validação em
[`SECURITY-AUTH-ETAPA-4.md`](../../../SECURITY-AUTH-ETAPA-4.md).

## 2026-10-23 — Issue #51: início da Etapa 4

Registro histórico do início da etapa, substituído pelo fechamento acima.
Os resultados e a conclusão abaixo ainda não estavam disponíveis neste marco.

O merge com `origin/dev` foi concluído localmente em `9f7e23a`. Do inventário
local de 35 hashes, 25 permaneceram iguais; 10 mudaram somente pelos owners
autorizados, e seis itens alheios permaneceram inalterados. Etapa 4 em andamento:
fila de AccessRequest, autorização ADMIN atual, decisões transacionais e convites de
uso único. Não inicia ativação, criação de User/JWT ou migração do cadastro
legado. Baseline antes do recorte: build aprovado, 176/176 em cinco suítes e
Prisma validate/generate aprovados. Validação focal atual: build, lint e Prisma
aprovados; quatro suítes novas 35/35, regressões selecionadas 245/245. Coverage
dos quatro services: 88,26% statements, 68,49% branches, 96,77% functions e
95,03% lines. A suíte completa ainda está em execução; ainda não há fechamento.
Ownership e contratos em
[`SECURITY-AUTH-ETAPA-4.md`](../../../SECURITY-AUTH-ETAPA-4.md).

## 2026-10-23 — Issue #51: Etapa 3 concluída

**✅ 100% do recorte; pronta para revisão/consolidação.** Publicados os endpoints
de solicitação, reenvio e confirmação de e-mail com Turnstile fail-closed,
rate limits Token Bucket independentes, respostas neutras e composição lazy por
Factory Method. Build aprovado; Jest completo **53/53 suítes, 960/960 testes**.
Coverage agregado dos três services do recorte: 91,52% statements, 80% branches,
93,33% functions e 94,87% lines. Smoke SMTP real contra MailHog: duas rodadas
11/11, total de 24 mensagens confirmado. Os 11 CHECKs foram confirmados como
enforced nos dois bancos descartáveis; contagens de domínio zero referem-se
somente a `issue51_smoke`. Nenhuma chamada real à Cloudflare.

`npm run check` continua exit 1 no lint, antes de Jest, somente pelos imports
antigos `UserEntity` e `UserResponseDTO` em `vulnerability.service.ts:46`; Jest
completo passou em comando separado. Branch `refactor/security-auth-gated-access`;
no fechamento da Etapa 3, merge `origin/dev` permanecia sem commit/push/PR. Foi
concluído posteriormente na Etapa 4 em `9f7e23a`. Limites:
cadastro legado ainda ativo, corrida possível entre tabelas até cutover,
latência não constante e envio SMTP síncrono sem outbox. Ownership, evidências e
ressalvas em [relatório da Etapa 3](../../../SECURITY-AUTH-ETAPA-3.md); decisão
hoje em ADR-057 (foi ADR-056 após a integração de 2026-11-17). Naquele marco a
colisão ADR-047 ainda estava registrada; a integração resolveu-a renumerando
somente a decisão de acesso.

## 2026-10-22 — Issue #51: Etapa 2 concluída

**✅ 100% do recorte; pronta para revisão e consolidação.** Emissão, reenvio e
confirmação de e-mail de `AccessRequest`, com configuração/factory lazy e adapter
SMTP. Não adiciona rotas, frontend, revisão administrativa, convite/ativação,
User/JWT ou mudança do cadastro público. `npm test -- --silent`: **46/46 suítes,
844/844 testes PASS, 415,437 s, exit 0**. Build TypeScript passou duas vezes;
lint focal, Prisma validate/generate, diff sem diferenças e 17 migrations
up-to-date passaram. MySQL 8.4.11 reportou 11 CHECKs enforced. `npm run check`
continua parando no lint por dois imports preexistentes em
`vulnerability.service.ts:45`; a suíte completa foi executada separadamente.
Validação SMTP usou fixtures locais para auth, recusa, timeout e TLS obrigatório;
nenhum provedor externo, credencial real, certificado público ou inbox foi
exercitado. Sem outbox/retry automático ou scheduler. Branch
`refactor/security-auth-gated-access`; sem PR, commit ou push. Etapa 3 não
iniciada. Detalhes e falhas transitórias no [relatório](../../../SECURITY-AUTH-ETAPA-2.md).

Ownership: A/B/C/D/E/H em arquivos exclusivos; os seis subagentes usaram
`gpt-6-luna` (A/C/H reasoning HIGH, B/E XHIGH, D MAX). 26 arquivos versionáveis
(13 alterados, 13 novos) mais lockfile raiz ignorado gerado localmente; seis
arquivos alheios foram preservados. O container `vulnera-issue51-email-test`
com label `vulnera.purpose=issue51-email-tests` foi parado após os testes.

### Registro durante a execução — histórico

O texto abaixo registra o estado intermediário antes da suíte completa; foi
superado pela conclusão documentada acima.

**🚧 Validação pendente; não concluída.** Contratos de emissão, reenvio e
confirmação de e-mail registrados em [relatório da Etapa 2](../../../SECURITY-AUTH-ETAPA-2.md)
e ADR-057. Ownership exclusivo A/B/C/D/E/H. Nodemailer 10.2.0 e types 8.0.2
instalaram; build TypeScript passou duas vezes, regressões/domínio 144/144,
testes novos 83/83 após revisão SQL, lint focal e Prisma validate/generate
passaram. As 17 migrations aplicaram só no container descartável. Check global
parou no lint em dois imports preexistentes antes de Jest. Infraestrutura SMTP
passou 58/58; o caso integrado factory→SMTP+banco foi acrescentado e sua fixture
ajustada para decodificar quoted-printable após uma asserção MIME transitória
falhar. A suíte completa de 46 arquivos está em execução; etapa segue pendente.
Sem commit/push, banco real, reset ou seed. O lockfile raiz continua ignorado e
não rastreado, atualizado localmente pelo npm. Ver resultados e limites no
relatório da Etapa 2.

## 2026-10-22 — Issue #51: consolidação em commit local

A pedido do usuário, consolidadas as Etapas 0, 1 e 1.1 em um commit local na
branch `refactor/security-auth-gated-access`, com os 20 arquivos relacionados.
Os cinco documentos das Issues #19/#20 e o dump repomix anterior ficaram fora.
Sem push, nova alteração de código, dependências ou execução da Etapa 2.
Validações e limitações mantidas conforme a entrega abaixo; as menções anteriores
a ausência de commit representam o estado no encerramento daquelas execuções.

## 2026-10-22 — Issue #51: Etapa 1.1, hardening do domínio

**✅ Concluída — 100% do recorte autorizado; Etapa 2 ainda não iniciada naquele marco.**
Branch `refactor/security-auth-gated-access`, base `28c48ef`, sem commit/push/PR.
Seis arquivos não rastreados anteriores preservados e fora da entrega.

- Lifecycle com EXPIRED e ACTIVATED terminais; reserva liberada junto ao evento
  e revogação dos tokens abertos, com rollback único. Janelas de 7/30/7 dias;
  recuperação e reemissão não prorrogam o prazo do pedido.
- Collation da reserva/e-mail igual a User.email, sem ALTER de User. Banco
  arbitra equivalências Unicode; conta existente impede criar novo pedido pelo
  repository, sem afirmar unicidade global entre tabelas.
- Slots com issuedAt/revokedAt, rotação por hash/revogação esperados, consumo
  único e serialização pelo pedido; convite expirado pode ser reemitido dentro
  da aprovação válida. Nenhum segredo cru persistido ou envio implementado.
- Migration incremental, inicial intacta; pré-check de colisões antes de DDL
  permanente. Upgrade real com fixtures preservou todos os valores anteriores.
  Aplicação somente em MySQL descartável, sem reset/seed ou banco compartilhado.
- Domínio final 112/112; regressões Auth/User/Company/Subscription 32/32.
  Prisma validate/generate, build, lint focal e diff aprovados. Check global
  permanece bloqueado pelos dois imports antigos; suíte global não reexecutada.
- ADR-057, relatório, PRD, BACKLOG e ROADMAP sincronizados. Sem alterações de
  Auth/register, Company/Subscription, permissões, tenants, seeds ou frontend.
  Sem novos endpoints, EmailSender, SMTP ou User via convite. Próximo: revisão
  desta entrega; orquestração de e-mail somente em execução posterior.

O marco inicial abaixo conserva as decisões e resultados da entrega 0–1;
o lifecycle vigente foi substituído pela Etapa 1.1, conforme ADR-057.

## 2026-10-22 — Issue #51: preflight e fundação de acesso controlado

**✅ Etapas 0 e 1 concluídas — 100% deste recorte (2/2); épica em andamento.**
Branch `refactor/security-auth-gated-access` sincronizada com `origin/dev` em
`28c48ef` por fast-forward, sem novo commit/push/PR; seis arquivos não rastreados
anteriores preservados. Decisão ADR-057.

- Novas tabelas AccessRequest, EmailVerificationToken, AccessInvitation e
  AccessRequestEvent; User recebe só relações virtuais, sem coluna/default novo.
- UNIQUE+CHECK para e-mail ativo, histórico de rejeições, hashes/datas e FKs
  RESTRICT. Trilha anônima não altera o AuditLog existente.
- Repositories com transições condicionais e histórico transacional, consumo
  condicional de tokens e escopo de transação compartilhado para etapas futuras.
- Baseline focal 32/32; domínio 49/49, incluindo concorrência e rollback.
  Suíte completa 692/697; cinco falhas DAST de sandbox/timeout local aprovadas
  na repetição das duas suítes (104/104), fora do sandbox e com timeout padrão.
  Prisma validate/generate, build e lint focal aprovados; check global ainda
  bloqueado pelos dois imports não usados preexistentes em vulnerability.service.
- Migration aplicada somente em MySQL descartável e comprovadamente preservou
  três Users, um RefreshToken e um AuditLog anteriores. Relatório com resultados
  finais: `docs/SECURITY-AUTH-ETAPAS-0-1.md`.
- Cadastro público, login/refresh/logout, landing, CompanyService, SubscriptionService
  e onboarding preservados. Nenhuma rota nova, envio de e-mail, CAPTCHA, ativação
  ou User pelo novo domínio. Naquele marco histórico, Etapa 2 ainda não iniciada;
  a revisão foi seguida pela implementação e conclusão registradas acima.

## 2026-11-16 — Conversa informal, cota de geração e teclado da Vuvu

**✅ AI-CHAT-01..04, 100%.** Três respostas básicas locais para saudação,
identidade e produto; 44 tópicos mantidos. Abreviações normalizadas, pedidos
com saudação preservados e esclarecimento sem atalhos alheios. Buckets próprios
reservam geração; esgotamento mantém ajuda local e prazo, sem aumentar valores.
Proteção HTTP/429 geral mantida, com rascunho/contagem e retomada manual. Enter,
Shift+Enter, Tab, IME, foco/avisos e layout a 200% validados. ADR-056 complementa
e substitui parcialmente a ADR-054. Código `7388ba0`, como iannxz.
API 957/957, Web final 697/697, contraste 132/132, focal Web 40/40, builds e
navegador final 11/11. Aplicados somente API/Web principais após conferências;
sequência real por Enter: três locais, uma Gemini HTTP 200 (1.297 ms), zero
erros de página/CSP. Banco/Mailhog/QA/volumes/contagens e `.env` preservados;
sem schema, dependência, seed/reset, novos arquivos de teste gerados publicados
ou nova PR. Backups e QA bruto somente locais. Relatório
`docs/QA_VUVU_CONVERSA_2026-11-16.md`.

## 2026-11-16 — Contexto de produto ampliado e aplicado à Vuvu

**✅ AI-CONTEXT-01/02, 100%.** Catálogo de fonte de 29 para 44 tópicos; quinze
aprofundamentos de jornadas/regras/fluxos completos, com responsável, condições e
próximo passo. Ajuda/perfis/ações/orçamentos e personalidade mantidos; notas do
vault contextualizadas e ADR-054 atualizada. Código `7d195d1`, como iannxz.
API check 942/942 em 58 suítes, build Docker aprovado. Principal encontrado com
17 tópicos, atualizado para 44 mediante recriação exclusiva da API após zero
scans/migrations/variáveis divergentes. Uma pergunta fictícia real HTTP 200/Gemini
em 1.925 ms confirmou jornada e aprovação pelo ADMIN, zero erros de página/CSP.
Web/DB/Mailhog, volumes/portas, contagens e `.env` preservados; sem seed/reset,
schema/dependências/novo frontend ou artefatos de QA públicos. Backup da imagem
somente local. Branch `refactor/assistant-ui`; sem alterar PR #77/feature/dev.
Relatório `docs/QA_VUVU_CONTEXTO_2026-11-16.md`.

## 2026-11-16 — Quatro melhorias da Vuvu aplicadas em 8086

**✅ AI-UI-09, 100%.** Web de `330d5ff` construída e exclusivamente recriada.
Smoke autenticado real aprovou atlas/gestos/chat, modo discreto e rascunho;
zero POST do assistente/erros de página/CSP. API/DB/Mailhog e volumes/contagens,
`.env` e atlas preservados; zero scans, sem seed/reset, backend novo ou Gemini
adicional. Imagem anterior e QA bruto apenas locais; registro humano publicado
na branch visual como iannxz. Ver `docs/QA_VUVU_FLUIDEZ_2026-11-16.md`.

## 2026-11-16 — Fluidez, resultados confirmados e modo discreto da Vuvu

**✅ AI-UI-08, 100% do código.** Quatro melhorias escolhidas: chat com
entrada/saída inerte, olhar amortecido e mistura de poses, reações locais a
PDF concluído/erro de ação e modo discreto sem expansão automática. Conversa,
rascunho e posição preservados. Sinais sem registros/IDs e isolados por sessão;
falhas parciais não comemoradas, callbacks/erros/retries mantidos. ADR-055.
Web 690/690, contraste 132/132, build e navegador 16/16; perfil de cadência
estável e sem tarefas longas no ensaio. Sem backend, dependências ou Gemini
extra; atlas preservados. Aplicação Web principal no checkpoint seguinte.
Relatório `docs/QA_VUVU_FLUIDEZ_2026-11-16.md`; artefatos brutos apenas locais.

## 2026-11-16 — Vuvu com novas interações aplicada à Web principal

**✅ 100%; AI-UI-07.** Usuário autorizou aplicar a versão de `6e7e467` em
localhost:8086. Build Web aprovado; imagem anterior guardada apenas localmente.
Zero scans na conferência. Recriado somente `vulnera-web`, sem dependências.
Navegador autenticado confirmou atlas, repouso sem pausa, six seven único,
arraste com reação e chat compacto. Zero POST do assistente/erros de página/CSP;
Web/API HTTP 200. API/DB/Mailhog e seus volumes/contagens/configuração privada
preservados; sem seed/reset ou backend atualizado. Serviços de QA não alterados.
Registros brutos locais, somente documentação humana versionada nesta etapa.
Ver `docs/QA_VUVU_INTERACOES_2026-11-16.md`.

## 2026-11-16 — Vuvu controlada por arraste, six seven e chat compacto

**✅ 100%.** Usuário pediu retirar passeio/pausa e limpar o chat; escolheu
duplo clique para o six seven fornecido. Arraste mouse/toque com captura,
limites e reação própria; setas/Home e Shift+Enter acessíveis. Sem movimento
espacial autônomo ou loop de repouso. Dança de 2,88 s, sem rede ou abertura
do chat. Cabeçalho e compositor compactos, sugestões recolhidas durante a
conversa, origem e atalhos mantidos. Arte copiada sem editar pixels.

Focais 43/43; check Web 677/677, contraste 132/132, build e navegador/axe
11/11. Prévia de produção separada em 4190 após diagnosticar estilos
incompletos da prévia dev antiga. Sem API/schema/dependência/chave nova,
PR #77 modificado ou deploy/restart principal. Entrega somente na branch
visual, como iannxz. Relatório: `docs/QA_VUVU_INTERACOES_2026-11-16.md`.

## 2026-11-16 — Revisão PR #77 fechada nas duas branches

**✅ 100%; 4/4 entregas.** Feature com oito comentários conferidos e propagação
separada à Vuvu por `f31b678`, preservando visual/atlas/personalidade e histórico.
API/Web: feature 922/659, Vuvu 923/671; contraste 132/132 e builds aprovados.
Espera Web intermitente registrada no backlog: focal 7/7 e repetição integral
671/671 sem editar produto/teste. Exemplos/Compose locais e vazios, valores
privados ausentes das árvores atuais, `.env` inalterado, artefatos locais 74/74.
Publicação nas duas branches como iannxz, sem merge na dev/deploy/restart da
stack principal. Backups somente locais e nova aprovação humana pendente.
Matriz, permissões de QA, resultados e limites: `docs/REVISAO_PR77_2026-11-16.md`.

## 2026-11-16 — Atendimento da revisão do PR #77 na feature

Oito comentários conferidos: catálogo de 17 para 29 tópicos de domínio/produto,
sem documentação técnica no contexto; 74 artefatos retirados do índice com cópias
locais e hashes preservados; ignore de cobertura/temporários; modelo concreto
retirado dos arquivos públicos atuais sem reescrever histórico. Fontes de testes,
fixtures e permissões preservadas. Notas antigas de produto marcadas como históricas
quando divergiam do código atual.

Dev `e6a445c` incorporada sem conflitos, preservando Docker/seed da equipe.
API Node 22: lint e 922/922; Web: lint, 659/659, contraste 132/132 e build.
Imagens reais e smoke de três perfis aprovados em QA isolado. Chamada Gemini
real HTTP 200 com pergunta fictícia. Primeira suíte API encontrou EACCES no
diretório temporário; repetição aprovada com permissão somente na imagem local
de testes, sem alterar Dockerfiles do produto. Sem deploy/restart no ambiente
principal; Vuvu permanece em localhost:8086. Propagação à branch visual em
checkpoint separado. Matriz: `docs/REVISAO_PR77_2026-11-16.md`.

## 2026-11-15 — Vuvu: visual, animações e personalidade

**✅ Concluída; 6/6 checkpoints.** Branch `refactor/assistant-ui`, originada de `feature/agent-ai` em `63c4696`. Usuário forneceu a Vuvu e autorizou aplicar sua personalidade ao Gemini. Atlas transparente original preservado, nove animações/16 olhares, estados reais de interação e painel alinhado aos tokens da plataforma. Pausas, sessão, modais, permissões, origem Gemini/local e envio explícito mantidos. Texto ampliado recebe altura/rolagem adequadas e histórico focável.

API Linux 906/906, focal final 59/59; Web 671/671, contraste 132/132, focal pós-ajuste 48/48; builds e navegador/CSP 10/10. Nova personalidade comprovada em chamada Google real. Após prévias e autorização de aplicação em 8086, API/Web Docker reconstruídos e recriados com zero scans ativos. Smoke autenticado pelo navegador: HTTP 200, atlas carregado, Gemini com identidade Vuvu, nenhum POST por hover e zero erros de página/CSP. Banco/Mailhog, mounts e contagens de negócio preservados; imagens anteriores guardadas apenas localmente.

Commits de produto `4661baf` e `201c05f`, identidade `iannxz`. Guia, plano, ADR-054 e docs vivos atualizados; relatório `docs/QA_VUVU_UI_2026-11-15.md` e capturas fictícias versionadas. Sem schema/dependências, segredos publicados, merge na dev/agent-ai ou execução de scans reais. Pendências anteriores de tier/chave e overflow preexistente não foram declaradas corrigidas.

## 2026-11-15 — QA Docker complementar e nomes acessíveis

**✅ 100% da rodada.** Docker disponibilizado após a integração inicial;
builds dos Dockerfiles reais aprovados, API Linux 905/905 e Web Linux 659/659.
Stack de QA separada com banco/volumes próprios; containers existentes intactos.

Axe encontrou nomes acessíveis incompletos em Ajuda e na marca do login/cadastro.
Após esclarecimento e autorização do usuário, ajustados apenas os `aria-label`
e o separador textual da marca, com geometria visual preservada. Testes atualizados;
uma asserção síncrona do portal passou a aguardar sua montagem sem mudar o produto.
Check Web final 659/659, focal Linux 36/36, e2e final 7/7 com todas as regras do axe.
Smoke real por três perfis e fluxo SARIF/triagem/nota/Security Graph/PDF aprovados.

Sem alterações de API, schema, dependências, mobile ou guias protegidos; publicação
restrita à feature/agent-ai com identidade iannxz. Sem merge na dev ou deploy da stack
existente. Relatório: `docs/QA_DOCKER_AGENT_AI_2026-11-15.md`.

## 2026-11-15 — feature/agent-ai compatível com a dev

**✅ Resolução e validação concluídas (100% do escopo).** Na própria feature,
merge de `ac96859` preservando `69af46c`, com sete conflitos compostos e todas
as 30 rotas mantidas. Backups somente locais; autor/committer `iannxz`.
Commits de código: `2e2ead6` (merge), `da21fc7` (contexto dos módulos novos)
e `05735a7` (somente dois imports não usados, mediante autorização).

- Contexto SAST/SCA, importação, Threat Intel e Exposure Graph autorizado;
  17 tópicos e 12 atalhos, preservando os anteriores e as permissões.
- ADR-054 do assistente renumerada da ADR-048 criada na feature; decisão
  ADR-048 do grafo DAST e demais históricos preservados, links atualizados.
- API check Node 22: 905/905 em 58 suítes, lint sem erros; Web check 659/659,
  contraste 132/132; builds aprovados. Serviços do assistente: 100% de linhas.
- Chrome no build com CSP: 12/12 cenários originais e 11 verificações com
  login/API reais em banco descartável, sem erros de página/CSP.
- Sem schema/migration/dependências declaradas/mobile/guias protegidos novos,
  reset de dados existentes, merge na dev ou deploy; backups não publicados.
- Limites: Docker backend indisponível e execução completa Node 24 sem
  relatório; integração validada no Node 22. Overflow de página anterior em
  320 px registrado, sem alteração incidental. Gemini ao vivo não executado.

Relatório: `docs/INTEGRACAO_AGENT_AI_DEV_2026-11-15.md`; artefatos brutos locais
em `output/agent-ai-dev-merge/`. Os marcos antigos abaixo são históricos.

## 2026-10-23 — Assistente Vulnera, Fases 1–6 entregues

**✅ 7/7 fases, 100% da implementação e validação local previstas.**
Branch `feature/agent-ai`, base `44f9c58`; sem commit, push ou PR. O usuário
autorizou continuar sem pausa nos checkpoints, relatados durante a execução.

- Base de 14 tópicos, contratos tipados e nove ações conferidas com rotas;
  recuperação PT-BR, contexto limitado e restrições dos três perfis.
- `POST /api/assistant/chat` autenticado por factory, Gemini por `fetch`
  injetável, host fixo, timeout/saída limitados, chamada única, configuração
  opcional e ajuda local identificada. Limites por usuário/instância
  compartilhados, com retenção/evicção adequadas e 429 preservado.
- Layout autenticado único inclui onboarding e relatório DAST; sentinela
  SVG/Motion percorre bordas com pausas, painel estável e acessível, foco,
  inert/modais, texto seguro e impressão oculta. Conversa em memória com
  contexto capturado e isolamento em logout/troca/novo login.
- API focal 47/47, serviços novos 100% linhas/85,5% branches; web focal
  45/45 e check 400/400, contraste 66/66, lint 0 erros/9 avisos anteriores.
  Builds host/Docker e navegador servido em 8086: 12/12, zero erros/CSP.
- HTTP sintético 13/13; logins reais dos três perfis com seis perguntas
  locais; CLIENT real na UI com duas respostas, atalho e logout sem fixtures
  nem envio de formulário de negócio. Nenhuma chamada Google: runtime sem
  chave/modelo. Gemini ao vivo permanece pendente de configuração privada.
- API geral combinada Node 22 + repetição CVSS com dependência montada:
  772/773 testes, 47/48 suítes. Assertion anterior de aspas no header Excel
  continua falhando; check API mantém dois imports não usados anteriores.
  Ajustes ambientais de uploads/CVSS e encerramento nativo Windows estão
  separados dos defeitos da feature em `docs/VALIDACAO_ASSISTENTE_2026-10-23.md`.
- QA corrigiu Escape durante espera, largura do painel 320px, recuperação
  indevida de histórico e distinção entre relatórios DAST e de projeto.
  Overflow anterior do cabeçalho Conta em 320px foi registrado, sem correção
  fora do escopo.
- Aplicado localmente em `http://localhost:8086`, modo local. Confirmado zero
  scans ativos antes da recriação da aplicação; dados/volumes preservados.
  Banco de testes separado, sem schema/migration nova, pacote declarado,
  lockfile, `.env` real ou guia protegido alterado.
- Guia `docs/ASSISTENTE_VULNERA.md` contém Free Tier, chave privada, Docker,
  limites e roteiro de três minutos. PRD/BACKLOG/ROADMAP, README, operação,
  frontend e demo sincronizados; ADR-048 vigente e ADR-006/011/017 com
  evolução histórica, sem reativar geração de findings ou IA no mobile.

## 2026-10-23 — Assistente Vulnera, Fase 0

**✅ Investigação concluída — 100% desta fase; 1/7 fases, 14% do plano.**
Branch `feature/agent-ai`, base `44f9c58`; sem commit, push ou PR.
Implementação das Fases 1–6 ainda pendente.

- Confirmados API/web, schema, sessão, guards, rate limiter, tokens, Motion,
  portais/inert e nove destinos permitidos. Onboarding e relatório DAST
  exigem layout autenticado acima de AppLayout para uma instância única.
- Plano de arquivos, telas/perfis, contratos propostos, aceite e divergências
  em `docs/ASSISTENTE_VULNERA_PLANO.md`. ADR-048 aceita IA somente como
  orientação contextual, com Gemini opcional e ajuda local identificada;
  sugestão de findings e IA mobile continuam excluídas.
- Documentação oficial consultada em 23/10: recomendação inicial
  `modelo configurado privadamente`, modelo configurável. Elegibilidade da conta e
  chamada real não verificadas; gratuidade depende da configuração da conta.
- Web e health API responderam HTTP 200. Lint API, builds API/web e check web
  não chegaram a executar por ausência de `node_modules`/`eslint`/`tsc` no
  host; testes não executados. Riscos de TTL/evicção dos limites lentos e
  isolamento do banco de teste registrados para a implementação/validação.
- PRD/BACKLOG/ROADMAP e Contexto Mestre atualizados. Trabalho anterior
  preservado; nenhum código, schema, lockfile, `.env`, dado ou container
  alterado; nenhuma integração Gemini anunciada como pronta.

## 2026-10-09 — Spider tradicional, perfil por execução e README

**✅ Concluída — 100% (4/4).** Mesma branch
`codex/fix-dast-network-targets`, [PR #58](https://github.com/guimunizzz/Vulnera-TCC/pull/58)
em rascunho para `dev`, sem merge; ADR-046.

- Crawler manual substituído pelo Spider tradicional ZAP: links, recursos,
  robots e sitemap; contexto por origem/subárvore e exclusão própria de
  queries, sem forms/POST/JavaScript/active scan. Profundidade 2,
  30 filhos por nó, uma thread, parsing 1 MB e teto de 1..10 minutos.
- Perfil/URLs/limites em artefato por execução, lido após ownership. PDF
  identifica o método novo; legado sem artefato informa perfil não registrado.
- Fixture real ZAP 2.17.0: 26,641 s, COMPLETED/100%/não simulado,
  9 URLs e 14 findings (0H/9M/5L/0I). Logs provam 10 GETs sem query,
  formulários, caminhos sensíveis, outra origem ou profundidade além do limite.
  Query acessada na primeira prova motivou exclusão direta no Spider.
- API focal 104/104 e full final 642/642 em 43 suítes; web 338/338 em
  30 suítes, contraste 66/66, lint 0 erros/9 avisos. Builds aprovados;
  check API global mantém dois imports antigos. Focal/full final em série.
- UI/HTML conferidos, PDFs novo/legado renderizados e inspecionados;
  vulnerabilidade da prova LAN continua em correção com comentário/VRS/SLA.
- README refeito ao fim com div/style, tabelas HTML, instalação, features,
  arquitetura, validação atual, limites e três prints reais versionados.
  Sem schema/migration/dependências/lockfile; trabalho anterior preservado.

Relatório: `docs/DAST-SPIDER-VALIDACAO-2026-10-09.md`. Os registros de crawler
manual abaixo são históricos; o perfil vigente está no ADR-046.

## 2026-10-09 — DAST em rede interna e apresentação

**✅ Concluída — 100% (4/4 entregas).** Branch
`codex/fix-dast-network-targets`, base `dev` em `33f6438`; ADR-045.
Commit de implementação `98ca2e9`; [PR #58](https://github.com/guimunizzz/Vulnera-TCC/pull/58)
em rascunho para `dev`, sem merge.

- Removido permanentemente o bloqueio de hosts privados/loopback, a flag de
  liberação e o erro correspondente, a pedido do Rafael. HTTP/HTTPS sem
  credenciais embutidas continuam sendo o formato aceito.
- PDF atualizado para descrever GET passivo e separar demonstração: triagem
  demo disponível; promoção/comparação demo indisponíveis.
- Scan real do Vite autorizado `10.87.169.107:5173`: ZAP 2.17.0, 21,331 s,
  cinco achados (0 altos/3 médios/1 baixo/1 informativo), progresso 100%.
- Navegador validou Application/Project em tenant novo, triagem/nota,
  promoção, comentário e início da correção. HTML e PDFs conferidos;
  vínculo tenant/projeto/aplicação/procedência verificado no banco.
- API 617/617 em 43 suítes, web 338/338 em 30 suítes, contraste 66/66,
  builds aprovados. Check API mantém dois erros de lint preexistentes;
  arquivos alterados sem erro. Detalhe de CWE/WASC `-1` registrado no backlog.
- Sem exclusão de dados anteriores, schema/migration/dependências/lockfile.
  Documentos vivos sincronizados; evidências em `output/dast-network/` e
  relato completo em `docs/DAST-REDE-VALIDACAO-2026-10-09.md`.

As políticas antigas de bloqueio, scan ativo e fallback abaixo permanecem
como histórico das respectivas sessões; o estado vigente é ADR-042/045.

## 2026-09-14 (sessão 29 — Fase 9: Findings Globais + Query Wizard)

### Objetivo

Página global de findings para PENTESTER e ADMIN, com filtros no estilo query wizard, e **unificação das duas listagens que existiam em paralelo**. Fecha o finding `BACKEND-002` da auditoria consolidada. Branch `feat/findings-globais`, **não commitada** (o prompt pediu explicitamente para não commitar nem abrir PR).

### Checkpoint 0 — o que a auditoria mudou

Três divergências entre o enunciado e o código real, todas com consequência:

1. **`GET /api/vulnerabilities` já existia.** O prompt afirmava que não. Ele aceitava só `projectId` e devolvia array cru — exatamente o que `BACKEND-002` descreve. Ou seja, não era criar endpoint, era reescrever um existente, com contrato público em jogo.
2. **`/findings/:id` já era rota de topo.** O CP6 pedia "promover"; na verdade era enriquecer.
3. **`BACKEND-002` não existe em lugar nenhum do repositório**, e `docs/FINDINGS_REMEDIATION.md` também não. O conteúdo do finding bate com o código, mas o registro nunca foi escrito — passou a existir em `docs/BACKLOG.md § Findings de auditoria`.

**Decisão que precisou do Rafael:** o prompt pedia **403 para CLIENT** neste endpoint. Mas ele já servia CLIENT (RN16) e tinha quatro consumidores vivos — os três dashboards e o app mobile, que é justamente o app do CLIENT. 403 quebraria os dois sem substituto. Decidido: CLIENT mantém o acesso ao endpoint (escopado à própria empresa) e o bloqueio vira **guarda de página** em `/findings`. `TEN-21` passou a provar o confinamento no backend; `FIND-ACC-01..04` provam a guarda no frontend.

### Implementado — backend

- **`GET /api/vulnerabilities`** com 12 parâmetros de filtro (repetíveis **e** separados por vírgula, porque cada cliente serializa de um jeito), busca textual, intervalo de datas, paginação e ordenação. **AND entre campos, OR dentro do campo.**
- **Facetas por `groupBy`**, uma por severidade/status/OWASP/empresa. Cada uma **ignora o próprio filtro** e respeita os demais — sem isso, marcar "Alta" zeraria as outras opções e seria impossível marcar "Crítica" também.
- **Ordenar por severidade exigiu SQL cru.** `severityFinal` é String (o schema não usa enums nativos, por portabilidade), então `orderBy` do Prisma dá ordem **alfabética**: CRITICAL, HIGH, **LOW, MEDIUM** — com MEDIUM depois de LOW. Resolvido com `FIELD()` do MySQL em `$queryRaw` parametrizado. Isso criou um segundo construtor de filtro, gêmeo do do Prisma; o canário `VULN-LIST-07b` aplica o mesmo recorte pelos dois caminhos e compara os conjuntos de ids, então divergência quebra na hora.
- **Descoberta no caminho: o `AuditLog` era append-only E write-only.** Gravado desde a Fase 5, nunca lido por ninguém — a única forma de auditar um finding era abrir o MySQL. Ganhou caminho de leitura (`GET /vulnerabilities/:id/audit-log`), com a mesma regra de visibilidade do finding. Sem migration.
- **Duas adições não pedidas, feitas para não quebrar funcionalidade existente:** a faceta `company` (substitui o dashboard do ADMIN baixar todos os findings do sistema para agrupar no navegador) e o filtro `createdBy` (preserva o KPI "registrados por mim" do PENTESTER com o mesmo significado, em vez de mudá-lo para caber).

### Implementado — frontend

- **`lib/finding-query.ts`** — parser puro, zero React, e que **nunca lança**: a barra é reparsada a cada tecla, e `severidade =` é estado normal de digitação, não erro de quem usa. 108 testes, incluindo digitar a frase inteira caractere a caractere. `!=` vira o complemento do conjunto no cliente, para o backend ficar com um vocabulário só.
- **`components/findings/findings-table.tsx`** — a implementação de listagem do sistema, configurada por contexto. `Table` do design system estendida de forma aditiva com ordenação controlada (obrigatória com paginação no servidor: ordenar no cliente reordenaria só as 25 linhas da página) e linha operável por teclado.
- **Três representações do filtro, com papéis distintos:** rascunho (buffer de edição), tokens (forma de trabalho) e URL (a verdade). Com `syncToUrl`, não existe `useState` espelhando filtro.
- **Removido:** ~120 linhas da aba do ProjectDetail (3 `<select>` nativos, `<table>` crua, filtro e paginação em memória). **Migrados:** os 3 dashboards e o `app/mobile`.

### Validação em navegador real

**A extensão do Chrome conectou** — a primeira vez desde a Fase 6. Os 12 itens do CP8 conferidos com o app rodando, console com **0 erros**. Playwright ad-hoc usado só onde a extensão não alcança: emular `prefers-reduced-motion` e contar requisições de rede.

**Quatro bugs meus, achados só ali, corrigidos na mesma sessão** — nenhum deles apareceria em teste automatizado:

1. **O cabeçalho não fechava a conta.** "9 findings" com "Crítica 4 · Alta 5 · Média 4" ao lado: 4+5+4 = 13 ≠ 9. A semântica drill-down das facetas está certa nos filtros e errada num resumo que diz "recorte atual".
2. **O chip inválido sumia.** Depois do debounce, a URL reescrevia o rascunho e apagava o chip vermelho antes de a pessoa ler o motivo — justamente o contrário do que ele existe para fazer.
3. **O estado VAZIO aparecia no lugar do de ERRO.** Com a API fora, a tela dizia "Nenhum finding com esses filtros"; a pessoa mexeria no filtro achando que o recorte é que está vazio. "Terminei de carregar e não tenho nada" agora é sempre erro.
4. **"Tentar novamente" não tentava nada.** O `networkMode: "online"` padrão do TanStack Query **não transforma falha de rede em erro**: pausa a consulta (`status: pending`, `error: null`), e `refetch()` numa consulta pausada também pausa. Nenhuma requisição saía — só recarregar a página inteira saía do estado. Diagnosticado contando requisições com `navigator.onLine === true`. Corrigido com `networkMode: "always"`; marcado `[FUTURO]` porque o mesmo silêncio vale para o app inteiro.

### Testes

**269 → 293** no backend (`vulnerability-search.test.ts`: VULN-LIST-01..14, TEN-19..22, AUD-01..03; cobertura do service **96,3% stmts / 99,1% linhas**). **34 → 146** no frontend (108 do parser, 4 da guarda de acesso). Lint, `check:contrast` 66/66, `tsc --noEmit` nos três workspaces e `vite build` verdes.


### Segunda rodada (mesma sessão) — pedidos do Rafael depois de ver a tela

1. **Caixa de sugestões na barra.** Clicar abre a lista dos 7 campos com descrição e exemplo; escolher um emenda o `=` e passa a mostrar os valores daquele campo com a contagem da faceta. Padrão APG combobox+listbox — o foco nunca sai do input, a opção ativa é apontada por `aria-activedescendant`, e ↑↓/Enter/Esc funcionam. ⚠️ **A caixa só oferece campo que ela consegue completar**: `empresa` some para quem não é ADMIN e `aplicacao` some para o PENTESTER, porque esses papéis recebem 403 nos endpoints de nome correspondentes — oferecer o campo levaria a digitar um nome que nunca resolve para id, ou seja, a um chip inválido e a um beco sem saída. Verificado no navegador: como Camila (PENTESTER) saem exatamente `/api/projects` e `/api/vulnerabilities`, sem nenhum 403.

2. **Exportação CSV.** Exporta o RECORTE, não a página visível — com filtro leva o recorte inteiro (paginando de 100 em 100), sem filtro leva tudo que o ator pode ver. Montado no navegador, como os PDFs (ADR-003). Formato escolhido para abrir direto no Excel pt-BR: separador `;`, BOM UTF-8 e vírgula decimal. **Neutraliza injeção de fórmula**: célula que começaria com `=`, `+`, `-` ou `@` recebe aspa simples antes — sem isso, um finding intitulado `=cmd|'/c calc'!A0` viraria execução na máquina de quem abrisse a planilha, o que num produto de segurança seria constrangedor.

3. **O espaçamento "colado" era classe morta.** O Rafael apontou que a severidade e o número estavam grudados no cabeçalho. A causa não era estética: `gap-1.5` **não existe** na escala CUSTOM deste projeto (`tailwind.config.ts` substitui `theme.spacing` por inteiro, com os passos 0,1,2,3,4,5,6,8,10,12,16,20,24) e portanto **não emitia CSS nenhum** — é a mesma armadilha documentada na task 8.12 da landing. Uma varredura das classes numéricas nos arquivos da entrega achou **9 casos** (`gap-1.5`, `mt-1.5`, `w-64`, `w-96`, `w-48`, `h-32`, `h-40`, `h-64`), todos corrigidos e conferidos contra o CSS gerado de verdade, não por leitura. O resumo de severidade virou `<dl>` com espaçamento assimétrico de propósito: `gap-2` cola o número na severidade a que ele pertence, `gap-x-6` separa os pares — com o mesmo gap nos dois, "5 Alta" se lê como um par e a leitura sai trocada.

   ⚠️ **Duas classes mortas PRÉ-EXISTENTES encontradas na varredura e não corrigidas** (§0.2 S6): `w-56` no `sidebar.tsx` (largura da barra lateral) e `px-2.5` no `project-detail-page.tsx` (chip de críticos abertos).

**Testes: 185 no frontend** (+39: 16 do contexto de sugestão e da aplicação, 23 do CSV, incluindo seis payloads de injeção de fórmula). Backend inalterado em 293. Lint, contraste, `tsc` e build verdes.

### Bugs pré-existentes encontrados e NÃO corrigidos (§0.2 S6)

- **Donut de severidade não renderiza** — só a legenda. Atinge o dashboard do CLIENT e o de aplicação, que a entrega não tocou; provável efeito do upgrade para `recharts@^3.10.1` (major). `L-15` no BACKLOG.
- **Queda da API desloga o usuário** — o interceptor não distingue "refresh recusado" de "refresh não chegou ao servidor". `L-17`.

### Documentação

`docs/FINDINGS_QUERY.md` (novo, guia de uso da busca), **ADR-028** (tabela como componente canônico), `PRD_VIVO.md` §1/§2/§3/§6/§7, `docs/BACKLOG.md` (Fase 9, seção Findings de auditoria com `BACKEND-002` fechado, limitações L-15..L-17), nota de módulo [[Findings Globais]] no vault.

---

## 2026-09-09 (sessão 30 — Fase 9.2: o que fazer com o resultado — triagem, promoção e comparação)

### Objetivo

Fechar o beco em que o módulo DAST terminava: o scan rodava, mostrava dezenas de alertas e a única saída era um PDF. O caminho passa a ser completo — **scan → triagem → promoção → remediação no fluxo normal → novo scan → comparação que prova a correção**. Antes disso, verificar (não supor) que os limites prometidos pela sessão anterior eram reais. Branch `feat/dast-zap`, commit `89e4a24`. Decisão completa em [[ADR-032 - Triagem, promocao para Vulnerability e comparacao de scans DAST]].

### Checkpoint 0 — a verificação achou o que a leitura não acharia

O prompt pedia para **garantir** que o watchdog respeita os limites, não para confiar no código da sessão anterior. Medido na stack real: `which docker` responde dentro do container da API (DooD confirmado); três scans disparados juntos produziram **exatamente dois** containers do ZAP no `docker ps` e um na fila com alerta, e o terceiro entrou sozinho ao abrir vaga (FIFO de ponta a ponta); três scans reais concluíram com `simulated: false` em 39-52s.

A medição revelou um buraco que nenhuma leitura de código revelaria: o watchdog limitava **quantos** scans rodam, mas nada limitava **quanto cada um consome**. Dois scans reais simultâneos ocupavam ~960% de 1200% de CPU e cresciam sem teto de RAM (`936MiB / 7.7GiB` e `1.39GiB / 7.7GiB` — "7.7GiB" é a VM inteira do Docker, ou seja, teto nenhum). Respeitar "no máximo 2 scans" e ainda assim travar a máquina não é respeitar limite nenhum — e o cenário em que isso dói é a apresentação para a banca.

### Implementado

1. **Limite de recurso por container** — `DAST_ZAP_MEMORY` (2g) e `DAST_ZAP_CPUS` (4) viram `--memory`/`--memory-swap`/`--cpus` no `docker run`. ⚠️ Os dois **precisam** andar junto com o `-Xmx`: o `zap.sh` calcula o heap como 1/4 da memória que lê em `/proc/meminfo`, e isso é a RAM do **host**, não o limite do cgroup — com `--memory` sozinho a JVM pediria ~1.9GB e morreria por OOM no meio do active scan. `heapArgForMemoryLimit()` deriva o `-Xmx` a 65% do teto. Depois da correção: `912MiB / 2GiB @ 64%`.
2. **Dois buracos de heartbeat tapados** — o watchdog corta scan que fique 2 min sem pulsar, e duas operações ficavam fora de qualquer loop de polling: o `docker run` da primeira execução de uma máquina (pull da imagem de ~3.7GB antes de o container subir — sem correção, o watchdog abortaria justamente o primeiro scan de qualquer máquina nova; timeout do run subiu de 3 para 10 min) e o download dos relatórios (dois `httpGet` de 120s contra um silêncio máximo de 120s). `withKeepAlive()` mantém o pulso nas duas.
3. **Triagem dentro do silo** — enum `DastTriageStatus` (`NEW`/`CONFIRMED`/`FALSE_POSITIVE`/`ACCEPTED_RISK`) + nota, autor e data em [[DastFinding]]. A UI salva **no clique**, sem botão "salvar": é a tarefa mais repetitiva da tela e dobrar os cliques dela é o atrito que faz a funcionalidade não ser usada; a nota é a exceção (texto livre precisa de commit explícito). A coluna "Triagem" substituiu "Confiança" na tabela, que foi para o detalhe expandido.
4. **Promoção para [[Vulnerability]]** — `sourceType` (`MANUAL` | `DAST_IMPORT`) e `sourceDastFindingId` (`@unique`, FK `onDelete: SetNull`). O ponto central é o CVSS: o ZAP não fornece vetor, só `riskcode` de 0 a 3, e derivar um vetor completo disso seria **inventar** — um score inventado convincente é pior que score nenhum, porque o resto do produto trata `cvssScore` como calculado com confiança ([[RN10 - Severidade via CVSS com override justificado]]). A saída adotada é a que o próprio [[ADR-029 - DAST como silo]] apontava: o backend **sugere** (rascunho pré-preenchido, aviso visível de que é sugestão) e o pentester **revisa** antes de salvar. Consequência que vale defender na banca: **o produto continua sem uma única `Vulnerability` com CVSS estimado.** Duas assimetrias deliberadas — CWE → categoria OWASP é factual (o OWASP publica a composição do Top 10 2021) e é aplicado direto; risco → vetor CVSS é suposição e vem com aviso na tela.
5. **Comparação entre execuções** — `GET /:id/comparable` e `GET /:id/compare?base=`, devolvendo `resolved`/`introduced`/`persisted`. O diff é por `fingerprint` = `sha256(pluginId | normalizedUrl | param)`, que **não inclui a evidência** — é isso que faz um problema não corrigido aparecer como "continua aberto" em vez de virar um par falso de "sumiu um / surgiu outro". Comparar alvos diferentes devolve `422 SCANS_TARGET_MISMATCH` em vez de um diff 100% "sumiu" + 100% "apareceu", correto e inútil.
6. **Garantias de integridade** — um finding vira no máximo **uma** `Vulnerability` (`@unique` do banco, não checagem de aplicação; o 409 do service só existe para dar mensagem legível antes de o MySQL reclamar, com tratamento de `P2002` para duas promoções simultâneas); pentester só promove para `Project` em que seja **membro** — `ADMIN` é exceção, como no `create` normal (promover não pode virar porta lateral para escrever em projeto alheio); apagar o scan de origem **não apaga** a vulnerability promovida (`SetNull`, não `Cascade` — perde-se o ponteiro para a origem, nunca o achado).
7. **Migration `20260909230000_add_dast_triage_and_vulnerability_provenance`**, 100% aditiva: nenhuma coluna existente alterada, todas as novas com default ou nulas. Todo finding histórico nasce `NEW` e toda vulnerability histórica nasce `MANUAL` — que é exatamente o que ela é.
8. **Também** — criar um scan agora leva direto ao acompanhamento (antes a pessoa voltava para a lista e tinha de caçar a linha certa, com a URL truncada, perdendo o começo do progresso); falha por OOM do container passou a ser reconhecida por nome e traduzida em mensagem acionável ("aumente `DAST_ZAP_MEMORY`") em vez de virar erro de conexão genérico — só faz sentido porque o limite de RAM agora é nosso.

### Testes

Backend **333 → 353** (`dast-triage.test.ts` com os casos `DAST-TRI`/`DAST-PRO`/`DAST-CMP` e `RBAC-10`, incluindo `DAST-PRO-07` "apagar o scan não apaga a Vulnerability" e `DAST-PRO-03b` "duas promoções simultâneas", mais unitários de limite de recurso e tradução de erro). Frontend 34. **6 casos E2E (Playwright)** em ~8,7 min contra a stack real. `lint` verde nos dois workspaces.

### Validação em navegador real

Playwright agora **versionado no repositório** (`app/web/e2e/`), não mais ad-hoc no scratchpad — a extensão do Chrome segue sem conectar, como em todas as fases anteriores. Sem `webServer` na config **de propósito**: o alvo é a stack de verdade, a mesma da demonstração; por isso está deliberadamente **fora** do `npm run check`, que precisa continuar rodando sem Docker.

O caso `E2E-01` é o que prova que a barra de progresso **mede em vez de estimar**: exige que o percentual suba **e** que as fases nomeadas do ZAP apareçam na tela — uma barra baseada em tempo decorrido passaria na primeira asserção e falharia na segunda. A suíte pegou um bug real que Vitest e Supertest não pegariam: link para `/vulnerabilities/:id`, rota que não existe (a do produto é `/findings/:id`) — cada metade funcionava isolada.

Comparação validada com dois scans reais consecutivos do mesmo alvo: 11 persistentes, 0 resolvidos, 0 novos.

### Limitações conhecidas / decisões autônomas

- ⚠️ **A suíte E2E precisa rodar sozinha.** Cada caso dispara scans reais, e cada scan é uma JVM de até 2GB somada à VM do Docker, ao Chrome do Playwright e ao Node. Rodando junto com o `npm test` do backend numa máquina de 16GB, o SO matou o worker com `worker process exited unexpectedly (code=3221225794)` — que **parece** falha de teste e não é.
- ⚠️ **Resíduo de dados conhecido:** a coluna `simulated` (migration da sessão anterior) nasceu com `DEFAULT false`, então scans simulados anteriores a 2026-09-09 aparecem como reais. São reconhecíveis pela duração de ~3s. Sem backfill — adivinhar retroativamente custa mais do que saber disto.
- `npm install --save-dev @playwright/test` no `app/web` mexe em `package.json` e foi aprovado explicitamente pelo Rafael na abertura da sessão. O `tsconfig.json` do web passou a incluir `e2e` e `playwright.config.ts` — sem isso, erro de tipo em teste E2E não seria pego pelo `npm run build`.
- Dois erros de lint pré-existentes corrigidos em `tests/integration/maturity.test.ts` (`token` desestruturado e nunca usado, commit `ebcae32`, Sprint 8). Fora do escopo pelo S6, mas bloqueavam o `npm run check` exigido antes de PR — a exceção que o próprio S6 prevê.

### Pendente

- PR da branch `feat/dast-zap` (as três sessões de DAST estão na mesma branch).
- Fase 8 segue com o SonarQube bloqueado em Rafael.

---

## 2026-09-09 (sessão 29 — Fase 9.1: scan DAST real dentro da stack Docker)

### Objetivo

Fechar as três causas e a lacuna de produto diagnosticadas em `docs/DAST-DOCKER-GAP.md`: dentro do `docker compose`, **todo** scan caía silenciosamente no gerador simulado, sem nada na aplicação indicando isso. Branch `feat/dast-zap`, commit `7df1016`. Decisão completa em [[ADR-031 - ZAP em modo daemon por scan e DooD na stack Docker]].

### A troca de modo de execução (e por que não contradiz o ADR-028)

O ZAP passa a rodar em **modo daemon** — ainda **um container por scan** — conduzido pela API HTTP dele (spider → passivo → ativo → relatórios). Não é o daemon compartilhado que o [[ADR-028 - Execucao do ZAP via Docker spawn]] recusou: o isolamento e o `docker rm -f` por `scanId` continuam idênticos. A troca foi necessária porque o `zap-full-scan.py` é uma caixa preta sem progresso algum, e qualquer barra construída sobre ele seria estimativa de tempo fingindo ser medição.

Efeito colateral relevante: como os relatórios chegam por `/OTHER/core/other/{json,html}report/` e quem grava em disco é o processo Node, o bind mount de relatório sumiu do desenho — a "Causa 3" (tradução de caminho host ↔ container) **deixou de existir** em vez de ser contornada.

### Implementado

1. **Backend** — `zap-runner.service.ts` com `runRealScan` reescrito (daemon + API HTTP), `api.key` aleatória por scan (nunca `api.disablekey`), fallback simulado com mensagem amigável e `getDockerStatus` com cache. Validação de SSRF, path traversal e `simulateScan` preservados sem alteração.
2. **`dast-watchdog.service.ts` (novo)** — fila FIFO em memória, teto de 2 scans simultâneos (`DAST_MAX_CONCURRENT_SCANS`), abort de scan sem pulso por 2 min e anel dos últimos 20 alertas. **Singleton injetado pela factory** — uma instância por factory daria "2 por instância", que é o mesmo que não ter limite.
3. **`dast-scan.service.ts`** — `create()` enfileira em vez de disparar; progresso persistido com throttle (só quando a fase muda ou o percentual anda 1 ponto, no máximo 1x/s); `getStatus()` alimenta o banner da UI.
4. **`GET /api/dast/scans/status`** — rota literal registrada **antes** de `/:id` (CLAUDE.md §5.6).
5. **Migration `add_dast_progress_and_simulated_flag`** — `progress`, `phase`, `simulated` e `warningMessage` em [[DastScan]], os quatro expostos no DTO. São coluna e não estado em memória porque o scan roda em background e a UI acompanha por polling: quem responde o `GET /dast/scans/:id` pode ser outro processo (ou o mesmo depois de um restart).
6. **Infra** — `Dockerfile` da API com `apk add docker-cli` e usuário `vulnera` no GID 0 (o socket do Docker Desktop é `root:root 0660`; sem isso, `permission denied` e volta pro simulado — em host Linux o certo é `group_add` com o GID do grupo `docker`). `docker-compose.yml` com o socket do host montado, rede fixa `vulnera-net`, volume de relatórios e as variáveis do módulo.
7. **Frontend** — `dast-status-banner.tsx` (novo) mostra estado do motor, vagas ocupadas, fila e avisos do watchdog **antes** de o usuário disparar o scan; barra de progresso com percentual real e nome da fase na listagem e no detalhe, posição na fila, selo "simulado" e alerta explicando o motivo. Polling de 5s → 3s (cadência com que o runner atualiza o percentual).

### Armadilha registrada

O ZAP em daemon é um **proxy** antes de ser servidor de API e devolve **502** se o header `Host` não bater com o endereço **e a porta** em que ele escuta. Publicar porta efêmera não funciona — por isso o runner usa a mesma porta dos dois lados no modo host, e o nome do container na 8080 no modo rede.

### Testes

Backend **315 → 333**. `zap-runner.service.test.ts` reescrito para o fluxo novo (mock de `child_process` e de `http`; `SEC-01..05` intactos), `dast-watchdog.service.test.ts` novo (`DAST-WD-01..07`), `dast.test.ts` +4 (`DAST-PROG-01`, `DAST-SIM-01`, `DAST-STAT-01` e a ordem da rota literal). RBAC passou a cobrir 8 rotas.

### Validação

`example.com` em 47s no modo host, com 7 alertas reais do ZAP 2.17.0. Na stack completa, 3 scans disparados juntos ficaram em "rodando=2/2 fila=1" por 134s e os três terminaram `COMPLETED`/100% com `simulated: false`.

### Pendente

- O que fazer com o resultado do scan — resolvido na sessão seguinte (9.2).

---

## 2026-09-05 (sessão 28 — Fase 9: módulo DAST com OWASP ZAP + stack Docker unificada na porta 8086)

### Objetivo

Dar ao `PENTESTER`/`ADMIN` um fluxo de **um campo e um botão**: informa uma URL, a API sobe um container OWASP ZAP, roda spider + active scan, normaliza os alertas e devolve três saídas — findings estruturados na interface, o HTML original do ZAP, e um PDF client-side no mesmo estilo dos relatórios Executivo/Técnico. Módulo novo, **fora da numeração de fases do BACKLOG v4** (entrada posterior, prompt dado numa sessão dedicada). Branch `feat/dast-zap`, commit `72af22e`. Ver [[DAST]] e `docs/DAST.md`.

### Implementado — backend

1. **Schema** — [[DastScan]] e [[DastFinding]] com enums nativos `DastScanStatus`/`DastRisk` (exceção consciente à filosofia #3 do `schema.prisma`, "sem enums nativos"; sinalizada ao Rafael **antes** da migration e registrada nos comentários do próprio schema, que são o registro efetivo da decisão). Fingerprint `sha256(pluginId | normalizedUrl | param)` evita duplicar o mesmo achado entre execuções — URLs com ID variável são normalizadas antes do hash (`/users/123` e `/users/999` colapsam no mesmo fingerprint).
2. **`zap-runner.service.ts`** — `execFile("docker", [...])`, **nunca shell**, imune a command injection. Validação de SSRF antes de qualquer `docker run` (bloqueia loopback e faixas privadas por padrão; liberável só em dev via `DAST_ALLOW_PRIVATE_TARGETS`). Critério de sucesso é a existência e parseabilidade do `report.json`, **nunca o exit code** do `zap-full-scan.py`.
3. **`dast-findings.service.ts`** — parsing e normalização dos alertas; `description`/`solution`/`reference` passam por `stripHtml()` antes de persistir (o ZAP devolve esses campos em HTML).
4. **API com RBAC completo** — `requireRole("PENTESTER","ADMIN")` nas rotas e ownership fina no service (cada PENTESTER só vê os próprios scans); path traversal bloqueado em `resolveReportPath` (whitelist de extensão + prefixo de `REPORTS_DIR`).
5. **Watchdog de boot** — scan `QUEUED`/`RUNNING` encontrado ao iniciar só pode ser órfão de um restart anterior; é marcado `FAILED` antes de a API aceitar tráfego (sem fila, execução é fire-and-forget dentro do próprio processo — [[ADR-030 - Execucao assincrona sem fila]]).
6. **Silo próprio** — nenhuma FK para `Vulnerability`/`Project`/`Application`/`Company` ([[ADR-029 - DAST como silo]]). O ZAP não fornece vetor CVSS (só `riskcode` 0-3) e inventar um contaminaria o cálculo hoje 100% confiável do núcleo, validado contra os vetores oficiais do FIRST. *(Revisto na sessão 30: a promoção existe, mas o vetor é sugerido e revisado por humano — ver [[ADR-032 - Triagem, promocao para Vulnerability e comparacao de scans DAST]].)*

### Implementado — frontend e infra

7. **Telas** com o design system da Fase 6.5 (zero Radix): `/dast` (lista com polling), `/dast/scans/:id` (detalhe com cronômetro e tabela expansível), `/dast/scans/:id/report` (HTML do ZAP em `<iframe sandbox>`, fora do `AppLayout`). Item "DAST" na sidebar visível só para ADMIN/PENTESTER; CLIENT recebe 403 ao forçar a URL. `StatusBadge` ganhou `QUEUED`/`RUNNING`/`FAILED`/`CANCELLED`.
8. **PDF client-side** (`dast-report.ts`) reaproveitando o padrão de `pdf-lib` dos relatórios Executivo/Técnico.
9. **Stack Docker unificada na porta 8086** — o serviço web passou de `3000:3000` para `8086:3000` (só o mapeamento do host muda) e o `CORS_ORIGIN` da API acompanhou, porque é o `Origin` que o navegador envia, não a porta interna. Ver [[ADR-022 - Stack completa no Docker Compose]].

### Bugs reais encontrados e corrigidos

| Onde | O quê |
|---|---|
| `dast-scan.service.ts` | Corrida genuína: cancelar um scan simulado não interrompia o `setTimeout` interno, e ele tentava persistir findings ~3s depois num registro que já não era mais `RUNNING`. A mesma corrida existiria com Docker real, numa janela menor. |
| `zap-runner.service.ts` | `isDockerAvailable()` classificava Docker como indisponível com timeout de 5s (Docker Desktop/WSL2 "frio" leva ~6s na primeira chamada), derrubando scans reais pro fallback simulado por engano. Subido para 10s. |
| `Dockerfile` (api e web) | `docker compose up --build` quebrava: os Dockerfiles rodam `npm install` sem lockfile (limitação do [[ADR-022 - Stack completa no Docker Compose]]) e o npm 10.9.8 da imagem `node:22-alpine` tem bug conhecido no Arborist (`Cannot read properties of null (reading 'edgesOut')`). Corrigido com `npm install -g npm@11` antes do install — sem tocar em lockfile nem usar `--legacy-peer-deps`. |

### Testes

Backend **269 → 315** (42 novos: `SEC-01..05`, `RBAC-01..09`, `PIPE-01..05`, `LIFE-01..04`, mais o fluxo feliz completo), cobertura 89-96% nos três services novos, **zero dependência de Docker na suíte** (`DAST_FORCE_SIMULATE=true` no `.env.test`).

### Evidências

`docs/evidencias/dast/` guarda dois relatórios ZAP reais com um contraste deliberado — controle negativo (`example.com`, 13 alertas só de cabeçalho ausente) e controle positivo (OWASP Juice Shop, 16 alertas incluindo *Backup File Disclosure* com 31 instâncias).

## 2026-08-18 (sessão 27 — Fix: landing pública em "/" + botão de login na navbar)

### Objetivo

Corrigir o bug reportado: acessar `/` sem sessão redirecionava pro `/login` em vez de renderizar uma landing pública, e a navbar da landing não tinha atalho de login. Issue original escrita em vocabulário Next.js (`middleware`, `matcher`, `publicRoutes`) — traduzida pra arquitetura real (SPA Vite + React Router, sem middleware de rota; o equivalente é `ProtectedRoute` + a árvore de `App.tsx`). Branch `fix/landing-publica`, **não commitada** (prompt pediu para não commitar nem abrir PR).

### Checkpoint 0 — a auditoria mudou o tamanho da task

O redirecionamento indevido não estava no `ProtectedRoute` (que sempre esteve correto) — era um `<Navigate to="/dashboard" replace />` incondicional na própria rota `"/"` em `App.tsx`. O sintoma "`/` manda pro `/login`" era, na verdade, um **duplo redirect**: `/` força `/dashboard` → `ProtectedRoute` de `/dashboard` não acha sessão → `/login`.

Mais importante: a issue descrevia uma landing com cena Three.js (efeito ASCII, samurai procedural, mergulho de câmera por scroll) "a portar" para React. A auditoria (grep por `three|THREE|ascii|samurai` e por `*.html` em todo o repositório, mais releitura do `PRD_VIVO.md`) confirmou que **essa landing nunca existiu neste repositório em nenhum formato** — nem componente React, nem HTML standalone. KAN-110 já estava marcado como 📋 pendente desde a Fase 3 ("landing de marketing dedicada não estava no escopo do prompt"). Não havia nada para portar — construir a cena descrita seria uma feature nova do tamanho de uma fase, não um bugfix de rota. Parado o trabalho e perguntado ao Rafael antes de prosseguir (conforme instruído no prompt desta sessão); decisão: placeholder mínimo agora, cena 3D completa vira task 8.12 no `BACKLOG.md`.

### Implementado

1. **`pages/landing-page.tsx`** (novo) — placeholder mínimo reaproveitando os componentes/tokens do design system da Fase 6.5 (mesmo padrão visual de `plans-page.tsx`/`login-page.tsx`, zero `@radix-ui`, zero cor fixa em hex). Navbar com brand + par de botões condicionais lendo `useAuthStore` (`accessToken`+`user`, mesmo critério do `ProtectedRoute`): sem sessão mostra "Entrar" (secundário/contorno, → `/login`) e "Iniciar Análise" (primário, → `/register`); com sessão mostra só "Ir para o Dashboard" (primário, → `/dashboard`) — nunca dois botões preenchidos competindo. Hero com o mesmo par de CTAs em tamanho `lg`, e 3 `Card`s de recursos (CVSS, relatórios, maturidade) dentro de `StaggerList`/`StaggerItem`. Não dispara nenhuma chamada HTTP — landing pública não pode ser "expulsa" por um 401 de fundo.
2. **`App.tsx`** — rota `"/"` movida pra pública, fora do `ProtectedRoute`, no topo da árvore junto com `/login`/`/register`/`/plans`. Decisão registrada: usuário autenticado que acessa `/` continua vendo a landing (não é redirecionado pro dashboard) — é material de apresentação da banca, e expulsar quem já logou atrapalharia abrir a landing durante uma demo autenticada. O antigo `<Route path="/" element={<Navigate to="/dashboard" />} />` duplicado foi removido; o catch-all `*` (rota desconhecida → `/dashboard`) foi mantido como estava, fora do escopo deste bug.
3. **Interceptor do Axios auditado** (`lib/api/client.ts`) — não faz redirect global em 401 (só tenta refresh e, falhando, `clearAuth()` + rejeita a promise). A armadilha descrita no prompt ("uma chamada de fundo falha e expulsa a landing") não existe hoje neste projeto, mas o ponto fica documentado porque a landing continua propositalmente sem nenhuma chamada autenticada.

### Testes

**24 → 30** no frontend. `pages/landing-page.test.tsx` (novo, LAND-01/02 — os dois estados da navbar). `App.test.tsx` (novo, ROTA-01..04 — `/` pública sem sessão, rota privada redireciona sem sessão, rota privada renderiza com sessão, `/` com sessão mostra o atalho do dashboard sem expulsar). `npm run check` verde nos dois workspaces: API 269/269 (inalterado — nenhum arquivo de backend tocado), web lint 0 erros (mesmos 7 warnings pré-existentes de fast-refresh, não introduzidos por esta sessão) + `check:contrast` 66/66 + 30/30 testes.

### Validação em navegador real

A extensão do Chrome não conectou nesta sessão — mesmo bloqueio recorrente das Fases 6/6.5/7/8. Repetido o fallback que já funcionou na Fase 8 Checkpoint 5: Playwright instalado ad-hoc no scratchpad (fora do repo), rodado contra `docker compose up -d --build web` **real** (rebuild de verdade da imagem de produção, não dev server) — 21/21 checks headless passando: login de verdade com `admin@vulnera.local` do seed, `/` sem sessão permanece em `/` sem redirect, botão "Entrar" navega pro `/login`, `/dashboard` sem sessão ainda vai pro `/login`, `/` com sessão mostra só "Ir para o Dashboard" e "Entrar" some, sem overflow horizontal nem erro de console em 375/768/1440px, landing renderiza normalmente com `prefers-reduced-motion` ativo. Screenshots capturados e conferidos visualmente (hierarquia primário/secundário correta, sem dois botões preenchidos competindo).

### Limitações conhecidas / decisões autônomas

- A landing "cena Three.js" da issue original continua **não implementada** — é a limitação central desta sessão, documentada acima e como task 8.12 no `BACKLOG.md`.
- `docker compose up -d --build` foi executado para validar (rebuild das imagens `api`/`web` de produção) — ação local, não publicada, não é o mesmo que abrir PR/deploy.

### Pendente

- Rafael decide quando/se prioriza a task 8.12 (landing 3D completa) dentro do cronograma restante até 25/10/2026.

## 2026-08-10 (sessão 26 — Fase 7 implementada: Mobile enxuto + Push)

### Objetivo

Executar a Fase 7 completa (`docs/ROADMAP_PROMPTS.md`) — app mobile Expo read-only, exclusivo do CLIENT, herdando o design system da Fase 6.5, mais push notification via Expo Push Service disparado em finding CRITICAL. Branch `feat/fase-7-mobile`.

### Mobile (`app/mobile`, do zero — só tinha `package.json`)

1. **Bootstrap**: Expo SDK 57 + React 19 + `expo-router` (roteamento por arquivo) + TypeScript. Sem alias de import (`imports relativos sempre`, CLAUDE.md §13). `expo-doctor` rodado e usado pra corrigir 3 problemas reais antes de qualquer teste manual: `expo-font` faltando como peer dependency de `@expo/vector-icons`, versão errada desse pacote pro SDK instalado, e dois campos (`newArchEnabled`, `splash`) que não existem mais no schema do `app.json` dessa versão do Expo.
2. **Tema**: `src/theme/tokens.ts` porta os valores de `app/web/src/styles/tokens.css` (só o tema escuro, único tema do produto) — OKLCH convertido pra hex sRGB com a matriz de Björn Ottosson (mesma fórmula do `oklch()` do navegador), calculado uma vez com um script Node e colado como constante, não em runtime. `docs/DESIGN_SYSTEM.md` §8 (escrita especificamente pra esta fase) foi conferida DEPOIS do tema já pronto — bateu na paleta/escala/vocabulário, mas apontou duas lacunas reais que ficaram de fora conscientemente: motion/`prefers-reduced-motion` e fontes customizadas via `expo-font` (Archivo/JetBrains Mono) — nenhum dos dois entrou, por serem polish e não correção, dentro do "escopo deliberadamente enxuto" que o próprio prompt pede.
3. **Auth**: `store/auth.store.ts` — mesmo Zustand+persist do web, trocando `localStorage` por `expo-secure-store` (criptografado no Keychain/Keystore) via um adapter `StateStorage` pronto pra isso. `api/client.ts` espelha o interceptor de refresh-com-fila do web token por token.
4. **5 telas, só as pedidas**: Login (sem register — ADR-004; bloqueia explicitamente ADMIN/PENTESTER, mobile é exclusivo do CLIENT), Home (lista de projetos, `TanStack Query`, pull-to-refresh), ProjectDetail (metadados + findings, sem filtro — não é paridade com o web), FindingDetail (severidade/CVSS, descrição/impacto/recomendação, evidências em carrossel — `<Image source={{uri,headers}}>`, token no header nunca na URL —, comentários), Configurações (status de push + logout com confirmação). Navegação por abas (Projetos/Configurações) com stack aninhado dentro da aba Projetos pro drill-down ganhar botão "voltar" nativo.
5. **Acessibilidade**: pass básico nos componentes mais reutilizados (`Button`/`Card`) — `accessibilityRole`, `accessibilityLabel`, `accessibilityState`; ícones puramente decorativos (chevron) marcados como escondidos do leitor de tela. Não tem o rigor de teste automatizado que a Fase 6.5 tem no web.

### Backend — Push

1. **Migration `add_expo_push_token`**: `User.expoPushToken String?`. Gerada com `prisma migrate dev --create-only` (não aplica), diff mostrado ao Rafael, e só aplicada (banco de dev E de teste) depois de confirmação explícita — exatamente como pedido no prompt.
2. **`POST /api/notifications/register-push`**: recurso `notification` enxuto — sem `model`/DTO dedicado (não existe entidade nova sendo serializada, só um campo em `User`), `service`/`controller`/`factory`/`routes` normais. Valida formato do token (`Expo(nent)?PushToken[...]`) antes de gravar.
3. **`utils/push.util.ts`**: `sendPushToUsers(recipients, title, body, data?)` com `expo-server-sdk` — desvio do prompt (que descrevia `sendPushToUsers(userIds, ...)`): `recipients` é `{userId, expoPushToken}[]` já resolvido, porque um `util` (mesma família de `cvss.util`/`jwt.util`) não pode tocar banco (CLAUDE.md P1 — só `repositories/` importa Prisma). Quem resolve é `VulnerabilityService`, que já tem `UserRepository` injetado (`findClientsWithPushToken`, novo). Best-effort por design: nunca lança, token inválido vira `skipped`, falha de envio vira `failures[]`.
4. **Hook em `VulnerabilityService.create`**: severidade final CRITICAL dispara push pros CLIENT da company com token registrado, sempre dentro de `try/catch` isolado — falha de push (rede, token morto, Expo fora do ar) fica só num `console.error`, nunca desfaz a criação do finding já concluída e auditada.
5. **Achado de infra corrigido**: `expo-server-sdk` publica só build ESM (`import ... from "node:assert"` sem transpilar) — o Jest (CommonJS) quebrava com "Cannot use import statement outside a module" em QUALQUER teste que subisse o Express, porque a cadeia `app.ts → routes.ts → vulnerability.routes.ts → vulnerability.service.ts → push.util.ts` chega lá. Resolvido com mock manual global (`jest.config.ts` → `moduleNameMapper` mapeando `expo-server-sdk` pra `tests/mocks/expo-server-sdk.ts`) — uma correção só pra toda a suíte, que de quebra já cumpre o "mock do envio, não bater na API da Expo" pedido no PUSH-02.

### Testes

13 novos: `notification.test.ts` (4 — PUSH-01: token salvo, formato inválido 400, sem auth 401, token sobrescrito num 2º registro), `vulnerability-push.test.ts` (3 — PUSH-02: CRITICAL dispara o envio de verdade pro CLIENT com token via spy em `Expo.prototype.sendPushNotificationsAsync`, não-CRITICAL não dispara nada, CLIENT sem token registrado não gera destinatário nem quebra a criação), `push.util.test.ts` (5 unitários isolados — token válido enviado, formato inválido pulado sem chamar o SDK, ticket de erro do Expo vira `failures` sem lançar, exceção do SDK idem, lista vazia não chama o SDK). Total **259/259**. Cobertura: `notification.service.ts` 100%, `push.util.ts` 100% statements/lines (66% branch — só os `??` de fallback de um `recipient` desalinhado, que não acontece na prática dado o cursor sempre sincronizado).

### Smoke (sem Chrome — não se aplica a app nativo; sem device físico — fora do alcance do agente)

Três camadas de validação headless: (1) `tsc --noEmit` + eslint limpos; (2) `expo-doctor` (achou e corrigiu os 3 problemas reais listados acima); (3) `npx expo export --platform android` compilou os 1441 módulos do bundle completo sem erro — prova que toda a árvore de rotas do `expo-router` e os componentes resolvem de verdade, não só que o TypeScript tipa certo. Ambiente deixado pronto pro Rafael terminar a validação com o corpo real: API e web rodando localmente (não os containers Docker, que estavam com build de dois dias atrás sem o endpoint de push — trocado pro modo "Desenvolvimento" do ADR-022, `db`/`mailhog` no Docker + `npm run dev` local), `npx expo start` ativo esperando conexão, `.env` do mobile já apontando pro IP da rede Wi-Fi da máquina (`10.87.169.58:3001/api` — `localhost` não funciona no celular físico, só no emulador com endereço especial).

### Limitações conhecidas / decisões autônomas

- ⚠️ **Smoke manual no Expo Go não foi feito** — abrir o app num celular físico, logar, navegar até um finding e ver o push de um CRITICAL criado pelo web chegando no aparelho exige hardware real. Fica pendente pro Rafael, com o ambiente todo já de pé.
- Sem motion/`prefers-reduced-motion` nem fontes customizadas (Archivo/JetBrains Mono) — `docs/DESIGN_SYSTEM.md` §8 recomendava portar os dois; decisão consciente de não fazer isso, dentro do "escopo deliberadamente enxuto" do prompt da fase.
- RN24 do vault (push filtrável por categoria, com preferências por usuário) não foi implementada — o checkpoint da fase só pediu "logout e status de notificações" na tela de Configurações, sem toggle por categoria. Mesma lógica de simplificação já usada em fases anteriores quando o vault descreve um modelo mais completo do que o prompt da fase pede.
- Duplicação de `react` entre workspaces (`react@18.3.1` no web, `react@19.2.3` no mobile) — `expo-doctor` aponta como aviso, mas é inevitável: os dois apps têm requisitos de versão genuinamente diferentes, e é assim que `npm workspaces` resolve isso corretamente (nested `node_modules` em vez de hoist quebrado). Sem efeito prático em Expo Go/managed workflow.

### Pendente

- PR `feat/fase-7-mobile` → `develop` — Rafael abre manualmente.
- Smoke manual no Expo Go (celular físico) — ver acima.

## 2026-08-07 (sessão 25 — Endurecimento da Fase 5)

### Objetivo

Endurecer a Fase 5 (Vulnerability + Evidence), **sem features novas**. Critério: o que uma banca de TCC em segurança da informação atacaria neste código, e o que quebraria numa demo ao vivo. Branch `fix/fase-5-hardening`.

**Testes 107 → 225**, todos verdes. Cobertura dos services da Fase 5 toda ≥90%.

### CVSS — o parser estava correto; o que faltava era prova

Nenhum erro de cálculo encontrado. O que foi feito:

1. **13 vetores oficiais** do FIRST/NVD viraram teste, **5 deles com Scope Changed** (Log4Shell 10.0, Zerologon 10.0, CVE-2012-1516 9.1 com PR:H, CVE-2013-0375 6.4 com PR:L, CVE-2013-1937 6.1 com UI:R). 13/13 conferem. Duas divergências na primeira rodada eram erro do **vetor de teste** (escrevi `S:C` onde o NVD publica `S:U`), não do código — o parser deu o valor matematicamente correto do vetor que recebeu, o que é validação mais forte ainda.
2. **Varredura exaustiva dos 2592 vetores base possíveis**: nenhum produz NaN/Infinity nem sai de [0,10].
3. **Arredondamento**: o código **já usava** a aritmética inteira do Apêndice A do 3.1, não o `Math.ceil(x*10)/10` do 3.0. Achado que virou evidência: nos 2592 vetores base os dois algoritmos **coincidem** — a diferença só aparece em valores intermediários (como os que métricas temporais/ambientais produzem). Provado com o exemplo canônico do Apêndice A: `0.1+0.2 = 0.30000000000000004` → o correto devolve **0.3**, o ingênuo devolveria **0.4**. `roundUp` passou a ser exportada para permitir esse teste direto.
4. **Versão**: `CVSS:3.0/` já era rejeitado, mas **por acidente** (o segmento não batia com nenhuma métrica) — sem teste, e quebraria se alguém mexesse no parser. Agora há `assertSupportedVersion()` explícita. Métricas temporais/ambientais (`E:`, `RL:`, `CR:`…) idem: rejeitadas, nunca ignoradas em silêncio.
5. **Paridade front/back**: teste novo importa `app/web/src/lib/cvss.ts` na suíte da API e roda os mesmos 2592 vetores nos dois — **0 divergências**; ambos recusam as mesmas entradas malformadas.
6. **Corrigido**: a detecção de métrica duplicada usava `if (parsed[key])`, falsy para string vazia — `C:/C:H` passava batido. Trocado por `key in parsed` (espelhado no front).

### Upload e download — superfície de ataque (27 testes, SEC-EV-01..07)

**Corrigido — validação de texto aceitava binário (severidade média).** O fallback `text/plain` aprovava qualquer buffer cujos bytes fossem code points UTF-8 válidos, e bytes de controle **são** UTF-8 válido: `Buffer.from([0x00,0x01,0x02])` passava como texto e era gravado como `.txt`. Substituído por `isPlainText()`, que rejeita controles fora de TAB/LF/CR.

**Corrigido — dois 500 por estouro de `VARCHAR(191)`.** `Evidence.originalName` e `Vulnerability.title` eram gravados crus; valores longos estouravam a coluna e o erro do Prisma vazava como `500 INTERNAL_ERROR`. Agora `sanitizeOriginalName()` e `FIELD_LIMITS` devolvem 400.

**Corrigido — multipart sem limite de partes.** Adicionados `files: 1`, `fields: 5`, `parts: 10`.

**Confirmado sem furo** (virou teste, que é o valor): o caminho do download já derivava 100% do registro no banco — nenhum componente vem da URL, só o `evidenceId` como chave de busca. A autorização já acontecia **antes** de tocar o disco (provado com teste que apaga o arquivo e ainda recebe 403, não 500). O `content-disposition` do Express já fazia basename e escapava CRLF. A extensão em disco já vinha do tipo **detectado**, não do nome enviado. O limite de 10MB já era aplicado pelo multer **no stream** (provado medindo `heapUsed` num POST de 25MB).

**Defesa em profundidade adicionada**: `resolveDentroDeUploads()` valida contenção sob `UPLOADS_ROOT` na leitura e na escrita; `X-Content-Type-Options: nosniff` no download.

**Polyglot documentado como limitação aceita** (L-02 em `docs/BACKLOG.md`), com as quatro mitigações verificadas por teste.

### Isolamento multi-tenant — TEN-07 a TEN-13

Existia só o TEN-06, que cobria **leitura** de Vulnerability. Adicionados canários para Evidence (list/download/upload), Comment (list/create/delete) e escrita de Vulnerability (update/transition/override/delete), nos dois vetores: **CLIENT cross-tenant** (RN16) e **PENTESTER sem ProjectMember** (RN17). **Nenhum furo encontrado** — o valor é a prova, que não existia.

Três decisões de escrita: cada bloco tem **controle positivo** (o membro legítimo faz a mesma operação com sucesso — senão o canário passaria com a rota quebrada devolvendo 403 pra todos); cada bloco **verifica efeito colateral no banco** depois do 403; e o **TEN-13** prova que `companyId`/`projectId`/`severityFinal`/`cvssScore` forjados no corpo são integralmente ignorados (mass assignment).

Status mantido em **403**, não 404, conforme `CLAUDE.md` §9 e o padrão das Fases 3/4 — registrado como limitação consciente L-04.

### Auditoria — buraco na trilha, corrigido

O `PUT` com vetor novo descartava o override manual (decisão correta da Fase 5, ver sessão 23) mas registrava só um `SEVERITY_CHANGE` genérico. Na trilha impressa no PDF Técnico, um `SEVERITY_OVERRIDE` **sumia sem explicação** — quem auditasse não conseguia reconstruir a história do finding.

Novo evento **`SEVERITY_OVERRIDE_RESET`** com `reason: "CVSS_VECTOR_CHANGED"`, severidade descartada, **a justificativa que deixou de valer** e a severidade recalculada. Só dispara quando havia override ativo. O `SEVERITY_CHANGE` passou a registrar também vetor e score de origem/destino.

### Alinhamento com a Fase 6

Novo `app/web/src/lib/font-safety.ts`: detecta caracteres fora do WinAnsi/cp1252 iterando por *code point*. O `FindingEditorPage` mostra aviso **não-bloqueante** listando exatamente quais virarão `?` no PDF. Não-bloqueante de propósito — o dado no banco é UTF-8 e está correto; impedir o registro de um finding legítimo por causa de um emoji seria pior. O `sanitizeForFont()` da Fase 6 continua sendo a rede de segurança; isto é a prevenção na origem.

Limites de tamanho (`FIELD_LIMITS`) em título/descrição/impacto/recomendação/comentário e **teto de 1000 na justificativa de override** (novo `JUSTIFICATION_TOO_LONG`) — sem teto, texto de 50 mil caracteres ia inteiro pro `diffJson` do AuditLog e pro PDF.

### Máquina de estados — [[ADR-021 - Maquina de Vulnerability com 4 estados]]

A divergência vault (6 estados) × código (4) nunca tinha virado ADR, e quem lia o vault concluía que faltou implementar. Argumento central encontrado na investigação: **os dois estados faltantes dependem de regras que também não existem no código** — `REVALIDATION` precisa do fluxo de remediation service (RN13/RN14), `RISK_ACCEPTED` precisa de uma alçada formal de aceite de risco que a [[Matriz de Permissoes]] não define. Implementá-los sem as regras que os governam produziria transições sem semântica.

[[Maquina - Vulnerability]] reestruturada em "Implementado no MVP" × "Modelo conceitual completo"; RN12 com callout apontando qual máquina vale; RN13 e RN14 marcadas como não implementadas (estavam `status: ativo` sem nada no código).

### Validação em navegador real

A extensão do Chrome **conectou** (não conectara na sessão 24), fechando as duas pendências herdadas da Fase 6:

- ✅ **Embed de evidência no PDF Técnico CONFIRMADO** — PNG 480×240 subido pela UI, PDF gerado e aberto no Chrome: imagem embutida e renderizada (`/Subtype /Image`, `/Width 480 /Height 240`). **O fallback não foi acionado**: `axios` com `responseType: "blob"` produz Blob real no adapter XHR, exatamente como suspeitado na sessão 24.
- ✅ PDFs Executivo e Técnico e os 3 dashboards conferidos visualmente. Zero erros de console.
- ✅ Upload no navegador real: PNG aceito, executável MZ/PE renomeado para `.png` (com `Content-Type: image/png` enviado pelo browser) **bloqueado**.
- ✅ CLIENT read-only provado via `fetch` no console, não só pela UI: PUT/transition/override/DELETE/upload **403**; GET 200; comentar 201.
- ✅ Path traversal ao vivo (`../`, `%2e%2e%2f`, `....//`, caminho absoluto): todos 404.

O mesmo PDF **provou o problema que o aviso novo previne**: a seta `→` saiu como `?` e o emoji `⚠️` como `??`.

### Ambiente e ferramentas

O `npm run check` **não rodava num clone limpo**: `.env`/`.env.test` não existem (estão no `.gitignore`) e o `jest.config.ts` em TypeScript exige `ts-node`, ausente das devDependencies — **adicionado ao `package.json`**.

Banner do dotenv 17.x silenciado **no código versionado** (`quiet: true` em `tests/setup.ts` e `EnvVar.ts`), não numa variável de ambiente: `.env*` está no `.gitignore`, então quem clonasse veria o banner de volta na saída dos testes (que vira screenshot de evidência do TCC).

### Pendências registradas

- **Limitações conhecidas L-01..L-08** em `docs/BACKLOG.md` — cada uma com o motivo de não ter sido corrigida. Base pronta para a task 8.7 (README/DEMO).
- **Bug da Fase 6 (não corrigido, §0.2 S6):** no PDF Executivo, "Top 5 riscos", título longo sobrepõe o texto `CVSS x.x · Axx · Categoria` (`lib/pdf/executive.ts`). Task 8.11.
- **Tasks descobertas:** 8.9 (rota DELETE de Evidence, que não existe), 8.10 (rate limiting).
- **`CLAUDE.md` §2 corrigido para plural** — exigia singular, contra o [[ADR-009 - Pastas no plural e cadeia de camadas]], o [[Contexto Mestre v4]] e o código real. Rafael confirmou nesta sessão (R4 exige confirmação humana antes de editar regra eterna).
- **Colisão de ADR:** o `docker-compose.yml` referenciava um "ADR-021 - Stack completa no Docker Compose" nunca escrito (commit `c131aef`). ADR-021 foi usado para a máquina de estados; o compose agora registra que o ADR do Docker deve ser **ADR-022**.

---

## 2026-08-07 (sessão 24 — Fase 6 implementada: Relatórios + Dashboards)

### Objetivo

Executar a Fase 6 completa (`docs/ROADMAP_PROMPTS.md`) — `report-data` consolidado, PDFs Executivo e Técnico 100% client-side com `pdf-lib` (decisão revertida de `@react-pdf/renderer`), e os 3 dashboards por role. Branch `feat/fase-6-relatorios`.

### Backend

1. **`GET /projects/:id/report-data`** — projeção agregada computada em `report.service.ts` a partir de Project/Application/Company/Vulnerability/Evidence/VulnerabilityComment (nenhuma tabela nova). Resolve nomes de autor/responsável/comentaristas em UMA query batch (`UserRepository.findByIds`, novo) em vez de N+1. **RN18 aplicada** ("Relatórios exigem Project em IN_REVIEW ou superior") — `assertProjectReady()` bloqueia com `422 PROJECT_NOT_READY_FOR_REPORT` se o Project ainda não chegou em IN_REVIEW/COMPLETED; validado nos dois pontos do fluxo (`report-data` e `generate()`), já que `report-data` é o primeiro passo do próprio fluxo de geração e hoje não tem outro consumidor.
2. **`POST/GET /reports`** — metadado de geração (`title`, `type`, `generatedBy`, `createdAt`). Toda geração grava `AuditLog` `REPORT_GENERATED`. Quem pode gerar: ADMIN, PENTESTER-membro **ou CLIENT da company** — diferente da escrita de Vulnerability (lá CLIENT é sempre read-only); aqui o PDF é montado no browser do próprio usuário, então "gerar" e "baixar" são o mesmo clique, e a Matriz de Permissões já lista "baixar relatório" como ação do Client Owner/Member.
3. **Rota `GET /:id/report-data` montada em `project.routes.ts`**, não em `report.routes.ts` — a URL exigida pelo enunciado é aninhada em `/projects/:id`, mas a lógica inteira mora em `ReportService`/`ReportController` (reaproveitados via `report.factory.ts`). Documentado em comentário no código pra não confundir sessões futuras.
4. **`GET /subscriptions/active`** (novo, admin-only, mesmo padrão de `/pending`) — `Company` não tem campo `isActive` no schema; "empresas ativas" só existe via `Subscription.status === ACTIVE`. Usado só pelo dashboard admin.
5. **Nenhum outro endpoint novo pros dashboards** — `GET /vulnerabilities` e `GET /projects` sem filtro já vêm escopados por role desde a Fase 4/5 (ADMIN=tudo, CLIENT=própria company via RN16, PENTESTER=projetos onde é membro via RN17); os 3 dashboards só compõem esses dados no frontend.

### Testes

10 novos: `report.test.ts` (9 — stats/byOwasp/topRisks batendo com o banco, RN18 com 422, isolamento cross-company 403, PENTESTER não-membro 403, PENTESTER-membro 200, POST/GET reports + AuditLog) e 1 em `subscription.test.ts` (`GET /subscriptions/active` admin-only, só ACTIVE). Total **107/107**. Cobertura de `report.service.ts`: 89.4% statements / 97.4% lines.

### Frontend

`lib/pdf/base.ts` — helpers pdf-lib imperativos: página A4, cabeçalho/rodapé paginado, capa em tema escuro (replica a UI), `drawText`/`wrapText` com quebra automática e pulo de página sozinho, `drawBarChart` (retângulos proporcionais desenhados à mão), `drawChip`, paleta idêntica ao `tailwind.config.ts` do app/web (verde `#10b981` + paleta de severidade — mesma fonte usada em `lib/severity-colors.ts` pro Recharts). **`sanitizeForFont()`** — achado durante o smoke, não estava no prompt: `StandardFonts.Helvetica` só codifica WinAnsi/cp1252, não cobre emoji nem setas unicode; sem sanitizar, um finding com esses caracteres no título/comentário derrubava a geração do PDF inteiro. `lib/pdf/executive.ts` (capa + sumário + KPIs + gráfico de severidade + top 5 riscos + maturidade placeholder condicional + conclusão — 3 páginas no smoke com 3 findings) e `lib/pdf/technical.ts` (capa + sumário + 1 seção por finding com evidências PNG/JPEG embutidas via `embedPng`/`embedJpg` — PDF/TXT viram referência em texto, não dá pra virar pixel — + comentários + apêndice glossário). Aba Relatórios no `ProjectDetailPage`: gate visual quando o Project não está pronto (RN18), botões "Gerar PDF Executivo"/"Gerar PDF Técnico" (busca `report-data` → gera o PDF no browser → download via Blob → registra `POST /reports`) e histórico de gerações. `Dashboard.tsx` roteando por role: `ClientDashboard` (KPIs + `SeverityDonut` via Recharts + 5 recentes), `PentesterDashboard` (projetos atribuídos + findings da semana) e `AdminDashboard` (empresas ativas + pendentes com link pra tela da Fase 3 + críticos globais + top companies por volume).

### Smoke (duas camadas — extensão do Chrome não conectou nesta sessão)

1. **Headless com dados sintéticos** via `vite.ssrLoadModule` (roda `lib/pdf/*` fora do browser, mas dentro do pipeline do Vite pra `import.meta.env` existir) — pegou e corrigiu o bug do WinAnsi (`sanitizeForFont`) antes de qualquer usuário real ver.
2. **Headless com dados REAIS do banco de dev** — login programático como ADMIN, `report-data` de verdade do finding da TechNova (Fase 5), PDFs gerados e inspecionados visualmente (via ferramenta que renderiza PDF): cover, KPIs, gráfico, seção do finding com CVSS/OWASP/descrição/impacto/recomendação/justificativa de override/comentário real do Bruno Pentester, tudo correto. Embed da evidência PNG caiu no fallback gracioso (ver limitação abaixo — artefato do ambiente headless, não bug de produto).
3. **Dashboards validados via API direta** (não via UI) nos 3 perfis contra o banco de dev real: ADMIN vê 1 company ativa / 0 pendente / 1 finding global; CLIENT vê o mesmo 1 finding escopado pra própria company; PENTESTER vê 1 projeto atribuído + 1 finding via membership.

### Limitações conhecidas / decisões autônomas

- ⚠️ **Inspeção visual no navegador real não foi feita nesta sessão** — a extensão do Chrome (`claude-in-chrome`) não conectou. Todo o smoke acima foi feito por API direta + PDFs gerados fora do browser. A arquitetura e os dados foram validados de ponta a ponta; falta só o "olho humano" vendo renderizado no app rodando. Servidores de dev (API `:3001`, Web `:3000`, Prisma Studio `:5555`) foram deixados rodando pro Rafael conferir.
- ⚠️ **Embed de evidência (`embedPng`) não verificado no navegador de verdade** — `axios` com `responseType: "blob"` só produz um `Blob` real no adapter XHR do browser; em Node (ambiente do smoke headless) cai no fallback já previsto no código, sem derrubar o PDF. É o mesmo padrão de download já usado (e correto) desde a Fase 5; mesmo assim, vale um clique de confirmação do Rafael.
- Projeto de demo da TechNova foi transicionado de `IN_PROGRESS` pra `IN_REVIEW` via API (ADMIN, RN15) durante o smoke, de propósito — assim o Rafael já consegue clicar em "Gerar PDF" na demo sem precisar mexer no status primeiro.
- Nenhum endpoint de agregação novo pros dashboards (decisão de simplicidade) — só `GET /subscriptions/active`, porque não tinha outro jeito de saber "empresas ativas" sem tabela/campo específico.

### Pendente

- PR `feat/fase-6-relatorios` → `develop` — Rafael abre manualmente.
- Conferência visual no navegador real (extensão do Chrome) — dashboards nos 3 perfis + os dois PDFs abertos de verdade.

## 2026-08-05 (sessão 23 — Fase 5 implementada: Vulnerability + Evidence, núcleo do produto)

### Objetivo

Executar a Fase 5 completa (`docs/ROADMAP_PROMPTS.md`) — a fase mais pesada, com pedido explícito de "esforço adicional" e validação real a cada checkpoint. `utils/cvss.util.ts` (parser manual CVSS 3.1), CRUD de Vulnerability com transição/override (RN09..RN11, RN20/RN21), upload de Evidence validado por magic number, VulnerabilityComment paginado, telas web correspondentes e smoke E2E completo com arquivos binários reais. Branch `feat/fase-5-findings`.

### Backend

1. **`utils/cvss.util.ts`** — parser manual do vetor CVSS 3.1 (AV/AC/PR/UI/S/C/I/A), fórmulas oficiais do FIRST (Impact/Exploitability/roundup do Apêndice A), comentadas em PT-BR. `INVALID_CVSS_VECTOR` em vetor malformado, duplicado ou com métrica desconhecida. Validado à mão contra 5 vetores: canônico (9.8 CRITICAL), Log4Shell CVE-2021-44228 com Scope Changed (10.0 CRITICAL), Heartbleed CVE-2014-0160 (7.5 HIGH), e dois vetores calculados manualmente pra cobrir MEDIUM (5.1) e LOW (1.8).
2. **Vulnerability** — `models/repositories/services/controllers/factories/routes` completos.
   - `create()`: `applicationId`/`companyId` sempre herdados do `Project` via `projectId` (RN09) — nunca aceitos do DTO. Score/severidade sempre recalculados a partir do `cvssVector` (nunca aceitos prontos). `owaspCategory` obrigatória, validada contra o enum A01..A10 no controller (RN11). Gera `AuditLog` `CREATE` (RN20).
   - `update()`: se o `cvssVector` mudar, recalcula e **reseta qualquer override anterior** (`severityFinal` volta a acompanhar `severityCalculated`, `severityOverrideReason` limpo) — decisão não especificada no prompt: a justificativa de um override foi escrita pro score antigo, não faz sentido continuar valendo pro novo. Gera `AuditLog` `SEVERITY_CHANGE` com `{from, to}` (RN21).
   - Máquina de estados mínima de 4 estados (`OPEN → IN_PROGRESS → FIXED → CLOSED`) — mesma simplificação já aplicada em Project na Fase 4; a máquina de 6 estados do vault (REVALIDATION/RISK_ACCEPTED, dependente de `hasRemediation` — RN13/RN14) fica pra sprint futura. Toda transição grava `AuditLog` `STATUS_CHANGE`.
   - `overrideSeverity()`: exige justificativa ≥20 caracteres (`MISSING_JUSTIFICATION`), grava `AuditLog` `SEVERITY_OVERRIDE` com `{from, to, reason}`.
   - `delete()`: restrito a ADMIN (não PENTESTER), hard delete (sem `isActive` no schema pra Vulnerability), gera `AuditLog` `DELETE`.
   - Quem escreve (create/update/transition/override): ADMIN ou PENTESTER membro do Project — CLIENT é sempre `FORBIDDEN`. Visibilidade (list/getById): RN16 (CLIENT só a própria company) + RN17 (PENTESTER só projetos onde é membro), mesma lógica do `ProjectService`.
3. **Evidence** — `multer` (`memoryStorage`) + validação manual + gravação manual, exatamente como pedido.
   - Detecção de tipo real por **magic number** nos primeiros bytes (PNG `89 50 4E 47`, JPEG `FF D8 FF`, PDF `25 50 44 46`, texto validado por decodificação UTF-8 estrita) — o `Content-Type` que o cliente declara **nunca é usado pra decidir aceitar/rejeitar**, só a assinatura real dos bytes. Testado explicitamente: um `.exe` com `Content-Type: image/png` forjado ainda é rejeitado.
   - Limite de 10MB — barrado em duas camadas: `multer.limits.fileSize` (corta cedo, sem gastar memória) e uma checagem redundante no service (defesa em profundidade / correção do service isolado de testes).
   - Arquivo aprovado é regravado com nome UUID + extensão (nunca o nome original) em `uploads/{companyId}/{vulnId}/`.
   - `UPLOADS_DIR` nova env var (`EnvKeys`/`EnvVar`, como o CLAUDE.md §6 exige) — `.env.test` aponta pra `uploads-test/`, nunca polui o volume real de dev com arquivo de teste.
   - GET de download é autenticado e resolve o caminho absoluto só depois de checar acesso à company (mesma regra de visibilidade do Vulnerability) — nunca expõe `filePath` bruto na resposta JSON.
4. **VulnerabilityComment** — `GET`/`POST` paginados (`page`/`pageSize`, default 20/máx 100, ordem cronológica). Diferente da escrita do Vulnerability em si: **qualquer ator com acesso de leitura ao finding pode comentar** (é canal de comunicação, não edição do finding) — CLIENT comenta normalmente. `DELETE` restrito ao autor ou a um ADMIN.
5. **Bug pré-existente corrigido (bloqueava upload de verdade no Checkpoint 6):** `.gitignore` da raiz apontava pra `apps/api/uploads/*` (plural — resquício de estrutura antiga que nunca existiu neste repo). Corrigido nos dois `.gitignore` (raiz e `app/api/`) pra apontar pro caminho real `app/api/uploads/`, senão evidências de verdade seriam commitadas por engano.

### Testes

24 novos: `tests/unit/cvss.util.test.ts` (13 — os 5 vetores conhecidos + 7 casos de vetor inválido), `vulnerability.test.ts` (17 — BIZ-03..08 + TEN-06 + cobertura extra de list/getById/PUT sem mudar vetor/listByProject), `evidence.test.ts` (7 — BIZ-09 completo: .exe bloqueado, Content-Type forjado, .txt UTF-8 válido vs binário disfarçado, arquivo >10MB, roles), `vulnerability-comment.test.ts` (6 — paginação, CLIENT comentando, DELETE autor/admin/terceiro-bloqueado). Total **97/97**. Cobertura de linha: `vulnerability.service.ts` 97.6% (statements 84.9%), `evidence.service.ts` 95% (statements 85.1%), `vulnerability-comment.service.ts` 96.4% (statements 88.9%) — todos ≥80% também em statements. `cleanDatabase()` já estava na ordem certa (`evidence → vulnerabilityComment → vulnerability` antes de `projectMember`), herdada da Fase 4, não precisou de ajuste.

### Frontend

`lib/cvss.ts` — espelho em TypeScript do `cvss.util.ts` do backend, usado pro cálculo em tempo real sem round-trip ao servidor. Aba Findings no `ProjectDetailPage` (filtros de severidade/status/OWASP, paginação client-side, contador "X críticos abertos" no header). `FindingEditorPage` (create + edit numa página só: título, select OWASP, vetor CVSS com preview ao vivo, descrição/impacto/recomendação, upload drag-drop multi-arquivo com preview local e barra de progresso via `onUploadProgress`, timeline de comentários paginada, botões de transição e override — modal com contador de caracteres, desabilitado abaixo de 20). `FindingDetailPage` — versão read-only (usada pelo CLIENT e como "visualização" antes de editar pra ADMIN/PENTESTER, que veem um botão "Editar").

### Smoke E2E (navegador real, backend+frontend rodando, arquivos binários de verdade)

Login CLIENT (TechNova) → criar aplicação + projeto DAST via wizard. Login ADMIN → transicionar projeto pra "Em andamento" → atribuir pentester (criado direto no banco, sem tela de gestão de usuário ainda). Login PENTESTER → aba Findings → criar finding com o vetor canônico → **score calculado em tempo real no cliente = 9.8 CRITICAL**, idêntico ao backend → salvar → editar → upload de um PNG com assinatura de bytes válida (aceito, gravado em `uploads/{companyId}/{vulnId}/{uuid}.png`) e de um "executável" com cabeçalho MZ (`400 INVALID_FILE_TYPE`, inclusive disfarçado com `Content-Type: image/png` forjado) → comentar → override pra MEDIUM com justificativa (contador de caracteres testado: botão fica desabilitado com 11/20, habilita com a justificativa completa) → header passa a mostrar "Média" + "(calculada: CRITICAL)". Login CLIENT de novo → abre a mesma URL do finding → visão 100% read-only (sem botão Editar, sem zona de upload, evidência listada com download funcionando, comentário do pentester visível, card de "Justificativa do override" visível). AuditLog conferido no Prisma Studio: 3 registros exatos (`Project STATUS_CHANGE`, `Vulnerability CREATE`, `Vulnerability SEVERITY_OVERRIDE`), todos com `actorId` e `diffJson` corretos. Console do navegador sem erros em nenhum passo.

### Limitações conhecidas / decisões autônomas

- ⚠️ **Sem varredura antivírus/malware no upload** — validação é de tipo (magic number) e tamanho, não de conteúdo malicioso embutido num arquivo do tipo aceito (ex: polyglot files, exploit em parser de imagem). Fora do escopo do MVP por decisão explícita do prompt da fase.
- Máquina de estados de Vulnerability simplificada (4 estados) — REVALIDATION/RISK_ACCEPTED e a bifurcação por `hasRemediation` (RN13/RN14) ficam como trabalho futuro, mesma decisão já tomada pro Project na Fase 4.
- DELETE de Vulnerability é ADMIN-only — não pedido explicitamente, decisão por analogia com a sensibilidade de apagar evidência de auditoria de segurança.
- `npm audit` no backend aponta 4 vulnerabilidades pré-existentes (2 baixas, 2 altas) em dependências de ferramenta (`eslint`/`jest`/`esbuild` transitivos, mais `body-parser` do Express) — nenhuma nova por causa do `multer`, não corrigido nesta sessão (fora do escopo).
- Observação à parte (não é do código do projeto): o `dotenv` 17.x imprime uma linha de "tip" promocional no console a cada carregamento de `.env` (ex: `// tip: ⌘ secrets for agents [www.dotenvx.com]`), incluindo URLs de terceiros. Não afeta funcionalidade nem segurança dos dados do projeto, mas é ruído nos logs de teste — vale considerar `DOTENV_CONFIG_QUIET` ou pin de versão numa sessão de manutenção futura.

### Pendente

- PR `feat/fase-5-findings` → `develop` — Rafael abre manualmente.

## 2026-08-04 (sessão 22 — Fase 4 implementada: Application + Project + ProjectMember)

### Objetivo

Executar a Fase 4 completa (`docs/ROADMAP_PROMPTS.md`): CRUD de Application com gate de plano/assinatura (RN03/RN07), CRUD de Project com máquina de estados mínima e RN05/RN06, ProjectMember (RN08), telas web correspondentes e smoke E2E nos 3 roles. Branch `feat/fase-4-projetos`, seguindo direto da Fase 3 concluída na mesma data.

### Backend

1. **Application** — `models/repositories/services/controllers/factories/routes` completos.
   - `create()`: busca a Subscription ACTIVE da company (404 `USER_HAS_NO_COMPANY` se o actor não tem company; 422 `NO_ACTIVE_SUBSCRIPTION` se não há assinatura ativa); conta applications ativas e compara com `plan.maxApplications` da assinatura (422 `PLAN_LIMIT_REACHED`) — RN03 + RN07.
   - `companyId` nunca sai do DTO — sempre resolvido do `req.user`, mesmo que o body tente mandar um diferente (testado explicitamente).
   - `delete()` é soft delete (`isActive=false`), nunca `DELETE` físico — RN04. Contagem do limite do plano só considera `isActive=true`.
   - URL validada por regex no controller (`INVALID_URL`).
2. **Project** — máquina de estados mínima de 4 estados (`PENDING → IN_PROGRESS → IN_REVIEW → COMPLETED`, com retorno `IN_REVIEW → IN_PROGRESS`) — a mesma simplificação que o schema já documentava como decisão prévia, não a máquina de 7 estados do vault ([[Maquina - Project]], que continua como referência futura). Toda transição grava `AuditLog` `STATUS_CHANGE` com `diffJson` `{from, to}`.
   - RN05 (1-para-1 com Application) e RN06 (`companyId` sempre herdado da Application) — sem `@unique` no schema pra RN05, invariante garantida no service (`findByApplication` + 409 `APPLICATION_ALREADY_HAS_PROJECT`).
   - RN17: `list()`/`getById()`/`transition()` para PENTESTER checam `ProjectMemberRepository.findOne()` — só vê/transiciona projetos onde está atribuído.
   - CLIENT nunca transiciona status (só ADMIN e PENTESTER-membro).
3. **ProjectMember** — subrota `/projects/:projectId/members` (`mergeParams: true`).
   - **Ajuste feito a meio da implementação**: a primeira versão gateava `GET` também com `requireRole("ADMIN")`, seguindo ao pé da letra "só ADMIN gerencia" do prompt. Ao chegar no Checkpoint 5 (frontend), ficou claro que o requisito "Visão geral (metadados + membros, com gestão de membros se ADMIN)" implica que a **leitura** deveria ser visível a qualquer um que pode ver o próprio Project (CLIENT da company, PENTESTER membro, ADMIN) — só a **gestão** (POST/DELETE) é exclusiva de ADMIN. Corrigido: `ProjectMemberService.list()` passou a receber o actor e aplicar a mesma checagem de visibilidade do `ProjectService` (RN16/RN17); só `POST`/`DELETE` mantêm `requireRole("ADMIN")` na rota.
   - Alvo precisa ter `role=PENTESTER` (400 `USER_NOT_PENTESTER`); par único (409 `MEMBER_ALREADY_EXISTS`).

### Testes

20 novos: `application.test.ts` (6 — APP-01..04 + TEN-01/02 combinado + TEN-03), `project.test.ts` (11 — PROJ-01..09 + TEN-04/05, os PROJ-06..09 adicionados depois pra cobrir list/getById/update como CLIENT/ADMIN que a primeira rodada de cobertura não pegava), `project-member.test.ts` (3 — MEMBER-01..03). Total 51/51. Cobertura de linha: `application.service.ts` 85.4%, `project.service.ts` 100% (subiu de 66.6% depois de completar os casos de CLIENT/ADMIN em list/getById/update), `project-member.service.ts` 100%.

### Frontend

`ApplicationsPage` (tabela + filtro + modal "Nova aplicação" + soft-delete com confirmação + erro `PLAN_LIMIT_REACHED` customizado mostrando o número do limite e o nome do plano — não é só a mensagem genérica do `useApiError`), `NewAnalysisPage` (wizard 4 passos: aplicação → tipo → nível/escopo → remediação, pré-seleciona a aplicação via `?applicationId=`), `ProjectsPage` (lista, degrada graciosamente pra PENTESTER que não pode buscar nomes de Application), `ProjectDetailPage` (breadcrumb company→app→projeto, badge + botões de transição espelhando a máquina do backend, abas Visão geral/Findings/Relatórios com as duas últimas como placeholder, gestão de membros condicionada a `role === "ADMIN"`). Sidebar com "Aplicações" (ADMIN/CLIENT) e "Projetos" (todos).

Nota sobre o tipo de análise: o prompt do frontend dizia "tipo (PENTEST/DAST/SAST)", mas `analysisType` no schema é `SAST | DAST | MATURITY | COMBO` — sem "PENTEST". Seguido o schema (fonte de verdade), com os 4 valores reais no wizard.

### Smoke E2E (navegador real, backend+frontend rodando)

Login CLIENT (TechNova, seed) → Aplicações → criar aplicação → contador de limite do plano PRO correto → wizard Nova Análise completo (4 passos, aplicação pré-selecionada) → ProjectDetail com breadcrumb e metadados corretos, sem controles de transição/gestão de membros pro CLIENT. Login ADMIN → transição PENDING→IN_PROGRESS→IN_REVIEW pela UI (badge e botões corretos a cada passo) → atribuir pentester via select (usado `form_input` depois que o clique simulado em `<select>` nativo não registrou a opção). Login PENTESTER (criado direto no banco pra teste) → sidebar sem "Aplicações"/"Aprovações" → `/projects` mostra só o projeto atribuído (RN17 confirmada visualmente) → ProjectDetail com breadcrumb degradado ("Empresa" genérico, já que ele não pode resolver o nome real) → transição própria funciona. Empresa de teste extra no plano BASIC pra confirmar visualmente a mensagem "Limite de 2 aplicações do plano BASIC atingido...". Todos os dados de teste limpos do banco de dev ao final.

### Limitações conhecidas / decisões autônomas

- PENTESTER não gerencia (nem lista) Applications diretamente — decisão por analogia com RN17, não estava explícito no prompt pra esse recurso.
- Sem `DELETE` para Project — não pedido explicitamente, e não faz sentido de produto apagar um engagement em andamento.
- Durante os testes manuais, processos `vite`/`node` órfãos de sessões anteriores ficaram presos em portas (3000/3001), causando um `404` intermitente na API por colisão de porta — resolvido identificando via `netstat` e matando via `taskkill`. Não é bug de código, é higiene de ambiente local.

### Pendente

- PR `feat/fase-4-projetos` → `develop` — Rafael abre manualmente.

## 2026-08-04 (sessão 21 — Fase 3 implementada: Company + Plan + Subscription + bootstrap web)

### Objetivo

Executar a Fase 3 completa (`docs/ROADMAP_PROMPTS.md`) em modo solo-delegado (`CLAUDE.md` §0.2): refactor de pastas pro plural, backend de Company/Plan/Subscription, bootstrap do `app/web` do zero e as 3 telas da fase. Branch `feat/fase-3-empresas`.

### Achado que corrige o diagnóstico da sessão 20

A sessão 20 (mesmo repositório, 2026-07-26) tinha concluído que o projeto estava "na prática na Fase 0/1", com apenas 9 models no schema e arquivos de código vazios — e recomendou refazer tudo em Express do zero. **Isso não era mais verdade no momento desta sessão**: o `schema.prisma` já tinha os 19 models completos do domínio, `Company`/`Plan` já eram CRUDs reais e funcionais (só sem auth aplicada), e a estrutura de pastas já estava com bastante trabalho feito — só ainda no singular. O Checkpoint 0 desta sessão (auditoria antes de escrever qualquer código, conforme `CLAUDE.md` §0.2 S2) confirmou isso comparando com o código real, não com o vault. Registrando aqui pra não repetir o mesmo diagnóstico desatualizado numa sessão futura — **sempre confirme no código antes de confiar num changelog anterior.**

### Checkpoints executados

1. **Auditoria** — confirmou schema completo (19 models), Company/Plan como CRUDs reais (não stubs), ausência de `require-role`/`Subscription`/`AuditLog`. `npm run check` falhava só por Docker/MySQL não estarem no ar — não por código quebrado.
2. **Refactor pro plural** — `controller/model/repository/service/factory/middleware` → plural, via `git mv` (preserva histórico), imports corrigidos em 19+ arquivos, `docs/architecture.md` atualizado. `config/` e `database/` mantidos singular (ADR-009). Build e testes idênticos antes/depois.
3. ~~Schema completo~~ — pulado, schema já estava completo (ver "Achado" acima).
4. **Backend**:
   - `middlewares/require-role.middleware.ts` — `requireRole(...roles)`, 403 FORBIDDEN.
   - `repositories/audit-log.repository.ts` — append-only, `create()` conforme os campos reais do schema (`actorId`, `entityType`, `diffJson: String?`).
   - **Subscription** completa (model, repository, service, controller, factory, routes) — `request`/`listPending`/`getCurrent`/`approve`/`reject`. Regra de ouro (1 ACTIVE por company) validada no `request` **e de novo no `approve`**, porque o estado pode mudar entre os dois.
   - **Plan** — unicidade de nome (`PLAN_ALREADY_EXISTS`), rotas com GET público e POST/PUT/DELETE `authMiddleware + requireRole("ADMIN")`.
   - **Company** — criador vira dono (`User.companyId` + `companyRole="OWNER"` setados na criação), CNPJ único com regex de formato (14 dígitos ou máscara, sem dígito verificador), `GET /companies/me`, escopo CLIENT (só a própria) / ADMIN (todas) resolvido no service.
   - `prisma/seed.ts` corrigido: plano `PRO_PLUS` → `Enterprise`.
   - **CORS habilitado na API** (não estava no prompt original — bug bloqueante descoberto ao montar o cliente Axios do frontend; ver [[ADR-020 - Stack final do frontend web e CORS]]).
5. **Testes** — 18 testes novos (`plan.test.ts`, `company.test.ts`, `subscription.test.ts`, prefixos PLAN/COMP/SUB + canários TEN-01/TEN-02 de tenancy), 3 fixtures novas. Total 31/31 passando. Cobertura de linha nos 3 services novos: 100% (plan), 100% (subscription), 94.7% (company).
6. **Bootstrap do `app/web`** — do zero: Vite + React 18 + TS + Tailwind + Radix + TanStack Query + Zustand + Axios. Cliente Axios com interceptor de refresh + fila de requests concorrentes. Zustand auth store com `persist`. `useApiError` mapeando os códigos SCREAMING_SNAKE do backend (que usa `{code}` em alguns controllers e `{error}` em outros — o hook lê os dois) pra PT-BR. Componentes base (Button/Input/Label/Card/Alert/Dialog).
7. **Telas da Fase 3** — `PlansPage` pública (3 cards, plano com `price=0` mostra "Sob consulta"), `OnboardingPage` (wizard 3 passos só com `useState`, cria Company + Subscription em sequência), `PendingSubscriptionsPage` (admin-only, TanStack Query, aprovar/rejeitar com modal Radix Dialog e invalidação automática da lista). Sidebar com item "Aprovações" visível só pra ADMIN.
8. **Smoke E2E real** — feito com navegador de verdade (Chrome via extensão), não só roteiro em texto: `/plans` deslogado → registro → onboarding cria Company+Subscription → dashboard sem "Aprovações" pro CLIENT → login admin → "Aprovações" aparece → aprovar via modal → lista atualiza sozinha → CLIENT tentando `/admin/subscriptions` direto por URL é redirecionado → console sem erros.

### Decisões registradas

- [[ADR-020 - Stack final do frontend web e CORS]] — SPA Vite (não Next.js App Router), Radix direto (não shadcn CLI), TanStack Query + Zustand juntos, CORS habilitado.

### Correção de documentação

- [[Front-end Web React]] e [[Estrutura - Web React]] — corrigidas: ainda descreviam Next.js App Router, `shadcn/ui` CLI e Socket.IO/Recharts como se fossem a stack real; adicionado callout apontando a estrutura de fato implementada.

### Limitações conhecidas / decisões autônomas (S3 — não-irreversíveis, decididas e documentadas)

- `PendingSubscriptionsPage` resolve nome de empresa/plano com duas chamadas extras (`GET /companies`, `GET /plans`) em vez de um endpoint que já devolva os nomes — aceitável no volume da Fase 3.
- Onboarding não valida formato de CNPJ no client, só no submit (resposta da API) — simplicidade proposital.
- `GET /companies` e `GET /companies/:id` ficaram admin-only; CLIENT usa só `/me`. Não há endpoint de listagem para CLIENT (não haveria uso: isolamento multi-tenant).

### Pendente

- PR `feat/fase-3-empresas` → `develop` — o Rafael abre manualmente (mensagem de PR sugerida no relatório de encerramento da sessão).
- Branch `feat/sprint-2-auth-user` (Auth+User backend) continua sem merge — bloqueio pré-existente, não criado nesta sessão.

## 2026-07-26 (sessão 20 — auditoria de código real vs vault)

### Objetivo

Comparar o que o vault afirmava sobre o estado do projeto (3 de 9 fases concluídas, Auth+User pronto, schema com 19 models) com o código real em `Vulnera-TCC/`, a pedido do Rafael, antes de iniciar qualquer implementação nova.

### Achado principal

A sessão 19 (mesma data) reescreveu o vault para declarar a stack Express/MySQL e marcar as Fases 0–2 como concluídas, mas **não verificou o código real**. No mesmo dia, o commit `654fd80 refactoring` **apagou** a implementação NestJS funcional que existia em `Vulnera/apps/api/` — a mesma descrita nas sessões 16, 17 e 18 deste changelog (Auth com JWT+bcrypt, Users, Companies, Plans, Subscriptions, Applications, Projects, guards, middlewares) — e a substituiu pelo esqueleto `Vulnera-TCC/app/api/`, que ficou incompleto.

### Estado real encontrado em `Vulnera-TCC/`

- `app/api/prisma/schema.prisma` — real, **9 models** (User, Company, Plan, Subscription, RefreshToken, PasswordResetToken, Application, Project, ProjectMember). Faltam os outros 10 do modelo-alvo do vault (Vulnerability, Evidence, VulnerabilityComment, AuditLog, Notification, Report, MaturityDomain, MaturityControl, MaturityAssessment, MaturityScore) — o próprio schema documenta isso como "Onda 5+".
- `app/api/src/config/` — real (`EnvVar.ts`, `EnvKeys.ts`).
- `app/api/src/{controller,model,repository,routes,service}/user.*` — **todos com 0 bytes** (arquivos criados, nunca escritos).
- `app/api/src/server.ts` — **0 bytes**. A API não sobe.
- Sem `middlewares/`, `utils/`, `database/` — não existe auth, JWT, bcrypt, hash de senha, require-role em lugar nenhum do código.
- Sem nenhum arquivo de teste (`*.test.ts`/`*.spec.ts`).
- Sem `docker-compose` em qualquer lugar do repositório.
- Sem `prisma/migrations/` e sem `prisma/seed.ts`.
- `app/web/` e `app/mobile/` — cada um só tem um `package.json` mínimo, sem `src/` nem nenhuma dependência de React/Expo instalada.
- Convenção de pastas real é **singular** (`controller/`, `model/`, `repository/`, `service/`), divergindo do plural exigido por [[ADR-009 - Pastas no plural e cadeia de camadas]] — e também divergindo do `docs/architecture.md` do próprio repositório, que documenta uma terceira variante mista.

### Diagnóstico

O projeto está, na prática, na **Fase 0/1 (Fundação)**, não na Fase 3. A única fase com trabalho substancial já foi apagada pela migração de stack e precisa ser refeita em Express. `schema.prisma` é o único artefato realmente avançado.

### Correções aplicadas nesta sessão

- [[Contexto Mestre v4]] — tabela "Prazo e estado" corrigida (Progresso, Fase atual) + callout de divergência
- [[Roadmap Fases]] — Fases 1 e 2 alteradas de "✅ concluída" para "⚠️ retrabalho"; Fase 3 marcada como bloqueada; callout com o achado completo

### Pendente (não resolvido nesta sessão)

- Decidir se a implementação NestJS apagada em `654fd80` deve ser recuperada do histórico do git (`git show 654fd80^:Vulnera/apps/api/...`) como base para o retrabalho em Express, ou se o retrabalho parte do zero.
- F-01, F-02, F-03 continuam em aberto — não resolvidos aqui.
## 2026-07-26 (sessão 19 — refatoração do vault para a stack Express + prazo de 3 meses)

### Objetivo

Alinhar o vault inteiro às decisões vigentes registradas no `VULNERA_MASTER.md` do repositório, criando a nota [[Contexto Mestre v4]] como fonte de maior autoridade e corrigindo a stack documentada, que ainda descrevia o projeto original em NestJS.

### Stack — substituições aplicadas em todo o vault

| De | Para |
|---|---|
| NestJS | Express |
| PostgreSQL 16 | MySQL 8 |
| Next.js | React + Vite |
| `@react-pdf/renderer` | `pdf-lib` |
| `PRO_PLUS` | `Enterprise` |
| Turborepo | npm workspaces |
| Guards / `CanActivate` | middlewares + ownership no service |
| Exceptions do Nest | string-códigos SCREAMING_SNAKE |

### Notas renomeadas

- `Back-end NestJS` → [[Back-end Express]]
- `Banco de Dados PostgreSQL` → [[Banco de Dados MySQL]]
- `Front-end Web Nextjs` → [[Front-end Web React]]
- `Guards e Ownership` → [[Middlewares e Ownership]]
- `Estrutura - API NestJS` → [[Estrutura - API Express]]
- `Estrutura - Web Nextjs` → [[Estrutura - Web React]]

### Notas reescritas do zero

- [[Visao Geral]] — diagrama, fluxo de requisição e integrações
- [[Middlewares e Ownership]] — divisão entre verificação grossa (middleware) e fina (service)
- [[Back-end Express]] — estrutura de pastas no plural
- [[Roadmap Fases]] — recalculado para 13 semanas

### Escopo cortado

Marcadas com `status: fora-de-escopo`, preservadas como histórico: [[ChatMessage]], [[SupportTicket]], [[Maquina - SupportTicket]], [[Chat e Comentarios]], [[Tickets]], [[WebSocket e Tempo Real]], [[Email SMTP]], [[Prometheus]], [[Grafana]], [[Observabilidade]], [[Enum - TicketStatus]].

Os models `ChatMessage` e `SupportTicket` já não existiam no `schema.prisma` — o vault estava documentando entidades inexistentes.

### Decisões registradas

- [[ADR-009 - Pastas no plural e cadeia de camadas]] — inverte a convenção de singular
- [[ADR-010 - Factory Method pendente de confirmacao]] 🚩 — pendência de maior impacto
- [[ADR-011 - Provedor de IA em revisao]] 🚩
- [[ADR-012 - SonarQube como pipeline separado]] — sai do Docker Compose
- [[ADR-013 - Dominios de maturidade em aberto]] 🚩
- [[ADR-014 - Escopo reduzido para prazo de 3 meses]]
- [[ADR-015 - MySQL definitivo]] — substitui o ADR-008

### Colisão de roadmap resolvida

O vault tinha um cronograma de **28 semanas com 9 fases** cuja numeração conflitava com a do repositório: a "Fase 3" do vault era Comunicação (chat, tickets, e-mail) enquanto a do repositório é Plan + Company + Subscription; a "Fase 7" do vault era Observabilidade, no repositório é Mobile + IA.

Numeração unificada pela do repositório. O cronograma de 28 semanas foi substituído por um de 13 semanas.

### Hierarquia documental revisada

`[[vulnera]]` e `[[Fonte Original - MVP Vulnera]]` deixam de ser referência de implementação e passam a ser **material histórico** para a monografia. A autoridade é [[Contexto Mestre v4]].

---

## 2026-05-18 (sessão 18 — Onda 4 arquitetada: Applications + Projects + ProjectMember)

### Objetivo

Escrever — **sem executar nenhum comando** — o código da Onda 4: Applications e Projects (com membros), aplicando o `ActiveSubscriptionGuard` da Onda 3 e materializando as regras de negócio RN03 (limite por plano), RN05 (1:1 Project-Application), RN06 (Project herda Company), RN07 (assinatura ativa), RN08 (N pentesters por Project), RN16 (escopo CLIENT), RN17 (escopo PENTESTER).

### Schema (`apps/api/prisma/schema.prisma`)

Três novos models adicionados ao final do arquivo, com back-relations no `User` e `Company`:

- **Application** — `id (cuid)`, `name`, `description?`, `companyId`, timestamps. Back-relation `Company.applications`. Relação 1-para-1 com `Project` (back-relation `project Project?`). Índice `[companyId]`.
- **Project** — `id (cuid)`, `name`, `applicationId @unique` (RN05), `companyId` (denormalizado conforme RN06), `status String @default("PENDING")`, `remediationService Boolean @default(false)`, timestamps. Relações com `Application`, `Company`, `ProjectMember[]`. Índices `[companyId]` e `[status]`.
- **ProjectMember** — `id (cuid)`, `projectId`, `userId`, `createdAt`. `@@unique([projectId, userId])` + índices nos dois campos. `onDelete: Cascade` no `projectId` (remoção do Project zera vínculos). Back-relation `User.projectMembers`.

### Módulo `applications/`

- `applications.module.ts` — importa `SubscriptionsModule`; registra `ActiveSubscriptionGuard` como provider local (precisa de `Reflector` + `SubscriptionsService` via DI).
- `applications.repository.ts` — `findAll`, `findById` (com `include project`), `findByCompany`, `countByCompany` (usado por RN03), `create`, `update`, `delete`.
- `applications.service.ts`:
  - `findAccessible(user)`: ADMIN vê todas, CLIENT vê da sua company, PENTESTER recebe `throw new Error("FORBIDDEN")`.
  - `findById` valida ownership via `assertCanAccessApplication` (RN16).
  - `create`:
    - CLIENT só cria na própria company; ADMIN pode em qualquer empresa.
    - busca a Subscription ACTIVE da company (defesa em profundidade — o middlewares já bloqueou se inativa).
    - busca o `Plan` da Subscription e compara `countByCompany` com `plan.maxApplications` — **RN03** (lança `throw new Error("<ENTITY>_LIMIT_REACHED")` com mensagem citando o plano e o limite).
  - `delete` lança `throw new Error("<ENTITY>_ALREADY_EXISTS")` se houver `Project` vinculado (preserva integridade do RN05 sem cascade).
- `applications.controller.ts`:
  - `RolesGuard` + `ActiveSubscriptionGuard` no controller; rota a rota controla via `@Roles` e `@RequiresActiveSubscription`.
  - `GET /applications` e `GET /:id` — `@Roles(Role.ADMIN, Role.CLIENT)`.
  - `POST /applications` — `@Roles(Role.ADMIN, Role.CLIENT) + @RequiresActiveSubscription()`.
  - `PATCH /:id` e `DELETE /:id` — `@Roles(Role.ADMIN)`.
- DTOs: `create-application.dto.ts` (name, description?, companyId), `update-application.dto.ts`.

### Módulo `projects/`

- `projects.module.ts` — análogo ao Applications: importa `SubscriptionsModule` e provê `ActiveSubscriptionGuard`.
- `projects.repository.ts`:
  - `findAll`, `findById` (com `application + members`), `findByCompany`, `findByMember(userId)` (RN17), `findByApplication`, `create`, `update`, `updateStatus`.
  - Membros: `findMembers` (inclui User), `findMember`, `addMember`, `removeMember`, `isMember`.
- `projects.service.ts`:
  - `findAccessible(user)` separa por role: ADMIN → todos, CLIENT → company, PENTESTER → `findByMember(sub)`.
  - `findById` aplica `assertCanAccessProject` (RN16 para CLIENT, RN17 para PENTESTER).
  - `create`:
    - busca `Application` por id; falha 422 se não existir.
    - **RN05** — bloqueia com `throw new Error("<ENTITY>_ALREADY_EXISTS")` se já existir Project para essa Application (`findByApplication`).
    - **RN07** — `subscriptionsService.isActive(application.companyId)` (defesa em profundidade).
    - **RN06** — `companyId` é forçado para `application.companyId`; nunca aceito do payload.
    - status inicial: `"PENDING"`. Pentesters NÃO são adicionados aqui (entram via `POST /:id/members`) — **RN08**.
  - `update` bloqueia PENTESTER em metadados (ele só pode mover status).
  - `updateStatus` — máquina mínima da Onda 4:
    - tabela `ALLOWED_TRANSITIONS`: `PENDING → IN_PROGRESS`, `IN_PROGRESS → IN_REVIEW`, `IN_REVIEW → {COMPLETED, IN_PROGRESS}`, `COMPLETED → ∅`.
    - ADMIN pode forçar qualquer transição (RN15).
    - PENTESTER só pode `PENDING→IN_PROGRESS` e `IN_PROGRESS→IN_REVIEW`.
    - CLIENT recebe `throw new Error("FORBIDDEN")`.
  - `addMember`:
    - `target.role` deve ser `PENTESTER` (**RN08**).
    - duplicação bloqueada (constraint UNIQUE no schema + check no service).
- `projects.controller.ts`:
  - `RolesGuard` + `ActiveSubscriptionGuard` no controller.
  - `GET /projects` e `GET /:id` aceitam as três roles; filtragem feita no service.
  - `POST /projects` — `@Roles(Role.ADMIN) + @RequiresActiveSubscription()`.
  - `PATCH /:id` e `PATCH /:id/status` — `@Roles(Role.ADMIN, Role.PENTESTER)`.
  - `GET /:id/members` — todas as roles autorizadas via service.
  - `POST /:id/members` e `DELETE /:id/members/:userId` — `@Roles(Role.ADMIN)`.
- DTOs: `create-project.dto.ts` (name, applicationId, remediationService?), `update-project.dto.ts`, `update-project-status.dto.ts` (com `ProjectStatus` exportado), `add-project-member.dto.ts`.

### Outros arquivos

- `src/app.module.ts` — `ApplicationsModule` e `ProjectsModule` importados.
- `SubscriptionsModule` já exportava `SubscriptionsService` desde a Onda 3 — nenhuma mudança necessária.

### Divergências do vault (registrar e revisar antes da Onda 5+)

1. **Máquina de estados mínima do Project** — o vault [[Maquina - Project]] define 7 estados (`REQUESTED → TRIAGE → PLANNED → IN_PROGRESS → IN_REVIEW → DELIVERED → CLOSED`), e o [[Fluxo - Abertura de Projeto]] usa TRIAGE e PLANNED. Esta Onda 4 implementou uma máquina mínima de 4 estados (`PENDING → IN_PROGRESS → IN_REVIEW → COMPLETED`) por instrução explícita da sessão. Marcação `PENDING` no schema é equivalente operacional ao `REQUESTED` do vault. A máquina formal será expandida na Onda 5+ junto com o fluxo completo de triagem e atribuição.
2. **`Application.applicationId @unique` no Project** — implementa a regra estrita 1:1 do RN05 e do ADR-002. Isso impede o "reuso" da Application em vários Projects ao longo do tempo mencionado em [[RN04 - Application pertence a uma unica Company]]. Decisão: priorizar a leitura estrita do RN05/ADR-002 — uma Application = um Project. Se o time decidir permitir reuso após `CLOSED`, basta remover `@unique` e adicionar regra "no máximo 1 Project ativo por Application" na camada de serviço.
3. **Campos do vault não modelados nesta onda** — `Application.url`, `environment`, `tech_stack`, `is_active`, `Project.analysis_type`, `analysis_level`, `scope_in`, `scope_out`, `notes`, `requested_at`, `started_at`, `closed_at` ficaram fora. Razão: o pedido da sessão definiu apenas `name`/`description` e `name`/`applicationId`/`remediationService`. Campos adicionais entram na Onda 5+ junto com o fluxo completo. Documentação canônica permanece a fonte de verdade.

### Limitações conhecidas (aguardando ambiente)

- nada executado: nenhum `npm install`, `prisma generate`, `prisma migrate`, ou teste
- `Prisma.ProjectCreateInput`, `Prisma.ApplicationCreateInput` e `Prisma.ProjectMember*` só existem após `prisma generate` — erros de TypeScript reais só aparecem nesse ponto

### Próximos passos

1. Onda 5 — Vulnerabilities + Evidence + VulnerabilityComment (core de findings)
2. Expandir máquina de estados do Project para os 7 estados do vault
3. Onda 6+ — Maturidade, Relatórios, Notifications/SMTP (resolve RN22 como envio real)

## 2026-05-18 (sessão 17 — Onda 3 arquitetada: Plans + Companies expandido + Subscriptions)

### Objetivo

Escrever — **sem executar nenhum comando** — o código da Onda 3 (camada comercial). Plans com CRUD básico, Companies com gestão de membros e ownership, Subscriptions com criação/aprovação e o middlewares que materializa a [[RN07 - Projeto exige assinatura ativa]] para uso pelas Ondas 4+.

### Arquivos criados em `apps/api/src/modules/plans/`

- `plans.module.ts`
- `plans.repository.ts` — `findAll` (ordenado por preço asc), `findById`, `create`
- `plans.service.ts` — wrapper com `throw new Error("<ENTITY>_NOT_FOUND")` no `findById`
- `plans.controller.ts` — `GET /plans` e `GET /plans/:id` com `@Public()` (página de pricing); `POST /plans` com `@Roles(Role.ADMIN)` e `RolesGuard` local
- `dto/create-plan.dto.ts` — `name` (min 2 / max 60), `maxApplications` (Int ≥ 1), `price` (Number ≥ 0, 2 casas decimais)

### Arquivos expandidos em `apps/api/src/modules/companies/`

- `companies.repository.ts` — adicionados `findAll`, `update`, `findMembers`, `addMember(companyId, userId, companyRole)` (força `role = CLIENT`), `removeMember(userId)` (limpa companyId + companyRole)
- `companies.service.ts` — reescrito:
  - injeta `PrismaService` para transações
  - `findAll` ADMIN-only (proteção no controller)
  - `findById` valida ownership: ADMIN passa; CLIENT/PENTESTER só passa se `user.companyId === company.id` — [[RN16 - Cliente so ve dados da propria Company]]
  - `create` em `$transaction`: cria Company **e** Subscription ACTIVE com o `planId` informado
  - `update` valida planId quando alterado
  - `addMember` checa que o `target.companyId` não está preenchido em outra empresa — [[RN02 - Usuario pertence a no maximo uma Company]]
  - `removeMember` zera companyId e companyRole
- `companies.controller.ts` — novo: `GET /companies`, `GET /companies/:id`, `POST /companies`, `PATCH /companies/:id`, `GET /companies/:id/members`, `POST /companies/:id/members`, `DELETE /companies/:id/members/:userId`; `RolesGuard` aplicado ao controller; rotas de leitura para CLIENT delegam ownership ao service
- `companies.module.ts` — controller registrado
- `dto/create-company.dto.ts`, `dto/update-company.dto.ts`, `dto/add-member.dto.ts`

### Arquivos criados em `apps/api/src/modules/subscriptions/`

- `subscriptions.module.ts`
- `subscriptions.repository.ts` — `findByCompany`, `findActiveByCompany` (`status = ACTIVE`, mais recente), `findById`, `create`, `updateStatus`
- `subscriptions.service.ts`:
  - `isActive(companyId)` — usado pelo `ActiveSubscriptionGuard`
  - `create` valida existência de Company e Plan; ao criar com `PENDING_APPROVAL`, **loga** intenção de notificar Admin (ponto de extensão para [[RN22 - Nova assinatura notifica Admin]] quando NotificationsModule e SMTP entrarem na Onda 5+)
  - `updateStatus` lança `throw new Error("<ENTITY>_NOT_FOUND")` se a Subscription não existir; máquina de estados fica para a Onda 5+ (não implementada agora)
- `subscriptions.controller.ts` — `@Roles(Role.ADMIN)` no nível do controller; rotas: `GET /subscriptions/company/:companyId`, `GET /subscriptions/company/:companyId/active`, `POST /subscriptions`, `PATCH /subscriptions/:id/status`
- `dto/create-subscription.dto.ts` (com tipo `SubscriptionStatus` reusável), `dto/update-subscription-status.dto.ts`

### middlewares de RN07

- `src/common/decorators/requires-active-subscription.decorator.ts` — `@RequiresActiveSubscription()`
- `src/common/middlewares/active-subscription.middlewares.ts` — Reflector lê o flag; ADMIN passa sempre; demais roles passam apenas se `SubscriptionsService.isActive(user.companyId) === true`; senão `throw new Error("FORBIDDEN")` com mensagem citando RN07
- Será aplicado pontualmente em `ApplicationsController.create` e `ProjectsController.create` (Onda 4). NÃO foi registrado como `APP_GUARD` global — só rotas que mexem em recursos sujeitos à RN07 devem usá-lo.

### Outras mudanças

- `src/common/decorators/roles.decorator.ts` — adicionada constante `Role` (`{ ADMIN, PENTESTER, CLIENT }`) para suportar a sintaxe `@Roles(Role.ADMIN)` requisitada nesta sessão; o tipo `AppRole` continua sendo a fonte de verdade
- `src/app.module.ts` — `PlansModule` e `SubscriptionsModule` importados
- `prisma/schema.prisma` — sem mudanças nos models; adicionado `@@index([companyId, status])` em `Subscription` para otimizar `findActiveByCompany`. Relacionamentos User↔Company, Company↔Plan, Company↔Subscription, Plan↔Subscription já estavam completos desde a Onda 2.

### Divergências e pontos a observar

- **Nenhum endpoint público de “solicitar assinatura” foi criado nesta onda.** O documento [[Assinaturas]] descreve o fluxo "cliente solicita plano → admin aprova", mas como o módulo de fluxo inicial (onboarding com criação de Subscription `PENDING_APPROVAL` pelo próprio cliente) ainda não foi modelado em controllers para CLIENT, fica para a próxima onda. O `POST /subscriptions` atual é ADMIN-only e cobre criação manual + transição.
- **RN22 fica como log por enquanto** — o efeito real (e-mail + Notification in-app) depende da Onda 5+. O ponto de extensão está marcado no service.
- **Máquina de estados de Subscription não está implementada** — `PATCH /subscriptions/:id/status` aceita qualquer transição válida do enum hoje. Quando a máquina formal de estados de [[Maquina - Subscription]] for implementada, este controller será o ponto de entrada.

### Limitações conhecidas (aguardando ambiente)

- nada executado: nenhum `npm install`, `prisma generate`, `prisma migrate`, ou teste
- toda a validação de tipos depende de `prisma generate` para a sintaxe `Prisma.UserCreateInput`, etc.; portanto erros de TypeScript só aparecem após o `npm install + db:generate`

### Próximos passos

1. Onda 4 — Applications + Projects (consumindo `ActiveSubscriptionGuard` e RN03)
2. Onda 5+ — Notifications/SMTP + máquina formal de Subscription

## 2026-05-18 (sessão 16 — Onda 2 arquitetada: Auth + Users + Companies)

### Objetivo

Escrever — **sem executar nenhum comando** — todos os arquivos de código da Onda 2 (autenticação, usuários, empresas, planos e assinaturas no nível de schema). O ambiente local não tem Docker, MySQL nem MySQL; o código fica pronto para `npm install` + `prisma migrate dev` quando o ambiente estiver disponível.

### Decisão estrutural

`ADR-008 - MySQL temporário com migração planejada para MySQL` registrado. Resumo:
- `datasource db` em `schema.prisma` ficou com `provider = "mysql"` por limitação do ambiente
- não usamos features exclusivas do MySQL (sem `@db.Uuid`, sem enums nativos)
- "enums" do domínio (`Role`, `CompanyRole`, `SubscriptionStatus`) são `String` validados em camada TypeScript / class-validator
- migração futura para MySQL: trocar `provider` + `DATABASE_URL` + `prisma migrate dev` em ambiente limpo

### Arquivos criados/modificados em `apps/api/`

**prisma/**
- `schema.prisma` — datasource MySQL; models `User`, `Company`, `Plan`, `Subscription`, `RefreshToken`, `PasswordResetToken` com índices e cascade nos tokens
- `seed.ts` — 1 Plan Basic (maxApplications=3, price=0), 1 Demo Company, 1 Subscription ACTIVE, 3 Users (`admin@`, `pentester@`, `client@vulnera.local`); senha de todos `Vulnera@2025` via hash bcrypt **placeholder** (substituir antes de rodar)

**configuração**
- `.env.example` — `DATABASE_URL` MySQL; comentário com receita de migração para MySQL
- `package.json` — adicionado `cookie-parser`, `@types/cookie-parser`, `@types/express`

**src/main.ts**
- `cookieParser()` registrado (refresh token via cookie HttpOnly)
- `HttpExceptionFilter` global

**src/app.module.ts**
- `AuthModule`, `UsersModule`, `CompaniesModule` importados
- `JwtAuthGuard` registrado como `APP_GUARD` global — todas as rotas exigem auth por padrão; rotas anotadas com `@Public()` ficam abertas

**src/common/**
- `decorators/public.decorator.ts`, `roles.decorator.ts`, `current-user.decorator.ts`
- `middlewares/jwt-auth.middlewares.ts` — respeita `@Public()`
- `middlewares/roles.middlewares.ts` — via `Reflector`
- `filters/http-exception.filter.ts` — `{ statusCode, message, timestamp, path }`; sem stack trace; loga 5xx via `Logger`

**src/modules/auth/**
- `auth.module.ts` — `JwtModule.registerAsync` com `JWT_SECRET` via `ConfigService`, `expiresIn` `JWT_EXPIRES_IN` (default 15m); `PassportModule`
- `auth.controller.ts` — `POST /auth/login` (rate 5/min), `/refresh`, `/logout`, `/forgot-password` (rate 3/min), `/reset-password`; refresh token via cookie `httpOnly + secure(prod) + sameSite=strict`
- `auth.service.ts` — bcrypt cost 12; access JWT 15m; refresh 64 bytes aleatórios armazenado como SHA-256, TTL 7d, **rotação obrigatória** no `/refresh`; forgot/reset com hash SHA-256 e TTL 30min; reset revoga todas as sessões ativas do usuário
- `strategies/jwt.strategy.ts` — Bearer no header; payload `{ sub, email, role, companyId }`
- `dto/` — `LoginDto`, `RegisterDto`, `RefreshTokenDto`, `ForgotPasswordDto`, `ResetPasswordDto`

**src/modules/users/**
- `users.module.ts`, `users.service.ts`, `users.repository.ts` — `findById`, `findByEmail`, `existsByEmail`, `create`, `updatePassword`. Sem controller no MVP.

**src/modules/companies/**
- `companies.module.ts`, `companies.service.ts`, `companies.repository.ts` — `findById`, `create`, `findByPlan`. Sem controller no MVP.

### Divergências do vault (registrar e justificar)

- `User.password` (vault canônico usa `passwordHash`) — mantido como `password` por solicitação explícita da sessão; o conteúdo é o hash bcrypt. Sem impacto de segurança.
- `Company.planId` direto na tabela `Company` (vault liga Plan a Company **apenas via Subscription**) — mantido por solicitação explícita; representa o "plano atual" denormalizado. Subscription continua sendo a fonte de verdade do ciclo comercial.
- Esses dois pontos não introduzem regra de negócio nova — são apenas opções de modelagem que podem ser revisadas antes da migração para MySQL.

### Limitações conhecidas (aguardando ambiente)

- nada foi executado: nem `npm install`, nem `prisma generate`, nem `prisma migrate dev`, nem testes
- hash bcrypt do seed é **placeholder** — substituir antes do primeiro seed
- `bcrypt` (módulo nativo) requer toolchain de build no Windows — `bcryptjs` é alternativa puramente JS se houver problema na instalação
- SMTP não configurado — `forgot-password` apenas loga o link de reset; aceito por enquanto

### Próximos passos (quando o ambiente estiver pronto)

1. `npm install` na raiz e em `apps/api/`
2. `docker compose -f infra/docker-compose.yml up -d` (ou MySQL/MariaDB local)
3. atualizar `DATABASE_URL` em `apps/api/.env`
4. gerar hash bcrypt real e substituir o placeholder em `prisma/seed.ts`
5. `npx prisma migrate dev --name init-auth`
6. `npx prisma db seed`
7. testar `POST /api/auth/login` com `admin@vulnera.local` / `Vulnera@2025`

## 2026-04-27 (sessão 13 — estrutura do projeto de código)

### Área preenchida: 04-Arquitetura/Estrutura do projeto

Confirmado preenchimento e corrigido problema na pasta `04-Arquitetura/Estrutura do projeto/` (10 arquivos):

- `Estrutura Geral do Monorepo.md` — visão macro do repositório; papel de `.github/`, `apps/`, `packages/`, `infra/`, `docs/`; regras de uso pelo Claude
- `Estrutura - API Express.md` — módulos por domínio (14 módulos); padrão por módulo (module, controller, service, dto, spec); `common/` (middlewares, decorators, filters, interceptors); `config/`, `database/`, `prisma/`, `uploads/`; regras críticas e segurança obrigatória
- `Estrutura - Web React.md` — grupos de rota App Router por perfil ((public), (admin), (pentester), (client)); `components/` por domínio; `lib/api`, `lib/hooks`, `lib/store`; considerações de segurança no front-end
- `Estrutura - Mobile Expo.md` — escopo read-mostly para CLIENT; Expo Router com (auth) e (app); `services/`, `store/`, `hooks/`; o que o mobile não deve ter no MVP
- `Estrutura - Packages Compartilhados.md` — `packages/types`, `packages/validators`, `packages/utils`; critério do que vai para packages vs o que fica no app
- `Estrutura - Infraestrutura.md` — `infra/docker-compose.yml`, `prometheus/`, `grafana/`, `nginx/`; distinção entre obrigatório e referência futura
- `Estrutura - Docs do Projeto.md` — diferença entre `docs/` do repositório e `Vault_TCC`; estrutura com openapi, architecture, decisions
- `Legenda de Arquivos.md` — tabela de nomenclatura por framework (Express, React + Vite, Expo Router, configuração)
- `Regras para o Claude ao Gerar Codigo.md` — o que consultar antes de gerar código; 15 ondas de implementação; regras de escopo, simplicidade, segurança, documentação e consistência
- `Escopo Realista para o TCC.md` — **corrigido** (estava com conteúdo duplicado de Regras); reescrito com: o que é obrigatório para a banca, o que é desejável, o que é referência futura, critérios de corte, 5 ondas de implementação, o que pode ser mockado na demo

### Arquivos operacionais atualizados

- `Status de Preenchimento do Vault.md` — adicionada seção `04-Arquitetura/Estrutura do projeto` (10 itens)
- `Changelog do Projeto.md` — registrada sessão 13

- total de arquivos nesta sessão: 10 estruturais revisados + 1 corrigido + 2 operacionais = 13

## 2026-04-24 (sessão 12 — consolidação final do vault)

### MOCs e navegabilidade
- `MOC - Vulnera.md`: adicionadas 11 entidades faltantes do Núcleo do domínio (ProjectMember, VulnerabilityComment, ChatMessage, SupportTicket, MaturityDomain, MaturityControl, MaturityScore, PasswordResetToken, RefreshToken); adicionadas 5 notas de arquitetura (Visao Geral, Email SMTP, Expo Push, Repositorios, Logs Estruturados); adicionados Prometheus e Grafana ao DevSecOps; criadas novas seções: Desenvolvimento Seguro, Dados e modelagem, TCC
- `MOC - Dominio.md`: adicionada seção "Modelagem de dados" com todos os 11 links de 06-Dados
- `MOC - Operacao.md`: adicionada seção "TCC" com links para 09-TCC

### Correção de duplicação
- `05-Infra-DevSecOps/Politica de Desenvolvimento Seguro.md` (raiz): convertido em nota redirect para a versão canônica em `Desenvolvimento Seguro/` (que tem 155 linhas vs 77 da versão rasa)

### Conceitos de domínio
- preenchidos 8 arquivos de `02-Dominio/Conceitos` (todos estavam vazios):
  - `CVSS.md` — definição, vetor v3.1, tabela de métricas, mapeamento de score para severidade, uso no Vulnera
  - `OWASP Top 10.md` — edição 2021, 10 categorias A01-A10, uso como campo obrigatório no finding, relação com CVSS
  - `Maturidade.md` — estrutura hierárquica, escala 1-5, mapeamento para nível BASIC/INTERMEDIATE/ADVANCED, domínios do MVP
  - `Remediation Service.md` — flag do projeto, impacto no fluxo com/sem remediação, onde é configurado
  - `Multi-tenancy por escopo.md` — como o isolamento funciona em 3 camadas (middlewares, service, repository), risco principal, testes canário
  - `Ownership.md` — hierarquia de ownership, regras CLIENT/PENTESTER/ADMIN, 404 vs 403
  - `Auditoria.md` — estrutura do AuditLog, eventos auditados, visibilidade
  - `Client-side PDF.md` — tecnologia (pdf-lib), justificativa, trade-offs, tipos de relatório

### Status file
- adicionada seção `02-Dominio/Conceitos` ao Status de Preenchimento
- removida seção "Preencher:" obsoleta (substituída por nota de consolidação)

- total de arquivos alterados nesta sessão: 3 MOCs + 1 redirect + 8 conceitos + 2 operação = 14

## 2026-04-24 (sessão 11 — preenchimento 09-TCC)
- preenchidos 7 arquivos de `09-TCC` (todos estavam vazios):
  - `Estrutura da Monografia.md` — 8 capítulos com seções detalhadas, pontos-chave por capítulo, distribuição de escrita por integrante, checklist de redação
  - `Metodologia.md` — natureza do trabalho (pesquisa aplicada + produto funcional), Scrum adaptado, fluxo de desenvolvimento, metodologia de pesquisa (ADRs), testes (filosofia pragmática), segurança (DevSecOps integrado), documentação (vault), critérios de avaliação interna
  - `Distribuicao da Equipe.md` — matriz de responsabilidade completa (🔴🟡🟢 por área), pontos de concentração e mitigação, responsabilidade por capítulo, acordo de trabalho
  - `Testes.md` — filosofia, 3 tipos (canários, integração, unitários), tabelas de testes canário (auth, multi-tenant, regras de negócio), fluxos de integração, estrutura de arquivos, ferramentas, o que não testar, valor para a banca
  - `Evidencias para Banca.md` — 7 categorias (produto funcional, testes, arquitetura, DevSecOps, segurança, processo, plano B), checklist de ambiente 24h antes, checklist final pré-banca
  - `Casos Didaticos.md` — 4 casos (aplicação de colegas, Vulnera analisando a si mesmo, seed didático para demo, comparativo de maturidade), estrutura de documentação por caso, uso na monografia, considerações éticas
  - `Referencias e Bases Teoricas.md` — 9 bases temáticas (segurança, CVSS, OWASP, arquitetura, DevSecOps, SaaS, IA, web moderno, testes), materiais oficiais por tema, checklist de fundamentação
- `09-TCC` agora está 100% preenchido (7/7 arquivos)
- **Vault do Vulnera completamente preenchido** — todas as áreas concluídas em 11 sessões
- total de arquivos preenchidos nesta sessão: 7

## 2026-04-24 (sessão 10 — preenchimento 08-Operacao)
- preenchidos 7 arquivos de `08-Operacao` (6 estavam vazios, 1 desatualizado):
  - `Tarefas Abertas.md` — atualizado para refletir estado atual (vault concluído; próxima frente é código); backlog por fase com responsáveis
  - `Roadmap MVP.md` — fases 0–2 com entregas detalhadas, responsáveis e critérios de done; regras do MVP
  - `Roadmap Fases.md` — visão completa das 9 fases com datas estimadas, entregas, marcos e responsáveis; estimativa de posição atual (semana 16 / Fase 5)
  - `Riscos.md` — 10 riscos do projeto com probabilidade, impacto, status, detalhamento e mitigações; seção de riscos materializados
  - `Historico de Ideias.md` — ideias incorporadas (serviço de remediação, maturidade 1-5, PDF client-side, testes canário), descartadas (WhatsApp, PDF server-side, upload S3) e adiadas (scanner externo, comparativo de maturidade)
  - `Hipoteses em Validacao.md` — 5 hipóteses técnicas (PDF 20+ págs, Socket.IO + Expo, CVSS, rate Gemini, Prisma migrate) + 3 de produto + 2 de DevSecOps, todas com como validar e fallback
  - `Decisoes Recentes.md` — registro cronológico, sumário dos 7 ADRs e template para novas decisões
- `08-Operacao` agora está com todas as notas operacionais preenchidas
- total de arquivos preenchidos ou enriquecidos nesta sessão: 7

## 2026-04-24 (sessão 9 — preenchimento 07-Decisoes restante)
- preenchidos 3 ADRs de `07-Decisoes` (todos estavam vazios):
  - `ADR-002 - Project 1 para 1 com Application.md` — contexto da decisão (N projetos vs 1-para-1), alternativas A/B/C, consequências positivas (ownership direto, middlewares simples, dashboard claro), trade-offs (sem paralelo de análises), impacto no schema (FK unique), quando revisar
  - `ADR-005 - Desenvolvimento local com Docker minimo.md` — contexto (velocidade de dev vs paridade de ambiente), alternativas (tudo no Docker / banco local / adotada), consequências (onboarding rápido, hot reload, Expo sem problema), impacto por área, comandos do fluxo de trabalho
  - `ADR-007 - Sonar informativo e ZAP manual.md` — contexto (rigor vs viabilidade acadêmica), alternativas (Quality Gate bloqueante / ZAP no CI / adotada), consequências por ferramenta, mitigação dos trade-offs, frequência planejada do ZAP (3 execuções), impacto no pipeline e branch protection
- `07-Decisoes` agora está 100% preenchido (7/7 ADRs)
- total de arquivos preenchidos nesta sessão: 3

## 2026-04-24 (sessão 8 — preenchimento 05-Infra-DevSecOps restante)
- preenchidos 6 arquivos de `05-Infra-DevSecOps` (todos estavam vazios):
  - `Dockerfiles.md` — propósito (validação de build no CI, não dev), dois Dockerfiles completos (API e Web), boas práticas aplicadas (usuário não-root, npm ci, cache de layer, prisma generate)
  - `SonarQube.md` — configuração Docker, integração CI, metrics acompanhadas, TECH_STATUS.md automático, explicação de por que não bloqueia (ADR-007), valor para a banca
  - `OWASP ZAP.md` — posição manual (não no CI), comando de execução, tipos de scan (baseline/full/API), checks relevantes para o Vulnera, como documentar evidências para o TCC
  - `Observabilidade.md` — visão geral da camada (Fase 7), arquitetura Pino + Prometheus + Grafana, docker-compose.observability.yml separado, métricas técnicas e de negócio planejadas
  - `Prometheus.md` — configuração Docker, arquivo prometheus.yml, métricas coletadas com queries PromQL de exemplo, integração com prom-client no Express
  - `Grafana.md` — dashboards planejados (operacional + negócio), provisionamento via arquivos JSON, configuração de datasource, valor para a banca
- `05-Infra-DevSecOps` agora está 100% preenchido (9/9 arquivos + subpasta Desenvolvimento Seguro)
- total de arquivos preenchidos nesta sessão: 6

## 2026-04-24 (sessão 7 — preenchimento 06-Dados)
- preenchidos 11 arquivos de `06-Dados` (todos estavam vazios):
  - `MER Conceitual.md` — agrupamentos lógicos, diagrama conceitual, tabela de cardinalidades
  - `Entidades e Relacionamentos.md` — catálogo completo de todas as 21 entidades com campos, tipos e restrições
  - `Campos Criticos.md` — campos de segurança (nunca expor), campos derivados (nunca aceitar do cliente), campos de enum, campos com override, campos de timestamp, limites de texto livre, campos de arquivo
  - `Convenios de Nome.md` — convenções por camada (Prisma/MySQL/TypeScript/API/arquivos), tabela de nomes de tabelas, campos comuns, enums, rotas e migrations
  - `Enum - Roles.md` — ADMIN, PENTESTER, CLIENT com impacto funcional por role
  - `Enum - CompanyRole.md` — OWNER, MEMBER com tabela de capacidades e campo nullable
  - `Enum - ProjectStatus.md` — 7 estados com fluxo, quem pode transicionar e impacto funcional
  - `Enum - VulnerabilityStatus.md` — 6 estados com fluxo de remediação, tabela por contexto (com/sem remediation service)
  - `Enum - SubscriptionStatus.md` — 5 estados com fluxo, atores e impacto operacional
  - `Enum - TicketStatus.md` — 3 estados com fluxo, atores e comportamento de notificação
  - `Enum - AnalysisType e Level.md` — AnalysisType (SAST/DAST/MATURITY/COMBO) e AnalysisLevel (BASIC/INTERMEDIATE/ADVANCED) com impacto funcional
- `06-Dados` agora está 100% preenchido (11/11 arquivos)
- total de arquivos preenchidos nesta sessão: 11

## 2026-04-24 (sessão 6 — preenchimento 05-Infra-DevSecOps/Desenvolvimento Seguro)
- preenchida `Politica de Desenvolvimento Seguro.md` (estava vazia) — documento-mestre com princípios, controles obrigatórios por camada e referências da stack
- expandidos 9 padrões de segurança com implementação específica da stack Vulnera (Express, Prisma, React, Multer, Pino):
  - `Checklist de Seguranca por Feature.md` — expandido com itens detalhados e tabela de riscos por feature
  - `Padrao - Autenticacao e JWT.md` — adicionado: bcrypt cost 12, refresh token com hash+rotação, cookie HttpOnly, rate limiting no login, reset de senha
  - `Padrao - Validacao de Entradas.md` — adicionado: ValidationPipe global, decorators por tipo, campos bloqueados do body, validação de uploads, tabela de MaxLength
  - `Padrao - Prevencao de Injection.md` — adicionado: exemplos Prisma seguros vs inseguros, filtros dinâmicos, path traversal, template injection no Gemini, ownership como proteção
  - `Padrao - Prevencao de XSS.md` — adicionado: DOMPurify, react-markdown + rehype-sanitize, chat como texto puro, CSP via Helmet, erros de API
  - `Padrao - Segredos e Variaveis Sensiveis.md` — adicionado: .env.example completo, ConfigService com getOrThrow, GitHub Secrets, tabela de riscos por segredo, geração de secrets
  - `Padrao - Logs e Dados Sensiveis.md` — adicionado: redact config completo, tabela logar/não logar, separação log técnico vs AuditLog, exception filter seguro
  - `Padrao - Dependencias e Bibliotecas.md` — adicionado: tabela completa de bibliotecas aprovadas por camada, processo de adoção, red flags, dependências a evitar
  - `Padrao - Upload Seguro.md` — adicionado: config Multer completa, validação de magic number, servir arquivos com auth, tabela de tipos permitidos
- total de arquivos preenchidos ou expandidos nesta sessão: 10

## 2026-04-24 (sessão 5 — preenchimento 04-Arquitetura)
- preenchidos 9 arquivos de `04-Arquitetura`: Visao Geral, Banco de Dados MySQL, ORM Prisma, WebSocket e Tempo Real, Email SMTP, Expo Push, DTOs e Validacao, Repositorios, Logs Estruturados
- cada nota inclui: resumo, papel na arquitetura, tecnologias, configuração/uso, considerações de segurança, riscos e links relacionados
- `04-Arquitetura` agora está 100% preenchido (15/15 notas)
- Repositorios.md foi reescrito a partir do rascunho existente no arquivo
- total de arquivos preenchidos ou enriquecidos nesta sessão: 9

## 2026-04-24 (sessão 4 — preenchimento entidades restantes de 02-Dominio/Entidades)
- preenchidas 11 entidades: Plan, ProjectMember, VulnerabilityComment, ChatMessage, SupportTicket, MaturityDomain, MaturityControl, MaturityScore, Notification, PasswordResetToken, RefreshToken
- cada entidade inclui: definição, papel no sistema, campos principais, relacionamentos, regras associadas, estados/enums, permissões/visibilidade, riscos de inconsistência e links internos
- `02-Dominio/Entidades` agora está 100% preenchido (21/21 entidades)
- incluídas considerações de segurança em VulnerabilityComment, ChatMessage, PasswordResetToken e RefreshToken
- total de arquivos preenchidos nesta sessão: 11

## 2026-04-23 (sessão 3 — preenchimento Onda 2 · 03-Produto)
- preenchidos 8 arquivos de `03-Produto/Fluxos`: Onboarding, Contratacao, Criacao de Aplicacao, Abertura de Projeto, Registro de Finding, Geracao de Relatorio, Revalidacao, Uso da IA
- preenchidos 4 módulos vazios de `03-Produto/Modulos`: Empresas, Evidencias, Tickets, Dashboard
- preenchidas 3 jornadas de `03-Produto/Jornadas`: Cliente, Pentester, Admin
- enriquecidos 3 módulos/plataformas superficiais: Web Admin, Web Cliente, Maturidade, Chat e Comentarios
- adicionadas ao Status as seções de Jornadas (não constavam)
- total de arquivos preenchidos ou enriquecidos nesta sessão: 19

## 2026-04-23 (sessão 2 — preenchimento Onda 1)
- preenchidos 4 arquivos de `01-Contexto`: Publico-Alvo, Proposta de Valor, Diferenciais e Posicionamento, Fora do Escopo (expandido)
- preenchidos 2 arquivos de `02-Dominio/Permissoes`: CompanyRole, Regras de Ownership
- preenchidos 2 arquivos de `02-Dominio/Estados`: Maquina - Subscription, Maquina - SupportTicket
- preenchidas 14 regras de negócio: RN01, RN02, RN04, RN06, RN08, RN09, RN11, RN15, RN19, RN20, RN21, RN22, RN23, RN24
- total de arquivos preenchidos nesta sessão: 22

## 2026-04-23 (sessão 1 — criação inicial)
- criado vault inicial do Vulnera no Obsidian
- definidos MOCs principais
- definido guia operacional do Claude
- criadas notas canônicas de domínio, produto, arquitetura e decisões iniciais

## 2026-04-27 (sessão 14 — referências de código legado e guia de adaptação)

### Objetivo da sessão

Tornar explícito que os exemplos de código do autor foram criados originalmente com TypeScript, Express e MySQL/MySQL2, e devem ser usados apenas como referência de estilo, simplicidade e organização — nunca como definição da stack do Vulnera.

### Arquivo criado

- `04-Arquitetura/Referencias de Codigo/Referencia - Adaptacao Express MySQL para Express Prisma.md` — guia completo de adaptação de código legado para a stack oficial; inclui: mapeamento geral (tabela Express/MySQL → Express/Prisma), adaptação por camada (server.ts, routes, middleware, config/env, database, repository, models, multer), exemplos de código para cada camada, o que preservar, o que não copiar, segurança na adaptação, links relacionados

### Arquivos atualizados

- `Referencia - Estrutura Backend Simples.md` — adicionadas seções: Contexto dos exemplos (stack legada), Stack oficial do Vulnera, Mapeamento para Express (tabela), Estrutura equivalente no Vulnera, O que preservar, O que adaptar, links relacionados
- `Guia de Estilo de Codigo.md` — adicionada seção "Guia de adaptação completo" com link e sumário da nova nota de adaptação
- `Referencia - Controller.md` — adicionada seção "Nota sobre a origem dos exemplos" explicitando TypeScript + Express + MySQL/MySQL2 e link para o guia de adaptação
- `Referencia - Service.md` — adicionada seção "Nota sobre a origem dos exemplos" com mesmo contexto e link
- `Referencia - Repository.md` — adicionada seção "Nota sobre a origem dos exemplos" com contexto de MySQL2 + SQL manual e link

### O que não precisou de alteração (já estava correto)

- `MOC - Arquitetura.md` — já continha `[[Referencia - Adaptacao para Prisma]]` na seção de Referências de código
- `Claude - Guia Operacional.md` — já continha seção completa "Uso de códigos legados do autor" com política e links

### Decisão documentada

Nenhuma decisão arquitetural nova foi introduzida. Esta sessão apenas tornou explícito o contexto de origem dos exemplos legados e criou o guia de adaptação que já estava referenciado nos demais arquivos mas ainda não existia.

- total de arquivos criados: 1
- total de arquivos atualizados: 5
- total de arquivos verificados sem alteração: 2

## 2026-04-27 (sessão 15 — Onda 1: Bootstrap do monorepo)

### Objetivo

Criar a base física do repositório Vulnera para que as próximas ondas de implementação sejam feitas com consistência estrutural.

### Diretório criado

`C:\Users\43737514801\Documents\mcp-claude\Vulnera\`

### Estrutura criada

**Raiz do monorepo:**
- `package.json` — npm workspaces configurados (`apps/*`, `packages/*`)
- `turbo.json` — npm workspaces com tasks: build, dev, lint, test
- `tsconfig.base.json` — config TypeScript base compartilhada
- `.gitignore` — cobre Node, Express, React + Vite, Expo, uploads, secrets
- `.editorconfig` — LF, indent 2, charset UTF-8
- `.npmrc` — engine-strict=true
- `README.md` — início rápido, stack, estrutura

**apps/api (Express):**
- `package.json` — dependências completas: Express, Prisma, JWT, bcrypt, class-validator, multer, pino
- `tsconfig.json` — herda base, adiciona emitDecoratorMetadata, paths para packages
- `nest-cli.json` — apontando para src/
- `jest.config.ts` — configuração de testes com ts-jest
- `.env.example` — todas as variáveis necessárias (DATABASE_URL, JWT, MAIL, UPLOAD, GEMINI)
- `src/main.ts` — bootstrap Express com ValidationPipe global (whitelist, forbidNonWhitelisted), CORS, prefixo /api
- `src/app.module.ts` — ConfigModule global + ThrottlerModule; comentários listando módulos das próximas ondas
- `src/database/prisma.service.ts` — PrismaService implementando OnModuleInit
- `prisma/schema.prisma` — generator + datasource MySQL; comentários com roadmap de models por onda
- `prisma/seed.ts` — placeholder para seed da Onda 2
- `Dockerfile` — build multi-stage, usuário não-root
- `uploads/.gitkeep`, `test/.gitkeep`
- `src/modules/.gitkeep`, `src/config/.gitkeep`
- `src/common/middlewares/`, `decorators/`, `filters/`, `interceptors/` — pastas reservadas

**apps/web (React + Vite):**
- `package.json` — React + Vite, React 18, Tailwind, Zustand, Axios, socket.io-client
- `tsconfig.json` — App Router, paths configurados
- `next.config.ts` — transpile dos packages compartilhados
- `tailwind.config.ts` — content cobrindo app/, components/, lib/
- `components.json` — shadcn/ui configurado
- `.env.example` — NEXT_PUBLIC_API_URL e NEXT_PUBLIC_WS_URL
- `styles/globals.css` — Tailwind base
- `app/layout.tsx` — RootLayout com metadata e lang pt-BR
- `app/page.tsx` — redirect para /login
- `app/(public)/login/page.tsx` — placeholder para Onda 2
- `Dockerfile` — multi-stage com standalone output
- `components/ui/.gitkeep`, `lib/api/.gitkeep`

**apps/mobile (Expo):**
- `package.json` — Expo 51, Expo Router, expo-notifications, expo-secure-store, Zustand
- `tsconfig.json` — estende expo/tsconfig.base, strict
- `app.config.ts` — configuração Expo com bundleIdentifier iOS/Android
- `babel.config.js` — babel-preset-expo
- `.env.example` — EXPO_PUBLIC_API_URL
- `app/_layout.tsx` — Stack root sem header
- `app/index.tsx` — redirect para /(auth)/login
- `app/(auth)/_layout.tsx` e `login.tsx` — grupo de autenticação
- `app/(app)/_layout.tsx` — Tabs para área logada (CLIENT apenas — ADR-004)
- `services/`, `store/`, `hooks/` — pastas reservadas

**packages/types:**
- `package.json`, `tsconfig.json`
- `src/enums.ts` — todos os enums do domínio: Role, CompanyRole, ProjectStatus, VulnerabilityStatus, VulnerabilitySeverity, SubscriptionStatus, TicketStatus, AnalysisType, AnalysisLevel
- `src/index.ts` — re-export

**packages/validators:**
- `package.json`, `tsconfig.json`
- `src/index.ts` — placeholder com roadmap de schemas por onda

**packages/utils:**
- `package.json`, `tsconfig.json`
- `src/cvss.ts` — `cvssScoreToSeverity()` com tabela CVSS 3.1
- `src/date.ts` — `formatDate()` e `isExpired()`
- `src/pagination.ts` — `getPaginationOffset()`, `buildPaginatedResult()`, interfaces
- `src/index.ts` — re-export

**infra:**
- `docker-compose.yml` — MySQL 8, Mailhog, SonarQube 10 (com healthcheck)
- `prometheus/prometheus.yml` — scrape da API
- `grafana/grafana.ini` — porta 3010, admin/vulnera
- `grafana/provisioning/datasources/datasource.yml` — Prometheus datasource
- `nginx/nginx.conf` — referência futura de proxy reverso

**.github/workflows:**
- `ci.yml` — Node 20, MySQL service, steps: install, generate Prisma, lint, test

**docs:**
- `README.md` — papel da pasta vs vault Obsidian

### Total de arquivos criados

67 arquivos em 46 diretórios

### Decisões tomadas nesta sessão

- npm workspaces com npm workspaces (conforme documentado no vault)
- `ValidationPipe` global configurado desde o `main.ts` — segurança por padrão
- ThrottlerModule configurado desde o início (100 req/min) — proteção básica imediata
- `PrismaService` criado e disponível para uso nos módulos
- Enums criados em `packages/types` — fonte única para API, Web e Mobile
- `schema.prisma` apenas com generator/datasource — models serão adicionados por onda
- Docker Compose sobe MySQL, Mailhog e SonarQube — sem API/Web no compose (ADR-005)
- Dockerfile API com usuário não-root — segurança por padrão
- Mobile com Tabs para área logada apenas para CLIENT — ADR-004 respeitado

### Próximos passos (Onda 2)

1. `npm install` para instalar dependências
2. `docker compose -f infra/docker-compose.yml up -d` para subir MySQL
3. Implementar Prisma schema: User, Company, Plan, Subscription, RefreshToken, PasswordResetToken
4. Implementar módulo de autenticação (auth, users, companies)
5. Implementar middlewares globais: JwtAuthGuard, RolesGuard, @CurrentUser()
6. Implementar ExceptionFilter global

## 2026-05-14 (sessão 16 — Onda 2: API base NestJS)

### Objetivo

Expandir a base da API NestJS com infraestrutura transversal: logger estruturado, filtros de exceção, interceptors, módulo de banco de dados global e health check.

### Arquivos criados

- `src/database/database.module.ts` — DatabaseModule global (@Global) que provê e exporta PrismaService para todos os módulos sem necessidade de importação individual
- `src/config/app.config.ts` — factory de configuração via `registerAs('app', ...)` centralizando PORT, NODE_ENV, CORS_ORIGIN e LOG_LEVEL (nenhum acesso direto a `process.env` fora daqui)
- `src/common/filters/http-exception.filter.ts` — AllExceptionsFilter global: captura HttpException e erros inesperados; loga stack trace apenas para 5xx; retorna JSON padronizado `{ statusCode, message, path, timestamp }` sem vazar detalhes internos ao cliente
- `src/common/interceptors/logging.interceptor.ts` — LoggingInterceptor: loga método, URL, status code e tempo de resposta em ms; opera ao nível do handler NestJS (complementar ao pino-http que opera no nível HTTP)
- `src/common/interceptors/transform.interceptor.ts` — TransformInterceptor: envolve toda resposta de sucesso em `{ data: ... }` para consistência de contrato
- `src/modules/health/health.controller.ts` — GET /api/health retorna `{ status: 'ok', timestamp }` sem dependência de DB (health superficial de infra)
- `src/modules/health/health.module.ts` — HealthModule registrando o controller

### Arquivos atualizados

- `src/main.ts` — adicionado: `helmet()` para headers de segurança HTTP; `app.useLogger(app.get(Logger))` para substituir logger padrão por Pino; `bufferLogs: true` para não perder logs de bootstrap
- `src/app.module.ts` — adicionado: LoggerModule (nestjs-pino com redact de campos sensíveis e pino-pretty em dev); DatabaseModule; HealthModule; APP_FILTER (AllExceptionsFilter); APP_INTERCEPTOR (LoggingInterceptor e TransformInterceptor)
- `src/database/prisma.service.ts` — adicionado `onModuleDestroy` com `$disconnect()` para graceful shutdown correto
- `package.json` — adicionadas dependências de dev: `pino-pretty@^11.0.0` e `@types/express@^4.17.0`
- `.env.example` — adicionada variável `LOG_LEVEL=info`

### Decisões tomadas

- `DatabaseModule` marcado como `@Global()` — evita importação repetida em cada módulo de domínio; PrismaService disponível em toda a aplicação sem boilerplate
- `AllExceptionsFilter` registrado via `APP_FILTER` (DI) — pode receber injeção de dependência futura (PinoLogger) sem necessidade de refatoração
- `LoggingInterceptor` e `TransformInterceptor` registrados via `APP_INTERCEPTOR` — globais sem acoplamento ao AppModule
- Redact de campos sensíveis configurado no LoggerModule: `password`, `passwordHash`, `token`, `tokenHash`, `newPassword`, `currentPassword`, `authorization`, `cookie` — política de logs seguros aplicada desde o início
- Health endpoint é superficial (retorna 200 sem consultar DB) — adequado para o MVP; verificação de conectividade do banco será adicionada quando necessário
- `pino-pretty` em devDependencies — não utilizado em produção (transport é `undefined` quando `NODE_ENV=production`)

### Pendências técnicas desta onda

- Guards (`JwtAuthGuard`, `RolesGuard`) — dependem do módulo de auth (Onda 3)
- Decorator `@CurrentUser()` — depende do módulo de auth (Onda 3)
- `prisma-exception.filter.ts` — tratamento de erros Prisma (P2002 unique, P2025 not found) — adiado para junto com os primeiros módulos de domínio
- `src/common/middleware/` — ainda vazio; será preenchido com rate-limit por rota se necessário
- `audit.interceptor.ts` — adiado para quando o módulo de AuditLog existir
- Prisma schema sem models — será expandido na Onda 3 (User, Company, Plan, Subscription, RefreshToken, PasswordResetToken)

### Total desta sessão

- 7 arquivos criados
- 5 arquivos atualizados

## 2026-05-14 (sessão 17 — Onda 3: Schema Prisma e seed inicial)

### Objetivo

Transformar o domínio documentado do vault em schema Prisma completo, criando todas as 21 entidades com relações, enums e constraints consistentes com o MER Conceitual.

### Schema criado — `apps/api/prisma/schema.prisma`

#### Enums definidos (10)
- `Role` — ADMIN, PENTESTER, CLIENT
- `CompanyRole` — OWNER, MEMBER
- `SubscriptionStatus` — PENDING_APPROVAL, ACTIVE, SUSPENDED, CANCELED, REJECTED
- `ProjectStatus` — REQUESTED, TRIAGE, PLANNED, IN_PROGRESS, IN_REVIEW, DELIVERED, CLOSED
- `VulnerabilityStatus` — OPEN, IN_PROGRESS, FIXED, REVALIDATION, CLOSED, RISK_ACCEPTED
- `VulnerabilitySeverity` — NONE, LOW, MEDIUM, HIGH, CRITICAL (sincronizado com packages/types e packages/utils/cvss.ts)
- `TicketStatus` — OPEN, IN_PROGRESS, CLOSED
- `AnalysisType` — SAST, DAST, MATURITY, COMBO
- `AnalysisLevel` — BASIC, INTERMEDIATE, ADVANCED
- `AppEnvironment` — PROD, HOMOL, DEV
- `ReportType` — EXECUTIVE, TECHNICAL

#### Models criados (21)

| Grupo | Models |
|---|---|
| Núcleo Comercial | Plan, Company, Subscription |
| Identidade | User |
| Análise | Application, Project, ProjectMember |
| Findings | Vulnerability, Evidence, VulnerabilityComment |
| Comunicação | ChatMessage, SupportTicket, Notification |
| Maturidade | MaturityDomain, MaturityControl, MaturityAssessment, MaturityScore |
| Rastreabilidade | Report, AuditLog, PasswordResetToken, RefreshToken |

#### Constraints críticas implementadas
- `Plan.name @unique` — sem planos duplicados
- `Company.cnpj @unique` — CNPJ único
- `User.email @unique` — e-mail único
- `Project.applicationId @unique` — garante relação 1:1 com Application (RN05)
- `ProjectMember @@unique([projectId, userId])` — sem duplicação de atribuição (RN08)
- `MaturityScore @@unique([assessmentId, controlId])` — um score por controle por assessment

#### Relações nomeadas (para múltiplos FKs ao mesmo modelo)
- `VulnerabilityCreator` / `VulnerabilityAssignee` — User → Vulnerability
- `SubscriptionApprover` — User → Subscription
- `AssessmentEvaluator` — User → MaturityAssessment

#### Segurança por design no schema
- `passwordHash`, `tokenHash` presentes no schema mas comentados para exclusão nos DTOs de resposta
- Campos de origem interna (`createdBy`, `uploadedBy`, `authorId`, `actorId`) sem default no schema — serão sempre extraídos do JWT no service
- `diffJson` em AuditLog como String nullable — campos sensíveis não devem ser incluídos no diff
- Comentários inline marcando restrições de segurança diretamente no schema

### Seed criado — `apps/api/prisma/seed.ts`

#### Dados semeados
- **3 Planos**: BASIC (R$299, 2 apps, 1 projeto), PRO (R$799, 5 apps, 3 projetos, remediação), PRO_PLUS (R$1999, ilimitado, remediação)
- **5 Domínios de Maturidade** com **3 controles cada** (15 controles total):
  1. Gestão de Identidade e Acesso (MFA, senha forte, revisão de acessos)
  2. Gestão de Vulnerabilidades (scanning, patch management, classificação de risco)
  3. Desenvolvimento Seguro — SDLC (code review, CI/CD, dependências)
  4. Proteção de Dados (criptografia, controle de acesso, retenção)
  5. Resposta a Incidentes (IRP, treinamento, testes periódicos)

#### Estratégia de idempotência
- Verifica count antes de inserir — safe para rodar múltiplas vezes
- Sem `createMany skipDuplicates` para evitar dependência de constraint única em domínios/controles

### Arquivo atualizado
- `package.json` — adicionado `"prisma": { "seed": "ts-node prisma/seed.ts" }` para `prisma db seed` funcionar automaticamente

### Decisões tomadas

1. **`VulnerabilitySeverity` como enum Prisma** — campo fechado, consistente com packages/types; evita valores arbitrários de severidade no banco
2. **`AppEnvironment` como enum** — PROD/HOMOL/DEV são valores fechados e controlados
3. **`ReportType` como enum** — EXECUTIVE/TECHNICAL são os únicos tipos previstos no MVP
4. **`Plan.appLimit = 9999` para ilimitado** — evita bugs com comparação `count >= 0` (sempre true). Service deve checar: `if (plan.appLimit !== 9999 && count >= plan.appLimit)`
5. **`Subscription.startDate` e `endDate` como `DateTime?`** — sem `@db.Date` para evitar complexidade de timezone; aplicação trata como datas sem hora
6. **Sem `updatedAt` em Company e Application** — spec não prevê; adicionado apenas em User e Vulnerability conforme documentado
7. **`Notification.category` como `String`** — categorias documentadas como comentário no schema; String evita necessidade de migration para novas categorias futuras
8. **Sem índices explícitos além das FKs** — alinhado com decisão do vault (ORM Prisma): avaliar quando volume crescer

### Pendências técnicas identificadas

- `prisma generate` precisa rodar após schema para gerar o client atualizado
- `prisma migrate dev` criará a primeira migration (`init`) — executar com banco PostgreSQL ativo
- `prisma db seed` populará plans + maturity catalog após a migration
- Admin user deve ser criado via script ou endpoint pós-deploy — não hardcoded no seed (política de segurança)
- OWASP categories validadas como String no schema — validação com `@IsIn(['A01','A02',...,'A10'])` ficará no DTO da Onda 4

### Total desta sessão
- 1 schema Prisma criado (21 models, 10 enums, constraints críticas)
- 1 seed criado (3 planos + 5 domínios + 15 controles)
- 1 package.json atualizado

---

## Sessão — Fase 6.5: Design System + Dashboards analíticos (2026-08-09)

Branch `feat/fase-6.5-design-system`, **não commitada** (pedido explícito do
prompt). Fase inserida entre a 6 e a 7 de propósito: o mobile herda os tokens.

### Frontend — a fundação

- **`app/web/src/styles/tokens.css`**: 7 rampas OKLCH × 11 passos, todas na mesma
  espinha de lightness. Primitivos (`--iris-500`) separados de semânticos
  (`--color-accent`), com a regra imposta por build — `bg-iris-500` **não
  compila**, porque o `tailwind.config.ts` só expõe semânticos.
- **Direção estética**: fundo slate-azulado (nunca preto puro — halation),
  Archivo + JetBrains Mono, e um único acento **violeta** reservado à ação. O
  emerald anterior colidia com "remediado"; violeta é o único matiz a >30° de
  todas as cores que já têm significado no produto.
- **Três temas** (dark/light/system) sem flash, via script síncrono no `<head>`.
- **`scripts/check-contrast.mjs`**: converte OKLCH→sRGB à mão e mede WCAG 2.1.
  **66 pares, 0 falhas, 77 primitivos, 0 fora do gamut.** Encontrou 4
  reprovações reais e 15 cores fora do gamut, todas corrigidas.
- **Rota `/styleguide`** (só em dev), com os dois temas lado a lado.

### Frontend — componentes e movimento

- **Radix removido por completo** (ADR-023). 4 pacotes fora, um deles
  (`react-select`) dependência morta desde a Fase 3. ~30 componentes próprios,
  cada um com bloco `CONTRATO DE ACESSIBILIDADE` em PT-BR.
- Maquinaria em `components/ui/_internal/`, **não reexportada**: focus trap,
  dismiss, scroll lock, `inert`, portal, ancoragem e navegação de lista.
- **`motion` 13** com hook central de `prefers-reduced-motion` e 8 padrões
  (stagger só na primeira montagem, overlay com saída mais rápida que a entrada,
  contador com spring, gráfico desenhando uma vez só).

### Backend — métricas

- **4 endpoints aditivos** (ADR-025): `summary`, `timeseries`, `insights`,
  `comparison`. Nenhum contrato existente tocado.
- **Histórico reconstruído sem migration**, de `Vulnerability.createdAt` +
  `AuditLog.diffJson`.
- Agregação 100% no banco. Risk score `Σ(cvss²/10)` documentado; MTTR por
  mediana; aging em 4 faixas; insights determinísticos (IA continua fora,
  ADR-017).
- **Desempenho com 502 findings: 9 a 17 ms por endpoint** (limite: 500 ms).

### Testes

- Backend **225 → 247** (MET-01..18, TEN-14..17). Regressão das Fases 3-6 verde.
- Frontend **0 → 24**, com Vitest + Testing Library + `axe-core`
  (A11Y-01..14, TEMA-01..04, MOV-01..02, FILT-01..04, AXE-01).

### Bugs encontrados durante a execução

Cinco, todos silenciosos: colisão de chave entre `borderWidth` e `borderColor`
no Tailwind; spread sobrescrevendo datas com `undefined` (zerava risk score e
aging sem erro); `companyId` lido do JWT onde ele não existe (403 para todo
CLIENT); `offsetParent` na armadilha de foco (errado para todo `position:
fixed`); `Tabs` sem estado interno.

### Pendências

- ⚠️ **A extensão do Chrome não conectou** — a validação visual no navegador real
  (10 itens) fica para o Rafael. Limitação L-10.
- 🚧 O CP7 ficou parcial: as 13 telas usam os tokens novos e compilam, mas só 4
  receberam o polimento de skeleton/vazio/erro. Task 6.5.11.
- Acessibilidade provada em jsdom, **não** em leitor de tela real. Limitação L-09.

### Documentos

ADR-022 (Docker), ADR-023 (componentes próprios), ADR-024 (temas — **reverte** o
corte de "toggle de tema"), ADR-025 (métricas). `docs/DESIGN_SYSTEM.md` criado —
é o que a Fase 7 consome. `PRD_VIVO.md`, `docs/BACKLOG.md`,
`docs/ROADMAP_PROMPTS.md`, `docs/DECISIONS.md`, `Fora do Escopo` e
`Contexto Mestre v4` atualizados.


## 2026-09-28 — DAST explícito e baseline real em WSL de 4 GB

Escolha Simulado/Real no formulário, segundo aviso com autorização, contrato da API validado e auditado. Removido fallback automático: falha real permanece FAILED, com mensagem tratada e diagnóstico preservado antes da limpeza. Demonstração não consulta Docker/alvo e não promove achados a vulnerabilidades.

ZAP real usa navegação GET limitada e análise passiva, sem formulários/active scan. Default de um container de 2 GiB/2 CPUs; consultas toleram até três tentativas transitórias. Validação com ZAP 2.17.0 em alvo descartável, sem tocar sites externos. JSON/HTML reais, prova de métodos recebidos e falha em porta fechada. Detalhes de testes e ressalvas em `docs/DAST-VALIDACAO-2026-09-28.md`; ADR-042 e `docs/DAST.md` atualizados.

Branch `feat/dast-real-explicit-mode`, entrega por commit local detalhado, sem PR/push. Nenhuma migration, alteração de schema ou dependência.

### Fechamento — 2026-09-29

Aceite de todos os pontos solicitados: scan real da UI concluído em 45,5 s com 11 findings; demonstração em 3 s sem tráfego; falha por porta fechada tratada com zero findings. Artefatos e estados persistidos reconferidos. Mantida fila FIFO/watchdog sem broker externo, conforme escopo confirmado. API focal 81/81, novos testes UI 3/3, builds aprovados; ressalvas dos checks gerais documentadas.


## 2026-09-30 — Issue #19: criação de Application por ADMIN (75%, CP-0 a CP-2)

Na branch `fix/19-admin-create-application` (`fecacab3`), a criação web passou a
representar o contrato administrativo: ADMIN escolhe a empresa explicitamente;
CLIENT continua enviando sem alvo e a API deriva a própria empresa do banco.
`companyId` fica fora do contrato de atualização. A seleção tem estados de
carregamento, erro e lista vazia, e o formulário impede submissão sem um alvo
ADMIN válido. Respostas tardias de uma sessão anterior não fecham nem alteram
um formulário novo; a trava impede envio duplicado.

O `Select` customizado usa portal fora do conteúdo do `Dialog`, em conflito
com `inert` e o tratamento de clique externo do modal. Para esta tela foi
adotado um `<select>` nativo estilizado com `CLASSES_CONTROLE`. A regra geral
de overlays fica no backlog como L-19, sem expansão de escopo nesta issue.

Validação reportada: lint focal da página e `tsc` Web passaram; API 580/580
testes em 43 suítes por duas execuções complementares e build aprovado. Smoke
Chrome real passou 44 verificações contra API/Web reais e banco `vulnera_test`:
ADMIN sem `companyId` selecionou empresa B; ADMIN vinculado a A também escolheu
B; CLIENT criou em A; CLIENT enviando B manualmente permaneceu em A. Três
vínculos foram conferidos no banco antes da limpeza das fixtures. Também foram
confirmados invalidação da lista, reset após sucesso, ausência de consulta
`/subscriptions/current` para ADMIN e de listagem global para CLIENT, seleção
por teclado, foco no modal e viewport mobile de 375px sem overflow. O
orquestrador conferiu screenshots em 1440px e 375px; evidências em
`output/issue-19-smoke-result.json`, `output/issue-19-desktop.png` e
`output/issue-19-mobile.png`.

**CP-3 continua em andamento:** testes Web finais/seriais e fechamento das
ressalvas ainda não foram reportados. A Issue #19 permanece aberta; PR não
aberta, sem commits ou push registrados.


## Fechamento — Issue #19: criação de Application por ADMIN (2026-09-30)

CP-0 a CP-3 concluídos; implementação e validação funcional em 100%. Branch `fix/19-admin-create-application`, base `fecacab3`; PR ainda não aberta e commits/push não registrados nesta atualização. O smoke Chrome real passou 44/44 verificações. Web final serial: 257/257 testes em 21 suítes (54,59 s), focal 20/20, lint 0 erros/9 avisos preexistentes, contraste 66/66 e build `tsc + vite` aprovado com aviso conhecido de bundle. API: 588/588 testes em 43 suítes, focal 42/42, build aprovado e cobertura de `application.service` 100% linhas/funções, 85,71% branches e 94,44% statements.

Ressalva mantida: o `npm run check` global da API não está verde devido a `UserEntity` e `UserResponseDTO` não usados em `vulnerability.service.ts:45`; imports preexistentes fora do escopo. No baseline Web paralelo, 237/240; Remediação e SLA passaram na execução serial final. As falhas paralelas não persistiram, sem causa comprovada. O Select nativo no modal é desvio documentado do plano; L-19 mantém o conflito geral entre portal e overlay como trabalho futuro. Relatório: `output/issue-19-validation.md`; decisão: ADR-043.


### Marco administrativo posterior - Issue #19 (2026-09-30)

Commit local criado: `7b847c473e10ed1ca93e787704ed9a91dd1f70ab` (`7b847c4`), mensagem `fix(application): complete admin company selection flow`. O push final ficara com o usuario; nenhum push ocorreu e PR ainda nao foi aberta. Os resultados de validacao e a ressalva do lint API acima permanecem inalterados.


## Fechamento — Issue #20: criação de Project pela interface (2026-10-01)

**Status:** CP-0 a CP-4 validados, 100%. Branch `fix/20-create-project-flow`; sem commit, push ou PR.

Projetos mantém “Novo projeto” para ADMIN/CLIENT em lista cheia, vazia, carregando e erro; PENTESTER não recebe ação de criação. Aplicações mantêm a pré-seleção e informam origem `/applications`; Projetos usa `/projects`. O wizard compartilhado valida a seleção da Application, o nome após trim (1–191 code points), apresenta a revisão e os erros, e permite cancelar em cada etapa sem enviar Project. Os gates de assinatura ACTIVE/Plan, capacidade simultânea e remediação opt-in são aplicados pelo service/API; o wizard não consulta assinatura/Plan para desabilitar o checkbox de remediação. Após sucesso, a criação atualiza o cache/lista.

Smoke Playwright CLI 1/1 contra stack real, sem mocks nem trace. Confirmados dois POSTs 201, ADMIN sem empresa pessoal criando para a Company da Application, CLIENT criando pela pré-seleção de Aplicações, retorno à lista sem reload, Cancelar 1–4 sem POST, teclado/foco, PENTESTER sem CTA e viewports 1440/375 sem overflow. O root revisou quatro screenshots. Prisma somente leitura confirmou exatamente os dois Projects identificados pelo marcador e a igualdade de seus `companyId` com o da Application e Company esperadas. Evidências em `output/issue-20/issue20-smoke-evidence.json` e screenshots; matriz dos dez critérios em `output/issue-20-qa-report.md`.

**Validação Web:** 297/297 em 22 suítes; wizard 32/32, Projects 11/11, Applications 21/21; lint sem erros (9 avisos preexistentes), contraste 66/66 e builds TypeScript/Vite/Docker aprovados.

**Validação API:** Project focal 24/24; cobertura `project.service` 100% linhas/funções, 84,31% branches e 93,2% statements; builds host/Docker aprovados. Suíte API total 598/601 em 43 suítes por três erros ambientais `spawn EPERM` ao iniciar DAST no sandbox; repetição isolada/escalada DAST 17/17. `npm run check` global não está verde pelos imports `UserEntity`/`UserResponseDTO` preexistentes não usados em `vulnerability.service.ts:45`; não corrigidos fora do escopo.

O smoke inicial recebeu 429 legítimo depois do burst de requisições do dashboard ADMIN; a interface apresentou recuperação e a rodada final seguiu `Retry-After` pelo botão real, sem alterar o limiter ou repetir POST. Limitação preservada: a checagem RN05 e a contagem de `maxProjects` não são serializadas com create; requests concorrentes podem duplicar projeto ou exceder capacidade. Hardening concorrente é trabalho separado. Nenhuma alteração de schema, migration, dependências ou lockfile.
## Sessão — carregamento na navegação (2026-10-01)

✅ Concluída em 100%, branch `codex/fix-page-loading`, base `origin/dev` em
`36fcaec`. Perguntas iniciais confirmaram todas as telas, ambiente dev e origem
dev. A cópia local estava seis commits atrás; nova branch criada do remoto.

Reprodução HTTP confirmou quatro métricas contra burst três: 429 pedindo seis
segundos, enquanto o frontend tentava uma vez após apenas um segundo. Queries
agora respeitam o prazo, fazem até duas retentativas transitórias, mantêm cache
fresco por 30 s e exibem spinner depois de 200 ms. Métricas fechadas não são
consultadas; a janela não muda só ao trocar aba; transição preserva contexto.
Invalidações após gravações e limpeza por usuário mantêm os dados consistentes.
A nova tentativa do finding refaz seu GET.

Web no contêiner: 286/286 em 27 suítes, lint 0 erros/9 avisos preexistentes,
contraste 66/66 e build aprovado. Chrome com dados/API reais: 17/17; 429
controlado de dois segundos e 429 real recuperado em 6,276 s, sem clique;
painel com dados em 375 px/movimento reduzido e nenhuma exceção JavaScript.
Host tem dependências ausentes preexistentes; nenhum manifesto/lockfile,
limite de API ou schema mudou. Não foram escritos dados de domínio nem
executados scans. Commit local; sem push/PR. ADR-044, FRONTEND_WEB e relatório
`output/page-loading-validation.md` registram decisão, evidências e limites.


## Sessão — mobile autenticado e API real (2026-10-06)

**✅ 2026-10-06 — Refatoração autenticada do mobile e integração real (100%).** Branch `mobile/api`: Home, ProjectDetail, FindingDetail, Minha conta e navegação redesenhados com violeta/liquid glass, conforme autorização visual do usuário; login e seus tokens/componentes preservados. Projetos, perfil, vulnerabilidades, evidências e comentários usam a API real; paginação de findings/comentários, facetas do servidor, estados de erro separados de vazio e limpeza de cache por sessão. Refresh concorrente/conta trocada e Retry-After tratados. Typecheck/lint aprovados, exports Android/web aprovados, **30/30 checks** (10 API real, 6 cliente HTTP, 14 UI). Sem mudanças na API/schema/migrations ou manifestos/lockfiles. Validação visual em preview 390/320 px; aparência nativa e push no aparelho continuam pendentes. Relatório: `app/mobile/output/mobile-refactor-report.md`; ADR-045.

A refatoração tem estilo próprio, sem alterar a aparência do login. Home usa projetos reais, ProjectDetail preserva a paginação/facetas do backend, FindingDetail carrega abas de evidências/comentários sob demanda e Minha conta consulta `/users/me`. O cache é limpo em logout/nova autenticação e refresh de conta anterior não reabre nem encerra uma nova sessão. Os testes controlados não introduzem fixtures no produto. O backend e seus dados de domínio não foram modificados nesta refatoração; as leituras autenticadas usam as contas de demonstração já existentes. A instalação temporária para preview não alterou manifestos/lockfiles. Conferência nativa e chegada de push no aparelho continuam pendentes.

### Atualização de escopo — 2026-11-17

`git ls-files -u` vazio: conflitos de PRD, schema, EnvKeys, routes e BACKLOG
resolvidos e staged. Merge não commitado; worktree original preservado. A suíte
API foi interrompida a pedido do usuário, e não há resultado final das 67 suítes
descobertas. Não declarar aprovação integral nem iniciar Etapa 5 nesta execução.
Detalhes, validações parciais e riscos em `docs/SECURITY-AUTH-INTEGRACAO-DEV-2026-11-17.md`.
## Histórico de sessão — Issue #51, Etapa 5 (marco inicial; substituído em 2026-11-17)

Este registro descreve somente o início da implementação dos endpoints. O
estado de 0% e as evidências pendentes foram substituídos pelo fechamento final:
Etapa 5 concluída em 2026-11-17, 100% do recorte, aprovada com ressalvas; focais
36/36, domínio 23/23 e suíte completa 70/70 suítes, 1152/1152 (executada antes
dos dois casos adicionais). `/auth/register` continua ativo; sem cutover,
frontend, migration ou alteração de schema/AuthService nesta etapa. Merge local
`44feabe` (pais `27d7b59` e `aafbc2b`), sem push.
