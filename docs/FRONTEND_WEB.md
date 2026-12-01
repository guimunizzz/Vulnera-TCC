<!--
  O que faz: explica a arquitetura e a implementação visual do frontend web.
  Por que existe: permite manter a mesma linguagem entre módulos e revisar o
  comportamento da interface sem depender do histórico de uma sessão.
  Quem consome: Rafael, equipe do TCC e próximos agentes de frontend.
-->

# Frontend web do Vulnera

**Estado em 2026-11-04** (fim do refactor `web-motion-3d`, ADR-050). O
frontend está em `app/web/` e é uma SPA React + TypeScript construída com Vite.
Tailwind usa os tokens próprios em `src/styles/tokens.css`; os componentes de
interface ficam em `src/components/ui/`. Motion anima a interface; GSAP com
ScrollTrigger anima só a narrativa da landing; three.js desenha o fundo
decorativo (a cena ASCII da landing e a atmosfera da plataforma, pelo kit
`src/three/`) e, desde 2026-11-09, o mapa 3D da superfície de ataque do
Exposure Graph da empresa (`/exposure-graph`, também pelo kit; ADR-051). O
CyberGraph do scan e o grafo da empresa são SVG, com cinco layouts
(`src/features/security-graph/`); o modo 3D do CyberGraph saiu (ADR-051).
Tudo que usa three é carregado sob demanda. Os gráficos analíticos usam os componentes de
`src/components/metrics/`.

Este documento descreve o código implementado. As especificações de tokens e
das telas anteriores continuam em [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) e
[DASHBOARD_VISUAL.md](DASHBOARD_VISUAL.md) (este último é histórico). A decisão
do fundo único está em
[ADR-041](Vulnera/07-Decisoes/ADR-041%20-%20Atmosfera%20unica%20no%20layout%20autenticado.md),
e as camadas de animação e o kit three.js em
[ADR-050](Vulnera/07-Decisoes/ADR-050%20-%20Camadas%20de%20movimento%20e%20kit%20three.js%20imperativo%20no%20web.md).
O roteiro da cena e da atmosfera ASCII está em
[LANDING_NARRATIVA.md](LANDING_NARRATIVA.md).

## Entrada, rotas e dados

`src/main.tsx` monta, nessa ordem, `ThemeProvider`, TanStack Query,
`BrowserRouter`, `ToastProvider` e `ConfiguracaoDeMovimento` (o `MotionConfig`
que leva o movimento reduzido a todo componente `motion`). `src/App.tsx`
registra as rotas. As telas autenticadas passam por `ProtectedRoute`; quase
todas usam `AppLayout`, que fornece navegação, cabeçalho, alternância de tema,
área principal e transição entre rotas. `/onboarding` usa um fluxo protegido de
tela inteira. `/dast/scans/:id/report` também é uma tela cheia separada do
layout.

A **Central de solicitações** usa `/admin/access-requests` e tem acesso
exclusivo de ADMIN. A seção de adesões empresariais reúne dados do
responsável, empresa, plano, verificação e histórico. `?section=commercial`
abre as solicitações comerciais legadas. O endereço `/admin/subscriptions`
redireciona para essa seção sob a mesma proteção. Cada seção mantém seus
endpoints e suas decisões.

Nas páginas protegidas revisadas, HTTP 403 e 404 apresentam **Recurso
indisponível**, com retorno ao módulo e sem expor o corpo retornado pela API.
O dashboard de uma aplicação só busca métricas depois de autorizar a leitura
da aplicação. Falhas de sessão, limite de requisições, comunicação e serviço
têm tratamento próprio. Novo login, logout e mudança de escopo descartam
o cache e a árvore protegida. O cliente HTTP descarta respostas de sessões
anteriores, inclusive resultados de refresh.

`/sast-sca` e `/sast-sca/imports/:id` (ADR-052) têm os papéis do DAST (ADMIN e
PENTESTER). O item do menu tem o selo **new** (`novo: true` em `sidebar.tsx`),
que é fixo e só sai quando alguém o remove do código (D17.3). A página do
projeto ganha a aba **SAST/SCA**, oculta para CLIENT. O PDF da importação e o
`downloadBlob` são importados sob demanda, para que o `pdf-lib` não entre no
chunk da página (o mesmo problema do WEB-FUT-01).

O detalhe da importação tem a aba **Security Graph** (`?aba=grafo`), que
reaproveita o motor 2D do CyberGraph com um modelo próprio
(`features/security-graph/code-graph-model.ts`) e é carregada sob demanda. O
**tour guiado** (`components/tour/`: `TourGuiado`, `useTourAutomatico` e
`BotaoVerTour`) marca seus alvos com `data-tour="..."`; o item do menu é
achado por `data-nav="/rota"`. O "visto" fica em `localStorage`
(`vulnera:tour:<tour>:<usuário>`, `lib/tour.ts`). Para um tour novo, defina os
passos (seletor, título, texto) e chame `useTourAutomatico(id, telaPronta)`.
O botão **?** ao lado de "Importar relatório" (`code-import-help.tsx`, na página
SAST/SCA e na aba do projeto) abre o guia de como gerar e importar, com
comandos copiáveis.

`/threat-intel` (ADR-053) é dos três papéis, também com selo **new**; o que cada
um pode fazer (inventário, triagem, promoção, sincronizar) vem do `permissoes`
do resumo da API, não da tela. Aba, empresa e CVE em foco ficam na URL
(`?empresa=&aba=afeta&match=`), que é para onde o **sino de notificações**
(`components/notifications/notification-bell.tsx`, no topo do `AppLayout`) leva.
O sino consulta só a contagem a cada 60 s e busca a lista ao abrir; navega
apenas para rota interna. O cabeçalho da página é um **boletim**
(`components/threat-intel/boletim.tsx`): o título é o estado real ("N CVEs
críticas ou altas afetam M tecnologias da empresa"), a exploração ativa (KEV)
abre o texto na cor de perigo, e abaixo vêm a distribuição por severidade (a
mesma `SeverityStrip` do SAST/SCA) e a saúde de cada fonte na última
sincronização completa. O motivo do módulo é `data-ops-hero="threat"`: uma
pilha de avisos chegando, com a linha KEV na cor de perigo. Para caber o sino a 375 px, a marca "Vulnera" do topo
sai abaixo de `sm` (o menu hambúrguer continua).

`.alvo-estendido` (área de toque de 44 px em controles densos) só aplica
`position: relative` a hosts sem `absolute`/`fixed`. Por ser CSS fora de
camada, a regra antiga vencia o utilitário e tirava o "×" do `DialogClose` do
canto em todos os diálogos.

Cada página é um chunk próprio, carregado por `paginaLazy`
(`src/lib/lazy-page.ts`) sob o `LimiteDeRota`
(`src/components/layout/route-boundary.tsx`): skeleton enquanto baixa e uma
tela de recuperação só para a falha de download (rede caída, deploy novo).
Erro de render continua subindo. Ficam no chunk principal apenas `AppLayout`,
`ProtectedRoute` e a landing, que faz o próprio `lazy()`. Login e cadastro vêm
num só lote para que a troca animada entre eles nunca espere download. O
styleguide só existe no servidor de desenvolvimento.

A barra lateral segue a prévia aprovada em 2026-10-16: marca VULNERA SECURITY,
ícones de traço fino e grupos Visão geral, Operação e Administração. Os grupos
sem links permitidos ao papel são omitidos; os destinos e permissões continuam
os mesmos. O item ativo usa fundo violeta suave, indicador lateral e
`aria-current="page"`, inclusive nos detalhes de um recurso. Watchlists fixadas
continuam acessíveis. O desktop usa largura de 216px e rolagem interna em
telas baixas; no celular, os grupos usam o Drawer existente e fecham após
navegar. Inter e estilos são restritos a `sidebar.tsx`/`sidebar.css`, com cores
dos tokens existentes para os dois temas. As demais propostas dos comparativos
de Dashboard, Aplicações e Projetos permanecem estudos visuais.

No Docker Compose, o frontend de `http://localhost:8086` serve o `dist/`
compilado dentro da imagem. Alterar `src/` ou gerar o build no host não
atualiza esse container. Para disponibilizar uma alteração no endereço local,
execute `docker compose up -d --build --no-deps web` e confira os arquivos
JavaScript/CSS efetivamente servidos antes de informar que a mudança está
disponível. O servidor Vite temporário usado em validação é uma execução
separada do frontend Docker.

As páginas chamam módulos em `src/lib/api/`. O `apiClient` Axios anexa o access
token, centraliza o refresh e põe requisições simultâneas em uma fila enquanto
o token é renovado. TanStack Query guarda os dados do servidor por chave de
query; Zustand mantém a sessão. Filtros que precisam sobreviver ao botão
Voltar ou ser compartilháveis ficam na URL, como no painel de aplicação e na
busca de findings. Os números exibidos vêm dessas queries; decoração não cria
dados de negócio. O backend continua sendo a autoridade de permissões, regras
e escopo de empresa.

### Carregamento e recuperação ao navegar

O cliente de queries mantém leituras frescas por 30 segundos e executa até
duas retentativas para falhas transitórias Axios. Em 429, respeita
`retryAfterSeconds` do JSON, com fallback para Retry-After, mais 250 ms;
prazos acima de 30 segundos encerram a tentativa automática. Cancelamentos,
401/403/404 e gravações não são repetidos. `networkMode: always` evita que as
leituras fiquem pausadas sem feedback quando o navegador informa estar offline.

O cabeçalho autenticado mostra um spinner e “Carregando dados…” após 200 ms,
sem bloquear navegação ou deslocar a barra. No mobile o texto é acessível ao
leitor de tela; com movimento reduzido o indicador fica estático. Skeletons
reservam o conteúdo durante a carga inicial. O elemento de `useOutlet` preserva
o contexto da página em saída na transição.

Métricas de Insights e Comparativo são buscadas só ao abrir essas abas; Postura
e Evolução compartilham a série temporal. A janela do período permanece igual
ao trocar somente a aba. Gravações invalidam listas/detalhes/quadro/métricas
afetados, e sair ou trocar de usuário limpa o cache da sessão. O botão “Tentar
novamente” do detalhe de finding refaz a consulta. Decisão e limites em ADR-044.

## Camadas de animação

Cada biblioteca tem um papel, e a pergunta "o movimento está reduzido?" tem uma
fonte só (`src/design/accessibility.ts`: sistema **ou** menu de acessibilidade).

```mermaid
flowchart TB
  pref["design/accessibility.ts<br/>movimentoReduzido · altoContraste"]

  subgraph produto["Interface do produto"]
    motion["Motion<br/>src/motion · useMotion · tokens"]
    css["CSS<br/>loops decorativos · press"]
  end

  subgraph landing["Landing pública"]
    gsap["GSAP + ScrollTrigger<br/>components/landing/motion"]
    cena["Cena narrativa: ASCII (atos 0–2)<br/>e terreno 3D (atos 3–5)<br/>components/landing/scene"]
    poster["Pôster ASCII estático"]
  end

  subgraph plataforma["Área autenticada"]
    atmos["Atmosfera ASCII<br/>components/dashboard/hero"]
    fundo["Fundo CSS"]
  end

  subgraph kit["Kit src/three"]
    gate["gate.ts<br/>decide antes do download"]
    host["scene-host · loop · dispose"]
    pal["palette.ts<br/>cor lida dos tokens"]
    ascii["ascii · grade-celulas · gotas"]
  end

  pref --> motion
  pref --> css
  pref --> gsap
  pref --> gate
  gate -->|permitida| cena
  gate -->|permitida| atmos
  gate -->|bloqueada| poster
  gate -->|bloqueada| fundo
  cena --> host
  atmos --> host
  host --> pal
  host --> ascii
```

| Situação | Landing | Plataforma |
|---|---|---|
| WebGL2, tela ≥ 768 px, sem preferência | cena a 60 fps: ASCII nos atos 0–2, terreno 3D nos atos 3–5 | atmosfera ASCII a 60 fps |
| Movimento reduzido (sistema ou menu) | pôster do ato atual, troca por fade | fundo CSS parado |
| Alto contraste do menu | fundo liso, sem pôster | fundo CSS |
| Tela < 768 px, sem WebGL2 ou falha do chunk | pôster | fundo CSS |

### Landing: do ASCII para o terreno 3D (2026-11-16, ADR-055)

A cena da landing troca de material no ato 3: a grade de caracteres ganha
relevo e vira um terreno topográfico. O roteiro, o canvas fixo, o
ScrollTrigger único e os `data-ato` das seções não mudaram.

| O que mudou | Onde |
|---|---|
| Atos 0–2 mais densos: célula 12 × 18 px, fonte a 13 px, peso 600 (antes 12 × 26 px, glifo a ~20 px) | `scene/config.ts`, `three/ascii.ts` (o atlas aceita tamanho de célula e peso) |
| Atos 3–5 em terreno 3D: malha deslocada por uma função de altura, quatro montes por severidade, sombra, curvas de nível e os glifos de falha como cartazes | `scene/terreno.ts`, `scene/terreno-shaders.ts`, `scene/terreno-logica.ts` |
| Composição: a passada de tela lê o alvo do terreno (alfa pré-multiplicado, `highp`) e soma os halos | `scene/shaders.ts`, `scene/use-landing-scene.ts` |
| Epílogo: o progresso segue de 5 a 6 até o fim da rolagem (rede de monitoramento, órbita da câmera, horizonte que amanhece); grafo como camada do terreno; pulsos, sonar e varredura de luz contínuos | `scene/use-landing-scene.ts` (marco do fim da página), `scene/terreno*.ts` |
| Clique no fundo: **ping de scanner** no lugar da gota d'água — anel de glifos que revela as falhas escondidas nos atos ASCII, anel de luz que corre pelo relevo a partir da virada | `three/pings.ts` (substitui `three/gotas.ts`), `scene/shaders.ts`, `scene/terreno*.ts` |
| Token novo da paleta da landing: `--vx-indigo` (sombra e neblina do terreno) | `landing.css` |
| Pôster com a mesma célula da cena (12 × 18 px, fonte a 13 px); continua ASCII nos seis atos | `scene/landing-poster.tsx` |
| Contraste: o teste cobre o terreno (cores × tom claro × teto de alfa × halo) | `scene/scene-contrast.test.ts` (CTR-04) |

> [!NOTE]
> A atmosfera da área autenticada (`components/dashboard/hero/`) não foi
> tocada. No kit `src/three/` só entraram dois parâmetros opcionais
> do `criarAtlasAscii` (célula e peso), e `gotas.ts` deu lugar a `pings.ts`,
> que só a landing usa.

> [!WARNING]
> **A câmera do terreno se move**, presa ao scroll (inclina 46° durante a
> virada). É a única cena do web com câmera em movimento; com "reduzir
> animações" ela nem monta. Ver ADR-055 §3.

O alvo do terreno é a única parte que pode passar do teto de DPR 1,5 do kit
(vai até 2). Se a máquina não segura a cadência, o terreno desce de degrau
sozinho (`TERRENO.qualidade`). Explicação para iniciantes em
[COMO_FUNCIONA_O_FUNDO.md](COMO_FUNCIONA_O_FUNDO.md); roteiro e medições em
[LANDING_NARRATIVA.md](LANDING_NARRATIVA.md) §12. Antes do terreno a branch
passou por uma versão em pintura (ADR-054) e por uma comparação de três
materiais; o histórico está nas §10 e §11 do roteiro.

**Conteúdo da landing (mesma entrega).** As seções passaram a afirmar só o que
o código faz: saiu o card "IA para Findings" (ADR-017), entraram DAST com
OWASP ZAP (com o limite dito na página), importação SAST/SCA, Threat Intel,
visão unificada e Exposure Graph. A lista do que foi removido e por quê está
em `output/landing-pintura/RELATORIO.md`.

## Atmosferas por seção (2026-11-23, ADR-060)

Desde o ADR-060 o `AppLayout` monta `AtmosferaDaPlataforma`
(`features/atmosfera-3d/`) no lugar da `DashboardAtmosphere`. A atmosfera
depende da seção (`rotas.ts`):

- **Nebulosa:** Dashboard.
- **Relevo com radar:** Aplicações, Projetos, Threat Intel e Remediação.
- **ASCII:** Findings, DAST, SAST/SCA, Playbooks, Agendamentos e Nova análise.
- **ASCII parado (pôster):** SLA, Aprovações, Filas e Maturidade (D21.1).
- O Exposure Graph usa o relevo e o fundo acompanha o grafo: risco das
  abertas, ping a cada seleção, e a atmosfera some na aba **Mapa 3D**
  (`atmosfera.store.ts`: `usePublicarRisco`, `useSuprimirAtmosfera`,
  `pingarAtmosfera`).

A troca de seção faz crossfade de 0,8 s. A camada nova aparece depois do
primeiro quadro, e a anterior apaga e sai do DOM.

- **Teto de AA na camada (CSS):** 0,30/0,32 na plataforma e 0,32/0,40 no
  modo apresentação (`config.ts`, teste `atmosfera-3d-contrast.test.ts`). A
  cena desenha cheia por dentro. O ASCII animado continua com o teto próprio,
  aplicado no shader.
- **Modo plataforma:** sem bloom, DPR ≤ 1,25, metade das partículas e da
  malha. O efeito sob o cursor segue em cerca de 40 ms e só a câmera é lenta.
- **Modo apresentação:** botão "Apresentar" no cabeçalho do Dashboard. O
  `#conteudo` vai para tela cheia e a cena fica imersiva (bloom, e o clique
  no fundo dispara ping). Sai com Esc ou pelo mesmo botão.
- **Risco real:** Dashboard, Remediação, Threat Intel, Exposure Graph e
  Aplicações publicam o seu risco (`risco.ts`, `usePublicarRisco`) a partir
  do que já carregaram. Projetos continua neutro. A cena
  persegue o valor: mais pings e alertas magenta, relevo mais alto, mais
  estrelas quentes.
- **Pôster (`posteres.ts`):** canvas 2D, sem three e sem imagem. Entra com
  movimento reduzido, tela estreita, sem WebGL2, "Pausar animações" ou falha
  da cena. Com alto contraste não há decoração.
- **Laboratório `/lab-3d`** (só em desenvolvimento): compara as linhas, os
  modos, o tema, o risco e o pôster com a mesma opacidade do produto.

O texto abaixo descreve o fundo anterior a 2026-11-23. Ele continua valendo
para a camada ASCII, para a base CSS e para a pausa de Findings.

### Grafo 2D: acabamento (2026-11-23, D21.3)

O `CyberGraph2D` (scan, código e Exposure Graph) recebeu:

- corpo do nó com degradê do token e anel interno;
- halo de severidade nos críticos e altos (o crítico pulsa com
  `.cg-pulso`);
- ping de radar na seleção (`.cg-ping`);
- arestas calmas, com halo só para o que leva ao grave;
- até 14 pacotes de luz (`animateMotion`) correndo até os nós mais graves;
- rótulos com contorno da cor do palco (`paint-order: stroke`).

Halo e ping ficam numa camada `aria-hidden` **fora** do `g[role=button]` do
nó. Dentro dele, a animação mudaria a caixa do nó e o clique ficaria
"instável" (o Playwright recusava o clique). Com movimento reduzido nada
disso anima. Pacotes e ping levam `data-decoracao` e saem do PNG exportado
(`serializarSemDecoracao`).

O palco do Exposure Graph (`.cg-palco--radar`) é levemente translúcido,
mostra o relevo da atmosfera por trás e tem anéis de alcance e uma varredura
de 16 s.

### Fundo único da área autenticada (até 2026-11-22)

`AppLayout` monta `operations-backdrop.css` e `DashboardAtmosphere` uma vez,
como camadas sem interação sob `operations-content`. A base CSS desenha uma
grade técnica sutil e luzes radiais nos tokens OKLCH dos dois temas. O
`AmbientHostContext` garante no máximo um canvas por navegação autenticada.

Por cima, quando o gate do kit permite, a atmosfera ASCII
(`components/dashboard/hero/use-dashboard-scene.ts`, números em
`atmosfera-config.ts`): as curvas das ondas antigas desenhadas em glifos,
aurora violeta → ciano → magenta, brilho na cabeça da chuva, hover discreto
(só mouse e caneta) e uma varredura na troca de página e a cada 36 s. Não há
dígitos, porque no produto número é dado. O teto de opacidade (0,30 no tema
escuro, 0,24 no claro) mantém o texto primário e o secundário em AA com um
glifo cruzando a letra (teste ATM-01). Cabeçalhos soltos sobre o fundo usam o
véu `.atmosfera-veu`. Os KPIs do Dashboard e os cards de severidade de Findings
são opacos onde há texto e translúcidos só na borda direita.

O canvas tem `aria-hidden` e `pointer-events: none` e escuta o ponteiro na
`window`. A renderização usa duas passadas (lógica por célula, glifo por
pixel), roda a 60 fps com DPR ≤ 1,5, pausa com a aba oculta e descarta
renderer, texturas, render targets, RAF, listeners e observers no cleanup.
O buffer acompanha o tamanho visível do canvas, limitado a `min(100dvh, 60rem)`.
Falha de WebGL ou do download mantém o fundo CSS e o conteúdo.

O botão **Pausar animações** de Findings envia o evento local
`vulnera:ambient-pause` ao `AppLayout`. Ao sair da página, o efeito limpa a
pausa. O evento só controla decoração, sem tocar queries, filtros ou dados.

## Identidade dos módulos

`module-surfaces.css` fornece três marcas optativas: `data-ops-hero` para o
cabeçalho, `data-ops-surface` para superfícies de dados e `data-ops-lift` para
cards interativos. Variantes de hero usam **os mesmos tokens**, alterando
composição, luz e borda conforme o contexto. Aplicação destaca superfície de
ataque; Projeto mostra pipeline; Finding sinaliza ameaça; DAST acrescenta um
radar CSS discreto; SAST/SCA desenha linhas de código estilizadas (uma delas
na cor de severidade alta); Playbooks lembra uma base de conhecimento; Maturidade e
Governança mantêm a hierarquia própria. O scan ativo recebe um pequeno pulso
CSS ao lado de seu progresso real. Não há paleta nem cena 3D por módulo.

Dashboard, inventário de Aplicações, lista de Projetos, Findings, Remediação e
SLA já tinham componentes e movimentos próprios; o layout agora lhes dá a
mesma atmosfera. Os detalhes de aplicação, projeto, finding, edição, scan,
playbook e maturidade ganharam cabeçalhos e superfícies coerentes. O wizard de
Nova análise usa essa hierarquia dentro do layout. Onboarding reutiliza o
fundo CSS fora dele para preservar seu fluxo de tela inteira. Páginas públicas,
styleguide e relatório DAST não foram redesenhados.

## Movimento e acessibilidade

`src/motion/tokens.ts` espelha as durações e curvas de `tokens.css`;
`src/motion/use-motion.ts` entrega variantes já adaptadas à preferência do
sistema. `src/motion/components.tsx` concentra entrada escalonada, transição
de rota, contadores e overlays. Nova análise e Onboarding usam
`AnimatePresence` com a variante `troca` ao mudar de etapa; o formulário segue
funcional durante a saída e entrada do conteúdo. Os demais módulos reutilizam
os componentes Motion existentes para listas, filtros, cards e feedback das
mutations. Não há durações arbitrárias por página.

Quando `prefers-reduced-motion` está ativo **ou** a pessoa liga "Reduzir
animações" no menu de acessibilidade, nenhuma cena WebGL monta (a landing mostra
o pôster), os loops CSS param, o GSAP da landing refaz as animações em versão
de fade curto e as variantes de Motion removem deslocamento e escala. O alto
contraste do menu também impede a montagem das cenas, porque o teto de
opacidade dos glifos foi calculado para AA e o alto contraste promete 7:1. A pergunta "o movimento está reduzido?" tem uma resposta
só: `movimentoReduzido()` / `useMovimentoReduzido()` em
`src/design/accessibility.ts` — não consulte a media query direto. Valores e
conteúdo permanecem legíveis. A decoração usa `aria-hidden` e
`pointer-events: none`; a navegação mantém link de pulo, landmarks, foco e
controles semânticos. Em tabelas estreitas, o conteúdo rola horizontalmente
quando necessário em vez de cortar colunas; listas que já possuíam cards
mobile continuam usando o mesmo DOM.

## Menu de acessibilidade

Botão no canto superior direito de todas as telas (cabeçalho do `AppLayout`,
barra da landing, e fixo via `ComMenuAcessibilidade` nas rotas sem cabeçalho).
O painel (`src/design/accessibility-menu.tsx`) ajusta tamanho do texto (100 a
200%), alto contraste, reduzir animações, sublinhar links, espaçamento de texto
(WCAG 1.4.12) e foco reforçado. As escolhas ficam no `localStorage`
(`vulnera:a11y`) e viram atributos no `<html>`; o script inline do `index.html`
as aplica antes do primeiro paint. Tabela de opções e contraste em
`docs/DESIGN_SYSTEM.md` §4; decisão no ADR-049. Ao criar uma tela, verifique-a
também com texto a 200% e alto contraste — `e2e/acessibilidade.spec.ts` varre as
principais com `axe-core`.

## Tema e política de scripts

O script mínimo em `index.html` define `data-theme` antes do primeiro paint.
Depois, `ThemeProvider` assume as trocas e acompanha a preferência do sistema
quando o modo escolhido é `system`. Em `vite preview`, a CSP permite esse
script por hash. `config/csp.ts` normaliza CRLF/CR para LF antes de calcular o
hash, como faz o parser HTML do navegador; isso também permite o primeiro
paint correto em checkout Windows. `src/test/csp.test.ts` cobre a regra.

## Como manter e verificar

Ao criar uma tela autenticada, registre a rota sob `AuthenticatedLayout` em
`App.tsx`. Use `AppLayout` para as telas com navegação lateral; onboarding e
relatório DAST permanecem fora dele e dentro do contêiner autenticado. Assim,
o assistente mantém uma única instância fora das transições de página. Depois,
use componentes de `src/components/ui/`, tokens semânticos, dados da API e as
variantes de `useMotion()`. A página não deve montar outra atmosfera. Uma cena
three.js nova entra pelo kit: `useCenaPermitida` antes do `lazy()`, cor lida
por `three/palette.ts`, `aria-hidden` e `pointer-events: none`, e teste de
contraste do texto sobre ela. Escolha
`data-ops-hero` apenas quando um cabeçalho destacado ajudar o fluxo, sem
repetir um conjunto fixo de KPIs. Teste também estados de loading, vazio, erro,
tema claro/escuro, 375/768/1440 px e movimento reduzido.

Na raiz do repositório, `docker compose up -d --build` inicia DB, API, web e
MailHog; a entrada web é `http://localhost:8086`. As credenciais da base de
demonstração estão em [DEMO.md](DEMO.md). Em `app/web/`, rode
`npm run lint`, `npm run check:contrast`, `npm test -- --maxWorkers=1` e
`npm run build`. O resultado específico desta entrega, inclusive limites
observados no navegador, está em
[`output/frontend-visual-overhaul-report.md`](../output/frontend-visual-overhaul-report.md).

## Assistente de orientação — 2026-10-23

`components/layout/authenticated-layout.tsx` mantém `Outlet` e uma instância
de `components/assistant/assistant.tsx`. Portal persistente respeita inert e
modais; Motion percorre bordas sem renderizar React a cada quadro, com pausas
e posição estática em tela pequena/movimento reduzido. O painel tem posição
própria, texto seguro, origem real e atalhos fechados. Somente envio explícito
faz POST; sugestões, rota, digitação e movimento não geram texto.

`lib/assistant-context.ts` normaliza telas e filtra destinos; conversa fica
em memória e usa `sessionVersion` não persistido para cancelar respostas de
sessão encerrada, inclusive novo login da mesma pessoa. Rotação de token e
atualização de perfil preservam a conversa. Nenhum código é inserido no HTML
ZAP, PDF ou Excel; impressão oculta o portal.

Guia: [ASSISTENTE_VULNERA.md](ASSISTENTE_VULNERA.md). Evidências de testes,
navegador, integração local e limites: [VALIDACAO.md](VALIDACAO_ASSISTENTE_2026-10-23.md).

### Vuvu — evolução em 2026-11-15 (renderização substituída em 2026-11-27)

O mascote agora reproduz o atlas original local de `src/assets/vuvu/`, com nove
animações e 16 direções de olhar. `assistant-mascot.tsx` atualiza quadros no
elemento gráfico sem renders React por quadro; `vuvu-sprite.ts` descreve os
estados. Cursor, hover, rascunho, envio, resposta e erro controlam expressões,
sem chamadas implícitas nem transmissão do cursor ao servidor.

O painel recebeu hierarquia Vuvu/contexto/origem, mensagens, sugestões e
compositor usando os tokens do produto. O histórico pode receber foco pelo
teclado; texto ampliado a partir de 150% usa mais altura e rolagem completa.
Tamanho do conjunto é compartilhado entre movimento e CSS. Na evolução de
16/11, o limite passa a 112×128: retirados passeio/flutuação e controle manual
de pausa. Mouse/toque arrastam com captura de ponteiro, limites e reação própria;
setas movem e Home reposiciona pelo teclado. Duplo clique ou Shift+Enter dispara
o atlas “six seven” por 2,88 s, sem envio ou abertura do chat. Movimento reduzido,
alto contraste, modais e aba oculta continuam interrompendo quadros animados.
Chat compacto mantém histórico/origem/atalhos, com sugestões recolhidas após a
primeira pergunta e contador discreto próximo do limite.

### Vuvu — renderização em camadas (2026-11-27)

O atlas de quadros foi substituído por um renderizador em camadas. A arte frontal
original foi recortada em cabeça, corpo, ombros e bracinhos (`src/assets/vuvu/layers/`)
e é animada em WebGL por `vuvu-renderer.ts`; poses e deformação ficam em
`vuvu-rig.ts` (funções puras) e o mapeamento das atividades em `vuvu-activity.ts`.
O rosto é redesenhado em vetor, o que permite piscar e mudar de expressão.

O contrato do assistente foi mantido: mesmas atividades, mesmos tempos de reação,
erro que permanece, six seven de 2,88 s por duplo clique ou Shift+Enter, olhar só
com mouse e pausa em movimento reduzido, alto contraste, modais e aba oculta.
Mudança decidida pelo responsável: no repouso a Vuvu respira e pisca de leve, sem
flutuar nem passear. Sem WebGL ela vira uma imagem estática.

O app mobile usa a mesma animação: `npm run build:vuvu-mobile` empacota o
renderizador em `app/mobile/src/components/vuvu-webview-html.ts`, exibido num
WebView sem navegação. Detalhes da arte e do histórico: `src/assets/vuvu/README.md`.

Na evolução seguinte de 16/11, o painel usa presença Motion para entrada/saída;
ao fechar, fica inerte e fora da árvore acessível durante a animação. O rascunho
fica na sessão, preservado ao fechar/recolher. Modo discreto exibe apenas um
ícone de 44 px, sem reexpansão por resultados. Olhar com filtro/histerese e
mistura breve de poses; RAF encerra ao estabilizar. `lib/assistant-feedback.ts`
recebe somente dois tipos de resultado, com assinante capturado no início da
ação e isolamento após troca de sessão. Integra os três fluxos PDF e falhas
finais de mutations, preservando callbacks/erros/retries. Nada é enviado ao
Gemini por esses sinais. Ver ADR-065 e `QA_VUVU_FLUIDEZ_2026-11-16.md`.

Personalidade autorizada aplicada também ao Gemini, preservando as fronteiras
do backend. Visual e nova voz foram aplicados ao Docker local após autorização,
com banco/volumes preservados. Prévias com dados fictícios e testes:
[QA_VUVU_UI_2026-11-15.md](QA_VUVU_UI_2026-11-15.md).
