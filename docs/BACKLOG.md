# BACKLOG.md — Vulnera

**🚧 2026-12-01 — Auditoria de segurança (run-1) e correções.** Branch `fix/seguranca-auditoria`. Corrigidos: limite por IP antes do bucket global; refresh com token inválido contado por IP (antes, tokens-lixo lotavam o store e bloqueavam o login de todos); login só com o e-mail exato (a collation ignora acento); logout e novo registro desvinculam o token de push; PENTESTER sem empresa não edita playbook do ADMIN; apagar comentário exige acesso atual ao finding; verificação DAST de correção presa à aplicação do scan; sugestões de tecnologia de scan só para a empresa do scan; parser SARIF/CycloneDX sem custo quadrático; sinal DAST da pré-triagem limitado ao projeto; API recusa segredo JWT de exemplo em produção. Relatório completo fora do repositório (`~/security-audit-skill/Vulnera-TCC/run-1`).

- [ ] SEC-NOTA-01 — **Chave do plugin Obsidian Local REST API versionada.** `docs/Vulnera/.obsidian/plugins/obsidian-local-rest-api/data.json` (desde o commit `344fea5`) guarda a `apiKey` do plugin e a chave privada RSA do certificado (um certificado de CA, sem restrição de nome). O plugin está habilitado e reaproveita esses valores em todo clone que abrir o cofre. A ação fica a critério do Rafael: regenerar chave e certificado nas máquinas que abriram o cofre, tirar o arquivo do Git (`git rm --cached`) com uma regra no `.gitignore` e, se o repositório for ou já tiver sido público, limpar o histórico.
- [ ] SEC-NOTA-02 — MySQL e MailHog publicados em todas as interfaces: documentado como solução de problemas no README (troca para `127.0.0.1:`), sem mudar o Compose.
- [ ] SEC-NOTA-03 — Pendentes de validação externa: a trava do token efêmero do Gemini Live depende de o provedor aplicar o setup enviado (sem `fieldMask`); o comando de correção copiável (`npm install …`) interpola nome de pacote vindo do relatório sem aspas; e-mails com acento ainda podem ocupar o slot de outra pessoa em convite e solicitação de acesso (o login já foi corrigido).

**2026-12-01 — PR #107.** Ajustes de revisão aplicados ao MailHog local, ao tratamento padrão de erros do Express e à fixture de rate limiting do teste de ingestão. [Evidências e CI](https://github.com/guimunizzz/Vulnera-TCC/pull/107).

**✅ 2026-12-01 — Turnstile no Compose padrão.** Credenciais no `.env` privado, SMTP local e links de confirmação em `localhost:8086`. A configuração dos overlays real e dummy foi verificada. O envio pelo widget real criou a solicitação de QA e o MailHog recebeu o link correspondente. [Configuração local](../README.md#executar-localmente).

**✅ 2026-11-30 — Issue #84, remediação e QA concluídos (16/16 com evidência, incluindo o gate condicionado ao CI do head).** Gestão ADMIN por empresa, revalidação DAST no claim, segurança de integrações, decisão legada e acessibilidade entregues. PR #90 aguarda revisão humana após os checks do head. [Matriz de aceitação](UNIFIED-B2B-QA-2026-11-28.md#encerramento-da-wave-b2b-em-2026-11-30).
**✅ 2026-11-28 — Críticas e altas do SBOM corrigidas.** Branch `fix/sbom-criticas-altas`. Achados no parser do Vulnera: API 52 → 2, web 108 → 4, mobile 35 → 3; críticas 16 → 0. `apk upgrade` nos Dockerfiles, Vite 5.4.21 → 7.3.8 (leva o `esbuild` 0.28.2, compilado com Go 1.26.5; todo `esbuild` 0.25.x, o único que o Vite 6 aceita, vem com Go 1.23.12), `@typescript-eslint` 7.18 → 8.74, `overrides` da API (`effect`, `deepmerge-ts`, `exceljs → uuid` 11.1.1) e lockfile do mobile atualizado. Sobram 4 altas aceitas: `minimatch@10.2.5` do npm embutido nas imagens (API e web) e `decode-uri-component` 0.2.2 no mobile. Lint igual ao de antes, Jest unitário 456/456, Vitest 865/865, `vite build` e containers conferidos por HTTP; web com Vite 7 não aberto no navegador. SBOMs regenerados. Ver `docs/SBOM.md` → "Correções aplicadas".

**✅ 2026-11-27 — SBOM do próprio Vulnera documentado.** Branch `docs/sbom` (a partir da `dev` @ `54c6f36`). Três SBOMs CycloneDX 1.7 gerados com o Trivy 0.76.2 (imagem oficial fixada por digest) e versionados em `docs/evidencias/sbom/`: imagem da API (947 componentes, 52 achados), imagem do web (626, 108) e lockfile do mobile (598, 35). Os números são os do parser de importação do próprio Vulnera. API e web saem das imagens porque os Dockerfiles instalam sem lockfile. A primeira geração da API trazia 390 componentes da fixture `prisma/seeds/.../vulnera-trivy.cdx.json`, que vai dentro da imagem; ela foi excluída com `--skip-dirs`. Importação pela interface não exercitada. Ver `docs/SBOM.md`.

- [ ] SBOM-FUT-01 — Gerar os SBOMs na CI (`build.yml`) e publicar como artefato do workflow; hoje é manual e envelhece.
- [ ] SBOM-FUT-02 — Imagem da API em um estágio só: `python3`, `make` e `g++` (só para compilar dependências nativas) ficam na imagem final. Em 27/11 respondiam por 4 dos 7 achados críticos (uma CVE do Python em 4 pacotes) e pelos 7 do `libexpat`; o `apk upgrade` de 28/11 zerou esses achados, mas a superfície continua. Avaliar build multiestágio.
- [ ] SBOM-FUT-03 — O web roda `vite preview` (ADR-022): uma ferramenta de desenvolvimento serve produção. Em 27/11 era o `vite@5.4.21` (8 CVEs) com o binário Go do `esbuild@0.21.5` (83 achados); desde 28/11 é o `vite@7.3.8` com `esbuild@0.28.2`, sem achados. Falta avaliar servir o `dist/` com um servidor estático.
- [ ] SBOM-FUT-04 — Builds sem lockfile (`COPY package.json` + `npm install`; `package-lock.json` da raiz no `.gitignore`): a mesma tag gera dependências diferentes em dias diferentes. Avaliar versionar o lock e usar `npm ci`.
- [x] SBOM-FUT-06 — Correção das críticas/altas na branch `fix/sbom-criticas-altas` (2026-11-28; ver a entrada do dia acima).
- [ ] SBOM-FUT-07 — Typecheck do mobile inclui `app/mobile/output/**` (cópias de páginas do web versionadas) e falha por isso; pré-existente.
- [ ] SBOM-FUT-05 — As devDependencies (ESLint, `@typescript-eslint`, TypeScript) vão para as imagens; as fixtures do seed (`prisma/seeds/**`, com SBOMs de demonstração) também, e confundem scanners de imagem.

**✅ 2026-11-26 — Conflitos do PR #77 resolvidos (8/8, 100%).** A feature/agent-ai integrou a dev em `65a792d`, com o assistente autenticado, o fluxo de acesso controlado e as permissões de triagem, agendamentos, conformidade e administração. Conferidas 26 montagens da API, 39 rotas Web e 92 chaves de configuração. As 27 combinações de rota e perfil exercitadas verificam permissões e uma instância do assistente. Builds API/Web, check Web (865/865 testes e 132/132 pares de contraste) e lint de 16 arquivos da API da integração aprovados. Os 112 testes focais de assistente, solicitação, ativação e administração de acesso passaram no MySQL descartável. A primeira execução integral do Jest foi interrompida pelo processo Node no Windows (código 3221226505). A segunda execução, com um worker reciclado por limite de memória, passou em 1.393/1.393 testes (90/90 suítes). O lint integral da API aponta quatro erros herdados de `graph-comment.model.ts` e `memory-job-queue.ts`. A decisão do assistente passou a ADR-064 para preservar o número da decisão da landing na dev.

- [x] INT-AI-03 — Resolver os oito conflitos da dev atual e validar a integração na branch do PR #77.

**✅ 2026-11-25 — Issue #51, Etapa 7 validada localmente com ressalvas.** O código foi implementado em `53d142e`; merge local concluído em `822fa21` (pais `828ec6a` + `effd32a`) e branch publicada. A prova manual pré-integração na stack 8186 terminou ACTIVATED, convite usado, uma sessão, User CLIENT/OWNER, Company sem CNPJ e Subscription PENDING_APPROVAL. API pré-integração: 72 suítes (65 PASS/7 FAIL), 1064/1110 testes; reteste 6/7 e 231/233, com os mesmos timeouts `zap-runner` reproduzidos no baseline `e5e353c`; 71/72 suítes distintas PASS, sem somar contagens. Web pré-integração: 87 arquivos, 708/710; onboarding 11/11, ADMIN 6/6, Playwright mock 9/11 com CA-01/CA-09 separados 2/2, E2E real 1/1. Pós-`dev`, Web Docker/TSC/lint focal/contraste 132/132 PASS; Vitest 17 arquivos, 122/125 inicial e 124/125 distintos. Falha Code Import/Security Graph reproduzida na base pura `effd32a` (7/8), arquivos iguais à `dev`. Compose DEV/real PASS; secret só API, sem literal no diff. API pós-`dev`: Docker build/TSC/Prisma generate/lint focal/migrate deploy 23/23, `prisma validate` e `migrate status` com 23 atualizadas. Jest inicial 20/21 suítes, 338/339; reteste final da suíte afetada 1/1, 9/9, exit explícito Jest 0 e Docker 0; total distinto 21/21 suítes, 339/339. Lint global mantém dois args unused herdados de `memory-job-queue.ts`; `npm install` reportou 12 advisories (8 moderate/4 high), sem `audit fix`. Testes isolados reutilizaram container MySQL existente com schema/conta próprios e runners descartáveis; não houve stack nova. SMTP externo, Turnstile em produção e deploy não foram exercitados. [Registro e ressalvas](SECURITY-AUTH-ETAPA-7.md); rastreabilidade remota: [PR #83](https://github.com/guimunizzz/Vulnera-TCC/pull/83). Este registro não afirma merge remoto nem fechamento da Issue.

**✅ 2026-11-18 — Issue #51: perfil real local aplicado e fluxo confirmado.** Compose config passou; somente web foi construído e somente API/web recriados. Prisma sem migrations pendentes; API/web 200; chave pública no JS lazy, secret somente no runtime da API, expectativas `localhost`/`access-request`. Jest offline 6/6 e fixture incompatível de Siteverify rejeitada. Chrome bloqueou origem e não houve captura direta do POST; usuário concluiu a jornada pela UI. Leitura MySQL independente confirmou solicitação `ACTIVATED`, e-mail verificado, um User e evento `VERIFICATION_ISSUED`. Busca exata somente leitura no MailHog encontrou duas mensagens, de verificação e ativação, com links para localhost; endereço e tokens omitidos. [Relatório e limites](SECURITY-AUTH-ETAPA-6.md#aplicacao-local-e-jornada-real-confirmada-2026-11-18).

**✅ 2026-11-18 — Issue #51: preparação local do Turnstile real.** Adicionado overlay Compose isolado do perfil dummy, com chaves locais obrigatórias, action/hostname fixos, build de produção do web, API development para MailHog e portas loopback. Configuração Compose com placeholders sintéticos e falha por chave ausente verificadas; Jest focal 2/2 suítes, 6/6 testes. Nenhum segredo real nem aplicação de containers. [Relatório](SECURITY-AUTH-ETAPA-6.md#perfil-local-opt-in-de-turnstile-real-2026-11-18).
**✅ 2026-11-18 — Issue #51, Etapa 6 concluída (100% do recorte; aprovada com ressalvas).** 101/101 testes focais em 19 suítes, lint A/B/C/D/E e contraste PASS; TSC local e Vite PASS. `npm run build` padrão falha TS2688 ambiental. Playwright mockado 8/11 PASS; três casos sem PASS final após rerun interrompida. Código `9a0f2f119bd5120712d3890d2e0005fa1649090f` commitado e push confirmado para `origin/refactor/security-auth-gated-access`. [Resultados e ressalvas](SECURITY-AUTH-ETAPA-6.md).
**✅ 2026-11-18 — Issue #51, HTTP 500 local corrigido no overlay DEV.** Factory lazy inicializava e-mail antes de CAPTCHA/controller; SMTP e `PUBLIC_WEB_URL` ausentes interrompiam o runtime antes do banco. Overlay aponta para MailHog e origem local, sem alterar produção/lógica. API saudável; POST sintético passou por Siteverify dummy e MailHog, confirmação retornou 200 e replay 400; estado final verificado por consulta Prisma agregada somente leitura. Testes focais 3/3 suítes, 14/14 testes PASS com Prisma apontado a host inativo; nenhum teste conectou/escreveu MySQL. Em fluxo manual separado, o usuário viu confirmação na interface; Prisma somente leitura confirmou `PENDING_REVIEW`, token usado e zero Users. A extensão bloqueou automação, e não há status HTTP direto do navegador. Os dados `.test` permanecem localmente. [Diagnóstico e evidências](SECURITY-AUTH-ETAPA-6.md#diagnostico-e-correcao-do-http-500-local-2026-11-18).
**✅ 2026-11-17 — Issue #51, Etapa 5 concluída (100% do recorte; aprovada com ressalvas).** Build/lint focal, focais 36/36, domínio final 23/23 e suíte completa 70/70 suítes, 1152/1152 passaram. A suíte completa antecedeu os dois casos adicionais; total da full API permanece 1152. Cadastro legado ativo; a integração web está em andamento na Etapa 6 e cutover permanece futuro. [Resultados e ressalvas](SECURITY-AUTH-ETAPA-5.md).
**✅ 2026-11-17 — Diagnóstico do merge Issue #51 + `dev`: conflitos resolvidos (5/5).** `PRD_VIVO.md`, schema, `EnvKeys`, routes e este BACKLOG tiveram os conflitos resolvidos. Merge concluído localmente em `44feabe` (pais `27d7b59` e `aafbc2b`), sem push; worktree original preservado. Validação ampliada cancelada a pedido, sem aprovação integral. [Relatório](SECURITY-AUTH-INTEGRACAO-DEV-2026-11-17.md).

**✅ 2026-11-16 — AI-CHAT-01..04 concluídas (100%).** Código `7388ba0`: conversa informal, cota de geração separada sem aumento numérico, Enter/Shift+Enter/Tab e acessibilidade de foco/espera/texto 200%. API 957/957, Web final 697/697, contraste 132/132, focal Web 40/40, builds e navegador final 11/11 aprovados. Somente API/Web principais atualizados; sequência real por Enter com três respostas locais e uma Gemini HTTP 200, zero erros de página/CSP. Banco/QA/volumes/contagens/ambiente privado preservados; sem seed/reset. Docs/ADR-056 e `QA_VUVU_CONVERSA_2026-11-16.md`; backups e QA bruto só locais. Marco parcial abaixo concluído.

**🚧 2026-11-30 — Issue #84, homologação final bloqueada.** Restam a decisão de escopo de ADMIN global, a revalidação de autorização DAST ao iniciar o job, a homologação manual no schema QA e a resolução dos conflitos com a base atual. [Matriz e retomada](UNIFIED-B2B-QA-2026-11-28.md#checkpoint-de-homologação-final-em-2026-11-30).

**🚧 2026-11-28 — Issue #84, integração e QA com ressalvas.** Integração de `dev`, nove conflitos, migrations e correções de privacidade concluídos. Adesão com Turnstile real e regressões VUL-QA-01/02/03 exercitadas. Restam a leitura do CI do PR, as confirmações nativas de revogação e desativação e os cenários auxiliares no Brave. [Relatório de QA](UNIFIED-B2B-QA-2026-11-28.md).

**🚧 2026-11-27 — Issue #84, checkpoint de preservação.** QA-01 pluralização, QA-02 leitura da equipe por MEMBER e QA-03 atalhos Findings foram preservados em commits separados e publicados em `feat/unified-onboarding-tenant-security` por push normal. Não foi feita integração da `dev`, PR ou suíte integral. Próximos gates: recuperar evidência do runner `vulnera-qa-api-runner.cjs`, revisar falha do Vitest integral, obter parecer final de segurança, integrar a `dev` em tarefa separada, retestar os três QA no Chrome e validar focalmente. [Handoff](UNIFIED-B2B-HANDOFF.md).

**✅ 2026-11-27 — Central administrativa e tratamento de acesso direto concluídos na wave B2B.** Seções de adesão e comercial sob proteção ADMIN, redirecionamento compatível e neutralidade de acesso no frontend. A próxima rodada testa no Chrome adesão, convites, revogação, permissão de equipe, isolamento e recuperação legada. [Evidências e roteiro](UNIFIED-B2B-TENANT-SECURITY.md#refinamentos-finais-de-2026-11-27).

- [x] AI-CHAT-12 (2026-11-27, 12/12) — H1–H12 do PR #88. Cotas próprias e divisão por processo, limite de bytes, saída em texto, fronteira de privacidade, raciocínio explícito por modelo, guias por papel, teste dos 12 atalhos, isolamento por empresa e limite de resposta alinhado na Web.
- [ ] Avaliar a adoção de Docker secrets para fornecer `GEMINI_API_KEY` ao serviço API (H13 da revisão do PR #88).

**✅ 2026-11-26 — Integração do PR #88 concluída (5/5 conflitos, 100%).** A refactor/assistant-ui incorporou a resolução do PR #77 em `31f5c06`, que já integra a dev em `65a792d`. As rotas e permissões da dev foram preservadas junto com o atlas da Vuvu, a ajuda com 56 tópicos e o contrato público do chat. Os históricos dos dois lados foram preservados. As decisões da Vuvu sobre reações e modo discreto, conversa e cotas, e prioridade do Gemini passaram respectivamente para ADR-065, ADR-066 e ADR-067. Na integração, passaram 1.492/1.492 testes da API em 90 suítes, 903/903 testes Web em 107 arquivos, 132/132 checks de contraste, builds API/Web e validação do Compose. O smoke do build Web em Chrome com API simulada validou login público, atlas, envio por teclado, foco e bloqueio de CLIENT na rota administrativa. O lint de 15 arquivos da API alterados pela Vuvu passou. O lint integral conserva quatro erros preexistentes em `graph-comment.model.ts` e `memory-job-queue.ts`. O cenário Web de redirecionamento foi estabilizado ajustando o tempo de espera do teste pela rota carregada sob demanda.

- [x] INT-AI-04 — Integrar a dev atual à refactor/assistant-ui, resolver conflitos e validar a Vuvu no PR #88.

**✅ 2026-11-28 — Críticas e altas do SBOM corrigidas.** Branch `fix/sbom-criticas-altas`. Achados no parser do Vulnera: API 52 → 2, web 108 → 4, mobile 35 → 3; críticas 16 → 0. `apk upgrade` nos Dockerfiles, Vite 5.4.21 → 7.3.8 (leva o `esbuild` 0.28.2, compilado com Go 1.26.5; todo `esbuild` 0.25.x, o único que o Vite 6 aceita, vem com Go 1.23.12), `@typescript-eslint` 7.18 → 8.74, `overrides` da API (`effect`, `deepmerge-ts`, `exceljs → uuid` 11.1.1) e lockfile do mobile atualizado. Sobram 4 altas aceitas: `minimatch@10.2.5` do npm embutido nas imagens (API e web) e `decode-uri-component` 0.2.2 no mobile. Lint igual ao de antes, Jest unitário 456/456, Vitest 865/865, `vite build` e containers conferidos por HTTP; web com Vite 7 não aberto no navegador. SBOMs regenerados. Ver `docs/SBOM.md` → "Correções aplicadas".

**✅ 2026-11-27 — SBOM do próprio Vulnera documentado.** Branch `docs/sbom` (a partir da `dev` @ `54c6f36`). Três SBOMs CycloneDX 1.7 gerados com o Trivy 0.76.2 (imagem oficial fixada por digest) e versionados em `docs/evidencias/sbom/`: imagem da API (947 componentes, 52 achados), imagem do web (626, 108) e lockfile do mobile (598, 35). Os números são os do parser de importação do próprio Vulnera. API e web saem das imagens porque os Dockerfiles instalam sem lockfile. A primeira geração da API trazia 390 componentes da fixture `prisma/seeds/.../vulnera-trivy.cdx.json`, que vai dentro da imagem; ela foi excluída com `--skip-dirs`. Importação pela interface não exercitada. Ver `docs/SBOM.md`.

- [ ] SBOM-FUT-01 — Gerar os SBOMs na CI (`build.yml`) e publicar como artefato do workflow; hoje é manual e envelhece.
- [ ] SBOM-FUT-02 — Imagem da API em um estágio só: `python3`, `make` e `g++` (só para compilar dependências nativas) ficam na imagem final. Em 27/11 respondiam por 4 dos 7 achados críticos (uma CVE do Python em 4 pacotes) e pelos 7 do `libexpat`; o `apk upgrade` de 28/11 zerou esses achados, mas a superfície continua. Avaliar build multiestágio.
- [ ] SBOM-FUT-03 — O web roda `vite preview` (ADR-022): uma ferramenta de desenvolvimento serve produção. Em 27/11 era o `vite@5.4.21` (8 CVEs) com o binário Go do `esbuild@0.21.5` (83 achados); desde 28/11 é o `vite@7.3.8` com `esbuild@0.28.2`, sem achados. Falta avaliar servir o `dist/` com um servidor estático.
- [ ] SBOM-FUT-04 — Builds sem lockfile (`COPY package.json` + `npm install`; `package-lock.json` da raiz no `.gitignore`): a mesma tag gera dependências diferentes em dias diferentes. Avaliar versionar o lock e usar `npm ci`.
- [x] SBOM-FUT-06 — Correção das críticas/altas na branch `fix/sbom-criticas-altas` (2026-11-28; ver a entrada do dia acima).
- [ ] SBOM-FUT-07 — Typecheck do mobile inclui `app/mobile/output/**` (cópias de páginas do web versionadas) e falha por isso; pré-existente.
- [ ] SBOM-FUT-05 — As devDependencies (ESLint, `@typescript-eslint`, TypeScript) vão para as imagens; as fixtures do seed (`prisma/seeds/**`, com SBOMs de demonstração) também, e confundem scanners de imagem.

**✅ 2026-11-26 — Conflitos do PR #77 resolvidos (8/8, 100%).** A feature/agent-ai integrou a dev em `65a792d`, com o assistente autenticado, o fluxo de acesso controlado e as permissões de triagem, agendamentos, conformidade e administração. Conferidas 26 montagens da API, 39 rotas Web e 92 chaves de configuração. As 27 combinações de rota e perfil exercitadas verificam permissões e uma instância do assistente. Builds API/Web, check Web (865/865 testes e 132/132 pares de contraste) e lint de 16 arquivos da API da integração aprovados. Os 112 testes focais de assistente, solicitação, ativação e administração de acesso passaram no MySQL descartável. A primeira execução integral do Jest foi interrompida pelo processo Node no Windows (código 3221226505). A segunda execução, com um worker reciclado por limite de memória, passou em 1.393/1.393 testes (90/90 suítes). O lint integral da API aponta quatro erros herdados de `graph-comment.model.ts` e `memory-job-queue.ts`. A decisão do assistente passou a ADR-064 para preservar o número da decisão da landing na dev.

- [x] INT-AI-03 — Resolver os oito conflitos da dev atual e validar a integração na branch do PR #77.

**✅ 2026-11-25 — Adesão B2B, equipes e segurança de tenants implementadas.** Ativação empresarial, delegação de MEMBER, revogação de sessão e gate de PRs à `dev` concluídos na branch local. Revisão das jornadas reais e decisão de publicação pendentes. [Validações e ressalvas](UNIFIED-B2B-TENANT-SECURITY.md).

**✅ 2026-11-25 — Issue #51, Etapa 7 validada localmente com ressalvas.** O código foi implementado em `53d142e`; merge local concluído em `822fa21` (pais `828ec6a` + `effd32a`) e branch publicada. A prova manual pré-integração na stack 8186 terminou ACTIVATED, convite usado, uma sessão, User CLIENT/OWNER, Company sem CNPJ e Subscription PENDING_APPROVAL. API pré-integração: 72 suítes (65 PASS/7 FAIL), 1064/1110 testes; reteste 6/7 e 231/233, com os mesmos timeouts `zap-runner` reproduzidos no baseline `e5e353c`; 71/72 suítes distintas PASS, sem somar contagens. Web pré-integração: 87 arquivos, 708/710; onboarding 11/11, ADMIN 6/6, Playwright mock 9/11 com CA-01/CA-09 separados 2/2, E2E real 1/1. Pós-`dev`, Web Docker/TSC/lint focal/contraste 132/132 PASS; Vitest 17 arquivos, 122/125 inicial e 124/125 distintos. Falha Code Import/Security Graph reproduzida na base pura `effd32a` (7/8), arquivos iguais à `dev`. Compose DEV/real PASS; secret só API, sem literal no diff. API pós-`dev`: Docker build/TSC/Prisma generate/lint focal/migrate deploy 23/23, `prisma validate` e `migrate status` com 23 atualizadas. Jest inicial 20/21 suítes, 338/339; reteste final da suíte afetada 1/1, 9/9, exit explícito Jest 0 e Docker 0; total distinto 21/21 suítes, 339/339. Lint global mantém dois args unused herdados de `memory-job-queue.ts`; `npm install` reportou 12 advisories (8 moderate/4 high), sem `audit fix`. Testes isolados reutilizaram container MySQL existente com schema/conta próprios e runners descartáveis; não houve stack nova. SMTP externo, Turnstile em produção e deploy não foram exercitados. [Registro e ressalvas](SECURITY-AUTH-ETAPA-7.md); rastreabilidade remota: [PR #83](https://github.com/guimunizzz/Vulnera-TCC/pull/83). Este registro não afirma merge remoto nem fechamento da Issue.

**✅ 2026-11-18 — Issue #51: perfil real local aplicado e fluxo confirmado.** Compose config passou; somente web foi construído e somente API/web recriados. Prisma sem migrations pendentes; API/web 200; chave pública no JS lazy, secret somente no runtime da API, expectativas `localhost`/`access-request`. Jest offline 6/6 e fixture incompatível de Siteverify rejeitada. Chrome bloqueou origem e não houve captura direta do POST; usuário concluiu a jornada pela UI. Leitura MySQL independente confirmou solicitação `ACTIVATED`, e-mail verificado, um User e evento `VERIFICATION_ISSUED`. Busca exata somente leitura no MailHog encontrou duas mensagens, de verificação e ativação, com links para localhost; endereço e tokens omitidos. [Relatório e limites](SECURITY-AUTH-ETAPA-6.md#aplicacao-local-e-jornada-real-confirmada-2026-11-18).

**✅ 2026-11-18 — Issue #51: preparação local do Turnstile real.** Adicionado overlay Compose isolado do perfil dummy, com chaves locais obrigatórias, action/hostname fixos, build de produção do web, API development para MailHog e portas loopback. Configuração Compose com placeholders sintéticos e falha por chave ausente verificadas; Jest focal 2/2 suítes, 6/6 testes. Nenhum segredo real nem aplicação de containers. [Relatório](SECURITY-AUTH-ETAPA-6.md#perfil-local-opt-in-de-turnstile-real-2026-11-18).
**✅ 2026-11-18 — Issue #51, Etapa 6 concluída (100% do recorte; aprovada com ressalvas).** 101/101 testes focais em 19 suítes, lint A/B/C/D/E e contraste PASS; TSC local e Vite PASS. `npm run build` padrão falha TS2688 ambiental. Playwright mockado 8/11 PASS; três casos sem PASS final após rerun interrompida. Código `9a0f2f119bd5120712d3890d2e0005fa1649090f` commitado e push confirmado para `origin/refactor/security-auth-gated-access`. [Resultados e ressalvas](SECURITY-AUTH-ETAPA-6.md).
**✅ 2026-11-18 — Issue #51, HTTP 500 local corrigido no overlay DEV.** Factory lazy inicializava e-mail antes de CAPTCHA/controller; SMTP e `PUBLIC_WEB_URL` ausentes interrompiam o runtime antes do banco. Overlay aponta para MailHog e origem local, sem alterar produção/lógica. API saudável; POST sintético passou por Siteverify dummy e MailHog, confirmação retornou 200 e replay 400; estado final verificado por consulta Prisma agregada somente leitura. Testes focais 3/3 suítes, 14/14 testes PASS com Prisma apontado a host inativo; nenhum teste conectou/escreveu MySQL. Em fluxo manual separado, o usuário viu confirmação na interface; Prisma somente leitura confirmou `PENDING_REVIEW`, token usado e zero Users. A extensão bloqueou automação, e não há status HTTP direto do navegador. Os dados `.test` permanecem localmente. [Diagnóstico e evidências](SECURITY-AUTH-ETAPA-6.md#diagnostico-e-correcao-do-http-500-local-2026-11-18).
**✅ 2026-11-17 — Issue #51, Etapa 5 concluída (100% do recorte; aprovada com ressalvas).** Build/lint focal, focais 36/36, domínio final 23/23 e suíte completa 70/70 suítes, 1152/1152 passaram. A suíte completa antecedeu os dois casos adicionais; total da full API permanece 1152. Cadastro legado ativo; a integração web está em andamento na Etapa 6 e cutover permanece futuro. [Resultados e ressalvas](SECURITY-AUTH-ETAPA-5.md).
**✅ 2026-11-17 — Diagnóstico do merge Issue #51 + `dev`: conflitos resolvidos (5/5).** `PRD_VIVO.md`, schema, `EnvKeys`, routes e este BACKLOG tiveram os conflitos resolvidos. Merge concluído localmente em `44feabe` (pais `27d7b59` e `aafbc2b`), sem push; worktree original preservado. Validação ampliada cancelada a pedido, sem aprovação integral. [Relatório](SECURITY-AUTH-INTEGRACAO-DEV-2026-11-17.md).

- [x] AI-CHAT-11 (2026-11-20, 100% do código) — Variar as tiradas e respostas fora de escopo, exibir inventário por perfil, recusar pedidos de senhas e validar 30 perguntas em três personas. Lint, build, 174 testes e a rodada final em Ajuda local aprovados. Ensaio ao vivo anterior aos ajustes finais registrou 19 respostas geradas e 11 locais.

- [x] AI-CHAT-10 (2026-11-20, 100% do código) — Aumentar para 20 a capacidade inicial pessoal e compartilhada de geração. API: build, lint e 167 testes do assistente, incluindo 20 respostas geradas e ajuda local na 21ª com provedor simulado.

- [x] AI-CHAT-09 (2026-11-20, 100% do código) — Generalizar a origem no painel e na API, proteger detalhes internos e ampliar o catálogo de 44 para 56 tópicos de produto. API focal 166/166, Web 697/697, contraste 132/132, builds e Chrome nos três perfis aprovados com geração simulada. ADR-059.

- [x] AI-CHAT-08 (2026-11-20, 100% do código) — Aplicar absurdo bem-humorado em recusas e pedidos fora de escopo, reconhecer os casos explícitos antes da ajuda por palavras e validar Gemini e ajuda local. Lint, build e 139/139 testes focais aprovados com provedor simulado. ADR-058.

- [x] AI-CHAT-07 (2026-11-20, 100% do código) — Descartar turnos barrados do histórico, condicionar atalhos à intenção, diagnosticar ajuda local sem gravar conversa e reforçar deboche em recusas e pedidos fora do produto. Lint, build e 120/120 testes focais aprovados com provedor simulado. ADR-058.

- [x] AI-CHAT-06 (2026-11-20, 100% do código) — Orientar o Gemini a recusar tentativas explícitas de injeção com ironia leve e retomar o assunto Vulnera. Lint, build e 111/111 testes focais aprovados com provedor simulado.

- [x] AI-CHAT-05 (2026-11-20, 100% do código) — Priorizar Gemini para mensagens elegíveis, incluindo saudações e perguntas sem tópico. Preservar ajuda local em falha, cota ou conteúdo sensível reconhecível. API: lint, build e 111/111 testes do assistente aprovados com provedor simulado. ADR-067.

**✅ 2026-11-16 — AI-CHAT-01..04 concluídas (100%).** Código `7388ba0`: conversa informal, cota de geração separada sem aumento numérico, Enter/Shift+Enter/Tab e acessibilidade de foco/espera/texto 200%. API 957/957, Web final 697/697, contraste 132/132, focal Web 40/40, builds e navegador final 11/11 aprovados. Somente API/Web principais atualizados; sequência real por Enter com três respostas locais e uma Gemini HTTP 200, zero erros de página/CSP. Banco/QA/volumes/contagens/ambiente privado preservados; sem seed/reset. Docs/ADR-066 e `QA_VUVU_CONVERSA_2026-11-16.md`; backups e QA bruto só locais. Marco parcial abaixo concluído.

**✅ 2026-11-16 — AI-CHAT-01..03 validadas (100% do código; aplicação em fechamento).** Conversa informal/apresentações locais, orçamento externo separado, ajuda local sem bloqueio por cota de geração, Enter/Shift+Enter/Tab e espera acessível implementados. ADR-066; API 957/957, Web final 697/697, contraste 132/132, focal Web 40/40, builds e navegador final 11/11 aprovados, incluindo cabeçalho a 200%. Aplicação e publicação em fechamento. Relatório `QA_VUVU_CONVERSA_2026-11-16.md`.

- [x] AI-CHAT-01 — Tratar sequência relatada, abreviações e esclarecimento apropriado.
- [x] AI-CHAT-02 — Preservar cotas numéricas e proteção HTTP, reservando somente geração.
- [x] AI-CHAT-03 — Corrigir teclado e acessibilidade de espera/foco/texto ampliado.
- [x] AI-CHAT-04 — Validação, aplicação real e publicação na branch visual concluídas.

**✅ 2026-11-16 — AI-CONTEXT-01/02 concluídas (100%).** Código `7d195d1`, API 942/942, build e aplicação exclusiva da API principal aprovados. Catálogo em execução de 17 para 44 tópicos; fonte anterior de 29 preservada e ampliada. Uma pergunta fictícia real HTTP 200/Gemini em 1.925 ms confirmou fluxo/aprovação pelo ADMIN, zero erros de página/CSP. Demais containers principais, volumes/portas, contagens e `.env` preservados; backup/QA bruto só locais. Relatório `QA_VUVU_CONTEXTO_2026-11-16.md`; histórico parcial abaixo concluído.

**✅ 2026-11-16 — AI-CONTEXT-01 concluída (100% do código).** Vuvu com 44 tópicos, 15 aprofundamentos de conceitos/regras/fluxos completos. API check 942/942 em 58 suítes e build aprovados; permissões, ações, orçamento e personalidade preservados. Notas antigas de onboarding/contratação contextualizadas sem apagar histórico. Aplicação exclusiva da API principal pendente de fechamento; inicialmente executava 17 tópicos. Ver `QA_VUVU_CONTEXTO_2026-11-16.md`.

- [x] AI-CONTEXT-01 — Ampliar conhecimento curado e validar perguntas de produto, limites e perfis.
- [x] AI-CONTEXT-02 — Aplicação exclusiva da API, resposta Gemini real e preservação confirmadas.

**✅ 2026-11-16 — AI-UI-09 concluída (100% da aplicação das quatro melhorias).** Somente Web de `330d5ff` construída/recriada em 8086. Smoke real de gestos/atlas/chat/modo discreto/rascunho aprovado, zero POST do assistente/erros de página/CSP. API/DB/Mailhog/volumes, contagens e `.env` preservados, zero scans; sem escrita de negócio ou Gemini adicional. Backup e artefatos brutos locais. Histórico da implementação abaixo preservado; relatório `QA_VUVU_FLUIDEZ_2026-11-16.md`.

**✅ 2026-11-16 — AI-UI-08: quatro melhorias implementadas (100% do código; aplicação principal em fechamento).** Entrada/saída do chat, olhar suave, reações confirmadas e modo discreto. Web 690/690, contraste 132/132, build e navegador/axe 16/16. Sem backend, novas chamadas Gemini ou artefatos de QA publicados. ADR-065 e `QA_VUVU_FLUIDEZ_2026-11-16.md` registram os limites e a cadência medida.

- [x] AI-UI-08 — Quatro melhorias autorizadas, com validação de falhas parciais e isolamento de sessão.
- [x] AI-UI-09 — Aplicação exclusiva da Web e conferência de preservação/smoke real concluídas.

**✅ 2026-11-16 — AI-UI-07 concluída (100%).** Após autorização do usuário, somente Web atualizada em `localhost:8086` com a Vuvu de `6e7e467`. Gestos, atlas e painel conferidos com navegador/sessão efêmera; zero POST ao assistente e zero erros de página/CSP. Web/API HTTP 200. API/DB/Mailhog/volumes, contagens e `.env` preservados; imagem anterior somente local. Sem seed/reset ou artefato de QA publicado. Detalhes em `QA_VUVU_INTERACOES_2026-11-16.md`.

- [x] AI-UI-07 — Aplicação autorizada exclusivamente do frontend principal e verificação de preservação.

**✅ 2026-11-16 — AI-UI-06 concluída (100%).** Vuvu com posição por arraste/teclado, sem passeio/pausa, six seven por duplo clique/Shift+Enter e chat compacto. Origem, sugestões, atalhos, sessão e privacidade preservados. Web 677/677, contraste 132/132, build e navegador/axe 11/11. Atlas original sem edição, somente branch visual; sem backend ou deploy principal. Ver `docs/QA_VUVU_INTERACOES_2026-11-16.md`.

- [x] AI-UI-06 — Interações solicitadas e limpeza visual, com testes de mouse/toque/teclado, preferências e responsividade.

**✅ 2026-11-16 — PR #77 e propagação visual concluídos (100%; 4/4 entregas).** Oito comentários conferidos; API/Web na feature 922/659 e na Vuvu 923/671, contraste 132/132 e builds aprovados. Merge visual `f31b678` mantém atlas, código visual e personalidade, com as novas regras de produto/privacidade. Duas branches publicadas como iannxz; dev e ambiente principal preservados. Nova aprovação humana permanece pendente. Histórico intermediário abaixo preservado; matriz em `docs/REVISAO_PR77_2026-11-16.md`.

- [ ] PR77-FUT-01 — Acompanhar a espera intermitente no teste de Security Graph do detalhe SAST/SCA sob execução concorrente: uma falha inicial; focal 7/7 e repetição completa com dois processos 671/671, sem alterar fonte ou teste.

**✅ 2026-11-16 — Pedidos do PR #77 implementados, validados e publicados na feature (100% das correções; propagação visual em fechamento).** Oito comentários conferidos em `docs/REVISAO_PR77_2026-11-16.md`: 29 tópicos de produto, 74 artefatos fora do índice com cópias locais preservadas, configuração concreta privada. API check 922/922 (58 suítes), Web check 659/659 e contraste 132/132; builds e smoke por três perfis aprovados. Uma chamada Gemini real HTTP 200 confirmou governança de aceite/SLA. Dev e6a445c incorporada sem conflitos; sem seed/reset, schema, dependências, guias protegidos ou deploy no ambiente principal. EACCES inicial do QA resolvido exclusivamente na imagem local de testes. Histórico anterior de execução abaixo preservado.

> **v4 · 2026-08-03.** Substitui a versão por sprints com divisão por pessoa (Rafael/Guilherme/Iann). Agora é **fase e checkpoint**, execução solo-delegada.
> Estimativas em horas-equivalentes — servem para dimensionar risco e revisão, não para prever o tempo do agente.
> **Entrega: 25/10/2026.**

## Status

**🚧 2026-11-23 — Atmosferas 3D por seção (ADR-060, D20).** Branch `feat/atmosfera-3d` a partir da `dev` @ `effd32a`.

- Nebulosa no Dashboard, relevo com radar e pings no monitoramento, ASCII no trabalho técnico e nada em formulários. Crossfade de 0,8 s.
- Modo apresentação do Dashboard.
- Risco real (Dashboard, Remediação, Threat Intel).
- Pôster em canvas 2D com movimento reduzido, no celular, sem WebGL2 e em "Pausar animações".
- Laboratório `/lab-3d` só em desenvolvimento.

Validado na stack Docker (:8086) logado como ADMIN: atmosfera certa em cada seção, crossfade com a camada anterior removida, apresentação em tela cheia com teto de 0,32, pôsteres com movimento reduzido e tema claro.

Segunda rodada (D21): web **725/727**. As 2 falhas são do `findings-table.test.tsx`, que estava fora do git antes desta branch e não entra nela. Lint 0 erros, contraste OK, build OK (three só em chunk lazy). E2E `exposure-graph` 3/3. `cybergraph` passa caso a caso, com a instabilidade ATM-FUT-06 que já existia.

- [ ] ATM-FUT-01 — ✅ parcial (2026-11-23): na RTX 3060 Ti do Rafael a página fica a 240 fps em todos os cenários (p95 4,3 ms; `docs/evidencias/atmosfera-3d/`). **Falta** medir numa GPU integrada (Iris Xe).
- [x] ATM-FUT-02 — ✅ 2026-11-23 (D21.5): teto do claro de 0,24 para 0,32 e traço/partícula mais grossos.
- [x] ATM-FUT-03 — ✅ 2026-11-23, substituída (D21.3): o mapa 3D não é refeito. O grafo 2D recebeu acabamento (halos, ping, pacotes, palco com radar) e a atmosfera some na aba do mapa. ~~Refazer o mapa 3D na linguagem nova.~~
- [x] ATM-FUT-04 — ✅ 2026-11-23 (D21.4): Aplicações publica a superfície de exposição; Projetos fica neutro por decisão.
- [x] ATM-FUT-05 — ✅ 2026-11-23 (D21.1): Exposure Graph, SLA, Aprovações e Filas tinham ficado sem fundo. Formulários ganham o ASCII parado e o Exposure Graph o relevo.
- [x] ATM-FUT-06 — ✅ 2026-11-28 (`fix/e2e-cybergraph-estavel`): a causa era o limite por usuário, não os sensores (o banco mostrou achados, ativos e sensores fechados no COMPLETED). Com os casos em sequência, `findings`/`sensors`/`assets` voltavam 429 (9 vezes numa rodada); o teste seguia com a resposta 429 e o grafo só se completava na nova tentativa do React Query (16 → 33 nós). `abrirCyberGraph` agora espera a resposta OK das três. Três rodadas seguidas: 27/27. ~~E2E `cybergraph.spec.ts` instável (CG-02/CG-06 alternam): o scan simulado chega a COMPLETED mas os sensores seguem acrescentando nós.~~

**✅ 2026-10-23 — Issue #51: Etapa 4 concluída (100% do recorte; aprovada com ressalvas).** Merge `origin/dev` em `9f7e23a`; Etapas 2–4 consolidadas em um commit local separado, sem push. Os três outputs das Issues #19/#20 ficaram fora. Fila administrativa, autorização ADMIN atual, decisões e convites concluídos. Build, lint focal, Prisma validate/generate e Jest completo passaram: **57/57 suítes, 995/995 testes, 454,05 s**. Coverage dos quatro services: 88,26% statements, 68,49% branches, 96,77% functions, 95,03% lines. `npm run check` ainda falha no lint por dois imports anteriores antes do Jest; execução completa separada passou. [Ownership e ressalvas](SECURITY-AUTH-ETAPA-4.md).

**✅ 2026-10-23 — Issue #51: Etapa 3 concluída (100% do recorte).** Endpoints públicos, Turnstile fail-closed, limites independentes e wiring lazy concluídos. Build aprovado; Jest completo **53/53 suítes, 960/960 testes**. Cobertura agregada dos três services do recorte: 91,52% statements, 80% branches, 93,33% functions e 94,87% lines. `npm run check` ainda para antes do Jest por dois imports antigos em `vulnerability.service.ts:46`; suíte completa passou separadamente. Smoke MailHog 11/11 em duas rodadas, total de 24 mensagens confirmado. Cloudflare real não exercitada. No fechamento da Etapa 3, merge ainda aberto; concluído depois na Etapa 4 em `9f7e23a`. [Relatório/ownership](SECURITY-AUTH-ETAPA-3.md).

**✅ 2026-10-22 — Issue #51: Etapa 2 concluída (100% do recorte).** Build, lint focal, Prisma validate/generate e MySQL descartável aprovados; API completa **46/46 suítes, 844/844 testes**. `npm run check` permanece bloqueado por dois imports antigos em `vulnerability.service.ts:45`, sem executar Jest nesse script. Implementação não adiciona endpoints nem inicia ativação. Detalhes, ownership e limites em [relatório](SECURITY-AUTH-ETAPA-2.md). Pronta para revisão/consolidação, sem commit/push.

**✅ 2026-10-22 — Consolidação local da Issue #51.** Commit das Etapas 0, 1 e 1.1 autorizado pelo usuário, limitado aos 20 arquivos da entrega; os seis arquivos alheios anteriores permanecem fora. Esse registro descreve o estado no momento da consolidação; a Etapa 2 foi concluída depois no marco acima. Resultados e pendências do hardening preservados abaixo.

**✅ 2026-10-22 — Issue #51: Etapa 1.1 concluída (100% do hardening).** Seis estados e prazos de 7/30/7 dias, reserva liberada nos três estados terminais, collation igual a User.email, recuperação e rotação/revogação dos slots com lock/CAS. Migration incremental preserva a inicial e os dados anteriores; testes somente em MySQL descartável. Domínio 112/112 e regressões Auth/User/Company/Subscription 32/32; Prisma/build/lint focal aprovados. Check global permanece bloqueado pelos dois imports antigos; suíte global não reexecutada. A decisão (ADR-047 no registro original, hoje ADR-057) e [relatório](SECURITY-AUTH-ETAPAS-0-1.md) detalham garantias e limites. Naquele marco, ainda não havia endpoints, envio de e-mail ou criação de User; a verificação por e-mail foi entregue na Etapa 2 posterior.

**✅ 2026-10-22 — Issue #51: fundação Security/Auth (100% das Etapas 0–1; 2/2 deste recorte).** Base sincronizada com `origin/dev` em `28c48ef`, arquivos anteriores preservados. Quatro tabelas novas, reserva de e-mail ativa com UNIQUE+CHECK, histórico anônimo separado do AuditLog, hashes/validade/uso de tokens e primitivas de CAS/transação. Migration somente em banco descartável; três Users, RefreshToken e AuditLog anteriores preservados. Baseline focal 32/32, domínio 49/49, Prisma/build/lint focal aprovados. Suíte completa 692/697; cinco falhas DAST ambientais/configuração local passaram na repetição das duas suítes (104/104) fora do sandbox com timeout padrão. Gate global segue bloqueado pelos dois imports anteriores de `vulnerability.service.ts:45`. Nenhum fluxo público novo, User criado pelo domínio ou mudança de register/onboarding. [Relatório](SECURITY-AUTH-ETAPAS-0-1.md) e decisão hoje no ADR-057 (ADR-047 no registro original); sem commit/push.

- [x] **SEC-AUTH-0:** preflight e baseline isolada da Issue #51.
- [x] **SEC-AUTH-1:** fundação AccessRequest, tokens, convite, eventos, constraints e testes concorrentes das primitivas.
- [x] **SEC-AUTH-1.1:** hardening de lifecycle, collation, reserva, recuperação e tokens, com matriz independente de estados, concorrência, rollback e upgrade real.
- [x] **SEC-AUTH-LIFECYCLE:** política inicialmente adiada resolvida na Etapa 1.1: EXPIRED/ACTIVATED terminais, reserva liberada e histórico mantido; APPROVED reserva apenas até encerramento, com convite reemitível dentro de sua janela. Rotação/revogação disponíveis nas primitivas.
- [x] **SEC-AUTH-2 — verificação por e-mail:** serviço, configuração, adapter, factory e testes concluídos; 844/844 em 46 suítes.
- [x] **SEC-AUTH-3:** endpoints HTTP para pedido, reenvio e confirmação com CAPTCHA e rate limits independentes; suíte completa 960/960 e build aprovados. [Relatório](SECURITY-AUTH-ETAPA-3.md).
- [x] **SEC-AUTH-4:** fila e revisão administrativa, decisões e emissão/reenvio de convites concluídos; 995/995 na suíte completa. [Relatório](SECURITY-AUTH-ETAPA-4.md).
- [x] **SEC-AUTH-5:** validação pública e ativação atômica do convite concluídas em 2026-11-17, aprovadas com ressalvas: focais 36/36, domínio 23/23 e full API 70/70 suítes, 1152/1152 (antes dos dois testes adicionais). [Resultados e ressalvas](SECURITY-AUTH-ETAPA-5.md).
- [x] **SEC-AUTH-6 / ORQUESTRACAO:** integrar solicitação/verificação, ativação e revisão ADMIN na interface web; concluída em 2026-11-18, aprovada com ressalvas. [Relatório](SECURITY-AUTH-ETAPA-6.md).
- [x] **SEC-AUTH-7:** implementação e validação local com ressalvas concluídas em 2026-11-25. API final: reteste HTTP 1/1 suíte, 9/9, Jest exit 0/Docker 0; 21/21 suítes e 339/339 testes distintos; build/TSC/Prisma/lint focal/migrations 23/23 passaram. Web pós-`dev` 124/125, falha reproduzida na base pura igual à `dev`; Compose DEV/real PASS. Ressalvas: lint global com dois args unused herdados e 12 npm advisories; SMTP externo, Turnstile em produção e deploy não executados. Rastreabilidade remota: [PR #83](https://github.com/guimunizzz/Vulnera-TCC/pull/83). [Registro](SECURITY-AUTH-ETAPA-7.md).
- [ ] **SEC-AUTH-7+:** trabalho operacional remanescente e follow-ups após avaliação da Etapa 7.

**🚧 2026-11-18 — Fila BullMQ com worker desacoplável e scans DAST agendados (ADR-056, issue #76).** Branches `feat/fila-fase0-adr` a `feat/fila-fase6-docs`, empilhadas a partir da `dev` @ `95f3252`. O padrão continua `QUEUE_DRIVER=memory` (comportamento de antes); `bullmq` é opt-in.

- [x] FILA-00 — ADR-056 e texto revisado da issue #76 (fora do git). Investigação: fila DAST em memória, findings idempotentes por `@@unique`, visibilidade de scans por requester, simulado fora das métricas só pela promoção.
- [x] FILA-01 — Schema aditivo: `DastScan.companyId/applicationId/projectId/trigger/scheduleId`, autorização DAST na `Application`, `ScanSchedule`. Scan manual aceita `applicationId`/`projectId` com `companyId` derivado. API 878/878.
- [x] FILA-02 — Redis `redis:8.8.4-alpine` (AGPLv3) com senha, AOF, `noeviction`, sem porta; `JobQueue` com motores `memory`/`bullmq`; `src/worker.ts` e `npm run worker`. Validado no compose (sem senha = NOAUTH). API 885/885.
- [x] FILA-03 — Threat Intel no BullMQ: scheduler `threat-intel-sync`, manual como job, retry só transitório, falhas retidas; exceção no meio da execução fecha o `ThreatSyncRun` como FAILED. Validado no compose com fontes reais. API 893/893.
- [x] FILA-04 — Fila DAST no BullMQ: `jobId = scanId`, tomada atômica, `attempts: 1`, `maxStalledCount: 0`, recuperação no boot pelo worker, 503 `QUEUE_UNAVAILABLE`. Validado no compose com scans **simulados**. API 904/904.
- [ ] FILA-04b — ⚠️ Validar scan **REAL** pela fila `bullmq` (alvo a escolher; o Rafael fará depois).
- [ ] FILA-04c — Decidir se o padrão de `QUEUE_DRIVER` passa a ser `bullmq` (pendente; hoje `memory`).
- [~] FILA-05 — Scans agendados: API de autorização do alvo e de `ScanSchedule` (`/api/applications/:id/dast-authorization`, `/dast-schedules`), reconciliador `dast-schedule:<id>`, reconferência no disparo com `lastOutcome`, notificação e AuditLog. Suíte da API **917/917** (62 suítes, 2026-11-19, inclui os testes de tenancy A×B, autorização vencida/host diferente, REAL com falha → FAILED, reconciliador idempotente e simulado fora das métricas); validada no compose em 2026-11-19 com `bullmq`, modo SIMULADO: o agendamento disparou no minuto exato (São Paulo) e gerou scan `trigger=SCHEDULED` com tenant preenchido até COMPLETED; com a autorização revogada depois do cadastro, o disparo não criou scan (`lastOutcome=AUTHORIZATION_MISSING`, notificação e AuditLog); editar sem autorização devolve 422; o restart mantém 1 scheduler (sem duplicar) e remover o agendamento tira o scheduler do Redis. Tela web pendente (FILA-05b).
- [~] FILA-05b — Tela web `/agendamentos` (2026-11-19, branch `feat/fila-fase7-agendamentos-web`): item "Agendamentos" com selo NEW no menu (o selo de todos os itens novos passou para o canto do ícone, para nenhum rótulo ser cortado), lista em português ("Toda segunda às 03:00 (horário de Brasília)", próximo disparo lido do scheduler, autorização, última execução com link para o scan), pausar sem apagar, editar (só quando rodar), remover com confirmação, aviso quando QUEUE_DRIVER=memory, formulário em 4 passos com autorização do alvo no próprio formulário e prévia da frequência, e tour guiado. Backend novo: `GET /api/dast-schedules` e `/api/dast-schedules/targets`. Web **675/675**, API **919/919**. Verificado no navegador: tour, estado vazio, formulário e bloqueios; **não** verificado pelo navegador: registrar autorização e salvar um agendamento (a declaração de autorização fica com o Rafael). Acréscimos de 2026-11-19: agendamento **só por URL** (sem aplicação nem projeto, visível ao time, autorização só confirmada na criação; migration `schedule_by_url`) e quadro **"Próximos scans agendados"** na tela de DAST. API **923/923**, web **680/680** (com falhas intermitentes de tempo em testes não relacionados, que passam isolados). Verificado no navegador: quadro do DAST com o agendamento real do Rafael, modo URL do formulário e numeração dos passos; o agendamento real do Rafael disparou e gerou scan. Em aberto: caminho no host autorizado e frequências extras.
- [~] FILA-06 — Integração de 2026-11-19 (branch `feat/fila-bullmq-integracao`): "Rodar agora", histórico do agendamento com novos/resolvidos/persistentes por fingerprint, painel `/admin/filas` para ADMIN (sem reprocessar scan DAST com falha), monitor de SLA diário às 08:00 (avisos "vence em até 3 dias" e "vencida" no sino) e correção de bugs antigos (fase do scan cancelado, trava atômica "1 scan por alvo", lint). Validado: testes de risco API **123/123** (dast, agendamentos, SLA, painel, fila, watchdog), web direcionados **40/40**, lint da API com 0 erros. **Suítes completas da API e do web não rodaram** (interrompidas por falta de memória da máquina). Pendências: resumo do SLA pode repetir avisos quando o conjunto muda (deduplicação exata exige migration); "Rodar agora" sem confirmação extra para agendamento REAL.
- [ ] FILA-FUT-01 — Rescan de verificação quando a vulnerabilidade é marcada como corrigida.
- [ ] FILA-FUT-02 — Monitor de SLA, métricas periódicas e resumo semanal por e-mail. ✅ 2026-11-28 (`feat/resumo-email`), parte do e-mail: resumo **opt-in por usuário** (desligado por padrão, interruptor no sino) ao fim de cada execução do monitor de SLA e da sync da Threat Intel, um e-mail por pessoa por execução (não semanal). Validação: DIG-01..06, TI-SYN-07, sino DIG-WEB-01, todas as branches da banca integradas (API 1418/1418, web 875/875) e, na stack, o monitor real com 82 vulnerabilidades no prazo gravou 11 resumos no sino e mandou **um** e-mail ao MailHog, só para quem ligou. ⚠️ O `docker-compose.yml` padrão não configura SMTP e roda com `NODE_ENV=production` (que exige TLS): sem o overlay de desenvolvimento, o resumo fica desligado e vira aviso no log. Métricas periódicas continuam pendentes. Ao mesclar com a adesão unificada, filtrar `deactivatedAt: null` em `EmailDigestRepository.destinatarios`.
- [ ] FILA-FUT-03 — Relatórios PDF em background.
- [ ] FILA-FUT-04 — Bull Board protegido por ADMIN.
- [ ] FILA-FUT-05 — Worker em container separado, com o `docker.sock` saindo da API; banner DAST lendo o estado pelo Redis (`QueueEvents`).
- [x] FILA-FUT-06 — ✅ 2026-11-19 (`dbf9eff`, conferido em 2026-11-28): `createIfTargetFree` faz o `SELECT … FOR UPDATE` e o INSERT na mesma transação RepeatableRead (índice `status, targetUrl`; deadlock entre as duas tentativas é repetido até 3 vezes); DAST-LIFE-06 prova duas criações simultâneas → uma 201 e uma 409. ~~Lock atômico "1 scan por alvo" (hoje é verificar-e-criar).~~
- [x] FILA-FUT-07 — ✅ 2026-11-19 (`2d74448`, conferido em 2026-11-28): progresso e término gravam com `updateIfRunning` (condição de status no próprio UPDATE); DAST-LIFE-05 cancela no meio da demonstração e confere status e fase CANCELLED. ~~Gravação de progresso tardia deixa scan CANCELLED com fase `SIMULATED`/100%.~~
- [ ] FILA-FUT-08 — Mobile (fila e agendamentos fora desta entrega).

**✅ 2026-11-16 — Landing: terreno topográfico em 3D nos atos 3–5 (ADR-055) e conteúdo conferido no código.** Branch `feat/landing-pintura` (a partir da `dev` @ `e6a445c`). A cena narrativa mantém os seis atos; os atos 0–2 ficaram mais densos (célula 12 × 18 px) e, no ato 3, a grade de caracteres inclina e vira um **terreno 3D**: os glifos de falha saltam para quatro montes por severidade, a correção desce a encosta em faixa verde e o monte afunda, e o clique no fundo dispara um ping de scanner, que revela falhas no ASCII e corre pelo relevo. A história segue até o rodapé (epílogo, progresso 5 → 6): uma rede de nós nasce sobre a planície, a câmera orbita e o horizonte amanhece; um nó flutua sobre cada monte, ligado aos glifos dele, e pulsos, sonar e varredura de luz animam mesmo com a página parada. O material foi escolhido pelo Rafael depois de comparar pintura (ADR-054, substituído), grafo e terreno na própria página; os dois descartados e o `?cena=` foram removidos. As seções passaram a afirmar só o que o produto faz: saiu "IA para Findings" (ADR-017) e entraram DAST com OWASP ZAP (com o limite dito na página), importação SAST/SCA, Threat Intel, visão unificada e Exposure Graph. Validação: lint 0 erros, contraste OK, vitest **644/646** (as 2 falhas estão em `findings-table.test.tsx`, arquivo não rastreado fora desta branch), e2e `landing.spec.ts` 7/7 e `acessibilidade.spec.ts` 4/4 no container `:8086`, `vite build` OK. Desempenho numa **RTX 3060 Ti** (1440 × 900, build de produção): 60 fps parado, 59,6 fps rolando a virada, 58,6 fps rolando a página (medição aquecida), 0 long tasks; bundle inicial 492,77 → 492,80 kB e chunk lazy da cena 15,61 → 45,91 kB. ⚠️ **Não medido em GPU integrada classe Iris Xe** (indisponível na sessão). Ver `docs/LANDING_NARRATIVA.md` §12, `docs/COMO_FUNCIONA_O_FUNDO.md`, `docs/evidencias/landing-terreno/` e `output/landing-pintura/RELATORIO.md`.

**✅ 2026-11-16 — Landing: três materiais para os atos 3–5 (comparação encerrada: ficou o terreno, ver a entrada acima).** Branch `feat/landing-pintura`. O Rafael não ficou convencido da pintura e pediu para explorar mais o three.js. A cena ganhou dois materiais 3D — **terreno** (mapa topográfico do risco, agora o padrão) e **grafo** (nós e arestas no espaço) — ao lado da pintura, escolhidos por `?cena=` na URL. Mesmo roteiro, mesma virada, mesmo pôster de fallback; a tinta também ganhou massas, cerdas, mistura molhada e relevo. Validação: lint 0 erros, contraste OK, vitest **654/656** (as 2 falhas seguem em `findings-table.test.tsx`, arquivo não rastreado fora da branch), e2e `landing.spec.ts` **10/10** no container `:8086` (inclui os três materiais). RTX 3060 Ti, build de produção: 60 fps parado, ~58 fps rolando a virada, 0 long tasks nos três. ⚠️ Continua **sem medição em Iris Xe**. Ver `docs/LANDING_NARRATIVA.md` §11.

- [x] LP-FUT-05 — ✅ 2026-11-16: material escolhido (terreno, ADR-055); `?cena=`, grafo e pintura removidos; regra de câmera do roteiro revista. ~~Decidir o material dos atos 3–5 (terreno, grafo ou pintura).~~
- [ ] LP-FUT-06 — Pôster de fallback dos atos 3–5 mostrando o terreno (hoje é ASCII): celular e movimento reduzido não veem o material final.

**✅ 2026-11-15 — Landing: do ASCII para a pintura (ADR-054) e conteúdo conferido no código.** Branch `feat/landing-pintura` (a partir da `dev` @ `e6a445c`). A cena narrativa mantém os seis atos e troca de material no ato 3: atos 0–2 em ASCII mais denso (célula 12 × 18 px, fonte a 13 px) e atos 3–5 em pintura (~6.500 pinceladas num campo de fluxo, camada de tinta em ping-pong no módulo novo `src/three/acumulacao.ts`, halos e granulado), com degraus de qualidade automáticos e pôster ASCII como fallback. As seções passaram a afirmar só o que o produto faz: saiu "IA para Findings" (ADR-017) e entraram DAST com OWASP ZAP (com o limite dito na página), importação SAST/SCA, Threat Intel, visão unificada e Exposure Graph. Validação: lint 0 erros, contraste OK, vitest **641/643** (as 2 falhas estão em `findings-table.test.tsx`, arquivo não rastreado fora desta branch), e2e `landing.spec.ts` 7/7 e `acessibilidade.spec.ts` 4/4 no container `:8086`, `vite build` OK. Desempenho numa **RTX 3060 Ti** (1440 × 900, build de produção): 60 fps parado, 57,5 fps rolando a virada, 59,5 fps rolando a página, 0 long tasks; bundle inicial 492,77 → 492,80 kB e chunk lazy da cena 15,61 → 30,36 kB. ⚠️ **Não medido em GPU integrada classe Iris Xe** (indisponível na sessão). Ver `docs/LANDING_NARRATIVA.md` §10, `docs/COMO_FUNCIONA_O_FUNDO.md`, `docs/evidencias/landing-pintura/` e `output/landing-pintura/RELATORIO.md`.

- [ ] LP-FUT-01 — Medir o terreno numa GPU integrada classe Iris Xe (`node output/landing-pintura/medir.cjs http://localhost:8086`) e ajustar `TERRENO.qualidade` se não chegar a 55 fps rolando.
- [x] LP-FUT-02 — ✅ 2026-11-16: diagnosticado. O intervalo de ~200 ms é custo de primeira passada do Chrome com perfil vazio (igual com a cena desligada, some na segunda passada no mesmo navegador); não é da página. `medir.cjs` passou a aquecer antes de medir. Ver `docs/LANDING_NARRATIVA.md` §12.8. ~~Investigar o intervalo de ~200 ms na primeira vez que a região depois de "Recursos" entra na tela.~~
- [ ] LP-FUT-03 — Seção Demo com capturas reais do produto (hoje é uma prévia interativa com dados fictícios).
- [ ] LP-FUT-04 — Ligar os planos da landing em `GET /api/plans` (TODO em `pricing.tsx`; hoje espelham o seed à mão).

**🚧 2026-11-16 — Atendimento do PR #77.** Limpeza de 74 artefatos do índice concluída, preservando hashes/cópias locais e fontes de testes. Resumo histórico manual realocado para docs e links atualizados; padrões de output/cobertura/temporários adicionados ao `.gitignore`. Restam contexto de produto, configuração privada do modelo, checks e publicação nas branches correspondentes. Nenhum deploy ou alteração de dados de negócio nesta revisão.

- [x] PR77-01 — Limpeza do versionamento sem apagar as evidências locais nem os testes de código.
- [x] PR77-02 — Curadoria de 29 tópicos (12 novos), com rastreabilidade e diferenças de documentos antigos registradas. Até três tópicos/6.000 caracteres, permissões mantidas; focal API 75/75.
- [x] PR77-03 — Modelo real omitido da versão pública atual; campos vazios nos exemplos, fixture sintética e fallback se a resposta reproduzir a configuração privada. Histórico anterior preservado; focal API 60/60.
- [x] PR77-04 — Oito pedidos conferidos, checks/builds aprovados e publicação nas duas branches com merge preservando a Vuvu; aprovação do revisor é etapa externa.

**✅ 2026-11-15 — Vuvu entregue (100%; 6/6 checkpoints).** `refactor/assistant-ui`, base `63c4696`: atlas original/estados, painel responsivo, voz autorizada e apresentação local. API **906/906**, focal final **59/59**, Web **671/671**, contraste **132/132**, focal pós-ajustes **48/48**, builds e navegador/CSP **10/10**. Aplicação em 8086 autorizada e concluída após conferir zero scans ativos; smoke real pelo navegador comprovou Gemini/Vuvu, atlas e zero erros. Banco/Mailhog, volumes e contagens de negócio preservados. Backups de imagens apenas locais; nenhum merge na dev/agent-ai. Relatório [QA_VUVU_UI_2026-11-15.md](QA_VUVU_UI_2026-11-15.md), com capturas fictícias. Registros intermediários abaixo são históricos e estão concluídos.

- [x] AI-UI-01..05 — Direção, implementação, acessibilidade, validação/documentação e aplicação local autorizada.
- [ ] AI-UI-FUT-01 — Avaliar entrega otimizada do atlas (atual original PNG de 1,9 MB), preservando a arte e somente se medição justificar.
- [ ] AI-UI-FUT-02 — Complementar com aparelho móvel/leitor de tela físicos e uso prolongado.

**🚧 2026-11-15 — Vuvu implementada, em fechamento.** Personagem e personalidade fornecidas pelo usuário; aplicação da voz ao Gemini autorizada explicitamente. Nova apresentação contextual, nove animações e 16 olhares; identidade também no fallback local. API completa Linux **906/906**, Web **671/671**, contraste **132/132**, builds e 10 cenários de navegador aprovados. Refinamento final de altura/rolagem para texto ampliado em repetição focal/visual. Prévia isolada e containers principais preservados. Registro histórico AI-UI-00 abaixo corresponde ao início; a direção está definida.

- [x] AI-UI-01 — Referência Vuvu e direção validadas por prévias; usuário pediu continuar.
- [x] AI-UI-02 — Visual, reações e personalidade autorizada implementados.
- [x] AI-UI-03..05 — Fechar conferência ampliada, documentação e entrega (fechamento acima).

**✅ 2026-11-15 — AI-UI-00, plano do novo visual preparado (100% do planejamento; implementação pendente).** Branch local `refactor/assistant-ui`, originada da `feature/agent-ai` em `63c4696`. Plano em [ASSISTENTE_VISUAL_PLANO.md](ASSISTENTE_VISUAL_PLANO.md) com direção/prévia, implementação, responsividade/acessibilidade, regressões e entrega. Preferência do usuário pendente; sem alteração de produto ou runtime.

- [x] AI-UI-00 — Branch e planejamento da refatoração visual.
- [x] AI-UI-01 — Definir direção visual e revisar comparativo desktop/celular.
- [x] AI-UI-02 — Implementar mascote, botão, painel e estados conforme a direção escolhida.
- [x] AI-UI-03 — Validar responsividade e acessibilidade.
- [x] AI-UI-04 — Executar checks/build e smoke dos fluxos preservados.
- [x] AI-UI-05 — Documentar resultados, revisar diff e preparar PR para a base adequada.

**✅ 2026-11-15 — INT-AI-04E, instruções nos `.env.example` (100%).** Modelo da raiz inclui o fluxo de clone/pull até validação Gemini, preservação de `.env`, distribuição privada da credencial e restart somente sem scans ativos. Modelo da API explica o uso no host e remete ao modelo Docker. Alteração apenas de comentários/docs; padrões local/chave vazia/modelo preservados e Compose validado sem reiniciar serviços. Publicação restrita à `feature/agent-ai`, como `iannxz`.

- [x] INT-AI-04E — Passo a passo nos modelos de ambiente, revisão e publicação na branch atual.

**✅ 2026-11-15 — INT-AI-04D, onboarding de configuração no clone (100%).** `.env.example` da raiz contém apenas valores públicos e chave vazia; README/guia explicam onde copiar, como preservar `.env` existente e a diferença entre Docker e host. Compose validado com o template e ajuda local padrão. Clones/pulls recebem o modelo, enquanto a credencial deve ser fornecida privadamente por instalação. Runtime e `.env` real preservados.

- [x] INT-AI-04D — Template Docker da raiz e instruções reproduzíveis sem versionar a chave.

**✅ 2026-11-15 — INT-AI-04B1, ativação técnica Gemini local concluída (100%).** Chave somente no `.env` ignorado; modelo `modelo configurado privadamente`. Zero scans ativos antes da recriação exclusiva da API, mantendo imagem/volumes e IDs de banco/Web/Mailhog. Provedor HTTP 200/STOP; rota autenticada por token interno efêmero HTTP 200 com `source: gemini`; health/Web HTTP 200. Chave não aparece nos logs da API ou nos arquivos versionados. Nenhuma configuração de cobrança foi alterada. Evidências sanitizadas em `output/agent-ai-dev-merge/` (local e ignorado). Registro anterior INT-AI-04B desdobrado abaixo; a confirmação de gratuidade não é inferida de uma resposta bem-sucedida.

- [x] INT-AI-04B1 — Configuração privada e chamada real Gemini na stack local.
- [ ] INT-AI-04B2 — Responsável confirmar Free Tier e substituir a credencial compartilhada em chat.

**✅ 2026-11-15 — INT-AI-04C, geração dinâmica conferida (100%).** Duas perguntas inéditas à rota real: 2/2 HTTP 200 com `source: gemini` e mensagens distintas do fallback local computado em memória. Analogia de biblioteca recebeu limitação ao domínio; pergunta sobre estados/retrabalho de Projetos recebeu duas frases com os prefixos exclusivos solicitados “Sequência:” e “Retorno:” (777 ms), ausentes do catálogo estático. Smoke autenticado por tokens efêmeros, sem escrita no banco, alteração de runtime ou exposição de credenciais.

- [x] INT-AI-04C — Verificar origem Gemini e adaptação a uma pergunta/formato inéditos contra a ajuda predefinida.

**✅ 2026-11-15 — INT-AI-04A, guia da configuração Gemini gratuita preparado.** Fontes oficiais reconferidas; projeto Free sem faturamento, chave privada, verificação eventual por celular, `.env` na raiz do Compose e recriação da API apenas sem scans ativos. Texto no `modelo configurado privadamente` elegível ao Free Tier; selo Gemini e Usage necessários para comprovar a integração. Nenhum segredo/arquivo privado/cobrança/serviço alterado. Guia em [ASSISTENTE_VULNERA.md](ASSISTENTE_VULNERA.md).

- [x] INT-AI-04A — Requisitos, condições de custo/cartão e passo a passo revisados.
- [ ] INT-AI-04B — Responsável configurar projeto/chave/modelo privadamente e validar Gemini ao vivo; sem ativação automática de faturamento.

**✅ 2026-11-15 — INT-AI-03, QA Docker e correções de acessibilidade (100%).** Builds reais API/Web aprovados, API Linux **905/905** e Web Linux **659/659**, lint/contraste aprovados. Dois defeitos `label-content-name-mismatch` encontrados (assistente e marca de login/cadastro) e corrigidos após autorização, sem mudar o visual ou as ações; teste de roteamento passa a aguardar o portal sem mudar a implementação. Check Web final **659/659**, focal Linux **36/36**, e2e final **7/7** com axe sem regras desativadas. Smoke real por três perfis e seis etapas de importação/triagem/grafo/PDF aprovados em cópia isolada; containers e dados existentes preservados. Relatório [QA_DOCKER_AGENT_AI_2026-11-15.md](QA_DOCKER_AGENT_AI_2026-11-15.md).

- [x] INT-AI-03 — QA Docker complementar, investigação e correção autorizada dos nomes acessíveis.
- [ ] INT-AI-FUT-03 — Avaliar separadamente a lentidão de `chown -R /app` no build Web (106–143 s observados; branch `chore/docker-build-leve` não incorporada nesta rodada).

**✅ 2026-11-15 — Integração preparatória da feature/agent-ai com a dev concluída (100% do escopo de resolução/validação).** Os sete conflitos foram compostos na feature, com ambas as origens no histórico, 30 rotas preservadas e comparação dos arquivos exclusivos. API check no Node 22: **905/905**, lint sem erros; Web check: **659/659**, contraste **132/132**; builds aprovados. Navegador: **12/12** originais + **11 verificações** com login/API reais em bancos descartáveis, sem erros de página/CSP. Contexto novo e imports corrigidos mediante autorização; JavaScript de vulnerabilidades idêntico após remover os imports. ADR-054 distingue o assistente da ADR-048 do grafo. Commits de código `2e2ead6`, `da21fc7`, `05735a7`, todos `iannxz`. Publicação somente da feature; merge na dev/deploy não executados, backups somente locais. Relatório [INTEGRACAO_AGENT_AI_DEV_2026-11-15.md](INTEGRACAO_AGENT_AI_DEV_2026-11-15.md). Marcos parciais abaixo são históricos e foram concluídos por esta entrada.

- [x] INT-AI-02 — Contextos, ADRs, checks/builds/navegador e preparação revisada para publicação da feature.
- [ ] INT-AI-FUT-01 — Revisar e integrar o PR na dev; deploy do ambiente em etapa separada.
- [ ] INT-AI-FUT-02 — Investigar overflow anterior de página a 320 px (340 px com chat fechado/aberto), sem ampliar o escopo desta integração.

**✅ 2026-11-15 — INT-AI-02B: lint API desbloqueado (100% da correção pontual).** Autorizada a remoção exclusiva dos imports não usados `UserEntity`/`UserResponseDTO`; nenhum método alterado. Lint aprovado; suíte integrada 905/905 no Node 22 e Web 659/659. `npm run check` API completo em execução após a correção; fechamento/publicação da integração pendentes.

- [x] INT-AI-02B — Corrigir exclusivamente os dois imports não usados da API após autorização.

**🚧 2026-11-15 — INT-AI-02A implementada e validada no Web.** Assistente reconhece quatro telas novas e oferece três atalhos adicionais, sem remover os antigos ou ampliar permissões. API focal 58/58; Web focal 57/57 e check completo 659/659. Builds aprovados; Chrome com CSP: 12/12 cenários originais e 11 verificações com login/API reais em banco descartável, sem erros. Suíte completa API em repetição no Node 22; decisão sobre dois imports não usados e fechamento documental/publicação pendentes.

- [x] INT-AI-02A — Adaptar contextos SAST/SCA, importação, Threat Intel e Exposure Graph; preservar guards e sessão.

**🚧 2026-11-15 — feature/agent-ai sobre a dev (7/7 conflitos resolvidos; validação final pendente).** Backups somente locais de `69af46c`/`ac96859`; sem rebase/force push ou alteração da dev. Baseline: API 847/847 e Web 614/614; focais após composição: API 47/47 e Web 45/45. Todas as 30 rotas e os arquivos exclusivos de cada lado preservados. Dois imports não usados da API são bloqueio anterior do lint. Contexto de SAST/SCA, Threat Intel e Exposure Graph autorizado pelo usuário; próxima etapa antes de publicar os commits da feature com identidade `iannxz`.

- [x] INT-AI-01 — Preservar referências locais, medir baseline e resolver os sete conflitos combinando funcionalidades.
- [x] INT-AI-02 — Contexto das telas novas, referências ADR sem colisão, checks/builds/navegador e preparação da publicação da feature (concluído no marco final de 15/11).

**✅ 2026-11-15 — Threat Intel: CVEs publicadas contra o inventário de tecnologias, com notificação.** Branch `feat/threat-intel` (sobre a `feat/unified-origin-view`). Inventário por empresa (pacote via OSV, produto via CPE/NVD) que se alimenta do uso como **sugestão** (SBOM importado e fingerprint do DAST); sincronização agendada dentro da API com **NVD, OSV, CISA KEV e FIRST EPSS** (ADR-053 supersede parcialmente o ADR-030); aba "Afeta você" com KEV, EPSS, versão corrigida, triagem e promoção para `Vulnerability` (`THREAT_INTEL`, A06); feed de CVEs publicadas; aba Fontes; **sino de notificações** no topo (CVE nova com CVSS ≥ 7 ou KEV, CVE antiga que entra no KEV; o que já existia ao mapear não notifica). Tenancy nos dois sentidos, 404 para recurso de outra empresa. Validado com fontes **reais** (KEV 1.781, feed do NVD 811 CVEs, SBOM do NodeGoat → 90 CVEs, scan DAST real → sugestão do nginx, NVD fora do ar → PARTIAL com o motivo); a notificação foi mostrada por **simulação controlada e rotulada**. API **847/847**, web **614/614**, lint 0 erros, contraste OK. Ver ADR-053, D19, `docs/THREAT_INTEL.md` e `docs/evidencias/threat-intel/`.

- [ ] TI-FUT-01 — Lock de sincronização no banco para mais de uma instância da API (hoje a flag é por processo).
- [ ] TI-FUT-02 — Notificação por e-mail (MailHog já está no compose) e push mobile para KEV. ✅ 2026-11-28: o e-mail entrou no resumo opt-in (ver FILA-FUT-02; TI-SYN-07 prova o envio pela sync). Push mobile para KEV continua pendente (área do mobile).
- [ ] TI-FUT-03 — Cache dos detalhes do OSV por `modified` (hoje rebusca a cada execução).
- [ ] TI-FUT-04 — Casamento por produto depende de o NVD ter analisado a CVE (`configurations`); avaliar usar o `cpeApplicability`/`affected` novo da API 2.0 ou o CVE Services quando o NVD atrasar.
- [ ] TI-FUT-05 — O SBOM do próprio Vulnera (Trivy sobre o `package-lock.json` gerado localmente) tem **47 vulnerabilidades**: triar e atualizar as dependências (ver `docs/evidencias/threat-intel/`). *2026-11-27: SBOM refeito sobre as imagens e o lockfile do mobile, com outro método (52 + 108 + 35 achados); a triagem continua pendente. Ver `docs/SBOM.md`.*
- [x] TI-FUT-06 — ✅ 2026-11-15: rótulo do menu sem quebra e selo *new* mais estreito (vale também para SAST/SCA). ~~No menu lateral, "Threat Intel" com o selo *new* quebra em duas linhas a 216 px.~~

**🟡 2026-11-17 — Pré-triagem SAST/SCA e guia de geração do relatório.** Branch `feat/sast-sca-pre-triagem`. (1) O **?** da importação virou um passo a passo que monta um comando único por ferramenta × sistema × modo, com ignores (`node_modules`, builds, `.env`; lockfiles mantidos), `PYTHONUTF8=1` no Windows (o Semgrep gravava SARIF vazio por cp1252) e aviso de que o Docker no Windows é ~4× mais lento. (2) **Pré-triagem calculada na leitura**: contexto pelo caminho (produção, teste, fixture, documentação, gerado, script) e sinais de outras fontes — KEV/EPSS do Threat Intel e Vulnerability DAST da mesma aplicação com o mesmo CWE —, com sugestão *falso-positivo* ou *provável vulnerabilidade* só para achados NEW; **Aceitar sugestões** em lote (só NEW, autor = quem clicou, um AuditLog por lote); rascunho de promoção com os sinais e o vetor do NVD quando o relatório não traz. Promoção continua 1 a 1 (RN10). (3) Caminho `\` → `/` antes do fingerprint. No import real do próprio Vulnera (207 achados), 175 recebem sugestão de falso-positivo e 32 ficam em produção. API **872/872**, web **663/663**, tsc/eslint dos arquivos tocados limpos. Sem schema novo. Ver `docs/SAST_SCA.md` §Pré-triagem.

- [ ] CODE-FUT-05 — Usar a confiança da regra (`HIGH/MEDIUM/LOW CONFIDENCE` nas tags do Semgrep) para ordenar e como sinal fraco; hoje as tags só alimentam o CWE.
- [ ] CODE-FUT-06 — Padrões de contexto configuráveis por projeto (pastas de dados próprias, ex.: `uploads/`), além da lista padrão.
- [x] API-FUT-03 — `npm run lint` da API falhava. O erro original (`vulnerability.service.ts:46`) já tinha saído; os 4 restantes foram corrigidos em 2026-11-28 (branch `fix/lint-api`): `no-control-regex` desligado linha a linha em `graph-comment.model.ts` (a regex existe para casar caracteres de controle) e `argsIgnorePattern: "^_"` no `.eslintrc.json` da API, convenção que o código já usava em `memory-job-queue.ts`. Lint 0 erros, `tsc` 0, Jest unitário 456/456.
- [ ] TEST-FUT-01 — O banco `vulnera_test` local estava sem as migrations de 2026-10-31 a 2026-11-15 (SAST/SCA, Threat Intel, sensores DAST): a suíte inteira falhava com "table does not exist". Resolvido com `prisma migrate deploy` usando o `.env.test`; vale um script `test:db:migrate`.

**✅ 2026-11-15 — Visão unificada DAST + SAST + SCA, "Correção não confirmada" e três correções.** Branch `feat/unified-origin-view`. Origem (`sourceType`) vira dimensão em Achados (filtro, faceta, coluna, campo `origem` na busca, buscas salvas e Excel), no painel da aplicação (cartão "Por origem" + fila de triagem do código, só para ADMIN; `null` para CLIENT) e no Exposure Graph (abertas por origem e selo nas mais graves), sem schema novo. CODE-FUT-03: a reimportação sugere reabrir a vulnerabilidade `FIXED` cujo achado continua no relatório importado depois da correção (só na importação mais recente; botão com confirmação, `FIXED → IN_PROGRESS` do ADR-033). Validado com dados **reais** nas três origens (Semgrep e Trivy contra o NodeGoat, scan real do ZAP contra um nginx descartável), pelo navegador, com 0 erros de console. API **823/823**, web **605/605**, lint 0 erros, contraste OK, E2E `exposure-graph` 3/3. Ver D18, `docs/evidencias/visao-unificada/` e `docs/SAST_SCA.md`.

- [x] CODE-FUT-03 — ✅ 2026-11-15 (ver acima e `SAST_SCA.md` §Reimportação).
- [x] API-FUT-01 — ✅ 2026-11-15: `.env.example` e README passam a usar `PORT`, que é o que o código e o compose leem.
- [x] API-FUT-02 — ✅ 2026-11-15: o FX-I-01 aceita `filename` com ou sem aspas (as duas válidas pela RFC 6266); regex conferida contra a saída real do `content-disposition` 2.0.1.
- [x] SG-FUT-09 — ✅ 2026-11-15: causa era o `DOMException` do `AbortSignal.timeout` com `code` numérico 23, que vencia o nome `TimeoutError`; agora só códigos em texto contam e o timeout aparece como "o alvo não respondeu dentro do tempo limite".
- [x] WEB-FUT-10 — ✅ 2026-11-28 (`fix/web-fut-10-seletor-e2e`): o título na tabela de Achados é o cabeçalho da linha (`<th scope="row">`), não um link; o E2E-EXP-07 passou a usar `getByRole("rowheader")` e passou na stack integrada. ~~E2E-EXP-07 (`exposure-remediation.spec.ts`) procura um *link* com o título do finding na tabela de Achados, mas a primeira coluna é `<th scope="row">` em texto.~~
- [ ] WEB-FUT-11 — Achados aberto por link com `applicationId` mostra o id cru no chip ("aplicação = cmw…"), porque o nome só é resolvido pelo autocomplete. Resolver o nome das entidades vindas da URL.

**✅ 2026-11-13 — Importação SAST/SCA (SARIF + CycloneDX).** Branch `feat/sast-sca-ingestion`. O Vulnera importa o relatório que a pipeline já gera (Semgrep, CodeQL, Trivy, Grype...) para um projeto: parser puro de SARIF 2.1.0 e CycloneDX, fingerprint estável, comparação com a importação anterior da mesma ferramenta (novos/continuam/resolvidos), **triagem herdada** na reimportação, promoção para `Vulnerability` com CVSS revisado (RN10, `SAST_IMPORT`/`SCA_IMPORT`, SLA e VRS), dedup entre importações e PDF próprio (falso-positivo fora da lista, mas contado). Telas: item **SAST/SCA** com selo *new* no menu, página global, detalhe e aba no projeto. Tenancy pelo projeto (`companyId` herdado; PENTESTER só nos projetos de que é membro; CLIENT 403). Validado com **Semgrep e Trivy reais** contra OWASP NodeGoat e Juice Shop, incluindo uma correção real no código e a reimportação, tudo pela interface com 0 erros de console. A validação real encontrou e corrigiu: fingerprint `"requires login"` do Semgrep OSS (35 achados viravam 22), títulos, `NSWG-ECO-*`, versão corrigida, CVSS 3.1 × 3.0, SBOM vazio e uma **corrida na triagem** ("Salvar nota" desfazia o status; o mesmo componente do DAST, que também é corrigido). Headers do DAST conferidos contra scanme.nmap.org, badssl.com e demo.owasp-juice.shop. Testes (com a `dev` do PR #71 mesclada): API 818/819 (a falha é o FX-I-01, ver API-FUT-02), web 578/578, build e contraste aprovados. **2ª rodada (2026-11-13):** aba **Security Graph** por importação (aplicação → código/pasta/arquivo e dependências/pacote → achados, sobre o motor 2D do CyberGraph, com falsos-positivos ocultos e interruptor) e **tour guiado** na primeira visita à lista e à importação (Pular tour, Ver tour, lembrado no navegador por usuário); web 591/591 e validação real no navegador com o NodeGoat (0 erros de console). **3ª rodada:** botão **?** ao lado de "Importar relatório" com o guia (fluxo, comandos copiáveis por ferramenta e "bom saber") e passo no tour; correção do "×" de todos os diálogos (`.alvo-estendido` vencia o `absolute`); web 594/594. **4ª rodada — caça de espaçamento:** classes Tailwind fora da escala não geravam CSS e colavam elementos em 29 arquivos (seletor de layout, radar de maturidade e donut sem altura, minimapa sobre a legenda), o topo transbordava a 375 px e dois botões tinham texto colado ("Começar comBASIC"); tudo corrigido, com teste-guarda da escala e caça visual zerada (WEB-FUT-02/08/09); web 596/596. Ver ADR-052, D17, `docs/SAST_SCA.md` e `docs/evidencias/sast-sca/`.

- [x] CODE-FUT-01 — ✅ 2026-11-28 (`feat/ingestao-ci`). Ingestão direta pela CI (token por projeto + `POST` sem sessão), para não depender de upload manual. Model `ProjectIngestToken` (só o SHA-256), criar/listar/revogar só ADMIN, `POST /api/code-imports/ingest` com limite por IP antes do token, 401 uniforme, projeto vindo do token (SEC2), painel na página SAST/SCA e job `sbom` no workflow. Validação: ING-01..06, CI-TOK-01/02, API 1399/1399 na branch e todas as branches da banca integradas (API 1418/1418, web 875/875, `tsc`, lint e build); na stack, token criado, ingestão no projeto do token (com `projectId` no corpo ignorado), token inválido e revogado → 401, lista com último uso e nunca o valor. O job `sbom` do workflow só roda no GitHub (não executado aqui).
- [x] CODE-FUT-02 — ✅ 2026-11-28 (`feat/sbom-osv`). SBOM sem a seção `vulnerabilities` consulta o OSV pelos `purl` (`SbomOsvService`, mesmo cliente da Threat Intel e mesmo fingerprint do parser; flag `SBOM_OSV_LOOKUP`). Validação: OSV-01..05, SBOM-OSV-01/02, CODE-IMP, todas as branches da banca integradas (API 1418/1418, web 875/875, `tsc`, lint e build); na stack, um SBOM `syft` com lodash 4.17.15, minimist 1.2.5 e left-pad virou 6 achados (CVE-2021-44906 crítica no minimist, corrigida em 1.2.6). Fica de fora: NVD por CPE, para componente sem `purl`.
- [x] CODE-FUT-03 — ✅ 2026-11-15. ~~Quando um achado resolvido volta a aparecer e a vulnerabilidade está `FIXED`, sugerir a reabertura (ADR-033), sem fazer sozinho.~~
- [ ] CODE-FUT-04 — Normalizar o prefixo do caminho (ex.: `/src/` do Semgrep em contêiner) por configuração do projeto, para o mesmo arquivo casar entre execuções locais e na CI.
- [x] WEB-FUT-08 — ✅ 2026-11-13: gaps do topo menores abaixo de `sm`; a 375 px a página tem 365 px de largura útil, sem transbordar. ~~A 375 px, o menu do usuário na barra do topo transborda 4 px em **todas** as páginas.~~
- [x] API-FUT-01 — ✅ 2026-11-15. ~~`.env.example` documenta `SERVER_PORT`, mas `server.ts` lê `PORT` (sem ele a API não sobe fora do compose). Alinhar o exemplo ou o código.~~
- [x] API-FUT-02 — ✅ 2026-11-15. ~~`FX-I-01` (exportação Excel) falha em toda instalação limpa: sem lockfile versionado, o `npm install` traz o `content-disposition` 2.x, que omite as aspas de `filename` em nomes simples (a 1.x as punha). O header continua válido (RFC 6266); ajustar o teste ou fixar a versão. O build Docker também faz instalação limpa.~~
- [x] WEB-FUT-09 — ✅ 2026-11-13 (resolvido com o WEB-FUT-02). ~~`seletor-de-layout.tsx` (CyberGraph, Exposure Graph, Security Graph SAST/SCA) usa `gap-0.5` e `p-0.5`, fora da escala do projeto: os botões de layout ficam colados. Mesma família do WEB-FUT-02.~~
- [x] SG-FUT-09 — ✅ 2026-11-15. ~~A mensagem `UNAVAILABLE` do sensor de headers mostra o código cru da falha ("falha de rede ao falar com o alvo (23)"); traduzir timeout de conexão para texto legível.~~

**✅ 2026-11-09 — CyberGraph em layouts 2D + Exposure Graph da empresa (CP-8 v1) com mapa 3D.** Branch `feat/cybergraph-exposure-graph`: sai o modo 3D do CyberGraph do scan; entram os layouts Radial, Estrela, Orgânico e Clusters além do Hierárquico (cálculo puro em `graph-layouts.ts`, sem dependência nova), com transição animada, navegação por setas em cone e botão "Caminho mais crítico". Nova API `GET /companies/me/exposure-graph` (Factory → Controller → Service → Repository, empresa do token, 5 consultas fixas com `companyId`) e tela `/exposure-graph` (ADMIN/CLIENT): grafo empresa → aplicações → categorias OWASP compartilhadas, com os mesmos layouts, e aba "Mapa 3D" da superfície de ataque (altura = abertas, base = criticidade, cor = pior severidade, antena = exposta), imperativa pelo kit `src/three/` (ADR-050) e lazy. API **789/789**; web **559/561** sobre a `dev` (as 2 falhas seguem no `findings-table.test.tsx` não rastreado); E2E `cybergraph.spec.ts` + `exposure-graph.spec.ts` **12/12**; lint 0 erros; contraste OK; build aprovado. Ver ADR-051, `docs/DAST.md` §11.5, `docs/EXPOSURE_REMEDIATION.md` §9 e `docs/evidencias/cybergraph-layouts/`.

**✅ 2026-11-04 — Refactor web-motion-3d (fases 0–6).** Branch `refactor/web-motion-3d`. Uma biblioteca por papel: Motion no produto, GSAP + ScrollTrigger só na landing, CSS nos loops e three.js imperativo pelo kit `src/three/` (gate, host, loop, descarte, paleta por token, atlas ASCII, duas passadas). Saíram R3F/drei, a intro 3D, as partículas e o cursor customizado. A landing ganhou uma cena ASCII narrativa em seis atos, com pôster e gota d'água no clique, e a plataforma, uma atmosfera ASCII (ondas, aurora, brilho, hover, varredura) com teto de opacidade calculado para AA. O código foi dividido por rota, e Dashboard, Aplicações e Projetos receberam o redesenho de `output/ui-redesign-preview/`. Merge de `dev` (menu de acessibilidade) sem conflito pendente: o menu também desliga as cenas, inclusive no alto contraste. Chunk principal de 1.771 → 481 kB; testes de 398 → 526; contraste de 66 → 132 pares (AA + AAA); e2e de acessibilidade 4/4 e CyberGraph 9/9. Ver ADR-050, `docs/FRONTEND_WEB.md`, `docs/LANDING_NARRATIVA.md` e `output/web-motion-3d/FASE-6.md`. Sem alteração de API, schema, permissões ou lockfile manual.

- [ ] WEB-FUT-01 — `pdf-lib` entra estático no chunk de Findings (`use-findings-export.ts` → `lib/pdf/base.ts`, só para `downloadBlob`): mover `downloadBlob` para um módulo sem `pdf-lib` e importar o gerador sob demanda.
- [x] WEB-FUT-02 — ✅ 2026-11-13: caça estática (classes sem regra no CSS gerado) + visual (DOM medido em 90 combinações de rota × papel × largura); 102 ocorrências em 29 arquivos trocadas pela regra do DESIGN_SYSTEM §2.6 e guardadas por `src/test/escala-espacamento.test.ts`. (Parcial em 2026-11-04: corrigidos `py-14` e `gap-14` da landing e o `gap-1.5` dos chips de contexto de risco.) Classes Tailwind fora da escala do projeto (ex.: `w-32`, `h-9`, `gap-1.5`; a escala só tem 0–6, 8, 10, 12, 16, 20, 24, `px` e `touch`) não geram CSS em telas anteriores ao refactor. Levantar e trocar por tokens.
- [ ] WEB-FUT-03 — Rolagem da landing em 48–52 fps com o fundo a 60 fps, e ~45 fps sem canvas: o custo restante é o conteúdo das seções (raster e animações de entrada). Otimizar as seções para chegar perto de 60.
- [ ] WEB-FUT-04 — Medir a cena e a atmosfera em celular e GPU fraca reais. Reavaliar o corte de 768 px: em tablet, os atos 3–5 da landing ficam pouco visíveis.
- [ ] WEB-FUT-05 — Na lista de Projetos, o PENTESTER vê "—" no nome da aplicação (anterior ao refactor; investigar o contrato da listagem para esse papel).
- [x] WEB-FUT-06 — ✅ 2026-11-28: mesma causa do ATM-FUT-06 (429 do limite por usuário); o respiro de 5 s (`a9a0524`) sozinho não bastava. Esperar as respostas OK resolveu: CG-08 verde em três rodadas seguidas. ~~`e2e/cybergraph.spec.ts`: CG-08 falha na suíte inteira por 429 em `/dast/scans/:id/sensors` e passa isolado.~~
- [ ] WEB-FUT-07 — Validar com leitor de tela real (NVDA/VoiceOver) que os canvases decorativos não aparecem e que a troca de rota com varredura não gera anúncio.

**✅ 2026-10-31 — Sensores passivos de headers e certificado SSL/TLS + "só escolher o alvo".** Branch `feat/security-graph`: `DastSensorRun` (status OK/NO_DATA/NOT_APPLICABLE/UNAVAILABLE/ERROR por sensor) e `DastFinding.sensorKey` (migration `20261031000000_add_dast_sensor_runs`); sensores `headers` (1 GET, redirect só na mesma origem) e `ssl` (1 handshake) rodam depois do ZAP no mesmo job; falha vira aviso, nunca dado simulado. `GET /dast/scans/:id/sensors` com regra de dono. Tela: Nova análise com só o alvo + autorização; faixa de sensores na página do scan; certificado no nó do alvo; mensagens de erro legíveis (DNS, porta recusada, timeout, 429 com espera). Também: busca, filtro por severidade, zoom por botões, minimapa opcional, setas no 2D, exportar PNG, qualidade adaptativa e nomes ocultos no 3D, E2E `cybergraph.spec.ts`. Validado com scan **real** pela tela e sensor SSL contra badssl.com. API 748/748, web 425/427 (2 falhas no arquivo não versionado). Ver `DISCOVERY.md`, `DESIGN.md`, `SECURITY.md`.

- [x] SG-FUT-04a — Sensores fingerprint, crt.sh e InternetDB + NVD (IP, portas, CVEs com CVSS) em `DastObservedAsset`, no CyberGraph (2026-10-31, ver `DISCOVERY.md`).
- [x] SG-FUT-08 — Grupos que abrem e fecham com animação nos dois modos; no 3D o grafo começa recolhido como no 2D (2026-10-31, pedido no PR #67).
- [ ] SG-FUT-04b — `applicationId/companyId` no scan para o alerta de divergência de exposição.
- [ ] SG-FUT-05 — Decidir se os sensores passivos (headers, SSL, fingerprint, InternetDB, crt.sh) devem rodar mesmo quando o ZAP falha (hoje um ZAP em `FAILED` encerra o scan antes deles).
- [ ] SG-FUT-06 — crt.sh: cache por domínio e Public Suffix List; cruzar versão do fingerprint com o NVD.
- [ ] SG-FUT-07 — Scan completo contra IP público com CVEs (o ambiente só tem o próprio Vulnera, em rede privada, como alvo autorizado).

**✅ 2026-10-30 — CyberGraph 2D/3D.** Mesma branch: a aba "Grafo 3D" virou **CyberGraph**, com modo 2D em SVG (padrão, sem WebGL; findings agrupados por endpoint em "Findings (N)" que expande), alternância 2D/3D, painel do nó com caminho de exposição, modal de detalhes só leitura com atalho "Triar em Achados", arraste livre de nós nos dois modos com "Restaurar layout" e nomes fixos abaixo dos objetos no 3D (`CSS2DRenderer`). Validado no navegador (mouse real, temas claro/escuro, 375 px). Web 414/416 (as 2 falhas seguem no `findings-table.test.tsx` não rastreado), contraste OK, lint 0 erros, build com `index-*.js` +0,3 kB. Ver ADR-048 (Evolução), `docs/DAST.md` §11.5 e `docs/evidencias/security-graph/` (07–17).

**✅ 2026-10-30 — Grafo 3D do scan DAST (modo de apresentação; Fase 6 da spec do Security Graph, parcial).** Branch `feat/security-graph`: aba "Grafo 3D" no detalhe do scan com Internet → alvo → endpoint → finding a partir dos findings do ZAP. Cena PBR (ambiente procedural, luz de três pontos, sombra suave), bloom HDR, contorno de hover/seleção, partículas de fluxo, destaque de caminho, OrbitControls, teclado e `aria-live`. Lazy, sem dependência nova; um canvas por cena com `forceContextLoss` (vazamento de contexto reproduzido e corrigido). 60 FPS medidos com 24 e 300 nós na máquina de desenvolvimento. Web versionado 405/405 (2 falhas só no `findings-table.test.tsx` não rastreado), contraste 66/66, lint 0 erros (9 avisos anteriores), build aprovado. Ver ADR-048, `docs/DAST.md` §11.5, `docs/evidencias/security-graph/` e `docs/NIGHT_SHIFT_REPORT.md`. Sem alteração de API, schema, RBAC, dependências ou lockfile.

- [ ] SG-FUT-01 — Fases 1–5 da spec do Security Graph (schema, sensores, API de grafo, aba na Aplicação/widget); o CyberGraph (2D e 3D) passa a consumir `GET /dast/scans/:id/graph`, e a faixa de sensores e o alerta de divergência entram quando houver dado real.
- [ ] SG-FUT-03 — CyberGraph: persistir o layout arrastado por scan, se a equipe quiser (o E2E existe em `cybergraph.spec.ts`; a troca 2D/3D virou troca de layout em 2026-11-09).
- [x] ~~SG-FUT-02 — Medir o grafo 3D em GPU integrada e celular real~~ — obsoleto: o modo 3D do CyberGraph saiu em 2026-11-09 (ADR-051). O mapa 3D do Exposure Graph herda a pendência de medição em GPU fraca.
- [x] ~~SG-FUT-04 — Paleta da cena 3D (`features/security-graph/scene/palette.ts`) em hex aproximado: migrar para a leitura de tokens em runtime de `src/three/palette.ts` (como a atmosfera, desde o refactor web-motion-3d) e avaliar montar a cena sobre o kit `src/three/` (hospedeiro, loop, descarte). No merge na `refactor/web-motion-3d` os valores vindos do `dashboard-scene-palette.ts` removido foram copiados sem mudança.~~ — obsoleto: a cena do CyberGraph saiu em 2026-11-09 (ADR-051).

**✅ 2026-10-23 — Assistente Vulnera concluído localmente (7/7 fases, 100% do plano de implementação/validação local).** Disponível em `http://localhost:8086`, modo local. API focal 47/47, web 400/400, contraste 66/66, builds host/Docker e navegador produção 12/12 aprovados; 100% de linhas nos serviços novos, HTTP sintético 13/13, três perfis reais na API e fluxo CLIENT pela UI. Resultado API geral combinado 772/773 (rodada Linux + CVSS corrigido no ambiente): somente assertion anterior do header Excel; `check` API mantém dois imports antigos de lint. Gemini ao vivo pendente de chave/modelo privados, sem chamada Google. Guia [ASSISTENTE_VULNERA.md](ASSISTENTE_VULNERA.md), [evidências](VALIDACAO_ASSISTENTE_2026-10-23.md), ADR-048; histórico e trabalho anterior preservados, sem commit/push/PR.

- [ ] Assistente — responsável preparar projeto Free Tier e chave/modelo privados e executar poucas perguntas manuais para comprovar Gemini ao vivo; não confundir ajuda local com prova do provedor.
- [ ] Fora do assistente — revisar assertion `findings-export.test.ts:176` que exige aspas no filename, incompatível com Express 5.3.0 resolvido pelas faixas atuais; reprodução independente em `docs/VALIDACAO_ASSISTENTE_2026-10-23.md`.
- [ ] Fora do assistente — cabeçalho Conta em 320px continua gerando largura 335px; painel do assistente cabe e não amplia o overflow, conforme QA antes/depois.

**✅ 2026-10-23 — Assistente Vulnera: Fase 0 concluída (1/7 fases, 14% do plano).** Investigação do checkout e plano registrados em [ASSISTENTE_VULNERA_PLANO.md](ASSISTENTE_VULNERA_PLANO.md), com mapa de rotas/perfis, ações, arquivos/dependências, critérios de aceite, configuração proposta e divergências. ADR-048 registra o retorno da IA apenas como orientação; as funcionalidades antigas de geração de findings e IA mobile continuam excluídas. Implementação ainda não iniciada. Branch `feature/agent-ai`; alterações anteriores preservadas, sem commit/push/PR.

- [x] Assistente — Fase 0: investigar e delimitar a integração, incluindo onboarding, relatório DAST, overlays, sessão e Free Tier atual.
- [x] Assistente — Fase 1: 14 tópicos versionados, recuperação PT-BR com continuação limitada, DTOs e nove ações rastreadas até as rotas.
- [x] Assistente — Fase 2: endpoint autenticado, gateway Gemini injetável, ajuda local, limites compartilhados por usuário/globais e configuração backend/Docker; 47/47 focais.
- [x] Assistente — Fase 3: layout autenticado compartilhado, mascote SVG/CSS com movimento/pausas e painel acessível; QA desktop/320px e modais.
- [x] Assistente — Fase 4: contexto normalizado, envio explícito, navegação por ação permitida e isolamento de sessão/resposta tardia; 45/45 focais web.
- [x] Assistente — Fase 5: checks/builds, navegador nos três perfis/temas/larguras, HTTP e UI reais locais; ressalvas da API e ausência de Gemini ao vivo explicitadas.
- [x] Assistente — Fase 6: guia `ASSISTENTE_VULNERA.md`, configuração segura/Free Tier, limites, roteiro de três minutos e documentos vivos sincronizados.
- [x] Preparação do assistente: dependências instaladas por `npm install --package-lock=false`, pois não há lockfile raiz; nenhum manifesto/lockfile alterado. Prisma Client gerado, builds executados.
- [x] Preparação da validação API: criado MySQL de teste isolado em porta 3308 e database `vulnera_test`, com configuração explícita do processo. Endurecimento geral do setup/reconciliação das regras protegidas permanece fora desta feature; banco demo não foi usado na limpeza.

**✅ 2026-10-21 — Referência da duração de transição das abas corrigida (100% desta correção).** Branch `fix/mobile-erro-layout`: adicionado o import de `TAB_TRANSITION_DURATION` em `app/mobile/app/(tabs)/_layout.tsx`, reutilizando a constante de 320 ms já exportada pela barra. Animações e preferência de movimento reduzido preservadas. Comparação TypeScript com o layout original em memória confirmou a remoção exclusiva deste erro (200 → 199 diagnósticos, nenhum novo; zero no layout). `npm run typecheck` e `npm run lint` continuam reprovados por pendências preexistentes: 14 diagnósticos em projeto/conta, 185 em cópias de arquivos web dentro de `output/`, e variáveis `width`/`stage` sem uso. `git diff --check` aprovado. Mobile não possui script `check` nem suíte de testes; validação em aparelho não executada nesta tarefa.

- [x] Corrigir o import ausente que causava `ReferenceError: TAB_TRANSITION_DURATION` nas abas mobile.

- [ ] Mobile — corrigir referências preexistentes a `STAGES`, `DetailField`, `displayDate`, `SectionHeading` e `Ionicons`, além de propriedades inconsistentes em Configurações (`notificationIcon`, `footer`, `wordmark`, `icon`/`title` do estado de push). Podem causar novas falhas ao abrir essas telas.
- [ ] Mobile — revisar a inclusão de cópias web em `output/` no typecheck e as variáveis sem uso `width` no layout e `stage` no detalhe do projeto; fora do escopo desta correção.

**✅ 2026-10-16 — Frontend Docker atualizado para exibir a barra lateral (100%).** Corrigida a divergência entre a validação via Vite e a versão servida em `http://localhost:8086`: reconstruído e recriado somente `web` com `docker compose up -d --build --no-deps web`. HTML/JS/CSS retornam HTTP 200 e contêm a nova marca, grupos e estilos. API/MySQL seguem saudáveis sem reinicialização. Evidência: `output/sidebar-applied/served-check.md`; procedimento registrado em `docs/FRONTEND_WEB.md`.

- [x] Disponibilizar a alteração da barra lateral no frontend Docker acessado pelo Rafael.

**✅ 2026-10-16 — Barra lateral da prévia aplicada (100%).** Branch `refactor/web`: marca VULNERA SECURITY, grupos Visão geral/Operação/Administração, ícones de traço fino e seleção violeta com indicador. Produto alterado somente em `sidebar.tsx`/`sidebar.css`; largura desktop de 216px, Inter local, temas por tokens, rolagem e grupos vazios omitidos. Permissões, destinos, watchlists e navegação no Drawer preservados. **348/348 testes em 32 arquivos**, contraste 66/66, lint sem erros (9 avisos anteriores), build aprovado e **10/10 verificações no navegador**. Evidências: `output/sidebar-applied/`; implementação documentada em `docs/FRONTEND_WEB.md`. As demais telas dos comparativos continuam propostas; sem alteração de API, schema ou dependências.

- [x] Aplicar exclusivamente a barra lateral escolhida na prévia de Dashboard, Aplicações e Projetos.

**✅ 2026-10-16 — Comparativos visuais da área web (100% da exploração; 3/3 telas).** Imagens de antes/depois de Dashboard, Aplicações e Projetos em `output/ui-redesign-preview/`. Antes: aplicativo atual com fixtures isoladas no navegador. Depois: estudo HTML/CSS com os mesmos dados, cabeçalhos compactos, navegação agrupada e tabelas refinadas. Três propostas sem corte/overflow horizontal, zero erros de página e zero endpoints sem fixture. **Proposta ainda não aplicada ao aplicativo.** Sem alteração de API, schema ou dependências.

- [x] Entregar imagens comparativas de Dashboard, Aplicações e Projetos para avaliação do Rafael.

_Atualização da prévia: somente a barra lateral foi aplicada em 2026-10-16. Os demais elementos seguem como estudos visuais._

**✅ 2026-10-15 — Otimização do login e cadastro web (100%).** Branch `refactor/web`: coordenadas do ponteiro restritas às duas camadas decorativas, com um frame pendente; SVG e rótulos estáveis evitam trabalho repetido ao digitar. Circuitos CSS/SMIL pausam após o fade de saída de 550ms e retomam do mesmo ponto; aba oculta pausa os efeitos, toque mantém o fundo visível e movimento reduzido dispensa as atualizações. Envios simultâneos bloqueados antes do próximo render, com nova tentativa liberada após erro. Layout, efeitos visíveis, campos, validações, foco e destinos preservados. Medição local em Chrome, mediana de três sequências de 150 movimentos: tempo de recálculo de estilos de 1.420ms para 145ms (cerca de 90% menor), sem garantia geral de FPS. npm run check aprovado: 348/348 testes em 32 arquivos, contraste 66/66 e lint 0 erros/9 avisos anteriores; build aprovado e navegador 18/18, com revisão visual independente. Relatório: `app/mobile/output/web-auth-performance/report.md`. Sem mudança de API, schema, dependências ou lockfiles.

- [x] Otimizar login/cadastro web mantendo recursos e aparência, com comparação de desempenho e regressão.
- [ ] Trabalho futuro — autenticação web: revisar resposta tardia depois de sair do formulário. Comportamento preexistente identificado na revisão: os handlers ainda podem atualizar a sessão e navegar quando o request termina após a saída; não alterado nesta otimização.

**✅ 2026-10-15 — Acesso web só com logo e campos (100%).** Branch `refactor/web`: títulos visuais Entrar/Criar conta removidos do login e cadastro, com seus wrappers e margens; a logo passa diretamente aos campos. Os h1 permanecem com `sr-only`, IDs e `tabIndex=-1`, mantendo nomes acessíveis dos formulários e foco ao alternar rotas. Animações, validação, botões e navegação entre login/cadastro preservados. Esta apresentação substitui os títulos centrais de 24px das entregas anteriores, mantidas como histórico. npm run check aprovado: 337/337 testes em 30 arquivos, contraste 66/66 e lint com 0 erros/9 avisos anteriores. Build aprovado e 13/13 verificações no navegador, com revisão visual independente. Evidências: `app/mobile/output/web-auth-brand-fields/`.

- [x] Deixar login e cadastro só com logo e campos, mantendo títulos acessíveis e foco das transições.

**✅ 2026-10-15 — Cadastro web compacto (100%).** Branch `refactor/web`: cadastro com título centralizado de 24px e apresentação curta, seguindo o login; logo permanece dentro do card compartilhado, sem rodapé. Espaçamentos específicos em telas de até 700px de altura acomodam os quatro campos e a dica de senha em 320×568, mantendo controles de 44px. Erros podem expandir a página e permitem rolagem. Preservados fundo interativo, cursor, decode/glitch, transição login/cadastro, foco, movimento reduzido e validação/envio do cadastro. npm run check aprovado com 337/337 testes em 30 arquivos, contraste 66/66 e lint com 0 erros/9 avisos anteriores. Build TypeScript/Vite aprovado e 12/12 verificações de navegador aprovadas, com revisão visual independente. Evidências: `app/mobile/output/web-register-centered/`. Sem mudança de API, schema, dependências ou lockfiles nesta tarefa.

- [x] Aplicar ao cadastro web o mesmo visual compacto do login, preservando campos, validação e animações.

**✅ 2026-10-15 — Login web centralizado (100%).** Branch `refactor/web`: marca VULNERA SECURITY dentro do card, acima dos campos; card de até 400px, espaçamentos compactos e rodapé removido. Login inteiro em telas a partir de 320×568; orientação horizontal baixa permite rolagem. Preservados o fundo revelado pelo ponteiro, circuitos/sinais, cursor pulsante, efeitos de foco/hover, textos interativos e transição login/cadastro (incluindo foco e movimento reduzido). A marca continua montada ao alternar os formulários. Suíte geral 337/337 em 30 arquivos com threads após timeout de inicialização de um worker por forks; depois da compactação, rotas 5/5 e navegador 9/9 aprovados. Lint com 0 erros e 9 avisos anteriores, contraste 66/66 e build TypeScript/Vite aprovados. Evidências: `app/mobile/output/web-login-centered/`. Sem alteração de autenticação, API, dependências ou lockfiles nesta tarefa.

- [x] Centralizar logo e formulário do login web mantendo as animações existentes.

**✅ 2026-10-09 — Movimento suave em projetos e detalhes (100%; 5/5 melhorias).** Branch `mobile/api`: projeto e vulnerabilidade entram pela direita e a tela anterior retorna pela esquerda, com deslize de **28 px**, fade e duração de **320 ms**. Home, Minha conta e detalhes apresentam blocos em sequência com subida de **8 px**, entrada de 280 ms e atrasos limitados a 180 ms. Skeletons com brilho discreto cobrem a primeira carga de métricas, projetos, vulnerabilidade, evidências e comentários; conteúdos carregados entram por fade. Informações e comentários expandem/recolhem altura e opacidade em **260 ms**, medindo o texto real e anunciando o estado do controle. Comentários começam abertos; vetor CVSS começa recolhido. Movimento reduzido remove essas animações; o brilho para fora do foco ou com app inativo. Consultas, paginação, retentativas e distinção entre erro/vazio continuam iguais. Apenas o stack aninhado de projetos usa `expo-router/js-stack`, já fornecido pelo Expo Router instalado, para controlar o deslocamento exato (ADR-046). Typecheck, lint e exports web/Android aprovados; **10/10 verificações de interação** no navegador e **7/7 de regressão da barra/abas**, com fixtures isoladas, sem validar API real ou desempenho em aparelho nesta tarefa. Relatório: `app/mobile/output/detail-motion-report.md`.

**Estado visual vigente das entregas anteriores:** Configurações usa a assinatura compacta da Home com MINHA CONTA à direita. A barra está novamente na **opção 1**, com indicador deslizante e ícone selecionado em 1,1×, 320 ms; substitui a luz da opção 2. Home ↔ Configurações usa deslize de 28 px com fade em 320 ms, inclusive pelo avatar. Os registros de 2026-10-08 são históricos e permanecem preservados.

- [x] Aplicar a assinatura compacta da Home em Configurações.
- [x] Restaurar o indicador deslizante da opção 1 e o deslize curto entre abas.
- [x] Animar abertura/retorno de projeto e vulnerabilidade com fade e 28 px em 320 ms.
- [x] Apresentar blocos de Home, conta e detalhes em sequência curta.
- [x] Mostrar skeleton durante a primeira consulta, preservando erro e vazio.
- [x] Expandir/recolher informações e comentários com altura medida e estado acessível.
- [x] Validar movimento reduzido, paginação e regressão de navegação no navegador.
- [ ] Validar suavidade, gesto de retorno e leitura de tela em aparelho Android/iOS.

**✅ 2026-10-08 — Logo da Home, opção 4 aplicada (100%).** Usuário escolheu a assinatura compacta: V geométrico roxo de 28 px, VULNERA em JetBrains Mono bold de 15 px e SECURITY menor abaixo, sem moldura. Componente `HomeBrand` usado somente no topo da Home; preserva o cabeçalho de 64 px, avatar de 48 px e geometria oficial do símbolo do login. Marca com rótulo acessível único. Login, demais cabeçalhos, barra inferior, API e conteúdo preservados. Typecheck, lint e export web aprovados; conferência visual em 320/390 px e navegação pelo avatar aprovadas, com dados isolados apenas no roteiro do navegador. Capturas: `app/mobile/output/home-logo-aplicada-320.png` e `app/mobile/output/home-logo-aplicada-390.png`. Aparência nativa ainda não validada em aparelho.

**✅ 2026-10-08 — Comparativo de logos da Home entregue (100% da exploração visual).** A pedido do usuário, três estilos para cada marca: wordmark VULNERA SECURITY da Home web e V geométrico do login mobile, totalizando seis opções (compacta, cápsula glass e editorial). Capturas somente da Home, reunidas em `app/mobile/output/comparativo-logos-home.png`; HTML e capturas individuais na mesma pasta. Adaptações renderizadas no DOM do preview, sem gerar uma marca diferente ou alterar arquivos de produção. Conferidas seis opções em 320/390 px, sem sobrepor avatar ou deslocar o conteúdo; dados isolados no navegador. **Escolha desta etapa atendida: usuário selecionou a opção 4, aplicada em 2026-10-08.**

- [x] Comparar três estilos para cada uma das duas logos na Home mobile.
- [x] Aplicar a logo escolhida pelo usuário no topo da Home mobile — opção 4, assinatura compacta.

**✅ 2026-10-08 — Modelo 7, animação 2 entregue (100% desta etapa; substituída pela restauração da opção 1 em 2026-10-09).** Branch `mobile/api`: luz roxa radial atravessa a cápsula até a aba selecionada e se dissipa, com pulsação de 12% que retorna ao tamanho original e fade da tela; duração total de **400 ms**. Substitui a animação 1. Cápsula, ícones e divisória preservados. Não anima na montagem ou no toque da aba já aberta; trocas rápidas retomam o brilho da posição atual. Movimento reduzido remove brilho, pulsação e fade. Seleção acompanha a navegação real, incluindo avatar e pilha do projeto. Conteúdo das telas e API preservados. Typecheck/lint e exports web/Android aprovados; **7/7 verificações de interação** com fixtures isoladas no navegador, incluindo luz/pulsação nos dois sentidos, fade, teclado, trocas rápidas, logout e ausência de exceções. Capturas somente da Home em 320/390 px. Avaliação de suavidade e blur em aparelho físico continua pendente. Relatório: `app/mobile/output/light-navigation-report.md`.

**✅ 2026-10-08 — Modelo 7, animação 1 entregue (100% desta etapa; animação substituída pela opção 2).** Branch `mobile/api`: cápsula glass central de 176×56, somente ícones e divisória fina; linha de seleção desliza 79 px em 320 ms, ícones mudam de cor por opacidade e crescem 10%, com fade da tela. Seleção segue o estado real de navegação, preservando tabPress/tabLongPress, teclado, rotas aninhadas, acesso pelo avatar e logout. Movimento reduzido aplica estados imediatamente e mantém ícones sem escala. Área segura e respiro inferior compartilhados; apenas o respiro inferior acompanha a nova altura. Conteúdo e identidade das telas, API, autenticação, dependências e lockfiles preservados. Typecheck/lint e exports web/Android aprovados; **7/7 verificações de interação** em Chrome, com capturas somente da Home em 320/390 px. API local sem containers ativos: fixtures apenas no roteiro de QA; desempenho/blur/leitor de tela em aparelho físico pendentes. A tentativa inicial de animar Ionicons diretamente foi substituída por camadas de opacidade após erro setNativeProps no preview. **Próximo daquela etapa: mostrar animação 2 após o usuário experimentar a opção 1 (atendido em 2026-10-08)**, conforme a sequência solicitada. Relatório: `app/mobile/output/icon-navigation-report.md`.

- [x] Aplicar modelo 7 com indicador deslizante e fade (opção 1).
- [x] Apresentar animação 2 após avaliação da opção 1 pelo usuário — luz atravessando o vidro, 400 ms.

**✅ 2026-10-08 — Paleta grafite do mobile (100% da implementação e revisão em preview).** Branch `mobile/api`: fundo, vidro, bordas, barra inferior, metadados e ícones de apoio neutralizados; violeta mantido nas ações, foco, seleção e marca, com brilho ambiente reduzido. Status Em revisão em azul e Pendente em amarelo; anel CVSS usa a severidade calculada da API, preservando o badge de severidade final quando existe override. Liquid glass e animações suaves mantidos. Typecheck/lint e exports web/Android aprovados; **6/6 verificações visuais** em Chrome, incluindo larguras 320/390 px, cinco níveis de severidade, nota ausente, conta, evidências, comentários e toque. Docker/API desligados: esta revisão usa fixtures somente no script de QA; não comprova conectividade real nem aparência/desempenho em aparelho físico. Código de API, autenticação, dados, dependências e lockfiles sem alterações nesta task. A paleta autenticada anterior fica substituída por esta; registros históricos preservados. Relatório: `app/mobile/output/mobile-palette-report.md`.

- [x] Neutralizar a paleta autenticada e destacar status/severidade mantendo vidro e suavidade.

**✅ 2026-10-06 — Refatoração autenticada do mobile e integração real (100%).** Branch `mobile/api`: Home, ProjectDetail, FindingDetail, Minha conta e navegação redesenhados com violeta/liquid glass, conforme autorização visual do usuário; login e seus tokens/componentes preservados. Projetos, perfil, vulnerabilidades, evidências e comentários usam a API real; paginação de findings/comentários, facetas do servidor, estados de erro separados de vazio e limpeza de cache por sessão. Refresh concorrente/conta trocada e Retry-After tratados. Typecheck/lint aprovados, exports Android/web aprovados, **30/30 checks** (10 API real, 6 cliente HTTP, 14 UI). Sem mudanças na API/schema/migrations ou manifestos/lockfiles. Validação visual em preview 390/320 px; aparência nativa e push no aparelho continuam pendentes. Relatório: `app/mobile/output/mobile-refactor-report.md`; ADR-045.

- [x] Refatorar as quatro telas autenticadas e a navegação, mantendo login, violeta e liquid glass.
- [x] Validar API real, paginação, tratamento de erro e isolamento de sessão no mobile.
- [ ] Conferir blur/áreas seguras em aparelho Android/iOS e entrega de push em build compatível (validação física).

✅ **2026-10-01 — Issue #25: análise concluída (100%); implementação pendente (0%).** Ver `app/web/output/issue-25-analysis.md`. Guard atual não consulta acesso comercial; plano ativo vem de Subscription, não de Company.planId nem de flags locais.

- [x] Diagnosticar autenticação persistida, rotas, estado comercial e retomada após criação parcial.
- [ ] Expor status de acesso derivado do banco sem alterar o contrato de `/subscriptions/current`.
- [ ] Proteger rotas Web e endpoints operacionais via regra no service e montagem por factory, mantendo endpoints de onboarding acessíveis.
- [ ] Retomar Company existente, evitar pedidos pendentes duplicados, validar disponibilidade do plano e persistir a tela de espera após reload.
- [ ] Validar F5/URL direta/API, ACTIVE/PENDING, ADMIN/PENTESTER, tenancy, MEMBER e regressão mobile; executar checks/builds e registrar ADR da política aprovada.



✅ **2026-10-01 — Merge `dev` na `fix/landing-page` (100%).** A landing pública da branch de fix substitui a página antiga de `dev`; login/cadastro da fix permanecem, e as rotas privadas, módulos e infraestrutura de `dev` foram preservados. Web: build, contraste 66/66 e 268/268 testes aprovados; inspeção visual Chrome headless em 1440×900 e 375×812. API: build aprovado após regenerar o Prisma Client; o `check` segue bloqueado pelos dois imports não usados preexistentes em `vulnerability.service.ts:45`. Sem mudança de schema ou migration. Capturas: `output/landing-merge-desktop.png` e `output/landing-merge-mobile.png`.
✅ **2026-10-01 — Issue #20: criação de Project pela interface (100%; CP-0 a CP-4 validados, 5/5).** Na branch `fix/20-create-project-flow`; PR não aberta, sem commit/push. As regras comerciais usam assinatura ACTIVE e Plan da empresa da Application; `maxProjects` conta PENDING/IN_PROGRESS/IN_REVIEW, não COMPLETED; remediação requer `includesRemediation`; Application deve estar ativa; nome após trim deve conter 1–191 code points. RN05 mantém um Project por Application incluindo COMPLETED. A checagem de duplicidade/capacidade não é serializada com create; corridas permanecem como limitação e hardening concorrente está separado. Web: wizard 32/32, Projects 11/11, Applications 21/21 e suíte final 297/297 em 22 suítes; lint 0 erros/9 avisos preexistentes, contraste 66/66 e build TypeScript/Vite/Docker aprovados. API: Project focal 24/24; cobertura de `project.service`: 100% linhas/funções, 84,31% branches e 93,2% statements; builds host/Docker aprovados. API completa 598/601 em 43 suítes, com 3 falhas ambientais `spawn EPERM` de DAST; repetição isolada/escalada 17/17. `npm run check` global API não está verde por dois imports não usados preexistentes em `vulnerability.service.ts:45`. Smoke CLI real 1/1, sem mocks/trace; duas criações 201, cancelamentos nos passos 1–4 sem POST, cache/lista sem reload, keyboard/foco e mobile 375 sem overflow. Prisma somente leitura confirmou exatamente os dois Projects do marcador e igualdade dos vínculos de empresa esperados; quatro screenshots revisadas e aprovadas. O primeiro smoke encontrou 429 real após burst do dashboard ADMIN; a UI exibiu recuperação e o spec respeita `Retry-After`, sem repetir POST. Sem schema/migration, dependências ou lockfile. Relatório/matriz: `output/issue-20-qa-report.md`; evidência: `output/issue-20/issue20-smoke-evidence.json`.

| CP | Estado | Escopo |
| --- | --- | --- |
| CP-0 | ✅ | Baseline da branch e decisão sobre assinatura, capacidade, remediação, Application inativa, nome e concorrência; ADR-044 e notas de domínio registradas. |
| CP-1 | ✅ | CTA permanente com role em Projetos e estado vazio; `returnTo` restrito às origens Projetos/Aplicações, sem perder a pré-seleção. Focais relatados: Projects 11/11 e Applications 21/21. |
| CP-2 | ✅ | Wizard compartilhado validado: elegibilidade, nome, Cancelar, foco, origem segura e cache. Focal 32/32; Web final 297/297 em 22 suítes, lint 0 erros/9 warnings preexistentes, contraste 66/66 e build TypeScript/Vite/Docker aprovados. |
| CP-3 | ✅ | Gates comerciais no service e regras de atualização; API focal 24/24, cobertura `project.service` 100% linhas/funções, 84,31% branches, 93,2% statements; build API host aprovado. Corrida check/count permanece separada e sem garantia de serialização. |
| CP-4 | ✅ | Web/API builds, smoke CLI 1/1 sem mocks/trace, inspeção visual, evidência JSON/screenshots e confirmação Prisma somente leitura concluídos. API full permanece 598/601 por três `spawn EPERM` ambientais de DAST; repetição isolada/escalada 17/17. O check global API continua bloqueado pelos dois imports não usados preexistentes em `vulnerability.service.ts:45`. |

**Marco intermediário preservado — 2026-10-01 (80%, 4/5), supersedido pelo fechamento acima:** CP-0 a CP-3 estavam validados; o wizard/Web final tinham passado, e o smoke real ainda aguardava. A primeira execução encontrou HTTP 429 no GET de elegibilidade após o burst do dashboard ADMIN. O spec foi ajustado para usar Retry-After e retry real da UI; os resultados finais posteriores constam no fechamento 100% acima, sem remover este histórico.

### Trabalho futuro identificado na Issue #20

- [ ] **Hardening concorrente de Project (RN05 e `maxProjects`):** avaliar os dados existentes e, em tarefa própria, escolher uma estratégia de unicidade/serialização que proteja a regra de um Project por Application e a cota em criações concorrentes. A Issue #20 não escolheu estratégia nem migration; conferir impacto antes de decidir qualquer alteração de schema.
- [ ] **Consultas de elegibilidade e rate limiter:** avaliar o burst de GETs observado como HTTP 429 após o dashboard ADMIN e se a cadência/recuperação das consultas deve ser ajustada. O smoke final recuperou pelo `Retry-After` e pela ação real da UI; nenhum limite foi desativado ou alterado nesta issue.

**Fechamento — Issue #20 (2026-10-01, 100%).** Smoke Playwright real 1/1 em stack sem mocks/trace; Playwright testou as duas origens, os quatro Cancelamentos, resposta 201, listagem sem reload, focus/keyboard, PENTESTER sem CTA e mobile com URL longa. Prisma somente leitura confirmou os IDs de Company/Application/Project do JSON e exatamente dois Projects com empresa herdada corretamente. Quatro screenshots revisadas/aprovadas. Web 297/297 e builds aprovados; API focal 24/24 e builds aprovados. Full API 598/601 pelas três falhas ambientais `spawn EPERM` do DAST, com repetição isolada/escalada 17/17. Check global da API continua não verde por dois imports antigos de lint. Sem migration/dependências; branch `fix/20-create-project-flow`, PR ainda não aberta.
✅ **2026-10-01 — Carregamento na navegação (100%; 4/4).** `codex/fix-page-loading` parte de `origin/dev` em `36fcaec`. Causa HTTP comprovada: quatro métricas simultâneas excedem burst três; retry anterior ignora espera de seis segundos. Recuperação central respeita a API, cache fresco 30 s com invalidação e limpeza por sessão, métricas por aba, contexto da transição preservado e spinner depois de 200 ms. Web 286/286, lint 0 erros/9 avisos conhecidos, contraste 66/66 e build no contêiner. Chrome 17/17 contra API real, incluindo retry real de 6,276 s e 375 px. ADR-044 e `output/page-loading-validation.md`; L-16 concluída. Sem mudança de dependências, banco ou rate limiter; sem push/PR.

| Task | Estado | Entrega |
| --- | --- | --- |
| NAV-01 | ✅ | Diagnóstico e reprodução HTTP do 429, APIs já assíncronas |
| NAV-02 | ✅ | Retry/cache central, invalidações e isolamento de sessão |
| NAV-03 | ✅ | Métricas sob demanda, transição e spinner acessível |
| NAV-04 | ✅ | 286 testes, contraste/build, Chrome 17 checks e docs |

✅ **2026-09-30 — Issue #19: ADMIN criar Application sem `companyId` próprio (100%; CP-0 a CP-3 concluídos, 4/4).** Baseline da branch `fix/19-admin-create-application` (`fecacab3`) comparado a `dev` (`f301fd0`). ADMIN escolhe a empresa no modal; CLIENT permanece confinado à empresa do banco e `companyId` não pode ser atualizado. Smoke Chrome real passou 44/44 verificações. Web: `npm run check -- -- --maxWorkers=1 --silent` aprovado, 257/257 testes em 21 suítes (54,59 s), lint 0 erros/9 avisos preexistentes, contraste 66/66 e build `tsc + vite` aprovado com aviso conhecido de tamanho de bundle. API: focal 42/42, full 588/588 em 43 suítes, build aprovado e cobertura de `application.service` 100% linhas/funções, 85,71% branches, 94,44% statements. **Ressalva:** o `npm run check` global da API continua falhando somente pelos imports preexistentes não usados `UserEntity`/`UserResponseDTO` em `vulnerability.service.ts:45`; o gate global da API não está verde. O lint da API é fora do escopo e não invalida os testes/build aprovados. O smoke confirmou ADMIN sem vínculo e ADMIN vinculado a A criando em B, CLIENT criando em A mesmo com body forjado com B, além de lista, reset, teclado/foco e responsividade. PR ainda não aberta.

| CP | Estado | Escopo |
| --- | --- | --- |
| CP-0 | ✅ | Confirmar branch, HEAD, comparação com `dev` e baseline informado. |
| CP-1 | ✅ | `CreateApplicationInput` aceita alvo opcional; tipo de update exclui empresa; API web de update usa tipo específico; `MISSING_COMPANY_ID` tem mensagem própria. |
| CP-2 | ✅ | Modal e estados ADMIN/CLIENT, proteção de resposta tardia/envio duplicado e smoke Chrome real de 44 verificações. |
| CP-3 | ✅ | API focal 42/42 e full 588/588; Web focal 20/20 e serial 257/257 em 21 suítes; builds Web/API e contraste 66/66 aprovados. Ressalva: `npm run check` global da API acusa somente dois imports preexistentes não usados em `vulnerability.service.ts:45`. |

**Implementação e validação funcional da issue #19 concluídas (100%).** A PR ainda não foi aberta. O resultado serial Web substitui o baseline paralelo de 237/240: Remediação e SLA passaram na execução final; não há causa comprovada para as falhas anteriores.

### Marco intermediário — CP-0 a CP-2 (75%), substituído pelo resultado final acima

O estado intermediário e o baseline paralelo de 237/240 foram registrados antes da validação serial final. As falhas de Remediação/SLA não persistiram na execução final; a causa das falhas paralelas não foi determinada.

### Marco administrativo - 2026-09-30

Commit local `7b847c4` (`7b847c473e10ed1ca93e787704ed9a91dd1f70ab`), mensagem `fix(application): complete admin company selection flow`. O push final ficara com o usuario; nenhum push ocorreu e PR ainda nao foi aberta.

### Registro histórico — estado após CP-1, substituído em 2026-09-30 após CP-2

O snapshot abaixo preserva o progresso inicial de 50% registrado antes da
implementação e do smoke real do modal.

> 🚧 **2026-09-30 — Issue #19 (50%; CP-0 e CP-1 concluídos, 2/4).** Baseline da branch `fix/19-admin-create-application` (`fecacab3`) comparado a `dev` (`f301fd0`); contratos web de create/update e tradução de `MISSING_COMPANY_ID` alinhados. O agente de CP-1 não executou testes/build. A validação ocorreu depois: duas execuções complementares da API somaram 580/580 testes em 43 suítes, com build API e `tsc` Web aprovados. No baseline Web paralelo, build aprovado, lint 0 erros/9 avisos, contraste 66/66 e testes 237/240, ainda aguardando execução serial.

| CP | Estado naquele marco | Escopo |
| --- | --- | --- |
| CP-0 | ✅ | Confirmar branch, HEAD, comparação com `dev` e baseline. |
| CP-1 | ✅ | Contrato web create/update e mensagem `MISSING_COMPANY_ID`. |
| CP-2 | 🚧 | Modal e fluxo ADMIN/CLIENT ainda não implementados. |
| CP-3 | 📋 | Testes, validação final, evidências e fechamento. |

✅ **2026-09-29 — Aceite final DAST:** todos os requisitos solicitados de modo explícito, consentimento, retry, falha tratada e relatório real validados. Fila/watchdog atual mantida; mensageria externa não adicionada. Relatório `docs/DAST-VALIDACAO-2026-09-28.md` e evidências versionadas; pendências técnicas ampliadas abaixo não são apresentadas como concluídas.

**✅ 2026-09-28 — DAST explícito e baseline real (100% do escopo solicitado).** Branch `feat/dast-real-explicit-mode`: escolha Simulado/Real, segundo aviso e confirmação exigida também pela API; demo sem tráfego, falha real sem fallback; GET limitado com análise passiva do ZAP, retries de leitura e diagnóstico de rede/memória. Padrão de um ZAP de 2 GiB/2 CPUs para WSL de 4 GB. Scan real executado em alvo local controlado. Validação, limites e pendências preexistentes em `docs/DAST-VALIDACAO-2026-09-28.md`; decisão ADR-042. Sem migration ou alteração de dependências.

✅ **2026-09-28 — Diagnóstico OWASP ZAP na WSL de 4 GB (100% da análise):** três falhas reais confirmadas nos logs/banco, seguidas de fallback simulado. Configuração permite 2 × 2 GiB; execução isolada também falha, sem prova de OOM. Relatório: `docs/DAST-DIAGNOSTICO-2026-09-28.md`. Registro histórico da análise inicial; as correções posteriores estão na entrega acima.

Pendências derivadas desta análise (não alteram os marcos históricos de entrega do DAST):

- [x] DAST-DIAG-01a — Separar demo explícita de falha real; impedir promoção/comparação operacional de simulado. Inclui segundo aviso e confirmação da API.
- [x] DAST-DIAG-02 — Baseline sem active scan, sem formulários, com allowlist GET/origem/subárvore e validação local de tráfego/redirects.
- [x] DAST-DIAG-03a — Perfil WSL 4 GB: um scan, teto de 2 GiB/2 CPUs e crawling limitado; execução real pequena comprovada.
- [x] DAST-DIAG-04a — Diagnóstico por fase/endpoint, logs e OOM antes da limpeza, retries limitados de leitura e heartbeat durante espera.
- [x] DAST-DIAG-05a — Drenar fila passiva antes de publicar, falhar explicitamente se não drenar; validar relatório real sem simulação em alvo local.
- [ ] DAST-DIAG-01b — Preservar/publicar achados reais parciais com cobertura identificada, sem tratá-los como scan completo.
- [ ] DAST-DIAG-03b — Medir picos contínuos de RAM/CPU por escopo; amostra pontual não dimensiona sites grandes.
- [ ] DAST-DIAG-04b — Ampliar diagnóstico de encerramento por exit code além de OOM/heap/rede; retenção automática de relatórios/logs.
- [ ] DAST-DIAG-05b — Fixar versão/digest do ZAP para reprodução; imagem `stable` observada como 2.17.0.
- [ ] DAST-FUT-01 — Confinamento por IP resolvido/egress contra DNS rebinding; permanece limitação anterior, não resolvida por filtros de URL.
- [ ] WEB-TEST-REM-01 — Investigar `remediation-page-flow.test.tsx:47`: falha de carregamento/region reproduzida na suíte completa e isolada em 2026-09-28; fora do escopo DAST.
- [ ] DAST-FUT-02 — Identificar cobertura de baseline versus scans ativos históricos na comparação (sem mudança de schema nesta sessão).

✅ **2026-09-23 — Área autenticada unificada (100%; branch `feat/visual-overhaul-authenticated`):** fundo padrão no `AppLayout` com grade, luz e cena opcional única; identidade de aplicação, projeto, finding, DAST, maturidade, playbook e governança por superfícies semânticas; wizards com transição Motion e redução de movimento; hash CSP do tema corrigido para CRLF. Web versionado 237/237, contraste 66/66, lint 0 erros e build Docker verde. Browser 1440/768/375 px, dark/light/reduced-motion sem overflow/canvas duplicado; detalhe DAST sem scan demo. Suíte completa 237/239 porque dois testes não rastreados preexistentes falham. Ver `docs/FRONTEND_WEB.md`, ADR-041 e `output/frontend-visual-overhaul-report.md`.

✅ **2026-09-23 — Ajuste visual de Remediação e SLA (100%; commit local em `feat/remediation-sla-visual`):** quadro de três etapas com movimento após confirmação e atribuição lazy; política de quatro severidades com Salvar/Reaplicar separados e histórico responsivo. Web 236/236 em contêiner, contraste 66/66, lint 0 erros e build Docker verde; validação real em desktop/tablet/mobile e dark/light. Sem alterações de API, banco, RBAC, dependências ou lockfile. Ver `output/remediation-sla-visual-report.md`.

✅ **2026-09-23 — Ajuste visual de Findings (100%)**: hero de triagem, ondas Three.js e órbitas nos resumos com um único canvas lazy; fundo CSS discreto, pausa manual e movimento reduzido. Filtros, tabela canônica e contagens do recorte preservados. Web 231/231, contraste 66/66, lint 0 erros (9 avisos preexistentes) e build Docker verde. Validação visual desktop/mobile 375 px, claro/escuro, pausa e filtro de severidade. Sem alteração de API, banco, RBAC ou dependências.

✅ **2026-09-23 — Ajuste visual de Aplicações e Projetos (100%)**: ocupação real do plano e recuperação de erro no inventário; portfólio com contagens pelos quatro estados reais, links acessíveis e estados de carregamento/vazio/erro. As tabelas viram cartões no celular usando o mesmo DOM. Web 228/228, contraste 66/66, lint 0 erros (9 avisos preexistentes) e build Docker verde. Sem alteração de API, banco, RBAC ou dependências.

✅ **2026-09-22 — Ajuste visual do dashboard (100%)**: hero compartilhado nos três perfis, refinamento ADMIN, ondas Three.js no fundo e órbitas nos KPIs usando um único canvas lazy. Fallback estático para mobile/reduced-motion/ausência de WebGL, cleanup e pausa por visibilidade. Build Docker verde; 221 testes web e 66 pares de contraste aprovados; validação visual ADMIN em 1440/1024/768/375 px e dark/light/system. Sem alteração de API, banco, RBAC ou dependências. Relatório em `docs/DASHBOARD_VISUAL.md`.

✅ **2026-09-22 — Ajuste visual de Aplicações (100%)**: inventário com hero CSS estático, capacidade e resultado da busca derivados de dados existentes, skeleton, tabela mais legível e `ScrollArea` acessível para colunas largas no mobile. Entrada curta de linhas por Motion; nenhuma cena Three.js adicionada. Cobertura `APP-VIS-01/02`, build Docker aprovado, Web 223/223, contraste 66/66 e lint 0 erros (9 avisos preexistentes). Sem alteração de API, banco, RBAC ou dependências.

| Fase               | Escopo                                             | Estado         |
| ------------------ | -------------------------------------------------- | -------------- |
| 0 Refactor         | Alinhamento com CLAUDE.md                          | ✅             |
| 1 Fundação         | Infra, schema, CI, migrations, seed, testes        | ✅ backend     |
| 2 Auth + User      | JWT, refresh rotativo, CRUD, factories             | ✅ backend     |
| 3 Empresas         | Refactor plural + Subscription + bootstrap web     | ✅ concluída 2026-08-04 |
| 4 Projetos         | Application + Project + Member + telas             | ✅ concluída 2026-08-04 |
| **5 Findings**     | **Vulnerability + Evidence** ⭐                    | ✅ concluída 2026-08-05 |
| 6 Relatórios       | report-data + PDFs pdf-lib + dashboards            | ✅ concluída 2026-08-07 |
| **6.5 Design System** | **Tokens OKLCH, componentes próprios, temas, métricas, dashboards** | ✅ concluída 2026-08-09 |
| 7 Mobile           | Expo enxuto + Push                                 | ✅ concluída 2026-08-10 |
| 8 Maturidade + TCC | Checklist + demo + Sonar/ZAP + docs                | 🚧 CP1-3 + CP4(ZAP) + docs concluídos 2026-08-11; Sonar bloqueado em Rafael |
| **9 Findings Globais** | **Busca global + query wizard + tabela canônica** | ✅ concluída 2026-09-14 |
| **9 DAST (OWASP ZAP)** | **Scans automatizados: runner Docker, pipeline de findings, API, UI, PDF** | ✅ concluída 2026-09-05 |
| **9.1 DAST: scan real na stack** | **ZAP em modo daemon por scan, watchdog (máx. 2), % de progresso, simulado visível** | 🚧 código pronto 2026-09-09, em revisão |
| **9.2 DAST: o que fazer com o resultado** | **Triagem, promoção para `Vulnerability`, comparação entre execuções + limites de recurso por container** | 🚧 código pronto 2026-09-09, em revisão |

✅ **Frontend web bootstrapado na Fase 3** (2026-08-04) — `app/web` tem Vite+React+TS+Tailwind+Radix+TanStack Query+Zustand+Axios, com Login/Register/Dashboard/Plans/Onboarding/PendingSubscriptions funcionando ponta a ponta (smoke E2E manual validado no navegador). Próximas fases só adicionam telas, não infraestrutura.

Restante estimado: **~200h-equivalente** em 12 semanas.

---

## Cronograma

| Semanas | Período       | Fase                         |
| ------- | ------------- | ---------------------------- |
| 1–2     | 04/08 → 17/08 | 3 — Empresas + bootstrap web |
| 3–4     | 18/08 → 31/08 | 4 — Projetos                 |
| 5–7     | 01/09 → 21/09 | 5 — Findings ⭐              |
| 8–9     | 22/09 → 05/10 | 6 — Relatórios               |
| 10–11   | 06/10 → 15/10 | 7 — Mobile                   |
| 12      | 16/10 → 25/10 | 8 — Maturidade + fechamento  |

> **Sem buffer.** Válvula de escape: atraso acumulado > 1 semana até o fim da Fase 6 → a Fase 7 encolhe primeiro (mobile vira demo de telas com seed, sem push funcional).

---

## FASE 3 — Empresas + bootstrap web (~44h) — ✅ concluída em 2026-08-04

| #    | Task                                                            | h   | Estado |
| ---- | --------------------------------------------------------------- | --- | ------ |
| 3.0  | Auditoria: schema, completude de company/plan, `npm run check`  | 2   | ✅     |
| 3.1  | Refactor plural (`git mv` + imports + docs/architecture.md)     | 3   | ✅     |
| 3.2  | Completar schema com os models faltantes + migration            | 3   | ✅ não precisou — schema já tinha os 19 models |
| 3.3  | `require-role` middleware                                       | 1   | ✅     |
| 3.4  | AuditLog repository                                             | 2   | ✅     |
| 3.5  | Completar Plan (GET público, CUD admin, BASIC/PRO/Enterprise)   | 3   | ✅     |
| 3.6  | Completar Company + vínculo de owner                            | 4   | ✅     |
| 3.7  | Subscription + approve/reject + invariante 1-ACTIVE + auditoria | 7   | ✅     |
| 3.8  | Testes PLAN/COMP/SUB                                            | 5   | ✅     |
| 3.9  | Bootstrap web: Vite, Tailwind, Radix, TanStack, Zustand, Axios  | 5   | ✅     |
| 3.10 | UI base + client.ts com fila de refresh + auth store            | 5   | ✅     |
| 3.11 | Login, Register, ProtectedRoute, Dashboard stub                 | 4   | ✅     |
| 3.12 | Plans pública + Onboarding wizard + PendingSubscriptions        | 10  | ✅     |

## FASE 4 — Projetos (~33h) — ✅ concluída em 2026-08-04

| #   | Task                                                    | h   | Estado |
| --- | ------------------------------------------------------- | --- | ------ |
| 4.1 | Application CRUD + gate de limite do plano              | 7   | ✅     |
| 4.2 | Project CRUD + máquina de estados + `/transition`       | 7   | ✅     |
| 4.3 | ProjectMember subrota (gestão ADMIN, leitura ampliada)  | 5   | ✅ leitura ampliada pra CLIENT/PENTESTER-membro além de ADMIN — não estava no texto original, necessário pra ProjectDetail funcionar |
| 4.4 | Testes APP/PROJ + TEN-01..05                            | 7   | ✅ 20 testes novos, cobertura services 85-100% |
| 4.5 | Applications + wizard NewAnalysis                       | 8   | ✅     |
| 4.6 | ProjectDetail com abas + gestão de membros + breadcrumb | 6   | ✅     |

## FASE 5 — Findings ⭐ (~46h) — ✅ concluída em 2026-08-05

| #   | Task                                                              | h   | Estado |
| --- | ----------------------------------------------------------------- | --- | ------ |
| 5.1 | `cvss.util` — parser manual 3.1 + testes com vectors conhecidos   | 4   | ✅     |
| 5.2 | Vulnerability CRUD + transition + override justificado            | 9   | ✅ máquina simplificada de 4 estados (mesmo padrão do Project); DELETE ADMIN-only |
| 5.3 | Evidence multipart (MIME + magic number + UUID) + GET autenticado | 8   | ✅ Content-Type declarado é ignorado — magic number é a única fonte de verdade |
| 5.4 | VulnerabilityComment nested paginado                              | 4   | ✅ qualquer ator com acesso de leitura comenta, não só ADMIN/PENTESTER |
| 5.5 | AuditLog integrado (override + transition)                        | 3   | ✅ + CREATE (RN20) e SEVERITY_CHANGE em edição de vetor (RN21) |
| 5.6 | Testes BIZ-03..09 + TEN-06                                        | 8   | ✅ 24 testes novos (13 unit CVSS + 11 integração), 97/97 total |
| 5.7 | Lista de findings com filtros e badges                            | 4   | ✅ + contador de críticos abertos no header do projeto |
| 5.8 | FindingEditor (CVSS live, drag-drop, comentários, override)       | 10  | ✅ + FindingDetail read-only separado pro CLIENT |

## FASE 6 — Relatórios (~34h) — ✅ concluída em 2026-08-07

| #   | Task                                                 | h   | Estado |
| --- | ---------------------------------------------------- | --- | ------ |
| 6.1 | `GET /projects/:id/report-data` consolidado          | 5   | ✅ RN18 aplicada (Project precisa IN_REVIEW/COMPLETED, 422 PROJECT_NOT_READY_FOR_REPORT) |
| 6.2 | Report metadata + AuditLog                           | 2   | ✅ AuditLog REPORT_GENERATED; quem gera inclui CLIENT (PDF client-side: gerar = baixar) |
| 6.3 | Testes RPT-01..03                                    | 3   | ✅ 9 testes de report (+1 subscription/active), 107/107 total |
| 6.4 | `lib/pdf/base.ts` — helpers, gráfico de barras à mão | 6   | ✅ + `sanitizeForFont` (achado no smoke: WinAnsi não cobre emoji/setas) |
| 6.5 | PDF Executivo                                        | 6   | ✅ capa + sumário + KPIs + gráfico + top 5 riscos + maturidade placeholder + conclusão |
| 6.6 | PDF Técnico (com evidências embutidas)               | 7   | ✅ embedPng/embedJpg + comentários + glossário |
| 6.7 | Dashboards cliente / pentester / admin               | 5   | ✅ + `GET /subscriptions/active` (novo, admin-only) pro KPI "empresas ativas" |

> ⚠️ **pdf-lib é imperativo.** Sem componentes React: cria-se o documento e desenha-se por coordenada. Gráficos são retângulos e linhas desenhados à mão. Reservar tempo de aprendizado na 6.4.

## FASE 6.5 — Design System + Dashboards analíticos (~50h) — ✅ concluída em 2026-08-09

| #    | Task                                                          | h  | Estado |
| ---- | ------------------------------------------------------------- | -- | ------ |
| 6.5.1 | Tokens OKLCH (7 rampas × 11 passos) + escalas + 3 temas       | 8  | ✅ primitivo × semântico imposto por build: `bg-iris-500` não compila |
| 6.5.2 | `check-contrast.mjs` + calibragem WCAG dos dois temas         | 5  | ✅ 66 pares, 0 falhas; pegou 4 reprovações e 15 cores fora do gamut |
| 6.5.3 | `/styleguide` com os dois temas lado a lado                   | 3  | ✅ só em dev (`import.meta.env.DEV`) |
| 6.5.4 | ~30 componentes próprios + remoção do Radix                   | 14 | ✅ ADR-023; `react-select` era dependência morta |
| 6.5.5 | Contrato de acessibilidade documentado e testado              | 5  | ✅ A11Y-01..14 + axe-core; achou bug no `offsetParent` |
| 6.5.6 | Camada de movimento (`motion`) + `prefers-reduced-motion`     | 4  | ✅ hook central, 8 padrões |
| 6.5.7 | Backend de métricas: 4 endpoints, agregação no banco          | 8  | ✅ ADR-025; sem migration |
| 6.5.8 | Testes MET-01..18 + TEN-14..17 + desempenho com 500 findings  | 5  | ✅ 225 → 247; 9–17 ms por endpoint |
| 6.5.9 | Dashboard de 4 abas + 5 gráficos tematizados                  | 8  | ✅ estado vazio desenhado, skeleton com a forma final, tooltip absoluto+relativo |
| 6.5.10 | Filtros na URL + filtragem cruzada + chips                   | 5  | ✅ `useSearchParams` como fonte única; URL vence localStorage |
| 6.5.11 | Migração das telas para os tokens                            | 6  | 🚧 tokens e componentes em todas as 13; **falta polimento de skeleton/vazio/erro** nas telas que só receberam a migração mecânica |
| 6.5.12 | `seed-demo.ts` (90 findings em 90 dias)                      | 3  | ✅ semente fixa, idempotente, `--volume=500` |
| 6.5.13 | Validação visual no navegador real                           | 3  | ❌ **bloqueada** — extensão do Chrome não conectou |
| 6.5.14 | ADRs 022-025 + `docs/DESIGN_SYSTEM.md`                       | 4  | ✅ ADR-024 reverte o corte de "toggle de tema" |

## FASE 7 — Mobile enxuto (~24h) — ✅ concluída em 2026-08-10

| #   | Task                                                     | h   | Estado |
| --- | -------------------------------------------------------- | --- | ------ |
| 7.1 | Bootstrap Expo + Router + client com SecureStore         | 6   | ✅ Expo SDK 57 + expo-router + tema portado de `tokens.css` (OKLCH→hex convertido, ver histórico) |
| 7.2 | Login + Home + ProjectDetail                             | 7   | ✅ + bloqueio explícito de ADMIN/PENTESTER no login (mobile é exclusivo do CLIENT) |
| 7.3 | FindingDetail read-only + Configurações                  | 5   | ✅ evidências em carrossel com header autenticado; Configurações com status de push + logout |
| 7.4 | Push: migration + endpoint + registro + trigger CRITICAL | 6   | ✅ diff da migration mostrado e só aplicado após confirmação explícita do Rafael |

> Escopo deliberadamente cortado: sem criação/edição, sem upload, sem PDF, sem telas de admin ou pentester. Se estourar o prazo, corte mais do mobile — nunca do backend.
>
> **Deviations conscientes do `docs/DESIGN_SYSTEM.md` §8** ("o que portar pra Fase 7"): motion/`prefers-reduced-motion` e fontes customizadas (Archivo/JetBrains Mono via `expo-font`) NÃO foram portados — fora do escopo enxuto pedido no prompt da fase (o app usa a fonte padrão do sistema e não tem nenhuma transição animada). Cor, escala tipográfica/espaçamento/raio e vocabulário `-ink`/`-surface` foram portados à risca. Contrato de acessibilidade: pass básico feito (`accessibilityRole`/`accessibilityLabel`/`accessibilityState` nos componentes interativos principais — Button, Card), mas não tem o mesmo rigor da Fase 6.5 (sem teste automatizado de a11y no mobile, sem auditoria completa) — trabalho futuro se o mobile ganhar mais telas.

## FASE 8 — Maturidade + TCC (~32h)

| #   | Task                                                            | h   | Estado |
| --- | --------------------------------------------------------------- | --- | ------ |
| 8.1 | Seed de domínios e perguntas do checklist                       | 3   | ✅ 7 domínios × 4 perguntas, upsert |
| 8.2 | MaturityAssessment CRUD + scores em batch                       | 5   | ✅ RN19; 10 testes MAT-01..03; achou/corrigiu bug em `cleanDatabase()` (faltava `maturityAssessment`) |
| 8.3 | Tela de avaliação + radar                                       | 6   | ✅ `maturity-assessment-page.tsx` + `MaturityRadar` (Recharts); entrada nos 3 dashboards |
| 8.4 | Maturidade no PDF executivo (radar à mão com pdf-lib)           | 3   | ✅ `drawRadarChart` novo (coordenada de `drawSvgPath` validada em smoke isolado antes); `report.service.ts` parou de devolver `maturity: null` fixo |
| 8.5 | Seed demo TechNova (5 apps, 10 findings, maturidade preenchida) | 4   | ✅ 2C/3H/3M/2L exato, 2 evidências, 4 comentários, 1 avaliação (28 respostas); idempotente, contagens conferidas |
| 8.6 | SonarQube (pipeline) + ZAP baseline — evidências capturadas     | 3   | 🚧 ZAP ✅ (0 FAIL/5 WARN/62 PASS, `docs/evidencias/zap/`); Sonar bloqueado — CI nunca rodou (mismatch `dev`/`develop`, corrigido), falta abrir PR (ação do Rafael) |
| 8.7 | `docs/DEMO.md` + README + diagrama + limitações conhecidas (base pronta: ver "Limitações conhecidas — Fase 5" no fim deste arquivo) | 5   | ✅ README.md + docs/DEMO.md, screenshots reais via Playwright, diagrama Mermaid |
| 8.9 | (descoberta 2026-08-07) Rota DELETE de Evidence — hoje não existe (L-05) | 1 | 📋 |
| 8.10 | (descoberta 2026-08-07) Rate limiting em upload e login (L-07)  | 2   | ✅ Concluída em 2026-09-21 — camadas global/tenant/user/write/endpoint/auth, Token Bucket limitado, testes e cenários k6/JMeter; ver ADR-040 |
| 8.11 | (descoberta 2026-08-07) PDF Executivo: título longo sobrepõe o texto de CVSS/OWASP no "Top 5 riscos" (`lib/pdf/executive.ts`) | 1 | 📋 |
| 8.12 | (descoberta 2026-08-18, `fix/landing-publica`) Landing "cena Three.js" completa (efeito ASCII, samurai procedural, mergulho de câmera por scroll) — nunca foi implementada em nenhum formato neste repositório. KAN-110 ganhou só o placeholder mínimo (ver PRD_VIVO.md); a versão 3D descrita na issue original fica como feature nova, não bugfix. Exige `useHeroScene` com `dispose()`/`cancelAnimationFrame`/descarte de render targets no unmount (evitar vazar contexto WebGL a cada navegação landing↔dashboard) | 8 | ✅ Concluída em 2026-08-19 — ver PRD_VIVO.md §6 e ADR-026 |
| 8.8 | Smoke E2E cronometrado + tag `v1.0.0`                           | 3   | 📋     |

> Slides e ensaios ficam com o Rafael, fora da contagem.
> **Maturidade simplificada:** checklist de perguntas por domínio, escala 1–5, média simples. Sem scoring ponderado, sem níveis por domínio, sem comparativo histórico.

## FASE 9 — DAST (OWASP ZAP) — ✅ concluída em 2026-09-05

| #    | Task                                                             | Estado |
| ---- | ----------------------------------------------------------------- | ------ |
| 9.0  | Reconhecimento: flags do `zap-full-scan.py`, exit codes, estrutura do JSON | ✅ exit code ≠ 0 confirmado como normal (WARN sem FAIL); JSON real capturado virou fixture de teste |
| 9.1  | Schema `DastScan`/`DastFinding` + migration                       | ✅ enum nativo (exceção à filosofia do schema, confirmada com o Rafael) |
| 9.2  | `zap-runner.service.ts` — execFile, SSRF, timeout, cancelamento, fallback simulado | ✅ achado real: timeout de `isDockerAvailable()` (5s) baixo demais nesta máquina, subido pra 10s |
| 9.3  | `dast-findings.service.ts` — parse, normalização, fingerprint, escopo | ✅ validado contra JSON real (24 findings, contadores batendo) |
| 9.4  | API REST (model/repo/service/controller/factory/routes) + RBAC   | ✅ 7 rotas, ownership fina no service, `requestedByName` resolvido pro PDF |
| 9.5  | Testes SEC/RBAC/PIPE/LIFE                                        | ✅ 42 testes novos (315/315 total), cobertura 89-96% nos 3 services novos, sem depender de Docker (`DAST_FORCE_SIMULATE`) |
| 9.6  | Interface `/dast` (lista) + `/dast/scans/:id` (detalhe + polling) + `/dast/scans/:id/report` (iframe ZAP) | ✅ tabela HTML manual (mesmo padrão de `applications-page.tsx`), linha expansível construída do zero (não existia no design system) |
| 9.7  | PDF client-side (`lib/pdf/dast-report.ts`)                       | ✅ reaproveita 100% `lib/pdf/base.ts`; validado com dado real + emoji + texto longo (13 páginas, PDF válido) |
| 9.8  | Validação end-to-end (Juice Shop + testasp.vulnweb.com)          | ✅ ver `docs/DAST.md` §9 e PRD_VIVO.md §6 |
| 9.9  | `docs/DAST.md` + 3 ADRs (028-030) + docs vivos                   | ✅ |

> **Achado de infra (não específico do DAST):** `npm run check` do backend estava quebrado ANTES de qualquer código do módulo — Prisma Client desatualizado + `expo-server-sdk` ausente do `node_modules` + migration `add_expo_push_token` não aplicada no banco de teste. Resolvido como pré-requisito. Ver PRD_VIVO.md §7 (bloqueios).
>
> **Validação visual:** extensão do Chrome não conectou nesta sessão (mesmo bloqueio recorrente de sessões anteriores) — resolvido com o MESMO fallback já comprovado no projeto (Playwright ad-hoc, instalado no scratchpad): 26/26 checks contra a stack de dev real (`npm run dev` nos dois workspaces), cobrindo RBAC visual, responsivo (375/768/1440), polling ao vivo, expansão de linha, filtro/busca, download de PDF via clique real e abertura do relatório HTML do ZAP em nova aba — nenhum erro de console.

## FASE 9.1 — DAST: scan real na stack Docker + watchdog + progresso — 🚧 código pronto, em revisão (2026-09-09)

> Motivada pelo diagnóstico `docs/DAST-DOCKER-GAP.md` (2026-09-06: dentro do
> `docker compose`, TODO scan caía silenciosamente no simulado) somada ao
> requisito novo do Rafael: container do ZAP criado sob demanda, **máximo 2
> scans por vez com aviso em caso de erro**, e **percentual de progresso na
> UI** — mantendo o resultado simulado, com mensagem amigável, quando o real
> falhar. Decisão: `ADR-031`.

| #     | Task                                                        | Estado |
| ----- | ----------------------------------------------------------- | ------ |
| 9.1.1 | Runner em modo daemon conduzido pela API HTTP do ZAP        | ✅ único jeito de obter % real; `zap-full-scan.py` não expõe progresso. Continua 1 container por scan. O bind mount de relatório sumiu — a "Causa 3" do relatório deixou de existir |
| 9.1.2 | DooD: `docker-cli` na imagem da API + socket do host montado | ✅ Causas 1 e 2. Usuário `vulnera` no GID 0 (socket do Docker Desktop é `root:root 0660`). Rede fixa `vulnera-net` |
| 9.1.3 | Watchdog: fila FIFO, máx. 2 simultâneos, abort de travado, alertas | ✅ `dast-watchdog.service.ts`, singleton injetado pela factory |
| 9.1.4 | Migration `progress`/`phase`/`simulated`/`warningMessage` + `GET /status` | ✅ escrita de progresso com throttle; rota literal registrada antes de `/:id` |
| 9.1.5 | UI: barra de progresso, posição na fila, selo "simulado", banner do módulo | ✅ `dast-status-banner.tsx` novo; polling 5s → 3s |
| 9.1.6 | Fallback amigável (falha do real mantém o simulado)          | ✅ exceto cancelamento |
| 9.1.7 | Testes                                                       | ✅ 315 → **333** (runner reescrito, watchdog novo com DAST-WD-01..07, +4 de integração) |
| 9.1.8 | Validação real na stack                                      | ✅ `example.com` em 47s com 7 alertas reais (ZAP 2.17.0); na stack, 3 scans disparados juntos → 2 rodando + 1 na fila, progresso real por fase |
| 9.1.9 | ADR-031 + `DAST.md` + cabeçalho ✅ no `DAST-DOCKER-GAP.md` + docs vivos | ✅ |

> **Achado de ambiente, corrigido como pré-requisito:** `.env.test` local não
> tinha `DAST_FORCE_SIMULATE=true` (embora `dast.test.ts` afirmasse que sim) e
> o banco `vulnera_test` estava sem as tabelas do DAST — a suíte inteira estava
> vermelha por motivo alheio ao código. Ver PRD_VIVO §3 (FEAT-09.1).

---

## FASE 9.2 — DAST: o que o pentester faz com o resultado — 🚧 código pronto, em revisão (2026-09-09)

> Pedido do Rafael: garantir que o watchdog respeita os limites, que o scan
> funciona de verdade, e dar ao pentester o que fazer com o resultado. As três
> frentes foram escolhidas por ele. Decisão em **ADR-032**.

| #     | Task                                                         | Status / notas |
| ----- | ------------------------------------------------------------ | -------------- |
| 9.2.0 | Verificar na stack real o que a 9.1 entregou                 | ✅ DooD confirmado dentro do container; **3 scans juntos → exatamente 2 containers ZAP + 1 na fila**, FIFO end-to-end; 3 scans reais com `simulated: false` em 39-52s |
| 9.2.1 | Limites de RAM/CPU por container do ZAP **(descoberta)**     | ✅ o watchdog limitava *quantos*, nada limitava *quanto*: 2 scans ocupavam ~960% de 1200% de CPU sem teto de RAM. `DAST_ZAP_MEMORY`/`DAST_ZAP_CPUS` + `-Xmx` derivado (o `zap.sh` lê a RAM do host, não do cgroup — sem `-Xmx` a JVM morre por OOM) |
| 9.2.2 | Dois buracos de heartbeat do watchdog **(descoberta)**       | ✅ `withKeepAlive()`: pull da imagem no 1º scan de uma máquina (~3.7GB) e download dos relatórios (2×120s) passavam dos 2min de silêncio e seriam abortados |
| 9.2.3 | Triagem de finding no silo (enum + nota + autor + data)      | ✅ `PATCH /dast/scans/findings/:id/triage`; UI salva no clique; coluna "Triagem" na tabela |
| 9.2.4 | Promoção de finding → `Vulnerability`                        | ✅ fecha os 4 pontos abertos do ADR-029. Vetor CVSS **sugerido e revisado por humano**, nunca inventado — RN10 intacta. Dedup pelo `@unique` do banco; FK `SetNull` pra vulnerability sobreviver ao scan |
| 9.2.5 | Comparação entre duas execuções do mesmo alvo                | ✅ diff por `fingerprint`; validado com 2 scans reais: 11 persistentes, 0 resolvidos, 0 novos |
| 9.2.6 | Testes de integração e unidade                               | ✅ 333 → **353** (`dast-triage.test.ts`: 16 casos) |
| 9.2.7 | Playwright E2E contra a stack real                           | ✅ 6 casos; **pegou um bug que Vitest/Supertest não pegariam** (rota `/vulnerabilities/:id` inexistente) |
| 9.2.8 | ADR-032 + `DAST.md` §11 + docs vivos                         | ✅ |
| 9.2.9 | **Sincronizar o vault (`docs/Vulnera/`) com o módulo DAST**   | ✅ 2026-09-10 — o vault era o único documento vivo que ainda não sabia da existência do DAST. Notas novas: `DastScan`, `DastFinding`, `DAST` (módulo), `Fluxo - Scan DAST`, `Enum - DAST`; changelog do vault com as sessões 28/29/30; `Vulnerability`, `MER`, `Matriz de Permissoes`, `Jornada - Pentester`, `OWASP ZAP`, `Docker Compose`, `Dockerfiles`, `Testes`, `Evidencias para Banca`, `Roadmap Fases` e `Contexto Mestre v4` atualizados. Contradições internas do `DAST.md` (§1 e §10 diziam "não importa para Vulnerability" depois do §11 existir) corrigidas |

---

## FASE 9 — Findings Globais + Query Wizard (~28h) — ✅ concluída em 2026-09-14

> Fecha o finding de auditoria **`BACKEND-002`**. Decisão em **ADR-028**;
> guia de uso em `docs/FINDINGS_QUERY.md`.

| #    | Task                                                              | h   | Estado |
| ---- | ----------------------------------------------------------------- | --- | ------ |
| 9.0  | Auditoria: schema, endpoint atual, listagens existentes, baseline | 2   | ✅     |
| 9.1  | `GET /api/vulnerabilities` com filtros, paginação e facetas       | 6   | ✅     |
| 9.2  | Ordenação por ranking de severidade (`FIELD()` do MySQL)          | 2   | ✅     |
| 9.3  | Leitura do `AuditLog` (era append-only **e** write-only)          | 2   | ✅ (descoberta) |
| 9.4  | Testes: VULN-LIST-01..14, TEN-19..22, AUD-01..03                  | 4   | ✅     |
| 9.5  | Parser do query wizard (`lib/finding-query.ts`)                   | 4   | ✅     |
| 9.6  | Componente canônico `findings-table.tsx` + hooks                  | 5   | ✅     |
| 9.7  | Página `/findings` + detalhe enriquecido                          | 4   | ✅     |
| 9.8  | Remover a listagem antiga e migrar os consumidores                | 3   | ✅     |
| 9.9  | Validação no navegador (extensão conectou) + correção de 4 bugs   | 3   | ✅     |
| 9.10 | Documentação: ADR-028, `FINDINGS_QUERY.md`, PRD, vault            | 2   | ✅     |

---

## INICIATIVA — Exposure & Remediation Management (CP-0 a CP-7) — ✅ CP-0 a CP-7 concluídos em 2026-09-16

> Branch `feat/exposure-remediation-management`. Documento técnico:
> `docs/EXPOSURE_REMEDIATION.md`. Decisões: **ADR-033 a ADR-039** e a seção de
> decisões de implementação em `docs/DECISIONS.md`.

| #    | Task                                                                    | Estado |
| ---- | ----------------------------------------------------------------------- | ------ |
| CP-0 | Baseline: branch, build do web destravado, ADR-033, decisões D1–D10      | ✅ |
| CP-1 | Application Context (ambiente, criticidade, exposição, sensibilidade)    | ✅ |
| CP-1b| Contexto embutido no DTO do finding (PENTESTER não lê `/applications`)   | ✅ |
| CP-2 | SLA Engine: `SlaPolicy`, ciclo por finding, estados derivados           | ✅ |
| CP-2b| Filtro `slaState` nos DOIS construtores + `slaDueSoonAt` persistido     | ✅ |
| CP-3 | Vulnera Risk Score aditivo + faixas + `vrsFactors` auditável            | ✅ |
| CP-4 | Risk Acceptance: entidade, alçada, pausa de SLA, expiração preguiçosa   | ✅ |
| CP-4b| FK de `revokedById` por migration ADITIVA (a aplicada não foi editada)  | ✅ (descoberta) |
| CP-5 | Playbooks + importação OWASP por CLI + snapshot offline com sha256      | ✅ |
| CP-5b| Três camadas contra XSS (escrita, renderização, CSP real no preview)    | ✅ |
| CP-5c| Parser tolerante à tradução pt-BR divergente do A10                     | ✅ (descoberta) |
| CP-6 | Saved Queries / Watchlists com canonização da query                     | ✅ |
| CP-7 | Quadro de remediação por menu (sem arrastar) + `assignedTo` ponta a ponta| ✅ |
| CP-7b| Correção do `where()`: chaves `AND` concorrentes apagavam filtros        | ✅ (descoberta) |
| CP-7c| `config/` faltando no `COPY` do Dockerfile do web                       | ✅ (descoberta) |
| VAL-01 | Critérios de aceite, seis cruzamentos e matriz de evidências CP-1–CP-7 | ✅ `docs/EXPOSURE_REMEDIATION_ACCEPTANCE.md`; histórias, UCs, critérios e evidências documentados; specs E2E-EXP-01..09 revisados, com reexecução local do Playwright ainda bloqueada por dependência ausente |
| VAL-02 | Hardening P2 e validação final CP-1–CP-7 | ✅ Locks transacionais em SLA/Saved Query; candidatos mínimos e lazy no quadro; playbook customizado para PENTESTER membro; filtros/expiração; cleanup E2E-EXP-05/06 por marcador único. **API focal 75/75 · Web serial 128/128 · lint 0 erros · contraste 66/66**; `docker compose build --no-cache` API/Web verde e stack saudável; validação manual moveu/restaurou cartão. Playwright E2E não reexecutado no host (`@playwright/test` ausente); dependências foram instaladas normalmente nas imagens Docker. Sem alteração de schema, migration ou lockfile nesta validação |
| CP-8 | Exposure Graph / Cadeias de Exposição                                   | ✅ v1 em 2026-11-09 (branch `feat/cybergraph-exposure-graph`) — ver `docs/EXPOSURE_REMEDIATION.md` §9 e ADR-051 |

---

## Findings de auditoria

> Os achados da auditoria consolidada, com o estado de cada um. Antes desta
> entrega os finding IDs (`BACKEND-00x`) eram citados em prompts mas não tinham
> registro no repositório — esta seção passa a ser o registro.

| # | Finding | Estado | Fechado por |
| --- | --- | --- | --- |
| `BACKEND-002` | **A listagem de findings não filtra no servidor** — *"controller aceita apenas `projectId`; queries não têm severity/status/OWASP/skip/take"*. Era a causa raiz das duas implementações de listagem no frontend: sem filtro no backend, filtrar em memória era a única saída. | ✅ **Fechado em 2026-09-14** | Fase 9. `GET /api/vulnerabilities` passou a aceitar `projectId`, `applicationId`, `companyId`, `createdBy`, `severity`, `status`, `owaspCategory`, `search`, `createdFrom`/`createdTo`, `page`/`pageSize` e `sortBy`/`sortOrder`, com facetas por `groupBy`. **Canários que provam:** `VULN-LIST-01` (paginação), `VULN-LIST-02/03` (severidade, OR dentro do campo), `VULN-LIST-04` (AND entre campos), `VULN-LIST-05` (busca em título e descrição), `VULN-LIST-06` (intervalo de datas), `VULN-LIST-07` (ordenação por ranking de severidade) e `07b` (os dois construtores de filtro concordam), `VULN-LIST-08` (página 2 não repete a 1), `VULN-LIST-09` (facetas refletem os outros filtros), `VULN-LIST-10` (enum inválido → 400), `VULN-LIST-11` (`pageSize` clampado), `VULN-LIST-12/14` (projeto, aplicação, OWASP, autor). Isolamento preservado por `TEN-19..22` |

⚠️ `docs/FINDINGS_REMEDIATION.md` **não existe** neste repositório, e nenhum
outro `BACKEND-00x` está registrado em lugar nenhum. Se a auditoria consolidada
tiver outros achados, eles precisam ser trazidos para cá — hoje vivem só nos
prompts.

---

## Removido do escopo

> O corte histórico abaixo permanece aplicável ao editor/sugestão de findings.
> ADR-048 reintroduziu em 23/10/2026 somente o assistente de orientação web,
> com Gemini opcional e ajuda local, sem IA no mobile ou operações sobre dados.

| Removido                                                       | Quando     | Motivo                                      |
| -------------------------------------------------------------- | ---------- | ------------------------------------------- |
| IA / Gemini (sugestão de finding, rate limit, botão no editor) | 2026-08-03 | Corte de prazo; não é o que a banca avalia  |
| Chat em tempo real (Socket.IO)                                 | 2026-07-26 | `VulnerabilityComment` cobre a comunicação  |
| Tickets de suporte                                             | 2026-07-26 | Escopo administrativo sem valor de demo     |
| E-mail transacional (Nodemailer/Mailhog)                       | 2026-07-26 | `AuditLog` cobre a rastreabilidade          |
| Prometheus + Grafana                                           | 2026-07-26 | Observabilidade não é critério de avaliação |
| ~~Testes E2E (Playwright)~~ **revertido**                      | 2026-07-26 → **de volta em 2026-09-09** | Voltou ao escopo na Fase 9.2: `app/web/e2e/` roda contra a stack real; fora do `npm run check` |
| Viewer de PDF no mobile                                        | 2026-08-03 | Corte do escopo mobile                      |
| Maturidade completa estilo SAMM                                | 2026-08-03 | Vira checklist simples                      |
| Varredura antivírus/malware no upload de Evidence               | 2026-08-05 | Validação é de tipo (magic number) e tamanho, não de conteúdo malicioso — limitação conhecida, documentar no README/DEMO |

Tudo isso entra como **trabalho futuro** no README — e a redução consciente de escopo sob restrição de prazo é material de defesa na banca.

---

## Limitações conhecidas — Fase 5 (Vulnerability + Evidence)

> L-01..L-08 levantadas na sessão de endurecimento de **2026-08-07**; L-09..L-11 na Fase 6.5, em **2026-08-09**.
> Contexto original: Todas foram
> **encontradas, avaliadas e conscientemente não corrigidas** — cada uma tem o
> motivo registrado. Material direto para a seção de limitações do README/DEMO
> (task 8.7) e para a defesa na banca: saber onde o sistema não protege vale
> mais que fingir que protege em tudo.

| # | Limitação | Por que não foi corrigida | Mitigação existente |
| --- | --- | --- | --- |
| L-01 | **Sem varredura antivírus/malware no upload.** A validação é de tipo e tamanho, não de conteúdo. | Exigiria integrar engine de AV — fora do escopo do MVP (já registrado em "Removido do escopo" em 2026-08-05). | Tipo restrito a 4 formatos por magic number; nome reescrito com UUID; nada é executado no servidor. |
| L-02 | **Polyglot é aceito.** Arquivo com header PNG/JPEG/PDF válido seguido de payload arbitrário passa na validação. | Bloquear exigiria parse completo de cada formato. A assinatura prova como o arquivo se apresenta, não que o resto seja inofensivo. | Nome UUID (nunca executável pelo nome), extensão derivada do tipo **detectado**, download sempre `attachment` + `nosniff`, nenhum caminho de código que interprete o conteúdo. Comportamento coberto por teste (SEC-EV-07). |
| L-03 | **PDF com bytes antes do `%PDF` é recusado.** A spec do PDF tolera até 1024 bytes de lixo antes do header; exigimos offset 0. | Falso-negativo **preferido de propósito**: aceitar assinatura em offset arbitrário é justamente o que facilita polyglot (L-02). | PDFs de ferramentas normais começam em offset 0. Coberto por teste que documenta a escolha. |
| L-04 | **Acesso negado responde 403, não 404.** Um atacante com um ID válido de outra company aprende que o recurso existe. | O `CLAUDE.md` §9 define `FORBIDDEN`→403 como padrão do projeto, e as Fases 3/4 já usam 403 em TEN-01..06. Mudar só a Fase 5 criaria inconsistência; mudar tudo quebraria contrato já mergeado. | IDs são `cuid()`, não enumeráveis por força bruta — o ganho do 404 é marginal. Isolamento em si é total e provado por TEN-07..13. |
| L-05 | **Não há rota de DELETE para Evidence.** Uma evidência anexada por engano não pode ser removida pela API. | Criar a rota é **feature nova**, fora do escopo de uma sessão de endurecimento. | Anexar evidência errada exige refazer o finding ou remoção manual no banco. **Candidata a task da Fase 8.** |
| L-06 | **`text/plain` aceita qualquer texto UTF-8**, inclusive HTML, SVG, JS ou script shell renomeados para `.txt`. | Texto não tem assinatura binária própria; distinguir "texto de log" de "texto que é código" exigiria heurística frágil e cheia de falso-positivo. | Servido sempre como `attachment` + `nosniff` + `Content-Type: text/plain` — o navegador não renderiza. Bytes de controle são recusados desde 2026-08-07. |
| L-07 | **Rate limiting é local à instância.** Em memória, portanto um restart zera os buckets e várias réplicas não compartilham a cota. | O MVP opera em instância única; Redis/store compartilhado permanece fora do escopo atual. | A proteção cobre global/tenant/user/escrita/endpoints e autenticação; escalar horizontalmente exige trocar somente a implementação do store. Ver ADR-040. |
| L-09 | **A paridade de acessibilidade foi provada em jsdom, não em leitor de tela real.** NVDA e VoiceOver não foram testados. | Exigiria máquina com leitor de tela instalado e um protocolo de teste manual — fora do que uma sessão automatizada alcança. | 14 testes cobrindo role/ARIA/teclado/foco item a item do contrato, mais `axe-core` sem violações. O que NÃO se prova é a experiência de escuta: ordem de anúncio, verbosidade, se o texto faz sentido em voz alta. **Candidata a task da Fase 8.** |
| L-10 | **A validação visual no navegador real não foi feita na Fase 6.5.** Aparência, responsividade em 375/768/1440 e console limpo não foram conferidos. | A extensão do Chrome não conectou na sessão (mesmo bloqueio da Fase 6). | Build e tipos limpos; 24 testes de frontend em jsdom; contraste medido matematicamente. **Pendente para o Rafael** — os 10 itens estão no bloqueio de 2026-08-09 do `PRD_VIVO.md`. |
| L-11 | **O risk score da SÉRIE TEMPORAL é aproximado**, diferente do valor exato do `summary`. | Reconstruir o CVSS de cada finding aberto em cada período passado exigiria tabela de snapshot, que o ADR-025 evitou de propósito. | Serve para ver TENDÊNCIA, que é a função da linha. Está comentado no código, dito no ADR-025 e visível na interface. O `summary` — o número que a pessoa lê — é exato. |
| L-08 | **Uploads ficam em disco local**, não em storage externo com versionamento. | Decisão de infraestrutura do MVP (`UPLOADS_DIR` + volume Docker). | Volume nomeado sobrevive a `docker compose down`; caminho sempre contido sob `UPLOADS_ROOT`. |
| L-15 | **O donut de severidade não renderiza** — só a legenda aparece, no dashboard do CLIENT e no de aplicação. Recharts avisa `width(0) and height(0)` dentro de um contêiner `h-48 w-48` legítimo. | Pré-existente (provável efeito do upgrade para `recharts@^3.10.1`, major). Encontrado na validação da Fase 9, em componente que a entrega não tocou — §0.2 S6. | A informação não se perde: a legenda lista severidade e contagem em texto, e os KPIs numéricos acima estão corretos. O gráfico é reforço, não portador. |
| L-16 | **✅ Resolvida em 2026-10-01 — falha de rede silenciosa fora da Fase 9.** Registro histórico: o padrão `online` pausava consultas sem erro ou recuperação. | A correção global antes adiada foi entregue na task de navegação: `networkMode: always`, retries transitórios limitados e feedback de carregamento. | Consulta com onlineManager offline, erro definitivo e recuperação cobertos em `query-client.test.ts`; ADR-044. |
| L-17 | **Uma queda da API desloga o usuário.** O refresh falha, e o interceptor de `lib/api/client.ts` não distingue "refresh recusado" (401 legítimo) de "refresh não chegou ao servidor" (rede), chamando `clearAuth()` nos dois casos. | Pré-existente; mexer no interceptor de autenticação é risco desproporcional numa entrega de listagem. | A sessão volta com um login; nenhum dado se perde. |
| L-19 | **O Select customizado não funciona dentro do Dialog.** O painel do Select abre em portal fora do conteúdo do modal; o `Dialog` torna os siblings inertes e trata o clique nesse painel como clique externo. Em 2026-10-06, Chrome também confirmou `z-index: 40` atrás do modal em `60` no contexto de risco. | Corrigir a infraestrutura compartilhada de portal/foco/dismiss ampliaria o escopo da Issue #19. Encontrado durante CP-2 em 2026-09-30; aplicar a regra S6. | Para o seletor de empresa desta issue, usar `<select>` nativo dentro do modal, estilizado com `CLASSES_CONTROLE`; mantém teclado nativo e a interação dentro do foco do diálogo. Mesma solução aplicada em 2026-10-06 aos três seletores de contexto; o formulário foi corrigido sem alterar infraestrutura global. Evoluir o Select/coordenação de overlays fica como trabalho futuro. |

---

## Limitações conhecidas — Build / Docker

> Levantadas em **2026-09-14** ao destravar o `docker compose up --build`, e
> **restauradas em 2026-09-15** no CP-0 da iniciativa Exposure & Remediation.
>
> ⚠️ **Por que sumiram e voltaram:** esta seção entrou junto do fix `74cb60e` e
> foi removida pelo revert da landing (`31988ba`), que levou o fix junto por
> estar na mesma árvore. O build ficou quebrado em `dev` e `main` de 2026-09-14
> a 2026-09-15 sem nenhuma limitação registrada explicando por quê. Mesmo
> critério das demais: encontradas, avaliadas e conscientemente não corrigidas.

| # | Limitação | Por que não foi corrigida | Mitigação existente |
| --- | --- | --- | --- |
| L-12 | **Build da imagem não é reproduzível.** `package-lock.json` está no `.gitignore`, então nenhum lock chega ao contexto de build — cada `docker build` re-resolve as versões dentro das faixas de semver e pode trazer uma transitiva diferente da que o dev testou. | Passar a versionar o lock é decisão de projeto (afeta API, web e mobile) e exige validar `npm ci` nos três Dockerfiles. **Decisão do Rafael.** É também a causa-raiz de L-13. | Versões diretas pinadas por `^` em `package.json`; a stack é validada à mão antes da demo. `npm install -g npm@11` (L-13) neutraliza o sintoma mais grave |
| L-13 | **`npm install -g npm@11` é obrigatório nas imagens de API e Web.** O npm 10.9.8 que vem no `node:22-alpine` aborta com `Cannot read properties of null (reading 'edgesOut')` ao montar o grafo de peers sem lock (bug do Arborist). | O bug é do npm, não do projeto; resolver de verdade exigiria versionar o lock (L-12). **Reproduzido de novo em 2026-09-15** no CP-0, com npm 10.9.8, estágio `[web 4/8] RUN npm install`. | Linha presente e **documentada nos dois Dockerfiles**, com aviso de que já foi perdida uma vez. O comentário do `app/api/Dockerfile` referencia o do web e vice-versa |
| L-14 | **O `tsc --noEmit` do build da imagem type-checka os arquivos de teste.** `npm run build` roda `tsc --noEmit && vite build`, e o `tsconfig.json` inclui `src` inteiro — um erro de tipo em `*.test.tsx` derruba o build de produção. | É também a única checagem de tipos automatizada com gatilho: o CI só roda SonarQube, e `npm run check` é lint + contraste + testes, sem `tsc`. Removê-la do Dockerfile deixaria o `tsc` sem nenhum gatilho automático. | Aceito de propósito enquanto o CI não rodar `tsc`; o efeito é conservador (falha a mais, nunca a menos). Foi o que expôs a peer `@testing-library/dom` faltante |
| L-18 | **Peers usadas pelo código precisam estar declaradas à mão.** `@testing-library/react@16` não implementa `screen`/`waitFor`/`within` — só reexporta de `@testing-library/dom`, declarada como peer. Na máquina do dev o npm instala a peer sozinho, então a ausência da declaração fica invisível até o container. | Não é bug: é o comportamento correto de peer dependency. Auditar todas as peers do projeto é trabalho próprio. | `@testing-library/dom@^10.4.1` declarado explicitamente em `app/web/package.json` desde 2026-09-15 — o código usa aqueles símbolos, então a dependência é real e deve ser declarada, não herdada por acaso do resolvedor |

---

## Regras

- ✅ marcado pelo agente ao concluir (CLAUDE.md §0.1 R2)
- Consolidar ou dividir task = editar a linha, nunca duplicar
- Task descoberta no meio de uma fase → adicionar com `(descoberta)` na descrição
- JIRA sincronizado manualmente ao fim de cada fase, com as KANs listadas no relatório do agente
