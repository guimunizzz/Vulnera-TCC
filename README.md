<!-- Apresenta o produto, sua execução local e as evidências verificadas; consumido pela banca e pelos colaboradores. -->

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/banner-dark.svg" />
  <img alt="Vulnera Security v1.0.0: da descoberta ao acompanhamento da correção. Gestão de vulnerabilidades com DAST, SAST/SCA e Threat Intel, com isolamento por empresa. Ao lado, um grafo de exposição com o caminho da Internet até um SQL Injection em destaque." src="docs/assets/readme/banner-light.svg" width="100%" />
</picture>

<div align="center">
  <p>
    <img alt="Versão v1.0.0" src="https://img.shields.io/badge/vers%C3%A3o-v1.0.0-7c3aed?style=flat-square" />
    <a href="https://github.com/guimunizzz/Vulnera-TCC/actions/workflows/build.yml"><img alt="Build na main" src="https://github.com/guimunizzz/Vulnera-TCC/actions/workflows/build.yml/badge.svg?branch=main" /></a>
    <a href="LICENSE"><img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-blue?style=flat-square" /></a>
  </p>
  <p>
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="React" src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" />
    <img alt="Node.js" src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white" />
    <img alt="OWASP ZAP" src="https://img.shields.io/badge/OWASP-ZAP-00549E?style=flat-square" />
    <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white" />
  </p>
  <p><a href="#início-rápido">Início rápido</a> · <a href="#novidades-da-v100">Novidades v1.0.0</a> · <a href="#executar-localmente">Executar</a> · <a href="#fluxo-do-produto">Funcionalidades</a> · <a href="#dast-e-descoberta-de-endpoints">DAST</a> · <a href="#fila-e-agendamentos">Fila</a> · <a href="#sastsca-relatórios-de-código-e-dependências">SAST/SCA</a> · <a href="#cybergraph-e-exposure-graph">CyberGraph</a> · <a href="#threat-intel">Threat Intel</a> · <a href="#evidências-da-interface">Evidências</a> · <a href="#documentação">Documentação</a> · <a href="#problemas-comuns">Problemas comuns</a> · <a href="#equipe">Equipe</a></p>
</div>

Projeto de TCC. O Vulnera reúne inventário de aplicações, projetos de análise,
findings revisados por profissionais e acompanhamento da remediação. O ZAP
automatiza a descoberta e a análise passiva, e relatórios de Semgrep, CodeQL e
Trivy (SARIF e CycloneDX) trazem o que está no código e nas dependências; a
triagem e a classificação CVSS continuam exigindo revisão humana.

## Por que o Vulnera

Cada ferramenta de segurança entrega uma lista própria: o scanner DAST, o
relatório do Semgrep, o SBOM do Trivy, o boletim de CVEs do dia. Sobra para a
equipe juntar tudo numa planilha, decidir o que importa e cobrar a correção.
O Vulnera põe essas fontes numa fila só, por empresa, com triagem humana,
prioridade por CVSS e SLA, e só marca uma correção como verificada quando
uma nova evidência confirma.

## Início rápido

Com Docker Desktop e Docker Compose instalados:

```bash
git clone --branch main https://github.com/guimunizzz/Vulnera-TCC.git && cd Vulnera-TCC
docker compose up -d --build
npm run seed:all:docker
```

Abra <http://localhost:8086> e entre com uma das contas de
[DEMO.md](docs/DEMO.md). O seed completo leva de 2 a 4 minutos e precisa de
Internet para a sincronização do Threat Intel. Variáveis opcionais (Turnstile,
Gemini, SMTP) estão em [Executar localmente](#executar-localmente).

## Novidades da v1.0.0

Primeira versão numerada, preparada para a banca em **01/12/2026**: 41 PRs
mesclados na `dev` desde a #61 (16/10), validados juntos no mesmo commit.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/numeros-dark.svg" />
  <img alt="Números da versão: 41 PRs mesclados desde a #61; 1.670 testes da API passando, ante 642 em 9 de outubro; 1.099 testes da web, ante 338; 16 migrations novas; 25 decisões registradas, do ADR-045 ao ADR-069." src="docs/assets/readme/numeros-light.svg" width="100%" />
</picture>

<div align="center">
  <a href="docs/evidencias/cybergraph-layouts/06-cybergraph-caminho-mais-critico.jpg"><img src="docs/evidencias/cybergraph-layouts/06-cybergraph-caminho-mais-critico.jpg" alt="CyberGraph de um scan DAST com o caminho mais crítico destacado: Internet, alvo, endpoint /search e o finding SQL Injection, com o painel do finding ao lado" width="100%" /></a>
  <p><strong>CyberGraph.</strong> O scan DAST vira o caminho de exposição Internet → alvo → IP/endpoint → finding, com o caminho mais crítico em destaque.</p>
</div>

<table>
  <thead><tr><th>Destaque</th><th>O que entrega</th></tr></thead>
  <tbody>
    <tr><td><strong>CyberGraph e Exposure Graph</strong></td><td>O usuário informa só o alvo autorizado. O ZAP roda com mais cinco sensores passivos: headers, SSL/TLS, tecnologias, IP/portas/CVEs (InternetDB + CVSS do NVD) e subdomínios (crt.sh). Uma falha nunca vira "seguro". O grafo tem cinco layouts, caminho mais crítico, busca, grupos que abrem e fecham, comentários em nós e exportação PNG. Na empresa, o Exposure Graph mostra combinações tóxicas, raio de impacto, máquina do tempo e mapa 3D.</td></tr>
    <tr><td><strong>Threat Intel</strong></td><td>NVD, OSV, CISA KEV e FIRST EPSS cruzados com o <strong>inventário de tecnologias</strong> da empresa, que vem do SBOM, do fingerprint DAST ou de cadastro manual. O feed traz centenas de CVEs por dia; a empresa vê só as que afetam o que ela usa, com triagem, promoção para vulnerabilidade e sino para CVE nova grave ou KEV.</td></tr>
    <tr><td><strong>Ciclo de correção</strong></td><td>Importação SAST/SCA com pré-triagem (contexto, KEV, EPSS e DAST). A correção é verificada por nova importação ou por rescan DAST real. Inclui ingestão pela CI com token por projeto, SBOM consultado no OSV, mapa de conformidade (LGPD, ISO/IEC 27001:2022, NIST CSF 2.0) e correção sugerida sem IA.</td></tr>
    <tr><td><strong>Acesso e multi-tenant</strong></td><td>Adesão empresarial com uma única aprovação, verificação de e-mail e Cloudflare Turnstile. Equipes por empresa com Responsável (OWNER) e Membro (MEMBER), convites, desativação e revogação de sessões. O isolamento entre empresas tem testes negativos.</td></tr>
    <tr><td><strong>Também nesta versão</strong></td><td>Fila BullMQ opcional com scans DAST agendados e painel de filas; assistente Vuvu (Gemini opcional, voz desligada por padrão); app mobile do cliente com painel, relatórios PDF, Threat Intel e notificações; menu de acessibilidade; paleta Ctrl+K, triagem por teclado e calendário de prazos; exportação Excel; Meu Perfil; landing 3D.</td></tr>
  </tbody>
</table>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/funil-threat-intel-dark.svg" />
  <img alt="Funil do Threat Intel: 811 CVEs publicadas no NVD em 2 dias e 1.781 entradas do CISA KEV passam pelo inventário de 381 componentes do SBOM do OWASP NodeGoat e resultam em 90 CVEs que afetam a empresa. No nginx 1.27.5, o NVD tem 41 CVEs sem a versão e 0 com a versão confirmada." src="docs/assets/readme/funil-threat-intel-light.svg" width="100%" />
</picture>

Medição real de 15/11 ([evidências](docs/evidencias/threat-intel/README.md)).

## Fluxo do produto

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/ciclo-dark.svg" />
  <img alt="Ciclo do produto: DAST, SAST/SCA e Threat Intel alimentam seis etapas, descobrir, triar, priorizar, corrigir, verificar e acompanhar. Da etapa verificar, um reteste volta a descobrir: a correção só é marcada como verificada com evidência nova." src="docs/assets/readme/ciclo-light.svg" width="100%" />
</picture>

A empresa cadastra aplicações e projetos com equipe. Os achados das três
fontes passam por triagem humana e só viram vulnerabilidade por promoção
manual, com o CVSS revisado. Daí seguem SLA, prioridade e remediação.

<table>
  <thead><tr><th>Área</th><th>O que o produto oferece</th></tr></thead>
  <tbody>
    <tr><td><strong>Inventário e projetos</strong></td><td>Aplicações por empresa, limites de plano, wizard de criação de projeto e equipe de pentesters.</td></tr>
    <tr><td><strong>Findings</strong></td><td>Busca global, filtros e consultas salvas; exportação em CSV e em <strong>Excel formatado</strong> (dashboard, acompanhamento); CVSS 3.1, severidade calculada e override justificado com auditoria.</td></tr>
    <tr><td><strong>Acesso e equipes</strong> <sub>new</sub></td><td>Adesão empresarial com aprovação única, verificação de e-mail e Turnstile; Central de acessos do ADMIN; equipe da empresa com convites, desativação e revogação de sessões; Meu Perfil com nome e avatar.</td></tr>
    <tr><td><strong>DAST</strong></td><td>Modo Real explícito, Spider tradicional do ZAP, análise passiva e mais cinco sensores passivos (headers, SSL/TLS, tecnologias, IP/portas/CVEs e subdomínios); progresso, fila, cancelamento, agendamentos, HTML original e PDF.</td></tr>
    <tr><td><strong>CyberGraph e Exposure Graph</strong> <sub>new</sub></td><td>Grafo do scan e da empresa em cinco layouts, com caminho mais crítico, combinações tóxicas, raio de impacto, máquina do tempo, comentários em nós, mapa 3D e exportação PNG.</td></tr>
    <tr><td><strong>SAST/SCA</strong></td><td>Importação de SARIF 2.1.0 (Semgrep, CodeQL, Trivy...) e SBOM CycloneDX por projeto, pela interface ou pela CI com token; pré-triagem com KEV/EPSS/DAST, comparação com a importação anterior, triagem herdada, consulta ao OSV, promoção com CVSS revisado e PDF próprio.</td></tr>
    <tr><td><strong>Threat Intel</strong> <sub>new</sub></td><td>Inventário de tecnologias (SBOM, fingerprint DAST ou manual) cruzado com NVD, OSV, CISA KEV e EPSS; "Afeta você", feed de CVEs, saúde das fontes e sino para CVE nova grave ou KEV.</td></tr>
    <tr><td><strong>Gestão dos achados</strong></td><td>Visão unificada DAST + SAST + SCA + Threat Intel, triagem com nota (também por teclado), paleta Ctrl+K, promoção manual para vulnerabilidade de um projeto e comparação entre execuções reais do mesmo alvo.</td></tr>
    <tr><td><strong>Remediação</strong></td><td>Responsável, comentários e evidências; quadro de correção, calendário de prazos, SLA por severidade, Vulnera Risk Score, correção verificada por reimportação ou rescan DAST, correção sugerida sem IA e resumo opt-in por e-mail.</td></tr>
    <tr><td><strong>Aceite, playbooks e conformidade</strong></td><td>Aceite formal de risco com revisão e validade; catálogo OWASP Top 10 e playbooks por empresa; requisitos da LGPD, ISO/IEC 27001:2022 e NIST CSF 2.0 com vulnerabilidade aberta relacionada (nunca afirma "conforme").</td></tr>
    <tr><td><strong>Relatórios e maturidade</strong></td><td>PDFs executivo, técnico e DAST gerados no navegador; exportação Excel formatada; avaliação de maturidade por domínio.</td></tr>
    <tr><td><strong>Assistente e acessibilidade</strong></td><td>Vuvu com ajuda local ou Gemini, sem consultar registros nem alterar dados; menu de acessibilidade com texto até 200%, alto contraste AAA e movimento reduzido.</td></tr>
    <tr><td><strong>Mobile</strong></td><td>App Expo do CLIENT com painel, grafo de exposição, Threat Intel, relatórios PDF, notificações push, temas e Vuvu. O app não foi validado num celular físico nesta rodada.</td></tr>
  </tbody>
</table>

<table>
  <thead><tr><th>Perfil</th><th>Atuação principal</th></tr></thead>
  <tbody>
    <tr><td>ADMIN</td><td>Gestão administrativa, decisão única de adesões e assinaturas na Central de acessos e acesso global aos scans.</td></tr>
    <tr><td>PENTESTER</td><td>Execução e triagem dos próprios scans; importação SAST/SCA, triagem e promoção nos projetos dos quais é membro.</td></tr>
    <tr><td>CLIENT · Responsável (OWNER)</td><td>Operações autorizadas na própria empresa, edição dos dados empresariais, gestão da equipe e do inventário do Threat Intel.</td></tr>
    <tr><td>CLIENT · Membro (MEMBER)</td><td>Acompanhamento dentro da própria empresa, conforme as permissões de cada módulo.</td></tr>
    <tr><td colspan="2">Os dois papéis de CLIENT não acessam os módulos DAST e SAST/SCA (achado de ferramenta não triado).</td></tr>
  </tbody>
</table>

## Evidências da interface

Capturas de novembro de 2026, feitas na stack local com os dados da
demonstração. Cada pasta de [`docs/evidencias/`](docs/evidencias/) tem a
legenda e o que foi real ou simulado.

<table>
  <thead><tr><th>Threat Intel: "Afeta você"</th><th>Exposure Graph da empresa</th></tr></thead>
  <tbody><tr>
    <td><a href="docs/evidencias/threat-intel/04-afeta-voce-cves-reais-do-nodegoat.jpg"><img src="docs/evidencias/threat-intel/04-afeta-voce-cves-reais-do-nodegoat.jpg" alt="Threat Intel com 62 CVEs críticas ou altas afetando 42 tecnologias da TechNova, distribuição por severidade e saúde das fontes" width="600" /></a></td>
    <td><a href="docs/evidencias/cybergraph-layouts/08-exposure-graph-organico.jpg"><img src="docs/evidencias/cybergraph-layouts/08-exposure-graph-organico.jpg" alt="Exposure Graph da empresa em layout orgânico" width="600" /></a></td>
  </tr></tbody>
  <thead><tr><th>Combinações tóxicas</th><th>Achados nas três origens</th></tr></thead>
  <tbody><tr>
    <td><a href="docs/evidencias/grafo-postura/01-combinacoes-toxicas.jpg"><img src="docs/evidencias/grafo-postura/01-combinacoes-toxicas.jpg" alt="Combinações tóxicas no Exposure Graph com a cadeia de exposição elo a elo" width="600" /></a></td>
    <td><a href="docs/evidencias/visao-unificada/07-achados-tres-lentes-dast-sast-sca.jpg"><img src="docs/evidencias/visao-unificada/07-achados-tres-lentes-dast-sast-sca.jpg" alt="Lista de achados com DAST, SAST e SCA lado a lado" width="600" /></a></td>
  </tr></tbody>
  <thead><tr><th>Conformidade (LGPD)</th><th>Paleta Ctrl+K</th></tr></thead>
  <tbody><tr>
    <td><a href="docs/evidencias/conformidade-correcao/01-conformidade-lgpd.jpg"><img src="docs/evidencias/conformidade-correcao/01-conformidade-lgpd.jpg" alt="Requisitos da LGPD com vulnerabilidade aberta relacionada" width="600" /></a></td>
    <td><a href="docs/evidencias/produtividade/02-paleta-ctrl-k.jpg"><img src="docs/evidencias/produtividade/02-paleta-ctrl-k.jpg" alt="Paleta de comandos aberta com Ctrl+K" width="600" /></a></td>
  </tr></tbody>
</table>

A linha `SIMULACAO-2026-0001` na captura do Threat Intel é um aviso fictício
rotulado, usado só para demonstrar o sino. As demais CVEs são reais.

<details>
<summary>DAST com Spider — outubro de 2026</summary>

Capturas de **09/10/2026**, na stack Docker real. O scan com Spider usa uma
fixture local controlada para comprovar descoberta; seus achados não descrevem
a aplicação do colega. O cenário LAN anterior foi preservado e está no
[relatório da primeira validação](docs/DAST-REDE-VALIDACAO-2026-10-09.md).

<div align="center">
  <a href="docs/evidencias/screenshots/2026-10-09-dast-spider-result.jpg"><img src="docs/evidencias/screenshots/2026-10-09-dast-spider-result.jpg" alt="Execução real do Spider concluída, com contadores e URLs nos achados" width="100%" /></a>
  <p><strong>Spider real + análise passiva.</strong> Resultado observado, sem fallback para demonstração.</p>
</div>

<table>
  <thead><tr><th>Relatório original do ZAP</th><th>Vulnerabilidade promovida e em correção</th></tr></thead>
  <tbody><tr>
    <td><a href="docs/evidencias/screenshots/2026-10-09-dast-spider-zap.jpg"><img src="docs/evidencias/screenshots/2026-10-09-dast-spider-zap.jpg" alt="Relatório HTML original gerado pelo ZAP no scan da fixture" width="600" /></a></td>
    <td><a href="docs/evidencias/screenshots/2026-10-09-dast-vulnerability.jpg"><img src="docs/evidencias/screenshots/2026-10-09-dast-vulnerability.jpg" alt="Vulnerabilidade de origem DAST com comentário e status em correção no cenário LAN" width="600" /></a></td>
  </tr></tbody>
</table>

</details>

<details>
<summary>Galeria histórica — agosto de 2026</summary>

Capturas da TechNova usadas na apresentação original; não representam o visual mais recente.

<table>
  <tr><th>Login</th><th>Dashboard ADMIN</th></tr>
  <tr><td><img src="docs/evidencias/screenshots/01-login.png" alt="Login histórico" width="600" /></td><td><img src="docs/evidencias/screenshots/03-dashboard-admin.png" alt="Dashboard histórico" width="600" /></td></tr>
  <tr><th>Projetos</th><th>Maturidade</th></tr>
  <tr><td><img src="docs/evidencias/screenshots/05-projects.png" alt="Projetos históricos" width="600" /></td><td><img src="docs/evidencias/screenshots/04-maturidade.png" alt="Avaliação de maturidade histórica" width="600" /></td></tr>
</table>

</details>

## Executar localmente

Docker Desktop com Docker Compose é o caminho usado na validação. As imagens
do projeto usam Node 22; a primeira execução DAST também precisa baixar a
imagem do ZAP e pode demorar mais.

```bash
git clone --branch main https://github.com/guimunizzz/Vulnera-TCC.git
cd Vulnera-TCC
```

Para habilitar a adesão empresarial, crie um widget **Managed** do Cloudflare
Turnstile autorizado para `localhost`. Se ainda não houver `.env` na raiz,
copie [`.env.example`](.env.example) para `.env`. Preencha as duas variáveis
abaixo somente no `.env` privado, preservando as configurações já existentes.

```dotenv
VITE_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
```

Se você já usa `.env.turnstile-real.local`, copie `LOCAL_TURNSTILE_SITE_KEY`
para `VITE_TURNSTILE_SITE_KEY` e `LOCAL_TURNSTILE_SECRET_KEY` para
`TURNSTILE_SECRET_KEY`. A chave pública é incorporada ao Web no build e o
segredo é entregue somente à API em execução. Use `localhost` no navegador
para corresponder ao hostname verificado pela API.

```bash
docker compose up -d --build
docker compose ps
```

Abra `/request-access` no Web e consulte o MailHog após o envio. A interface
e a porta SMTP do MailHog escutam apenas no loopback do host. A API continua
entregando pela rede Docker. O e-mail aponta para `http://localhost:8086`.
Depois de alterar a Site Key, reconstrua
o Web. Sem as chaves, a stack pode subir e a solicitação permanece bloqueada.

Para usar o par oficial de teste, selecione o overlay explicitamente com
`docker compose -f docker-compose.yml -f docker-compose.turnstile-dev.yml up -d --build`.
O overlay real legado também continua disponível para quem usa o antigo arquivo
local. Execute novamente o comando padrão para voltar às chaves do `.env`.

O Compose padrão é local e usa MailHog e HTTP. Em um deploy de produção,
configure `NODE_ENV=production` na API (`VULNERA_NODE_ENV=production` via
Compose), SMTP com TLS, `PUBLIC_WEB_URL` em HTTPS, o hostname do widget e
credenciais reais. A API continua rejeitando as chaves dummy em produção.

O assistente inicia com ajuda local. Para habilitar Gemini no Docker, copie
[`.env.example`](.env.example) para `.env` **na raiz**, ao lado de
`docker-compose.yml`, e preencha a chave somente nesse arquivo privado:

```dotenv
ASSISTANT_MODE=gemini
GEMINI_API_KEY=COLE_SUA_CHAVE_SOMENTE_NO_ENV_LOCAL
GEMINI_MODEL=
```

Preencha `GEMINI_MODEL` com o identificador permitido no seu projeto somente no
`.env` privado; o exemplo público deixa esse valor vazio.
Se já existir `.env`, acrescente ou ajuste apenas essas variáveis, preservando
as demais. O `.env` é ignorado pelo Git; o exemplo versionado mantém a chave
vazia. Cada instalação precisa receber sua credencial privadamente; clonar ou
fazer pull não baixa segredos. `app/api/.env` é usado na execução pelo host e
não substitui o `.env` da raiz para o Compose. Confira o Free Tier no AI Studio
antes de usar. Para aplicar mudanças nas variáveis de uma stack existente,
recrie somente a API **sem scans ativos**, conforme o
[guia do assistente](docs/ASSISTENTE_VULNERA.md#configuração).

Quando a API estiver saudável, prepare os dados de demonstração na raiz do
repositório:

```bash
npm run seed:all:docker
```

O seed completo leva de 2 a 4 minutos e é idempotente. Ele roda o cenário da
TechNova (`db:seed`) e o catálogo OWASP (`db:seed:playbooks`) e depois
acrescenta:
- mais três empresas com cerca de 600 achados e 150 dias de histórico;
- importações reais de Semgrep e Trivy e dois scans reais do ZAP;
- inventário do Threat Intel e uma sincronização real com NVD, OSV, KEV e
  EPSS. Por isso precisa de Internet.

Detalhes e credenciais em
[DEMO.md](docs/DEMO.md#seed-completo-npm-run-seedall). Para só o mínimo:
`docker compose exec api npm run db:seed` e
`docker compose exec api npm run db:seed:playbooks`.

Migrations pendentes são aplicadas no início da API. Os seeds são manuais;
não é necessário repeti-los para testar o Spider em uma instalação existente.
O catálogo OWASP usa um snapshot versionado e funciona sem acesso à Internet.

<table>
  <thead><tr><th>Serviço</th><th>Endereço no host</th><th>Uso</th></tr></thead>
  <tbody>
    <tr><td>Web</td><td><a href="http://localhost:8086">localhost:8086</a></td><td>Entrada do produto</td></tr>
    <tr><td>API</td><td><a href="http://localhost:3001/api/health">localhost:3001/api</a></td><td>Express e healthcheck</td></tr>
    <tr><td>MySQL</td><td>localhost:3307</td><td>Porta externa; a API em Docker usa db:3306</td></tr>
    <tr><td>Mailhog</td><td><a href="http://localhost:8025">localhost:8025</a></td><td>Caixa local para desenvolvimento</td></tr>
  </tbody>
</table>

Credenciais e roteiro: [DEMO.md](docs/DEMO.md). Para acompanhar problemas:
`docker compose logs --tail=100 api web`. A stack e o socket Docker são
destinados ao desenvolvimento e à demonstração; não constituem um deploy
de produção.

<details>
<summary>Desenvolvimento no host com hot reload</summary>

```bash
docker compose up -d db mailhog
npm install
```

Copie `app/api/.env.example` para `app/api/.env`. Para usar o banco do Compose
e o servidor atual, ajuste explicitamente:

```dotenv
PORT=3001
DATABASE_URL=mysql://vulnera:vulnera@localhost:3307/vulnera
CORS_ORIGIN=http://localhost:3000
DAST_ZAP_NETWORK=
```

A API lê `PORT` (o `.env.example` já usa esse nome). Configure os segredos
JWT locais e não versione o `.env`.

```bash
cd app/api
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run db:seed:playbooks
npm run dev
```

Em outro terminal, `cd app/web` e `npm run dev` (porta 3000).
Para mobile, instale as dependências em `app/mobile`, configure o IP da API
na rede local e execute `npx expo start`; consulte o roteiro antes de usar
um dispositivo físico.

</details>

## DAST e descoberta de endpoints

1. Cadastre a aplicação e o projeto para depois gerenciar os achados.
2. Entre como ADMIN/PENTESTER, abra **DAST → Novo scan** e informe o alvo autorizado.
3. Escolha **Real — análise passiva**, confira a URL e marque a autorização.
4. Acompanhe **início → Spider → análise passiva → relatórios**.
5. Revise os achados, registre a triagem e promova manualmente os relevantes;
   revise o CVSS antes de salvar. Continue pelo fluxo de remediação.

<table>
  <thead><tr><th>Real</th><th>Simulado</th></tr></thead>
  <tbody><tr>
    <td>Container ZAP por execução; Spider tradicional descobre links, recursos, robots.txt e sitemap; regras passivas analisam as respostas. Falha termina FAILED.</td>
    <td>Gera achados fictícios sem executar ZAP ou enviar tráfego ao alvo. Permite demonstrar triagem; promoção e comparação operacional ficam bloqueadas.</td>
  </tr></tbody>
</table>

Alvos HTTP/HTTPS internos e públicos são aceitos sem flag de rede privada.
Credenciais embutidas e outros protocolos são recusados. O alvo precisa ser
alcançável **do ZAP**, não apenas do navegador do usuário.

<table>
  <tr><th>Onde roda o alvo</th><th>Endereço a informar</th></tr>
  <tr><td>Outra máquina na LAN</td><td>http://&lt;ip-da-máquina&gt;:&lt;porta&gt;/ — Vite precisa escutar na rede e o firewall permitir a porta</td></tr>
  <tr><td>Host do Docker Desktop</td><td>http://host.docker.internal:&lt;porta&gt;/</td></tr>
  <tr><td>Container na vulnera-net</td><td>http://&lt;nome-do-container&gt;:&lt;porta-interna&gt;/</td></tr>
</table>

`localhost` dentro do ZAP aponta para o próprio container. O Spider fica na
origem e subárvore informadas, exclui queries e caminhos sensíveis e não
processa/envia formulários. Ele não executa JavaScript: rotas exclusivamente
dinâmicas de uma SPA podem permanecer fora da descoberta. Não há active scan.

<table>
  <tr><th>Limite padrão</th><th>Valor</th></tr>
  <tr><td>Scans concorrentes / recursos por ZAP</td><td>1 / 2 GiB / 2 CPUs</td></tr>
  <tr><td>Spider</td><td>1 minuto; profundidade 2; 30 filhos por nó; 1 thread; parsing até 1 MB</td></tr>
  <tr><td>Prazo global do scan</td><td>30 minutos; watchdog e cancelamento cooperativo</td></tr>
</table>

30 filhos por nó não é um teto global de 30 páginas. O tempo do Spider pode
ser configurado por `DAST_ZAP_SPIDER_MAX_DURATION_MIN` (1–10 min).
Zero achados ou conclusão do Spider não comprovam ausência de vulnerabilidades
nem cobertura completa. O PDF identifica o perfil registrado por execução;
scans históricos sem metadados não recebem a metodologia nova retroativamente.

## Fila e agendamentos

A fila de jobs tem dois motores, escolhidos por `QUEUE_DRIVER`
([ADR-056](docs/Vulnera/07-Decisoes/ADR-056%20-%20Fila%20BullMQ%20com%20worker%20desacoplavel%20e%20scans%20DAST%20agendados.md),
status **proposta**):

<table>
  <thead><tr><th><code>memory</code> (padrão)</th><th><code>bullmq</code></th></tr></thead>
  <tbody><tr>
    <td>Comportamento de sempre: fila DAST no watchdog em memória e <code>setInterval</code> da Threat Intel. Num restart, scans na fila viram FAILED. Não há scan agendado.</td>
    <td>Fila persistente no Redis. Scan na fila sobrevive a restart; Threat Intel vira job scheduler <code>threat-intel-sync</code>; scans DAST agendados por aplicação disparam pelo worker.</td>
  </tr></tbody>
</table>

```mermaid
flowchart LR
  API["API Express<br/>POST /dast/scans · sync manual<br/>CRUD de agendamentos"] -- "job { scanId } / { scheduleId }" --> R[("Redis 8.8<br/>só rede interna, com senha")]
  DB[("MySQL<br/>ScanSchedule = fonte da verdade")] -- "reconciliador<br/>dast-schedule:&lt;id&gt;" --> R
  R --> W["worker.ts<br/>(no processo da API por padrão)"]
  W -- "recarrega tudo pelo id<br/>e reconfere a autorização" --> DB
  W -- "docker run (DooD)" --> Z["ZAP por scan"]
```

- **DAST:** `jobId = scanId`, concorrência `DAST_MAX_CONCURRENT_SCANS`, sem retry
  automático contra o alvo. O worker só roda scan ainda `QUEUED` (tomada
  atômica), então job repetido ou scan cancelado não executa. Redis fora do ar:
  `POST /dast/scans` responde **503 `QUEUE_UNAVAILABLE`** em até 5 s e o scan
  fica guardado no banco para voltar à fila.
- **Threat Intel:** agendamento de id fixo (piso de 15 min), concorrência 1,
  retry com backoff só para falha transitória; "Sincronizar agora" vira job
  `MANUAL`.
- **Scans agendados:** diário ou semanal, modo REAL ou SIMULADO fixo, só com
  autorização do alvo registrada na aplicação (quem, até quando, host). A
  autorização, a empresa, o criador e o alvo livre são conferidos **na hora de
  rodar**; se algo falhar, o scan não roda e o motivo fica em `lastOutcome`.
  API: `/api/applications/:id/dast-authorization` e
  `/api/applications/:id/dast-schedules` (ADMIN e PENTESTER membro escrevem;
  CLIENT da empresa só lê). Na web: **Agendamentos** (`/agendamentos`) e,
  para ADMIN, o painel de filas (`/admin/filas`).

> [!IMPORTANT]
> **O Redis não é exposto.** O serviço `redis` do compose não publica porta no
> host, só a rede `vulnera-net` o alcança, e toda conexão exige senha. O payload
> dos jobs leva apenas ids; o worker recarrega e reconfere tudo no banco.

> [!TIP]
> **Voltar para `QUEUE_DRIVER=memory`:** defina `QUEUE_DRIVER=memory` (ou
> remova a variável) e rode `docker compose up -d api`. Não há migration a
> desfazer. Com `memory`, o cadastro de agendamentos continua funcionando, mas
> nada dispara.

> [!WARNING]
> Pendente: o scan **REAL** pela fila `bullmq` ainda não foi validado e a troca
> do padrão para `bullmq` não foi decidida. Até lá, o padrão segue `memory`.

<details>
<summary>Variáveis de ambiente e worker separado</summary>

| Variável | Padrão | Uso |
|---|---|---|
| `QUEUE_DRIVER` | `memory` | `memory` ou `bullmq` |
| `REDIS_URL` | (compose monta a partir da senha) | `redis://:<senha>@redis:6379`; obrigatória só com `bullmq` |
| `REDIS_PASSWORD` | default de dev no compose | senha do Redis; troque fora da máquina local |
| `WORKER_IN_PROCESS` | `true` | `false` tira os workers da API |
| `THREAT_INTEL_SYNC_ENABLED` | `true` | `false` remove o agendamento da Threat Intel |
| `THREAT_INTEL_SYNC_INTERVAL_MIN` | `360` | intervalo em minutos, mínimo 15 |
| `DAST_MAX_CONCURRENT_SCANS` | `1` | scans simultâneos (= concorrência do worker DAST) |

Para rodar o worker como processo próprio: `WORKER_IN_PROCESS=false` na API e
um processo com `npm run worker` (na imagem da API, `node dist/worker.js`), com
as mesmas variáveis. Fora do Docker, o Redis do compose não é alcançável
porque não publica porta.

</details>

## SAST/SCA: relatórios de código e dependências

O Vulnera **não executa** os scanners de código: ele importa o relatório que a
pipeline já gera e aplica a ele o fluxo de gestão do produto
([ADR-052](docs/Vulnera/07-Decisoes/ADR-052%20-%20Importacao%20SAST%20e%20SCA%20por%20SARIF%20e%20CycloneDX.md),
[guia completo](docs/SAST_SCA.md)).

1. Gere o relatório, por exemplo `semgrep scan --config p/default --sarif --output semgrep.sarif`
   ou `trivy fs --scanners vuln --format cyclonedx --output sbom.cdx.json .`.
2. Abra **SAST/SCA** no menu (ou a aba do projeto), clique em **Importar
   relatório**, escolha o projeto e solte o arquivo. O botão **?** ao lado
   explica o fluxo e traz os comandos prontos para copiar.
3. Trie os achados (confirmado, falso-positivo, risco aceito) e promova os
   relevantes, revisando o vetor CVSS.
4. Importe a próxima versão: a aba **Comparação** mostra o que é novo, o que
   continua (com a triagem preservada) e o que foi resolvido. Os resolvidos que
   já eram vulnerabilidades ficam marcados para reteste.
5. A aba **Security Graph** mostra onde estão os problemas: aplicação →
   código (pasta, arquivo) e dependências (pacote) → achados, com os mesmos
   layouts, zoom e exportação do CyberGraph.
6. **Baixar PDF** gera o relatório da importação.

Na primeira visita, um **tour guiado** apresenta o módulo (com **Pular tour**;
**Ver tour** repete).

<table>
  <tr><th>Ponto</th><th>Como funciona</th></tr>
  <tr><td>Formatos</td><td>SARIF 2.1.0 e CycloneDX ≥ 1.4 com <code>vulnerabilities</code>; até 10 MB e 5.000 achados (acima disso é recusado, nunca truncado).</td></tr>
  <tr><td>Reimportação</td><td>Fingerprint estável por ferramenta, regra, arquivo e fingerprint da ferramenta (ou pacote@versão); compara com a importação anterior do mesmo projeto e ferramenta.</td></tr>
  <tr><td>Promoção</td><td>Destino é o projeto da importação; score calculado do vetor confirmado (RN10); vetor do NVD sugerido quando o SBOM traz; sem duplicar entre importações.</td></tr>
  <tr><td>Acesso</td><td>ADMIN e PENTESTER membro do projeto; <code>companyId</code> herdado do projeto; CLIENT recebe 403.</td></tr>
</table>

<div align="center">
  <a href="docs/evidencias/sast-sca/08-comparacao-resolvidos-com-vulnerabilidade-para-retestar.jpg"><img src="docs/evidencias/sast-sca/06-reimportacao-novos-resolvidos-triagem-herdada.jpg" alt="Reimportação do relatório Semgrep do NodeGoat depois da correção: 29 achados, 0 novos e 6 resolvidos, com a triagem preservada" width="100%" /></a>
  <p><strong>Semgrep real no OWASP NodeGoat, antes e depois de corrigir os <code>eval</code>.</strong> 6 achados resolvidos e a triagem anterior preservada.</p>
</div>

<table>
  <thead><tr><th>SBOM do Trivy: promoção com o vetor do NVD</th><th>Página global SAST/SCA</th></tr></thead>
  <tbody><tr>
    <td><a href="docs/evidencias/sast-sca/10-promover-sca-vetor-da-ferramenta.jpg"><img src="docs/evidencias/sast-sca/10-promover-sca-vetor-da-ferramenta.jpg" alt="Promoção de uma CVE do SBOM do Trivy com vetor CVSS informado pela ferramenta e categoria A06" width="600" /></a></td>
    <td><a href="docs/evidencias/sast-sca/12-pagina-global-sast-sca.jpg"><img src="docs/evidencias/sast-sca/12-pagina-global-sast-sca.jpg" alt="Página SAST/SCA com números das últimas importações e a lista por projeto" width="600" /></a></td>
  </tr></tbody>
</table>

## CyberGraph e Exposure Graph

Dois grafos, com os mesmos layouts e controles
([DAST §11.5](docs/DAST.md#115-cybergraph-layouts-2d),
[Exposure Graph](docs/EXPOSURE_REMEDIATION.md),
[ADR-051](docs/Vulnera/07-Decisoes/ADR-051%20-%20Layouts%202D%20no%20lugar%20do%20grafo%203D%20e%20Exposure%20Graph%20da%20empresa.md),
[ADR-061](docs/Vulnera/07-Decisoes/ADR-061%20-%20Analises%20do%20Exposure%20Graph%20e%20comentarios%20no%20grafo.md)).

<div align="center">
  <img src="docs/assets/readme/cybergraph.gif" alt="Animação do CyberGraph: o botão Caminho mais crítico acende o caminho da Internet até o SQL Injection, e o grafo passa pelos layouts Radial, Orgânico, Clusters e Hierárquico, com o painel do finding ao lado." width="100%" />
  <p><sub>Gravado em 01/12/2026 na stack local, num scan de demonstração com resultados simulados (<code>loja-demo.exemplo.com</code>).</sub></p>
</div>

1. **CyberGraph** (aba do detalhe de um scan DAST): desenha o caminho
   Internet → alvo → IP/endpoint → finding com o que o scan encontrou.
   - Além do ZAP, rodam cinco sensores passivos: headers, SSL/TLS,
     tecnologias, IP/portas/CVEs (InternetDB + CVSS do NVD) e subdomínios
     (crt.sh). O selo "Fontes" mostra quais rodaram.
   - Um sensor que falha aparece com o status; nunca vira "seguro".
2. **Exposure Graph** (`/exposure-graph`, ADMIN e CLIENT): mostra a empresa
   → aplicações → categorias OWASP com algo aberto.
   - A categoria é um nó compartilhado: a mesma falha em quatro aplicações
     liga as quatro.
   - Tem também o mapa 3D da superfície de ataque.
3. **Nos dois grafos:**
   - cinco layouts (Hierárquico, Radial, Estrela, Orgânico, Clusters);
   - **Caminho mais crítico**, busca, filtro por severidade e grupos que
     abrem e fecham;
   - painel e modal de detalhes, comentários em nós (com aviso no sino) e
     exportação PNG.
4. **Análises do Exposure Graph:**
   - **combinações tóxicas:** exposta à Internet, grave e com agravante
     comprovado (KEV/EPSS, dado sensível, produção);
   - **raio de impacto:** onde mais aparece o mesmo pacote, CVE ou
     categoria;
   - **máquina do tempo:** o grafo num dia passado, reconstruído do
     AuditLog.

<table>
  <tr><th>Ponto</th><th>Como funciona</th></tr>
  <tr><td>Desenho</td><td>SVG, sem WebGL; cada nó é um botão focável, com teclado, zoom e movimento reduzido. Só o mapa 3D usa three.js, carregado sob demanda.</td></tr>
  <tr><td>Dados</td><td>Projetados do MySQL, sem banco de grafos; a empresa vem do usuário autenticado, nunca da URL. Rate limit <code>expensive</code>.</td></tr>
  <tr><td>Limites</td><td>CVE do IP é "potencial · não validado" (vem da versão exposta, sem teste no alvo). Combinação tóxica não é caminho de ataque. Posições arrastadas não são salvas no servidor.</td></tr>
</table>

## Threat Intel

O DAST e o SAST/SCA encontram falhas **dentro** das aplicações. A Threat Intel
traz o que vem de fora: a CVE publicada hoje para o que a empresa usa
([guia](docs/THREAT_INTEL.md),
[ADR-053](docs/Vulnera/07-Decisoes/ADR-053%20-%20Threat%20Intel%20com%20inventario%20de%20tecnologias%20e%20sincronizacao%20agendada.md)).

1. Abra **Threat Intel** no menu (ADMIN, CLIENT e PENTESTER).
2. Na aba **Inventário**, confirme as sugestões vindas de um SBOM importado
   ou do fingerprint de um scan DAST. Também é possível adicionar uma
   tecnologia: um pacote (npm, PyPI, Maven, Go, NuGet, RubyGems, crates.io,
   Packagist) ou um produto do dicionário CPE.
3. A aba **Afeta você** lista as CVEs que casaram:
   - KEV e as mais graves primeiro;
   - EPSS e versão corrigida;
   - triagem e **Promover para vulnerabilidade**.
4. O **sino** avisa quando sai uma CVE nova com CVSS ≥ 7 ou que entrou no
   KEV.
5. As abas **Feed de CVEs** e **Fontes** mostram o que foi publicado e o
   resultado de cada fonte em cada execução.

<table>
  <tr><th>Ponto</th><th>Como funciona</th></tr>
  <tr><td>Fontes</td><td>NVD (CVEs e dicionário CPE), OSV (pacote e versão), CISA KEV (exploradas ativamente) e FIRST EPSS (probabilidade de exploração). O id é a CVE, para NVD e OSV não duplicarem o mesmo aviso.</td></tr>
  <tr><td>Sincronização</td><td>Agendada na API (padrão a cada 360 min, <code>THREAT_INTEL_SYNC_INTERVAL_MIN</code>) ou pelo job da fila <code>bullmq</code>. Uma fonte fora do ar deixa a execução <code>PARTIAL</code>, com o motivo.</td></tr>
  <tr><td>Precisão</td><td>Sem versão no inventário, toda CVE do produto casa e aparece "versão não confirmada". No nginx 1.27.5 foram 0 CVEs com a versão confirmada e 41 sem ela.</td></tr>
  <tr><td>Acesso</td><td>ADMIN e o Responsável (OWNER) da empresa editam o inventário. O Membro (MEMBER) só lê. Promover exige ADMIN ou PENTESTER membro do projeto.</td></tr>
</table>

## Stack e arquitetura

<table>
  <tr><th>Camada</th><th>Tecnologias e organização</th></tr>
  <tr><td>API</td><td>Node.js, Express 5, TypeScript; controllers, services e repositories montados por Factory Method</td></tr>
  <tr><td>Banco</td><td>Prisma ORM e MySQL 8</td></tr>
  <tr><td>Web</td><td>React, Vite, TanStack Query, Zustand, Tailwind e design system próprio</td></tr>
  <tr><td>PDF</td><td>pdf-lib no navegador; apenas metadados persistidos na API</td></tr>
  <tr><td>Mobile</td><td>Expo / React Native / Expo Notifications</td></tr>
  <tr><td>DAST</td><td>ZAP daemon efêmero, Spider tradicional e scanner passivo</td></tr>
  <tr><td>Testes</td><td>Jest + Supertest na API; Vitest + Testing Library + axe-core no web; cenários Playwright disponíveis</td></tr>
  <tr><td>CI atual</td><td>GitHub Actions: testes/cobertura API e SonarQube em pushes/PRs para main; não executa o check web completo</td></tr>
</table>

```mermaid
flowchart TB
    Browser[Navegador] --> Web[Web :8086]
    Browser --> API[API :3001]
    Browser --> PDF[PDF gerado no cliente]
    Mobile[Mobile CLIENT] --> API
    CI[Pipeline CI] -->|token por projeto| API
    API --> DB[(MySQL)]
    API --> Files[(Evidências e relatórios)]
    API -.->|QUEUE_DRIVER=bullmq| Redis[(Redis)]
    Redis -.-> Worker[Worker DAST e Threat Intel]
    API -->|Docker socket / rede vulnera-net| ZAP[ZAP por scan]
    ZAP -->|Spider + análise passiva| Target[Alvo HTTP/HTTPS]
    ZAP -->|JSON e HTML| API
    API -->|sensores: headers e TLS| Target
    API -->|sensores: IP, CVEs e subdomínios| Sensors[InternetDB · crt.sh]
    API -->|Threat Intel e SBOM| Feeds[NVD · OSV · CISA KEV · FIRST EPSS]
    API -->|adesão| Turnstile[Cloudflare Turnstile]
    API -->|opcional| Gemini[Gemini]
    API -->|SMTP| Mail[MailHog local / SMTP com TLS]
    API -->|push| Expo[Expo Push]
```

Linhas tracejadas só valem com `QUEUE_DRIVER=bullmq`; no padrão `memory`, a
fila e o agendamento rodam dentro da API.

Autenticação JWT com access de 15 minutos e refresh rotativo de 7 dias,
senhas bcrypt, ownership no service e isolamento por empresa. Uploads passam
por validação de conteúdo; relatórios HTML do ZAP recebem CSP sandbox.
O rate limiting usa Token Bucket em memória com camadas global, tenant,
usuário, escrita e endpoints específicos.

## Desempenho

Medido em 28/11/2026 na stack Docker local, em modo `production` e com o
banco da demo, antes e depois do PR #104
([relatório](docs/DESEMPENHO.md)). A API já era rápida: as 18 rotas da
navegação respondem entre 2 e 16 ms de mediana no servidor. A demora vinha
do rate limit e do cache curto no navegador.

<table>
  <tr><th>Medida</th><th>Antes</th><th>Depois</th></tr>
  <tr><td>Respostas 429 navegando pelo menu (1ª volta, ritmo de 800 ms)</td><td>19 de 30</td><td>0 de 21</td></tr>
  <tr><td>Tempo de rede ao voltar às mesmas 10 páginas depois de 40 s</td><td>5,8 s</td><td>0,5 s</td></tr>
  <tr><td>Bytes no fio das 18 rotas (uma chamada de cada)</td><td>145,5 KB</td><td>25,7 KB</td></tr>
  <tr><td>Recarga da página: arquivos revalidados / bytes</td><td>35 / 25 KB</td><td>0 / ~1 KB</td></tr>
  <tr><td>Bundle principal da web</td><td>~177 KB (gzip na hora)</td><td>~154 KB (brotli do build)</td></tr>
</table>

O que mudou: baldes de rate limit maiores, a lista de findings num balde
próprio, `staleTime` de 2 minutos, compressão gzip/brotli na API e assets
pré-comprimidos com `Cache-Control: immutable`. Para medir de novo, use os
scripts em `app/web/scripts/perf/`.

## Validação atual

**01/12/2026 — release v1.0.0, topo da `dev` (`ee95d44`, depois do PR #108).**
Worktree limpa com banco de teste próprio e as variáveis do job de testes da CI.

<table>
  <tr><th>Verificação</th><th>Resultado</th></tr>
  <tr><td>API</td><td>1670/1670 testes em 106 suítes (quatro fatias, <code>--runInBand</code>); <code>tsc</code> limpo; lint 0 erros e 0 avisos; 31 migrations aplicadas e <code>prisma migrate diff</code> sem diferença.</td></tr>
  <tr><td>Web</td><td>1099/1099 testes em 122 arquivos; lint 0 erros/9 avisos anteriores; contraste 132 pares, 0 falhas; <code>tsc</code> + <code>vite build</code> aprovados.</td></tr>
  <tr><td>Não executado nesta rodada</td><td>E2E Playwright, smoke na stack Docker e app mobile (testes e celular físico). Os resultados de stack e E2E abaixo são das rodadas de cada entrega.</td></tr>
</table>

<details>
<summary>Rodadas anteriores (28/11, 13/11 e 09/10)</summary>

**28/11/2026 — branches da banca integradas** (as 12 branches abertas em 28/11
mescladas localmente sobre a `dev`, sem as áreas de onboarding, mobile e
assistente).

<table>
  <tr><th>Verificação</th><th>Resultado</th></tr>
  <tr><td>API</td><td>1418/1418 testes em 95 suítes (em três fatias, <code>--runInBand</code>); <code>tsc</code> limpo; lint 0 erros; <code>prisma migrate diff</code> vazio com as quatro migrations novas.</td></tr>
  <tr><td>Web</td><td>875/875 testes em 106 arquivos; <code>tsc</code> limpo; lint 0 erros/9 avisos anteriores; contraste aprovado; <code>vite build</code> aprovado.</td></tr>
  <tr><td>Stack Docker</td><td>Verificação por importação SAST (selo e status mantido em FIXED), token de CI (ingestão, 401 com token inválido e revogado), SBOM só com componentes consultando o OSV (6 achados), resumo por e-mail no MailHog e ciclo real de ZAP contra um nginx (sem CSP → achado; com CSP → verificado; sem CSP → a marca sai).</td></tr>
  <tr><td>E2E</td><td>E2E-EXP-07 verde; <code>cybergraph.spec.ts</code> 27/27 em três rodadas seguidas (a instabilidade era 429 do limite por usuário).</td></tr>
</table>

**13/11/2026 — SAST/SCA (branch `feat/sast-sca-ingestion`).**

<table>
  <tr><th>Verificação</th><th>Resultado</th></tr>
  <tr><td>API</td><td>818/819 testes em 55 suítes, já com a `dev` do PR #71 (32 novos: 17 do parser e 15 de integração, com tenancy negativa); tsc limpo. A falha é o FX-I-01 da exportação Excel, que não foi alterada: numa instalação limpa entra o <code>content-disposition</code> 2.x, que tira as aspas do <code>filename</code> (pendência API-FUT-02).</td></tr>
  <tr><td>Web</td><td>594/594 testes em 68 arquivos (35 novos, com Security Graph, tour e o guia de importação); build aprovado; lint 0 erros/9 avisos anteriores; contraste 132 pares, 0 falhas.</td></tr>
  <tr><td>Ferramentas reais</td><td>Semgrep 1.184.0 e Trivy 0.76.2 contra OWASP NodeGoat e Juice Shop; reimportação depois de uma correção real (6 resolvidos); fluxo completo pela interface com 0 erros de console. Ver <a href="docs/evidencias/sast-sca/README.md">evidências</a>.</td></tr>
</table>

**09/10/2026 — Spider, relatórios e documentação conferidos na stack Docker.**

<table>
  <tr><th>Verificação</th><th>Resultado desta entrega</th></tr>
  <tr><td>API</td><td>642/642 testes em 43 suítes; focal DAST 104/104; build e lint dos fontes alterados aprovados.</td></tr>
  <tr><td>Web</td><td>338/338 testes em 30 suítes; lint 0 erros/9 avisos anteriores; contraste 66/66; build Docker aprovado.</td></tr>
  <tr><td>Docker e scan real</td><td>ZAP 2.17.0; scan real concluído em 26,641 s, 9 URLs descobertas e 14 findings (0H/9M/5L/0I). Tráfego da fixture: 10 GETs, sem query, formulários ou outra origem.</td></tr>
  <tr><td>Interface e PDF</td><td>Formulário, confirmação, acompanhamento, resultados e HTML original conferidos. PDFs novo (9 páginas) e histórico (5 páginas) exportados e inspecionados. Vulnerabilidade promovida no cenário LAN com status em andamento, comentário, VRS e SLA.</td></tr>
</table>

</details>

A evidência atual não substitui testes manuais de mobile nem uma reanálise
dos alertas SAST.

```bash
# Em app/api — exige o banco de teste separado configurado em .env.test
npm run check
npm run test -- --silent
npm run build

# Em app/web
npm run check -- -- --maxWorkers=1
npm run build
```

Evidências históricas de [ZAP](docs/evidencias/zap/README.md),
[SonarQube](docs/evidencias/sonarqube/) e [remediação](docs/EXPOSURE_REMEDIATION.md)
mantêm suas próprias datas e limites. Relatório da validação do Spider:
[Spider e README](docs/DAST-SPIDER-VALIDACAO-2026-10-09.md).

## Problemas comuns

<table>
  <tr><th>Sintoma</th><th>Causa e solução</th></tr>
  <tr><td><code>docker compose up</code> falha com "port is already allocated"</td><td>Outro processo usa 8086 (web), 3001 (API), 3307 (MySQL) ou 8025 (MailHog). Encerre o processo ou troque a porta do lado esquerdo em <code>docker-compose.yml</code>.</td></tr>
  <tr><td>O scan DAST termina <code>FAILED</code> com o alvo em <code>localhost</code></td><td>Dentro do ZAP, <code>localhost</code> é o próprio container. Use <code>http://host.docker.internal:&lt;porta&gt;/</code> para algo no seu computador, ou o IP da máquina na rede (veja <a href="#dast-e-descoberta-de-endpoints">DAST</a>).</td></tr>
  <tr><td>O primeiro scan demora a começar</td><td>A API baixa a imagem <code>ghcr.io/zaproxy/zaproxy:stable</code> na primeira execução. As seguintes usam a imagem local.</td></tr>
  <tr><td>A solicitação de acesso em <code>/request-access</code> não envia</td><td>Faltam as chaves do Turnstile no <code>.env</code> da raiz. Preencha <code>VITE_TURNSTILE_SITE_KEY</code> e <code>TURNSTILE_SECRET_KEY</code> e reconstrua o web, ou use o overlay de teste <code>docker-compose.turnstile-dev.yml</code>. Abra o web por <code>localhost</code>, não pelo IP.</td></tr>
  <tr><td>A tela fica em "Carregando" e aparece aviso de limite</td><td>A API respondeu 429 (rate limit por usuário, empresa ou instância) e o web espera o tempo do <code>Retry-After</code>. Em uso normal isso não ocorre desde o #104; os limites ficam nas variáveis <code>RATE_LIMIT_*</code> da API.</td></tr>
  <tr><td>Threat Intel sem CVEs depois do seed</td><td>A sincronização consulta NVD, OSV, KEV e EPSS pela Internet. Sem rede, ou com o NVD fora do ar, a execução fica <code>PARTIAL</code> e aparece na aba <strong>Fontes</strong>; o ADMIN pode sincronizar de novo.</td></tr>
</table>

## Limites e próximos passos

<table>
  <tr><th>Área</th><th>Limite atual</th></tr>
  <tr><td>SAST/SCA</td><td>Importa relatórios (também pela CI, com token por projeto) e consulta o OSV para SBOM só com componentes; não executa scanners nem confirma exploração. Componentes sem <code>purl</code> não são consultados no NVD por CPE. O job <code>sbom</code> do workflow só roda no GitHub.</td></tr>
  <tr><td>Verificação de correção</td><td>Só marca a correção como verificada (importação da mesma ferramenta ou scan DAST real do mesmo alvo, depois do Corrigido); fechar continua humano. O rescan DAST é disparado pela pessoa, não automaticamente; scan simulado nunca verifica.</td></tr>
  <tr><td>E-mail</td><td>Resumo opt-in por usuário ao fim de cada execução do monitor de SLA e da sync da Threat Intel, não semanal. A stack Docker local entrega ao MailHog. Produção requer SMTP com TLS. Métricas periódicas por e-mail não existem.</td></tr>
  <tr><td>DAST</td><td>Sem autenticação no alvo, execução JavaScript/AJAX ou exploração ativa. Queries e caminhos sensíveis são excluídos; não garante descoberta completa.</td></tr>
  <tr><td>Rede e execução</td><td>Sem bloqueio SSRF por faixa de endereço, conforme ADR-045. Contas de scan alcançam serviços HTTP acessíveis ao ZAP. Socket Docker é adequado à demonstração local.</td></tr>
  <tr><td>Fila e rate limiting</td><td>Padrão <code>memory</code>: fila em memória por instância, sem retomada após restart. Com <code>QUEUE_DRIVER=bullmq</code> a fila persiste no Redis (ADR-056), mas o scan REAL por ela ainda não foi validado. Rate limiting segue em memória, sem cotas distribuídas.</td></tr>
  <tr><td>Builds</td><td>Dockerfiles resolvem ranges com npm install; a árvore não é totalmente fixada pelo lockfile do workspace. Split web é parcial e o bundle principal ainda é grande.</td></tr>
  <tr><td>Qualidade</td><td>Lint da API sem erros desde 28/11 (<code>fix/lint-api</code>); alertas SAST em revisão e revisão de dependências no backlog. CWE/WASC -1 ainda aparecem como sentinelas no PDF.</td></tr>
  <tr><td>Produto</td><td>Sem exclusão de Evidence; pagamento e aprovação comercial não integram cobrança real; push em celular físico não validado nesta rodada.</td></tr>
</table>

<details>
<summary>Fora do MVP / trabalho futuro</summary>

Geração de findings ou cálculo de severidade por IA, chat em tempo real, tickets de suporte, e-mail transacional, pagamento
real, reset de senha, i18n, filas distribuídas e deploy de produção ficam
fora do MVP. Exposure Graph e pesos de VRS por empresa permanecem planejados.
Consulte o [backlog](docs/BACKLOG.md) antes de iniciar novas features.

</details>

O **Assistente Vulnera**, introduzido em 23/10/2026, oferece orientação nas
telas protegidas da web, com mascote, atalhos permitidos, Gemini opcional e
ajuda local identificada. Não consulta registros nem executa alterações.
Configuração segura, condições do Free Tier e roteiro de três minutos em
[ASSISTENTE_VULNERA.md](docs/ASSISTENTE_VULNERA.md). A integração ao vivo com
Gemini ainda depende de chave/modelo e validação no projeto da demonstração.

## Documentação

<table>
  <tr><th>Documento</th><th>Conteúdo</th></tr>
  <tr><td><a href="AGENTS.md">AGENTS.md</a> / <a href="PRD_VIVO.md">PRD_VIVO.md</a></td><td>Convenções e estado de implementação</td></tr>
  <tr><td><a href="docs/DEMO.md">Demo</a></td><td>Credenciais e roteiro de apresentação</td></tr>
  <tr><td><a href="docs/ASSISTENTE_VULNERA.md">Assistente Vulnera</a></td><td>Orientação contextual, Gemini/local, limites e roteiro de três minutos</td></tr>
  <tr><td><a href="docs/DAST.md">DAST</a></td><td>Modos, execução, configuração e diagnóstico</td></tr>
  <tr><td><a href="docs/SAST_SCA.md">SAST/SCA</a></td><td>Importação de SARIF e CycloneDX, regras de reimportação, API, segurança e validação com Semgrep/Trivy reais</td></tr>
  <tr><td><a href="docs/SBOM.md">SBOM</a></td><td>Inventário de componentes do próprio Vulnera (API, web, mobile): como gerar, vulnerabilidades por origem, licenças e limites</td></tr>
  <tr><td><a href="docs/EXPOSURE_REMEDIATION.md">Exposure &amp; Remediation</a></td><td>SLA, VRS, aceite de risco, playbooks e quadro</td></tr>
  <tr><td><a href="docs/FINDINGS_QUERY.md">Findings query</a> / <a href="docs/DESIGN_SYSTEM.md">Design system</a></td><td>Busca, componentes e acessibilidade</td></tr>
  <tr><td><a href="docs/FINDINGS_EXCEL_EXPORT.md">Exportação Excel</a></td><td>Como usar, limites, segurança, decisões e validação</td></tr>
  <tr><td><a href="docs/THREAT_INTEL.md">Threat Intel</a></td><td>Inventário, fontes (NVD, OSV, KEV, EPSS), sincronização, notificações, API e validação com fontes reais</td></tr>
  <tr><td><a href="docs/UNIFIED-B2B-TENANT-SECURITY.md">Adesão B2B e tenancy</a></td><td>Adesão com aprovação única, equipes, convites, matriz de autorização e QA integrado</td></tr>
  <tr><td><a href="docs/RATE_LIMITING.md">Rate limiting</a> / <a href="docs/DESEMPENHO.md">Desempenho</a></td><td>Baldes por camada e as medições antes e depois do #104</td></tr>
  <tr><td><a href="docs/architecture.md">Arquitetura</a></td><td>Camadas, Factory Method e organização do código</td></tr>
  <tr><td><a href="docs/DECISIONS.md">Decisões</a> / <a href="docs/Vulnera/07-Decisoes/">ADRs</a></td><td>Resumo das decisões e os ADRs com contexto e consequências</td></tr>
  <tr><td><a href="docs/BACKLOG.md">Backlog</a> / <a href="docs/ROADMAP_PROMPTS.md">Roadmap</a></td><td>Planejamento e histórico de entregas</td></tr>
</table>

```text
app/api/       Backend, Prisma, seeds e testes
app/web/       Produto web e PDFs
app/mobile/    Aplicativo Expo
docs/          Operação, evidências, roteiro e vault do domínio
AGENTS.md      Guia de implementação
PRD_VIVO.md    Memória viva do projeto
```

## Equipe

<table>
  <tr><th>GitHub</th><th>Áreas principais</th></tr>
  <tr><td><a href="https://github.com/rafafrd">rafafrd</a></td><td>DAST e CyberGraph, SAST/SCA, Threat Intel, fila e agendamentos, conformidade, produtividade, exportação Excel, acessibilidade, landing e Meu Perfil</td></tr>
  <tr><td><a href="https://github.com/iannxz">iannxz</a></td><td>Assistente Vuvu, app mobile, login, cadastro e navegação</td></tr>
  <tr><td><a href="https://github.com/guimunizzz">guimunizzz</a></td><td>Acesso controlado, adesão B2B, equipes, isolamento de tenant e Turnstile</td></tr>
</table>

## Licença

Distribuído sob a licença [MIT](LICENSE). © 2026 Equipe Vulnera.

---

## Contribuidores - Dezembro

<img width="1211" height="623" alt="Contribuições de rafafrd, iannxz e guimunizzz em dezembro de 2026" src="docs/evidencias/contribuidores/contribuidores-dezembro-2026.jpg" />

Vulnera — projeto de TCC. A documentação descreve o comportamento
implementado e mantém separados os resultados atuais e as evidências históricas.
