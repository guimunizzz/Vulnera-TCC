<!-- Registra a integração e as evidências finais da Wave B2B para revisão da Issue #84 e para a próxima sessão. -->
# QA da Wave B2B em 2026-11-28

**Security Gate independente — GO WITH CONDITIONS.** A adesão completa passou com Turnstile real no Brave. Os bloqueios de sessão e a revogação do convite foram confirmados pela API real e pelo estado persistido. A confirmação nativa dessas duas ações no Brave ficou pendente. A rodada permite publicação em rascunho para revisão.

## Integração

- Branch `feat/unified-onboarding-tenant-security`, base original `db91b70`, checkpoint publicado `67114e9` e `origin/dev` em `54c6f36`. A integração incorporou 61 commits da `dev` por merge `0d669f40c539e3a8353e35b1a5714a82b226f2f2`. O SHA de código validado é `c4a3ff734abc27820ade57ba27a08cf2d6eb53ac`.
- Foram resolvidos nove conflitos. API: schema Prisma e centralizador de rotas. Web: `App.tsx`, `dashboard-header.tsx`, `sidebar.tsx`, `threat-intel-page.tsx` e `auth.store.ts`. Documentação: backlog e changelog. Em `App.tsx`, a validação comparou 14 declarações duplicadas aos registros preservados e conferiu a presença dos guards de equipe e administração.
- Exposure Graph, comentários no grafo, triagem, SLA, Conformidade, paleta de comandos, landing e Assistente permaneceram integrados. A paleta e a sidebar compartilham a visibilidade de Minha equipe e o fluxo da Central. A rejeição automática inicial à operação de resolução de `App.tsx` foi superada com uma aprovação específica e uma checagem explícita de preservação de rotas.
- O commit `84f49b2` minimiza o diretório legado de MEMBER e revalida destinatários de notificações de grafo. `825b987` adapta a fixture do assistente ao middleware de identidade persistida e serializa a criação de usuários da fixture que apresentava deadlock intermitente. `c4a3ff7` atualiza a expectativa do nome acessível no formulário e o espaçamento do Skeleton.
- O checkout principal foi o único worktree. Luna Backend resolveu os conflitos da API, validou o schema isolado e rodou Jest. Luna Frontend integrou navegação, guardas de sessão e estados protegidos e rodou a regressão Web. Luna Security avaliou a composição de `0d669f4` e revisou os controles alterados após a correção. Sol coordenou o merge, os commits, Docker, dados de QA, Brave e a publicação.

## Resultados técnicos

| Verificação | Evidência observada |
|---|---|
| Prisma | Client 6.19.3 gerado e schema validado. Schema novo e schema manual aplicaram 26/26 migrations. Upgrade da `dev` aplicou 24 migrations antes das fixtures e as duas B2B depois. `migrate status` atualizado e `migrate diff` sem diferenças. |
| Upgrade | Três identidades preservadas, uma permissão legada concedida ao CLIENT elegível, dois CNPJs originais preservados, um pedido antigo sem snapshot e um comentário de grafo preservado. |
| API | Rodada final de Jest focal com 28/28 suítes e 445/445 testes. Incluiu acesso, sessão, concorrência relevante, tenants, equipe, GraphComment, triagem, Exposure Graph e Assistente. Build TypeScript e lint focal passaram. |
| Check global da API | Exit 1 no lint, antes de Jest. Os quatro erros são iguais aos da `dev` em `graph-comment.model.ts` e `memory-job-queue.ts`. Jest foi executado separadamente. |
| Web | Vitest integral inicial 989/991 em 112/114 arquivos. Após correções, 18/18 nos dois arquivos afetados. Evidência distinta de 991/991 em 114/114 arquivos, sem nova rodada integral. ESLint 0 erros e 9 avisos herdados. TypeScript, build Vite e contraste 132/132 passaram. |
| Acessibilidade | Detalhe do Security Graph passou 10/10. A falha histórica de nome acessível não reapareceu. O commit `3be8452` altera nomes da marca e do Assistente, sem vínculo demonstrado com a falha histórica do grafo. No Brave foram observados rótulos de formulário, histórico da Central e estados de recurso indisponível. |
| Mobile | O typecheck do Expo passou em 52 arquivos de código e configuração. O comando padrão inclui snapshots de `app/mobile/output` e falha nas referências desses artefatos. |
| Docker | Builds API e Web passaram. Ambas as imagens em execução têm o SHA `c4a3ff7`. Web, `/api/health` e MailHog responderam 200. MySQL e Redis saudáveis. Os IDs de MySQL, Redis, MailHog e TeamSpeak foram preservados. |
| CI | Workflow Tenant Security configurado para PRs à `dev`, com MySQL exclusivo. O recorte é focal e não executa diretamente todas as suítes novas de grafo, triagem e Web. O resultado remoto depende da execução após a publicação. |

O runner histórico `vulnera-qa-api-runner.cjs` não estava nos arquivos recuperados. As evidências acima foram produzidas com os scripts atuais. `npm ci` na raiz detectou divergência do lockfile local ignorado. O `npm install` de validação rodou com gravação do lockfile desativada. O lockfile versionado do Mobile permaneceu sem alteração.

O erro inicial da migration de collation ocorreu no `CREATE TEMPORARY TABLE`, antes do primeiro `ALTER` permanente. Foram ajustadas somente as contas dos schemas descartáveis. A tentativa incompleta foi marcada como revertida nesses schemas antes de retomar. A aplicação antiga possuía 25 migrations, iguais às da imagem do checkpoint, além dos três marcadores básicos do seed. O seed completo já presente foi verificado por marcadores, sem reexecutar. O banco `vulnera` foi preservado. O `.env` local da API contém uma aspa excedente no nome do banco do `DATABASE_URL` e ficou fora do QA, que usou o overlay local e o schema isolado.

## QA real no Brave e na API

| Exercício | Resultado |
|---|---|
| Adesão com Turnstile real | Formulário rejeitou campos obrigatórios vazios, carregou plano e foi enviado com o widget real. MailHog entregou a verificação e o convite. Depois de confirmar o e-mail, a Central exibiu uma solicitação e o ADMIN aprovou uma vez. |
| Ativação B2B | Novo OWNER ativou a conta, entrou direto no dashboard e visualizou sua empresa em Minha equipe. Leitura do banco confirmou pedido `ACTIVATED`, e-mail verificado, convite consumido, um evento de aprovação, um evento de ativação, um OWNER, uma empresa e uma assinatura `ACTIVE` no plano escolhido. |
| Convite e rotação | OWNER Alpha emitiu e reenviou convite. MailHog recebeu duas mensagens locais. O Brave recusou o link anterior, ativou o MEMBER com o reenvio e recusou reutilização. O novo MEMBER entrou e viu somente sua equipe Alpha. |
| Bloqueio de convite e sessões | Na API real, revogação do segundo convite retornou 204 e o token passou de válido a inválido. Desativação do MEMBER sintético retornou 204, a consulta que antes retornava 200 passou a 401 e o refresh retornou 401. O banco confirmou desativação e ausência de refresh ativo. A confirmação nativa dessas duas ações pelo Brave não foi concluída. |
| Alpha e Beta | OWNER e MEMBER de ambas as empresas viram suas próprias equipes. OWNER Alpha viu aplicação própria e a mesma mensagem neutra para aplicação Beta e identificador inexistente. No MEMBER Beta foram conferidos projetos e finding próprios, relatório de projeto em revisão, agendamento desativado, notificação, Exposure Graph e Conformidade. Não havia dados Alpha nas telas Beta verificadas. |
| Papéis | ADMIN acessou Central, Findings e redirecionamento da seção comercial. PENTESTER viu Findings e seu projeto atribuído, com negativa para projeto sem atribuição e ficou sem a entrada para a Central. CLIENT teve Findings do projeto e permaneceu sem o atalho global. |
| VUL-QA-01 | Brave exibiu `0 solicitações`, `1 solicitação` e os plurais `10 aplicações` e `10 projetos`. A bateria Web cobre zero, singular e plural nos componentes afetados. |
| VUL-QA-02 | Equipe somente leitura para MEMBER em Alpha/Beta, sem ações de gestão. A API verificou projeção mínima, conta ativa, bloqueio a outro tenant e perfil próprio completo. |
| VUL-QA-03 | Menu global de Findings ausente para OWNER/MEMBER e preservado para ADMIN/PENTESTER. Findings permitido no projeto de Beta. |

O overlay efetivo usa `http://localhost:8086` em `PUBLIC_WEB_URL` e `CORS_ORIGIN`, SMTP no MailHog e Siteverify com `localhost` e `access-request`. A chave pública foi verificada no bundle Web e a secret, somente no runtime API. Nenhum SMTP externo, provedor Gemini ou scan real foi acionado. O DAST ficou em modo simulado e os dois agendamentos fictícios permaneceram desativados. A Central comercial foi aberta e seu redirecionamento foi testado. A decisão comercial legada tem cobertura de API. Ficam para completar no Brave a decisão comercial legada, a confirmação nativa de revogação e desativação e a matriz ampliada de acessibilidade.

## Security Gate

| Controle | Parecer sobre o código integrado e evidência da validação |
|---|---|
| SEC-01 | Identidade ativa, papel vigente e versão de sessão conferidos no banco. Desativação invalidou access e refresh na API real. |
| SEC-02 | Rotação transacional e validação das expirações JWT e persistida. Testes de autenticação e rotação passaram na rodada focal. |
| SEC-03 | Gestão da empresa deriva OWNER e tenant persistidos ou exige ADMIN. MEMBER usou equipe somente leitura. |
| SEC-04 | Solicitação comercial restrita a OWNER, com decisão administrativa e estado conferido no banco. Regressões de assinatura aprovadas. |
| SEC-05 | As decisões comerciais serializam na empresa e gravam auditoria na mesma transação. As suítes focais comerciais passaram. |
| SEC-06 | Último OWNER ativo protegido. Recuperação administrativa preserva histórico e não recupera sessões antigas. |
| SEC-07 | Retomada legada depende de permissão persistida, concedida no upgrade apenas ao elegível. |
| SEC-08 | Alteração direta de e-mail bloqueada até reverificação. O canário conferiu o e-mail persistido. |
| SEC-09 | Escritas da aplicação usam CNPJ canônico. O upgrade preservou as formas legadas. |
| SEC-10 | Elegibilidade e snapshot do plano revalidados no domínio. A ativação real utilizou o plano associado à solicitação. |
| SEC-11 | Workflow focal revisado no código. O resultado remoto fica sujeito ao CI do PR. |

Os achados de excesso de dados do MEMBER e notificação ao ex-integrante foram corrigidos em `84f49b2` e revistos de forma independente. A listagem e a consulta de colegas no diretório legado entregam só ID e nome ao MEMBER. A notificação de Exposure Graph confere o vínculo ao tenant ao gravar. A notificação de DAST usa a autorização de leitura do scan. Os dois canários executaram no Jest focal final.

**Riscos residuais.** A janela entre a revalidação do acesso e o início do job DAST segue como risco condicional para revogação concorrente. A interface iguala o estado de negado e inexistente, enquanto os endpoints preservam a diferença HTTP 403/404. O Assistente está em modo local no QA. Habilitar o provedor externo exige governança separada sobre o texto livre que o usuário envia. A revisão independente não confirmou achado crítico ou alto pendente nesse recorte.

**Revisão antes de merge.** Conferir CI da `dev`, concluir os cenários manuais pendentes e revisar os riscos residuais. [Issue #84](https://github.com/guimunizzz/Vulnera-TCC/issues/84).


## Checkpoint de homologação final em 2026-11-30

**NO-GO.** O GitHub informou conflito entre o PR #90 e a `dev` em `00d8496`. A branch da wave continuava em `8682041` na retomada. O Tenant Security passou no SHA de entrada. [Execução 46152668786](https://github.com/guimunizzz/Vulnera-TCC/actions/runs/46152668786).

| Jornada | Situação | Evidência e retomada |
|---|---|---|
| QA-FINAL-01 — Revogar convite | BLOCKED | A rodada anterior recebeu resposta de limite de tentativas e nenhum convite novo foi persistido. A API real já comprovou revogação em outra fixture. Falta confirmar o fluxo completo pela interface no runtime de QA. |
| QA-FINAL-02 — Desativar MEMBER | BLOCKED | A fixture autenticou e leu a equipe. O Brave abriu o diálogo do OWNER e interrompeu o controle. Na retomada, o banco registrava conta ativa, versão 0 e um refresh válido. A desativação dessa fixture segue pendente. |
| QA-FINAL-03 — Comercial legado | BLOCKED | A fixture está ativa e elegível no schema de QA. O login na instância atual retornou 401 porque a API voltou a usar o banco de desenvolvimento. Falta a decisão na Central e a evidência persistida dessa jornada. |
| QA-FINAL-04 — Acessibilidade | BLOCKED | Diálogo, rótulos e mensagem de validação foram observados em rodadas anteriores. Falta a amostra final de teclado, foco, temas e reflow nas telas alteradas. |

O runtime atual foi preservado. As duas imagens de QA já existem. A restauração isolada da API e do Web precisa ser coordenada antes de retomar o Brave. A única correção de ambiente foi a aspa excedente no `DATABASE_URL` do `.env` ignorado. Nenhuma suíte integral foi repetida.

### Mudanças na dev após a integração anterior

A dev avançou 51 commits e 102 arquivos de 54c6f36 a 00d8496. O GitHub confirmou conflito no PR. A comparação em memória dos oito arquivos comuns identificou sobreposição direta no topo de docs/BACKLOG.md. Preserve os marcos das duas branches. Os outros sete exigem revisão semântica, em especial schema, parsers, worker DAST e os estados protegidos no Web. Quatro migrations novas na dev elevam o conjunto previsto de 26 para 30. O novo repositório de resumos por e-mail precisa manter a exclusão de destinatários desativados, já aplicada aos produtores na wave. A validação de uma futura integração inclui migrations em schema isolado, focais de tenancy, workers, ingestão e digest, build Web após Vite 7 e CI no novo SHA. [Comparação no GitHub](https://github.com/guimunizzz/Vulnera-TCC/compare/54c6f36...00d8496).

### Revisão independente residual

- **MEDIUM — autorização administrativa de equipe.** A matriz da Issue prevê leitura, convite e revogação para ADMIN global. O serviço de equipe deriva o escopo exclusivamente de CLIENT com papel OWNER para mutações, e o teste espera 403 no convite por ADMIN. A desativação genérica por ADMIN existe e cobre parte do requisito. A resolução precisa alinhar a matriz com a política aprovada ou implementar o escopo administrativo explícito. Referências: `company-invitation.service.ts`, `company-invitation.routes.ts` e `company-invitations-wave.test.ts`.
- **MEDIUM — revalidação de autorização DAST.** A revisão estática confirmou que o disparo agendado valida a autorização da aplicação, enquanto o worker de scan não revalida a autorização, o host e o estado do agendamento ao iniciar o job enfileirado. O efeito sob revogação, expiração ou troca do host foi inferido do fluxo. Nenhum scan foi executado. A revisão exige uma checagem vinculada ao início efetivo.
- **LOW — diferença HTTP 403/404.** O cliente HTTP pode inferir a existência de um identificador. A interface exibe uma negativa neutra e a resposta de erro omite dados do recurso.
- **Informativo — SEC-11.** O workflow remoto aprovado é focal na API, com lacunas para DAST, workers, agendamentos e Web. O resultado não substitui evidência nessas superfícies. Os controles de sessões e refresh permaneceram coerentes na revisão estática.

### Matriz dos 16 critérios originais

| Nº | Critério | Situação | Evidência |
|---|---|---|---|
| 01 | Um novo cliente realiza uma única solicitação de adesão. | PASS | Brave, Turnstile real, e-mail verificado e uma solicitação registrada. |
| 02 | Uma única aprovação administrativa autoriza a entrada inicial. | PASS | Central no Brave e um evento de aprovação persistido. |
| 03 | User, Company e Subscription são criados atomicamente. | PASS | Prova real do estado final e testes de transação/rollback no Jest focal. |
| 04 | OWNER pode convidar colaboradores para sua própria empresa. | PASS | Convite, reenvio e ativação Alpha pelo Brave e MailHog. |
| 05 | MEMBER utiliza a assinatura e os recursos autorizados da empresa. | PASS | Jest de assinatura e equipe, recursos do próprio tenant no Brave. |
| 06 | MEMBER não possui privilégios administrativos indevidos. | PASS | Equipe somente leitura e canários de negação de mutações e dados excedentes. |
| 07 | Desativação de colaboradores invalida seu acesso. | PASS | Na API real, consulta e refresh passaram de autorizados a 401. Confirmada a desativação persistida de uma fixture anterior. |
| 08 | Convites preservam confidencialidade, expiração e uso único. | PASS | Jest focal de expiração, hash, concorrência e revogação. Rotação e uso único comprovados no Brave. |
| 09 | Nenhuma violação cross-tenant nos cenários de segurança testados. | PASS | Canários Alpha/Beta em Jest e jornadas observadas. Cobertura limitada aos cenários executados. |
| 10 | Nenhum finding crítico ou alto relacionado ao escopo permanece aberto. | PASS | Revisão estática independente sem achado crítico/alto confirmado. Duas condições de severidade média impedem a aprovação. |
| 11 | Usuários e empresas existentes continuam funcionando. | PASS | Upgrade com fixtures legadas preservadas e testes de compatibilidade. Decisão comercial legada pelo Brave permanece pendente. |
| 12 | Regressões relevantes são corrigidas. | PASS | VUL-QA-01 a 03 e retestes de Web/API concluídos no SHA de código publicado. |
| 13 | Migrações são verificadas em ambiente isolado. | PASS | 26 migrations em schema novo e QA manual e upgrade 24→26 com dados legados. |
| 14 | Matriz de autorização e cobertura de testes estão documentadas. | PASS | Relatório original e esta revisão detalham papéis, divergência de ADMIN e evidências. |
| 15 | Security Gate independente é aprovado. | FAIL | Residual84 emitiu NO-GO por duas condições de severidade média. |
| 16 | Validação manual é concluída antes do merge. | BLOCKED | Quatro jornadas finais pendentes. Runtime atual desvinculado do schema QA. |

**Continuidade.** Manter o PR em rascunho enquanto persistirem o conflito da base, a decisão sobre gestão administrativa de equipe, a condição de início do worker DAST e a homologação manual. As dívidas herdadas de lint global, snapshots Mobile, instalação npm e governança do Assistente continuam separadas.

## Encerramento da Wave B2B em 2026-11-30

A branch da Wave B2B integrou `origin/dev` em `00d8496` pelo merge `07faf30`. A resolução preservou o histórico das duas frentes no backlog. A revisão independente manteve **GO WITH CONDITIONS** após os dois achados MEDIUM serem corrigidos. A liberação para revisão humana depende da homologação abaixo, da mergeabilidade e do CI do head publicado. [Checks do PR #90](https://github.com/guimunizzz/Vulnera-TCC/pull/90/checks).

### Código e ambiente

- `8a55ac3` permite que ADMIN ativo escolha explicitamente uma empresa na Central e gerencie equipe, convites e desativação naquele escopo. OWNER conserva a gestão da empresa própria. MEMBER consulta apenas ID, nome e papel de pessoas ativas da sua empresa. PENTESTER fica sem gestão de equipes.
- `5421cf2` e `4b17e34` revalidam identidade, papel, tenant, agendamento, host e verificação de autorização no claim transacional DAST. Autorizações revogadas ou vencidas são encerradas com estado FAILED e auditoria sanitizada antes do runner. O retry é limitado aos conflitos que confirmam rollback e a falha só atualiza o estado QUEUED. O canário MySQL verificou persistência, replay e um único claim concorrente. A exceção de agendamentos globais por URL mantém as condições do ADR-056.
- `c2e0e54` restringe ingestão e digest a identidades ativas e estende Tenant Security a ingestão, digest, agendamentos e autorização de jobs DAST.
- `87acb4c`, `dfda4b7` e `1e947a3` corrigem o ciclo de foco, a fixture CI, a conversão dos booleanos de User lidos com lock e a rolagem por teclado das tabelas administrativas. Login e refresh mantêm o tipo booleano do indicador legado.
- Prisma 6.19.3 confirmou **30/30 migrations**, com schema novo, upgrade 28→30 da dev e upgrade 26→30 do QA manual. A comparação entre migrations e schema teve zero diferenças nos três caminhos. O upgrade preservou opt-ins, sinalizador legado, CNPJ e vínculo de token de projeto da dev e as seis identidades e duas empresas sintéticas da base de QA.
- API `dfda4b7` em localhost:3001 e Web `1e947a3` em localhost:8086 servem o código final no schema isolado `vulnera_wave84_manual_20261128`. MailHog em localhost:8025 e Turnstile real usados nas jornadas. A atualização recriou somente API e Web e preservou os serviços de dados e os volumes existentes.

### Homologação e evidência persistida

| Jornada | Resultado |
|---|---|
| Administração global de equipes | ADMIN selecionou Alpha e Beta, visualizou as equipes separadamente e emitiu, reenviou, revogou e desativou no escopo Beta. O primeiro reenvio atingiu o cooldown. O envio após a janela registrou ISSUED, RESENT e REVOKED na segunda fixture. |
| Revogação | Brave marcou o convite Beta como Revogado. O link original em MailHog retornou “Convite indisponível”. A consulta persistida confirmou revogação, reserva liberada, nenhum consumo e auditoria ISSUED/REVOKED. |
| Desativação e sessão | Brave confirmou a fixture ativa antes da ação. A desativação removeu a fixture da lista, preservou o outro MEMBER Beta, encerrou a sessão em uso e recusou novo login. MySQL registrou `deactivatedAt`, `sessionVersion=1`, zero refresh ativo e auditoria DEACTIVATE em Beta. |
| Decisão comercial legada | CLIENT elegível retomou o onboarding, criou Empresa QA Legada Final e solicitou o plano de QA. ADMIN aprovou na Central. O titular entrou no dashboard. MySQL registrou OWNER, flag legado consumido, uma assinatura ACTIVE e eventos SUBSCRIPTION_REQUESTED e SUBSCRIPTION_APPROVED. A fila foi recarregada em nova sessão ADMIN para observar a solicitação criada na outra aba. |
| Onboarding e isolamento | Novo pedido sintético percorreu o formulário, passou pelo Turnstile real, chegou ao MailHog e teve e-mail confirmado. Uma solicitação PENDING_REVIEW foi persistida. A aprovação e a ativação B2B completas já constam da rodada anterior. OWNER Alpha viu somente Alpha com gestão. MEMBER Beta viu somente Beta com leitura. |
| Acessibilidade | No Brave, temas claro/escuro, foco inicial em Cancelar, ciclo Tab e Shift+Tab, Escape com retorno ao gatilho e cancelamento sem mutação. O Chromium headless verificou a Central e o diretório MEMBER a 390 px com axe-core e sem overflow da página. O viewport do Brave não mudou pela extensão. |

### Regressão executada

- Tenant Security em `dfda4b7` registrou **31/31 suítes e 415/415 testes**, incluindo os casos adicionados ao workflow. O primeiro run integrado falhou na tipagem da fixture de User após a inclusão de `emailDigestEnabled` pela dev. O stub e a forma de `Request.params` foram corrigidos e os 22 testes do arquivo passaram. [Tenant Security do código de API](https://github.com/guimunizzz/Vulnera-TCC/actions/runs/46424406434).
- Na API, **19/19** casos de autorização da fila DAST e **2/2** com MySQL isolado passaram, usando runner simulado. Os dois casos focais de autenticação passaram com MySQL. O recorte amplo no host retornou 429 com a configuração local. A execução limpa no GitHub passou mantendo as proteções.
- Web com **104/104** testes focais no código integrado e **43/43** nos retestes de equipe, Central e overlays. Os conjuntos se sobrepõem. TypeScript, builds de API e Web com Vite 7.3.8 e lint passaram, com nove avisos de lint herdados na Web.
- Playwright focal somou **7 casos distintos aprovados** em execuções complementares. CA-03, CA-07, CA-09, CA-10 e ativação do convite passaram usando a origem fechada da suíte. O caso antigo de MEMBER foi atualizado para o diretório mínimo. Os casos de MEMBER e ADMIN tiveram retestes focais no Chromium instalado, com origem e APIs simuladas. Nenhum scan externo foi disparado.

### Security Gate independente

| Controle | Evidência da remediação |
|---|---|
| SEC-01 a SEC-02 | Identidade e versão persistidas, desativação com invalidação de sessões, rotação e booleano de elegibilidade corretos no login e refresh. |
| SEC-03 | ADMIN tem escopo por empresa selecionada. OWNER, MEMBER e PENTESTER preservam seus limites. Canários Alpha/Beta e testes focais. |
| SEC-04 e SEC-05 | Solicitação e aprovação comercial observadas no Brave, estado e autoria persistidos. Decisão serializada por empresa. |
| SEC-06 | Proteção do último OWNER e recuperação histórica preservadas e cobertas pelo Tenant Security. |
| SEC-07 | Elegibilidade legada recuperada no login, respeitada na retomada e consumida na criação da empresa. |
| SEC-08 e SEC-09 | Bloqueio de troca de e-mail sem verificação e compatibilidade de CNPJ conferidos no CI focal e nos caminhos de migração. |
| SEC-10 | Oferta e snapshot revalidados no domínio. A rodada atual confirmou pedido com catálogo real e e-mail verificado. A rodada anterior registrou a ativação B2B integral. |
| SEC-11 | Regressão de isolamento estendida a agendamentos, worker, ingestão e digest. CI final associado ao head do PR. |

A revisão independente não encontrou P0, P1 ou P2 remanescente nesse escopo. A indisponibilidade de banco ou confirmação incerta de commit podem exigir reconciliação do job. O canário real cobre disputa claim contra claim. A corrida específica entre revogação e claim foi avaliada pelo desenho dos locks e permanece sem canário MySQL dedicado. A distinção 403/404 registrada na revisão anterior permanece residual baixo.

### Matriz de aceitação da Issue 84

| Nº | Critério | Resultado e evidência |
|---|---|---|
| 01 | Um novo cliente realiza uma única solicitação de adesão. | PASS · pedido único confirmado no smoke final. |
| 02 | Uma única aprovação administrativa autoriza a entrada inicial. | PASS · jornada anterior da mesma implementação e CI de adesão final. |
| 03 | User, Company e Subscription são criados atomicamente. | PASS · testes de transação e rollback no CI focal, com estado real da rodada de adesão integral. |
| 04 | OWNER pode convidar colaboradores para sua própria empresa. | PASS · OWNER Alpha com gestão própria, jornada de convite anterior e regressão final. |
| 05 | MEMBER utiliza a assinatura e os recursos autorizados da empresa. | PASS · acesso Beta e regressão de assinatura e equipe. |
| 06 | MEMBER não possui privilégios administrativos indevidos. | PASS · leitura mínima no Brave, Playwright e canários de autorização. |
| 07 | Desativação de colaboradores invalida seu acesso. | PASS · Brave, sessão anterior e novo login bloqueados, refresh e auditoria persistidos. |
| 08 | Convites preservam confidencialidade, expiração e uso único. | PASS · CI de tokens e convite revogado recusado via MailHog. |
| 09 | Nenhuma violação cross-tenant nos cenários de segurança testados. | PASS · canários focais e jornadas Alpha/Beta. |
| 10 | Nenhum finding crítico ou alto relacionado ao escopo permanece aberto. | PASS · revisão independente sem P0/P1/P2 confirmado. |
| 11 | Usuários e empresas existentes continuam funcionando. | PASS · upgrades com dados preservados, smoke de papéis e decisão legada comprovada. |
| 12 | Regressões relevantes são corrigidas. | PASS · VUL-QA-01 a 03, fixtures CI, booleanos de sessão, foco e rolagem por teclado. |
| 13 | Migrações são verificadas em ambiente isolado. | PASS · 30/30 e zero drift em três caminhos. |
| 14 | Matriz de autorização e cobertura de testes estão documentadas. | PASS · matriz do vault e evidências acima. |
| 15 | Security Gate independente é aprovado. | PASS após os checks do head publicado · os dois MEDIUM foram corrigidos e a homologação encerrou as condições técnicas do parecer. |
| 16 | Validação manual é concluída antes do merge. | PASS · jornadas listadas e evidências persistidas. |
