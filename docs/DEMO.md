# DEMO.md — Roteiro de demonstração da Vulnera

> Roteiro cronometrado pros 3 perfis (ADMIN / CLIENT / PENTESTER), pensado
> pra caber em **~10 minutos**. Duas trilhas combinadas de propósito:
>
> - **Trilha ao vivo** (passos 1-7): cria uma empresa nova do zero, prova que
>   o pipeline inteiro funciona de verdade — não é só fixture de seed.
> - **Trilha "estado maduro"** (passos 8-10): troca pra conta da **TechNova
>   Solutions** (empresa do seed, `npm run db:seed` — 5 aplicações, 10
>   findings, avaliação de maturidade completa) porque uma empresa criada na
>   hora não tem histórico suficiente pra um relatório/radar/dashboard
>   interessante de mostrar.
>
> Pré-requisito: `docker compose up --build` rodando (banco + API + web —
> ver README raiz) **e** o seed executado (`npm run db:seed` dentro de
> `app/api`, ou `docker compose exec api npm run db:seed`).
>
> **Banco cheio para demonstrar tudo (recomendado):** `npm run seed:all:docker`
> na raiz (com a stack de pé) ou `npm run seed:all` (API local). Ver
> [Seed completo](#seed-completo-npm-run-seedall) abaixo.

---

## Antes de começar (fora da contagem dos 10 min)

Para a demonstração opcional do **Assistente Vulnera** em aproximadamente
três minutos, use o roteiro de [ASSISTENTE_VULNERA.md](ASSISTENTE_VULNERA.md).
O modo local funciona sem Google; Gemini exige a preparação privada de chave,
modelo e projeto Free Tier. A origem da resposta fica visível no painel.

- Navegador aberto em **http://localhost:8086**
- Celular com o Expo Go instalado e o app mobile rodando (`npx expo start`
  em `app/mobile`, `.env` apontando pro IP da rede local) — só necessário
  pro passo 5 (push notification). Para o push chegar, faça antes a
  preparação da seção [Notificações no celular](#notificações-no-celular-expo-go)
- **Catálogo OWASP semeado** (só na primeira vez, e **sem Internet**):
  `npm run db:seed:playbooks --workspace=app/api` — as dez categorias do Top
  10 vêm do snapshot versionado em `app/api/prisma/seeds/owasp/`. Sem isso, o
  bloco "Como corrigir" do passo 11 aparece vazio.
- Anotar as credenciais de demo (todas com `npm run db:seed`):

| Perfil | E-mail | Senha |
| --- | --- | --- |
| ADMIN | `admin@vulnera.local ` | `admin12345` |
| CLIENT (owner, TechNova) | `owner@technova.demo` | `demo12345` |
| CLIENT (membro, TechNova) | `fernanda@technova.demo` | `demo12345` |
| PENTESTER | `bruno.pentester@vulnera.local` ou `camila.pentester@vulnera.local` | `senha12345` |

Com o `seed:all`, entram também (mesmas senhas por perfil):

| Perfil | E-mail | Senha |
| --- | --- | --- |
| PENTESTER | `diego.pentester@vulnera.local` | `senha12345` |
| CLIENT (owner, Banco Aurora Digital) | `owner@aurora.demo` | `demo12345` |
| CLIENT (membro, Banco Aurora Digital) | `rafaela@aurora.demo` | `demo12345` |
| CLIENT (owner, Clínica Vida+ Saúde) | `owner@vidamais.demo` | `demo12345` |
| CLIENT (membro, Clínica Vida+ Saúde) | `julia@vidamais.demo` | `demo12345` |
| CLIENT (owner, Rota Express Logística) | `owner@rotaexpress.demo` | `demo12345` |
| CLIENT (owner, Mercado Verde — aguardando aprovação) | `owner@mercadoverde.demo` | `demo12345` |

---

## Seed completo (`npm run seed:all`)

Um comando popula o banco com volume e com todas as features. Leva de 2 a 4
minutos.

| Onde você está | Comando |
| --- | --- |
| Stack Docker de pé (`docker compose up`) | `npm run seed:all:docker` na raiz |
| API local (`app/api` com `.env`) | `npm run seed:all` na raiz, ou `npm run db:seed:all` em `app/api` |

O comando roda, em ordem:

1. `seed`: o cenário curado da TechNova;
2. `seed-playbooks`: o catálogo OWASP;
3. `seed-cenarios`;
4. os backfills de SLA e VRS.

O `seed-cenarios` acrescenta:

- **3 empresas novas**, cada uma num plano e num setor, com aplicações de
  contexto de risco variado:
  - Banco Aurora (Enterprise, fintech, 5 aplicações);
  - Clínica Vida+ (PRO, saúde, 4 aplicações);
  - Rota Express (BASIC, logística, 2 aplicações).
- **Mercado Verde**, uma empresa na fila de aprovação do admin.
- **~600 achados com histórico de 150 dias** (criação, andamento, correção,
  reabertura e encerramento no AuditLog), comentários, evidências, ajuste
  manual de severidade, responsáveis, um aceite de risco por projeto e
  buscas salvas.
- **SAST/SCA reais:** Semgrep e Trivy contra o OWASP NodeGoat, no projeto
  "Revisão de código — Portal do Cliente" da TechNova. Inclui uma 2ª
  importação que mostra **"Correção não confirmada"**. O SBOM do Internet
  Banking alimenta as sugestões do inventário do banco.
- **DAST real:** dois scans do OWASP ZAP na loja da TechNova, com triagem e
  promoções.
- **Threat Intel:** inventário por empresa (Log4j, Spring, Apache httpd,
  Laravel Ignition…) e uma **sincronização real** com NVD, OSV, CISA KEV e
  EPSS, com triagem e promoção.

É idempotente: rodar de novo não duplica nada. Para começar do zero, use
`npm run db:reset --workspace=app/api` e depois o `seed:all`.

> ⚠️ A sincronização de Threat Intel precisa de Internet. O NVD sem chave é
> instável: se ele falhar, o seed avisa e continua, e o OSV e o KEV ainda
> trazem os casamentos. Depois, rode **Sincronizar agora** na tela de
> Threat Intel.

As telas com esses dados estão em `docs/evidencias/seed-all/`. A procedência
dos relatórios reais está em `app/api/prisma/seeds/cenarios/fixtures/MANIFEST.md`.

---

## Notificações no celular (Expo Go)

O app mobile (só para o perfil CLIENT) tem uma **central de notificações**: o
sino no topo das telas principais mostra quantas estão sem leitura, e a tela
de notificações lista, marca como lida e abre o alerta. Existem dois tipos:

| Aviso | Quando nasce | Ao tocar |
|---|---|---|
| Finding crítico | Um finding com severidade final CRITICAL é criado na empresa | Abre o finding |
| CVE/KEV (Threat Intel) | A sincronização encontra CVE grave ou KEV que afeta a empresa | Abre Segurança > Threat Intel |

O sino e a lista se atualizam sozinhos a cada 5 s com o app aberto. O **push**
(banner no topo, mesmo com o app fechado) é o que precisa de preparação:

### Preparação (uma vez)

1. **Conta Expo gratuita** (expo.dev) e **login no Expo Go**: aba Perfil >
   Entrar. Sem sessão, o Expo não emite o token e o app mostra "Não confirmado".
2. **Projeto Expo vinculado**, dentro de `app/mobile`, no terminal:
   ```
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```
   (o pacote se chama `eas-cli`; `npx eas` não funciona). Isso grava
   `extra.eas.projectId` e `owner` no `app.json`; o `projectId` não é segredo.
3. `.env` do mobile com `EXPO_PUBLIC_API_URL` apontando para o **IP da rede
   local** do computador (não `localhost`), celular na mesma rede.
4. `npx expo start --clear`, abrir no Expo Go, entrar como **CLIENT** e aceitar
   as notificações quando o iOS perguntar.
5. Conferir em **Minha conta** > Notificações: deve estar **"Ativadas"**. Em
   desenvolvimento, se estiver "Não confirmado", o motivo aparece escrito logo abaixo.

Android: o Expo Go **não** recebe push remoto desde o SDK 53; use o iPhone para o
push ou um development build. O sino e a lista funcionam nos dois.

### Disparar uma notificação de teste

Com a API no Docker, na raiz do projeto (funciona em cmd, PowerShell e bash):

```
npm run demo:notificar            # CVE KEV de teste → toque abre Threat Intel
npm run demo:notificar:finding    # finding crítico de teste → toque abre o finding mais recente
```

O script (`app/api/scripts/notificar-teste.cjs`) grava o item na central dos
CLIENT da empresa **Rota Express** e manda o push. O texto vem marcado como
`[TESTE]`, não altera findings nem usuários e não imprime token nem e-mail. A
saída diz, por usuário, se há token registrado. Outra empresa:

```
docker compose exec -T -e EMPRESA="Nome da empresa" api node - < app/api/scripts/notificar-teste.cjs
```

Para o fluxo real, use o passo 5 abaixo (finding crítico pelo pentester). A CVE
real depende da sincronização da Threat Intel.

### Se o push não chegar

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| "Não confirmado" em Minha conta | Sem login no Expo Go, sem `projectId` ou API inacessível | Passos 1 a 3; ler o detalhe exibido abaixo do estado |
| "Desativadas" | Permissão negada no iOS | Ajustes do iPhone > Expo Go > Notificações |
| Script mostra "SEM token" | O usuário nunca registrou o aparelho | Sair da conta, entrar de novo como CLIENT e abrir **Minha conta** |
| Sino atualiza, banner não desce | Token de outro usuário ou sessão antiga | Mesmo passo acima; depois rodar o script de novo |
| Nada no sino | API sem a versão nova | `docker compose build --no-cache api` e `docker compose up -d api` |

## Trilha ao vivo — empresa nova do zero

### 1. Landing + Planos — ~1 min

1. Abra `http://localhost:8086` — a landing pública aparece mesmo sem sessão; use **Entrar** para acessar `/login`.
2. Clique em **Planos** (ou vá direto em `/plans`) — página pública, 3 cards
   (Básico/Pro/Enterprise), sem precisar estar logado.
3. Narrativa: "aqui é onde qualquer empresa nova entra — vê os planos antes
   de criar conta".

### 2. Registro + Onboarding — ~1,5 min

1. **Registrar** (`/register`) com um e-mail qualquer (ex.:
   `demo-banca@exemplo.com`) — vira CLIENT por padrão.
2. Login automático redireciona pro **wizard de onboarding** (3 passos):
   dados da empresa (nome + CNPJ) → escolha do plano → confirmação.
3. Ao concluir, a empresa fica com uma `Subscription` em
   `PENDING_APPROVAL` — o dashboard do CLIENT mostra isso claramente.
4. Narrativa: "a empresa existe, mas não pode usar a plataforma até o
   admin aprovar — é o gate comercial".

### 3. Aprovação do Admin — ~1 min

1. Logout, login como **ADMIN** (`admin@vulnera.local`).
2. Dashboard do ADMIN mostra o alerta **"N assinatura(s) aguardando
   aprovação"** com link direto.
3. Ir em `/admin/subscriptions`, achar a empresa recém-criada, **Aprovar**.
4. Narrativa: "a partir daqui a empresa vira `ACTIVE` e pode criar
   aplicações — a regra de ouro é 1 assinatura ativa por empresa,
   revalidada tanto na criação quanto aqui na aprovação".

### 4. Aplicação + Projeto — ~1,5 min

1. Logout, login de novo com a conta CLIENT recém-criada.
2. **Aplicações** → **Nova aplicação** (nome + URL + ambiente).
3. **Nova análise** (wizard de 4 passos) → cria o `Project` vinculado
   (1 projeto por aplicação, RN05).
4. Narrativa: "toda aplicação tem no máximo um projeto de análise ativo por
   vez — o limite de quantas aplicações a empresa pode ter vem do plano".

### 5. Pentester registra um finding CRITICAL (push no celular) — ~1,5 min

1. Logout, login como **ADMIN** de novo → dentro do projeto recém-criado,
   aba **Visão geral** → atribuir um pentester (`Camila Pentester`, por
   exemplo) no card "Pentesters atribuídos".
2. Logout, login como **pentester** atribuído.
3. No projeto, aba **Findings** → **Novo finding**. Preencher:
   - Vetor CVSS que dê **CRITICAL** (ex.:
     `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H` — score 9.8)
   - Categoria OWASP, descrição, impacto, recomendação
4. Salvar — **o celular com o Expo Go deve receber uma notificação push**
   na hora (`VulnerabilityService.create` grava na central e dispara pros
   CLIENT da empresa quando a severidade final é CRITICAL). Tocar no banner
   abre o finding; o sino do app mostra o contador. Para ensaiar sem criar
   finding: `npm run demo:notificar:finding`.
5. Narrativa: "a severidade não é escolhida à mão — é calculada em tempo
   real pela fórmula oficial do CVSS 3.1 a partir do vetor. O admin pode
   fazer override manual, mas precisa de justificativa de 20+ caracteres,
   e fica tudo auditado".

### 6. Evidência — ~0,5 min

1. No finding recém-criado, aba de evidências → anexar um print/PDF
   qualquer (até 10MB; tipo validado pelo **conteúdo real do arquivo**,
   não pela extensão — um `.exe` renomeado pra `.png` é rejeitado).
2. Narrativa: "cada evidência fica isolada por empresa e projeto no disco
   (`uploads/{companyId}/{vulnerabilityId}/`), servida só por download
   autenticado".

### 7. Transição de status — ~0,5 min

1. No mesmo finding, mudar o status: `OPEN` → `IN_PROGRESS`.
2. Levar o projeto pra `IN_REVIEW` (aba Visão geral → "Concluir
   [análise]") — é o gate mínimo pra liberar relatório (RN18).

---

## Trilha "estado maduro" — TechNova (seed)

> A partir daqui, **logout e login na conta ADMIN ou CLIENT da TechNova**
> (`owner@technova.demo` / `demo12345`) — é a empresa com histórico rico do
> `prisma/seed.ts`: 5 aplicações, 5 projetos (status variados de propósito
> — 3 em revisão, 1 em andamento, 1 concluído), 10 findings (2 críticos, 3
> altos, 3 médios, 2 baixos), evidências e comentários reais, 2 pentesters,
> e uma avaliação de maturidade já respondida.

### 8. Relatórios PDF — ~1 min

1. Entrar num projeto **em revisão ou concluído** (ex.: "Pentest Web —
   Portal do Cliente"), aba **Relatórios**.
2. Gerar o **Executivo** — capa, sumário, KPIs, gráfico de severidade, top
   5 riscos, **seção de maturidade** (tabela de médias por domínio + radar
   desenhado à mão) e conclusão.
3. Gerar o **Técnico** — 1 seção por finding, evidências embutidas,
   comentários, glossário.
4. Narrativa: "o PDF inteiro é montado no navegador do cliente — o servidor
   nunca vê o arquivo, só serve o JSON consolidado (ADR-003)".

### 9. Maturidade — ~1 min

1. No dashboard do ADMIN, achar a TechNova na lista de "top empresas" e
   clicar em **Maturidade** (ou, logado como CLIENT, botão "Ver avaliação
   de maturidade" no próprio dashboard).
2. Mostrar os 7 domínios na lateral com a média de cada um, o radar de 7
   eixos e a média geral (2.89 — nível **Intermediário**).
3. Trocar de domínio, mudar uma resposta ao vivo (só ADMIN edita), salvar
   em lote — a média recalcula na hora.
4. Narrativa: "é um checklist simplificado de propósito — perguntas
   objetivas, escala 1-5, média simples. Não é uma auditoria SAMM completa,
   é uma primeira leitura rápida do ambiente do cliente".

### 10. Dashboards — ~1 min

1. **ADMIN**: empresas ativas, assinaturas pendentes, críticos em aberto
   globais, top empresas por volume.
2. **CLIENT**: KPIs da própria empresa, distribuição por severidade
   (donut), findings recentes.
3. **PENTESTER**: projetos atribuídos, findings registrados na semana,
   críticos em aberto nos projetos dele.
4. (Opcional, se der tempo) Abrir o **dashboard analítico** de uma
   aplicação (`/applications/:id/dashboard`) — 4 abas: Postura, Evolução,
   Insights, Comparativo.

---

## Trilha "exposição e remediação" — o que veio depois do achado

> Esta parte responde à pergunta que a banca faz depois de ver um finding
> bonito: **"e aí, o que acontece com ele?"**. Dá para encaixar em ~3 min.

### 11. Do finding ao "como corrigir" — ~1 min

1. Abrir qualquer finding de **A03 (Injeção)**.
2. Mostrar, no mesmo lugar:
   - o **contexto da aplicação** (produção · crítica · exposta · dados
     sensíveis) — é isso que diferencia esta injeção de uma igual num
     ambiente de desenvolvimento;
   - o **VRS** ao lado do CVSS, com a conta aberta ("60 + 15 + 8 = 83");
   - o **prazo de SLA** e quanto falta;
   - o bloco **"Como corrigir"**, com o conteúdo oficial da OWASP e a
     atribuição CC BY-SA visível no rodapé.
3. Frase para dizer em voz alta: *"o CVSS diz o quanto é grave; o VRS diz o
   que eu faço primeiro; o SLA diz até quando"*.

### 12. Catálogo e adaptação — ~0,5 min

1. Menu **Playbooks** → as dez categorias do Top 10.
2. Abrir uma delas: a tarja diz **"conteúdo oficial, somente leitura"** e não
   existe botão de editar.
3. Clicar em **"Duplicar e adaptar"** — a cópia vira playbook da casa,
   editável, e **continua creditando a OWASP** (obra derivada).

### 13. Aceite formal de risco — ~1 min

1. Num finding, abrir o painel de **aceite de risco** e solicitar, com
   justificativa e prazo.
2. Trocar de usuário e aprovar — **o mesmo usuário não aprova o próprio
   pedido**, nem o ADMIN (mostrar o 403 se quiser).
3. Voltar ao finding: ele **continua ABERTO**, com o selo de risco aceito, e o
   SLA aparece **pausado**.

### 14. Buscas salvas e quadro de remediação — ~0,5 min

1. Em **Findings**, montar um recorte (ex.: `severidade = CRITICAL` e
   `sla = BREACHED`), clicar em **Salvar esta busca**, marcar **fixar** —
   o atalho aparece na barra lateral.
2. Menu **Remediação**: as três colunas, e **"Mover para…"** por menu.
   Mostrar que funciona **só com o teclado** (Tab, Enter, setas) — é a razão
   de não haver arrastar-e-soltar (ADR-039).

## Trilha "a correção se prova sozinha" — verificação e automação (F1–F5)

> Resposta para a pergunta seguinte da banca: **"e como vocês sabem que
> corrigiram?"**. ~4 min. Precisa das branches da banca mescladas
> (`feat/verificacao-correcao`, `feat/rescan-dast-verificacao`,
> `feat/ingestao-ci`, `feat/resumo-email`, `feat/sbom-osv`). Cada passo abaixo
> foi exercitado na stack em 28/11 pela API, com os mesmos dados que a tela usa;
> o roteiro inteiro, cronometrado pela interface, ainda não foi ensaiado.

### 15. Correção verificada por importação SAST/SCA — ~1 min

1. Como PENTESTER (ou ADMIN), em **SAST/SCA**, importar um SARIF num projeto e
   **promover** um achado.
2. No finding: **Em andamento → Corrigido** (FIXED).
3. Importar de novo um SARIF **da mesma ferramenta, sem aquele achado**.
4. Voltar ao finding: selo **"Correção verificada"**, a frase com a data da
   importação e o **Fechar finding** em destaque. O status continua FIXED.
5. Frase: *"o Vulnera não fecha sozinho; ele mostra a prova e quem valida
   decide"*. Se o achado voltar numa importação seguinte, o selo sai.

### 16. Rescan DAST real — ~1 min (preparado antes)

1. Um finding promovido de um scan DAST **real**, marcado FIXED: o detalhe
   mostra *"Para verificar a correção, rode um novo scan DAST real do mesmo
   alvo"*, com o link para o DAST.
2. Rodar o scan **real** do mesmo alvo. Se o achado não aparece, o finding fica
   **verificado pelo scan DAST**; se aparece, nada muda.
3. Scan **simulado nunca verifica** (os achados dele são de demonstração).
4. Preparação que funcionou em 28/11 (~20 s por scan): um `nginx:1.27-alpine`
   na rede `vulnera-net` sem `Content-Security-Policy` → o sensor de headers
   acusa **CSP ausente** → promover e marcar FIXED → ligar o header e
   `nginx -s reload` → o rescan verifica.

### 17. Ingestão pela CI com token — ~1 min

1. Como **ADMIN**, em **SAST/SCA**, painel **Integração com a CI** → escolher o
   projeto → **Criar token**. O valor aparece **uma vez**, junto com o `curl`.
2. Colar o `curl` num terminal com um `semgrep.sarif`: a importação aparece no
   projeto do token (o `projectId` do corpo é ignorado).
3. **Revogar** e repetir o `curl`: `401 INVALID_TOKEN`.

### 18. SBOM só com componentes → OSV — ~0,5 min

1. Importar `docs/evidencias/sast-sca/sbom-somente-componentes.cdx.json`
   (lodash 4.17.15, minimist 1.2.5, left-pad 1.3.0, sem `vulnerabilities`).
2. Saem **6 achados** consultados no osv.dev, entre eles a **CVE-2021-44906**
   crítica no minimist, com a correção em 1.2.6. O aviso da importação diz que
   veio do OSV. Precisa de Internet na API (`SBOM_OSV_LOOKUP=false` desliga).

### 19. Resumo por e-mail — ~0,5 min (opcional)

1. No **sino**, ligar **Resumo por e-mail** (vem desligado para todo mundo).
2. Precisa de SMTP: subir com o overlay de desenvolvimento
   (`docker compose -f docker-compose.yml -f docker-compose.turnstile-dev.yml up -d`),
   que aponta para o MailHog em <http://localhost:8025>. (Em 28/11 o envio foi
   provado com um override equivalente que só liga o SMTP da API; o overlay
   completo também troca o captcha e a web para o modo de desenvolvimento.)
3. O monitor de SLA roda sozinho só com `QUEUE_DRIVER=bullmq` (08:00); para
   mostrar na hora:
   `docker compose exec api node -e "require('./dist/factories/sla-monitor.factory').makeSlaMonitorService().executar().then(console.log)"`.
   Chega **um** e-mail por pessoa que ligou, com os links do sino.

---

## Se algo falhar no meio da demo

- **Push não chegou no celular**: confirma que o `.env` do mobile aponta
  pro IP da rede local (não `localhost`), que o Expo Go está com sessão
  ativa e que **Minha conta** mostra "Ativadas" — sem isso, o token nunca foi
  registrado. Tabela de sintomas na seção [Notificações no celular](#notificações-no-celular-expo-go).
- **Relatório não gera**: o projeto precisa estar `IN_REVIEW` ou
  `COMPLETED` (RN18) — confirma o status na aba Visão geral antes.
- **Onboarding trava em "aguardando aprovação"**: precisa logar como ADMIN
  e aprovar em `/admin/subscriptions` — não existe auto-aprovação.
- **"Como corrigir" vazio no finding**: o catálogo não foi semeado — rodar
  `npm run db:seed:playbooks --workspace=app/api` (não precisa de Internet).
- **Não consigo aprovar o aceite de risco**: é a regra, não um bug. Quem
  solicitou não aprova; troque de usuário.
- **Quer reiniciar do zero**: `docker compose down -v` apaga tudo
  (inclusive o volume do banco) — depois `docker compose up --build` +
  `npm run db:seed` (ou `npm run seed:all:docker` para o banco completo).
- **O selo "Correção verificada" não aparece**: a importação precisa ser da
  **mesma ferramenta** e do mesmo projeto, feita **depois** do Corrigido; no
  DAST, o scan precisa ser **real**, do mesmo alvo e iniciado depois do
  Corrigido.
- **O e-mail do resumo não chega**: o `docker-compose.yml` padrão não configura
  SMTP (e roda com `NODE_ENV=production`, que exige TLS). Use o overlay de
  desenvolvimento; sem SMTP, a API registra o aviso e o sino segue normal.
- **SBOM sem achados**: sem Internet na API, a consulta ao OSV falha e a
  importação traz só os componentes, com o motivo no aviso.
- **Threat Intel vazio ou só com KEV/OSV**: o NVD não respondeu durante o
  seed — clicar em **Sincronizar agora** na tela de Threat Intel.

---

_Ver `README.md` na raiz pro setup completo do zero (clone → docker →
migrate → seed) e `docs/BACKLOG.md` pras limitações conhecidas._
