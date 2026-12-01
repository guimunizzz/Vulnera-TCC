# Rate limiting — operação e critérios de aceite

## Histórias de usuário e casos de uso

| História | Caso observável | Critério de aceite |
|---|---|---|
| Como CLIENT, quero que outro cliente não esgote minha cota. | Dois usuários da empresa A excedem a cota; B e C fazem chamadas normais. | A recebe `429`; B e C seguem em `2xx`, sem `5xx`. |
| Como usuário legítimo, quero saber quando tentar de novo. | Uma rota ultrapassa qualquer bucket. | Resposta `429` traz `RATE_LIMITED`, `Retry-After` inteiro positivo e `RateLimit-*`, sem id, e-mail, token ou company. |
| Como operador, quero que health continue observável em incidente. | O bucket global esgota. | `GET /api/health` ainda retorna `200`; endpoint público comum recebe `429`. |
| Como dono da plataforma, quero dificultar força bruta sem vazar contas. | Falhas repetidas de login, refresh e register. | Login aplica IP+conta hasheados; mensagens não distinguem conta existente; refresh não armazena token cru; refresh com token inválido conta pelo IP (não pelo valor enviado), para que tokens-lixo únicos não lotem o store e bloqueiem o login de todos; o login só aceita o e-mail exato (a collation do MySQL ignora acento e daria tentativas novas por variante). |
| Como pentester, quero que DAST continue com sua fila/watchdog. | Muitas criações HTTP de scan. | `POST /api/dast/scans` recebe `429` após 2/min por usuário; `DAST_MAX_CONCURRENT_SCANS` não foi modificado. |
| Como equipe de qualidade, quero medir sem burlar produção por engano. | Rodar carga local e tentativa remota. | k6 bloqueia URL remota sem `ALLOW_REMOTE_LOAD_TEST=true`; capacity usa instância reiniciada com limiter explicitamente desligado. |

## Políticas e limites

Os valores padrão estão em `app/api/.env.example`. São configuração inicial,
não medição de capacidade. O limiter só escreve hashes de chaves sensíveis e
o estado é limitado por TTL e quantidade máxima de chaves.

| Escopo | Onde | Padrão | Variável |
|---|---|---|---|
| `ip` | toda requisição em `/api` (menos `/api/health`), por IP de origem, **antes** do global — uma origem sozinha não esvazia o balde de todos os tenants (auditoria de 2026-12-01) | 20/s, rajada de 90 | `RATE_LIMIT_IP_RPS`, `RATE_LIMIT_IP_BURST` |
| `global` | toda requisição em `/api` (menos `/api/health`), compartilhado pela instância | 30/s, rajada de 120 | `RATE_LIMIT_GLOBAL_RPS`, `RATE_LIMIT_GLOBAL_BURST` |
| `tenant` | requisição autenticada, por empresa | 10/s, rajada de 60 | `RATE_LIMIT_TENANT_RPS`, `RATE_LIMIT_TENANT_BURST` |
| `user` | requisição autenticada, por usuário | 5/s, rajada de 40 | `RATE_LIMIT_USER_RPS`, `RATE_LIMIT_USER_BURST` |
| `expensive` | métricas, Exposure Graph, caixa de triagem, importação SAST/SCA, busca de produtos e sync da Threat Intel — **um balde por usuário somado entre essas rotas** | 10/min, rajada de 3 | `RATE_LIMIT_EXPENSIVE_PER_MINUTE` |
| `list` | `GET /api/vulnerabilities` (lista de findings do Dashboard, Achados e Remediação), por usuário | 60/min, rajada de 15 | `RATE_LIMIT_LIST_PER_MINUTE` |
| `export` | `GET /api/vulnerabilities/export.xlsx` (exportação Excel de findings), **por usuário** | 6/min, rajada de 2 | `RATE_LIMIT_EXPORT_PER_MINUTE` |
| `assistant-user` | `POST /api/assistant/chat`, por usuário autenticado | Reposição 10/h, rajada de 20 | `RATE_LIMIT_ASSISTANT_USER_PER_HOUR`, `RATE_LIMIT_ASSISTANT_USER_BURST` |
| `assistant-global` | `POST /api/assistant/chat`, compartilhado pela instância | Reposição 30/h, rajada de 20 | `RATE_LIMIT_ASSISTANT_GLOBAL_PER_HOUR`, `RATE_LIMIT_ASSISTANT_GLOBAL_BURST` |

Os budgets do assistente repõem continuamente, sem teto de janela civil; são
limites da aplicação separados das cotas Google. O store os retém pelo maior
entre TTL e tempo de reposição completa da rajada, e impede sua evicção por
outros escopos. Negação global devolve a reserva pessoal. Não há repetição
automática após 429, e os contadores reiniciam com o processo. Detalhes em
[ASSISTENTE_VULNERA.md](ASSISTENTE_VULNERA.md).

> **Por que esses três padrões (28/11/2026).** Eram 5/s na instância, 2/s por empresa e 1/s por
> usuário (rajada de 10). Medido na stack: uma página abre de 3 a 7 GETs e cada um responde em 2–16 ms;
> quem clicava no menu a cada segundo levava `429` em 19 de 30 requisições, e a tela ficava em
> "Carregando" até a nova tentativa. Os baldes estreitos (escrita, DAST, relatório, exportação, login,
> assistente) não mudaram. A lista de findings saiu do `expensive` (um balde só, por usuário,
> somado entre 16 rotas) para o `list`, porque três páginas seguidas já o esgotavam.
> Continua sendo configuração inicial: medir de novo antes de produção.

> A resposta `429` traz `Retry-After`, e a API o **expõe por CORS** para a web mostrar quantos segundos
> esperar. O carregamento de uma página como `/findings` já consome o bucket geral por usuário (5 req/s,
> rajada de 40): um clique em *Exportar* colado no carregamento pode cair nele (`scope=user` no log).
> Detalhes: [FINDINGS_EXCEL_EXPORT.md](FINDINGS_EXCEL_EXPORT.md).

## Execução reproduzível

Pré-requisito: stack local na porta 3001 e, nos cenários autenticados, token
fornecido apenas por variável de ambiente.

```powershell
$env:TOKEN = '<token temporário>'
k6 run --summary-export output/load/k6/steady.summary.json app/api/tests/load/k6/steady.js
k6 run app/api/tests/load/k6/smoke.js
k6 run -e MODE=above app/api/tests/load/k6/rate-limit.js
```

Para capacity, reinicie a API com `RATE_LIMIT_ENABLED=false`; não use essa
variável em produção. Multi-tenant requer `TENANT_A_TOKEN_1`,
`TENANT_A_TOKEN_2`, `TENANT_B_TOKEN` e `TENANT_C_TOKEN`.

```powershell
jmeter -n -t app/api/tests/load/jmeter/steady.jmx -Jprotocol=http -Jhost=localhost -Jport=3001 -Jtoken="$env:TOKEN" -l output/load/jmeter/steady.jtl -e -o output/load/jmeter/steady-report
jmeter -n -t app/api/tests/load/jmeter/over-limit.jmx -Jprotocol=http -Jhost=localhost -Jport=3001 -l output/load/jmeter/over-limit.jtl -e -o output/load/jmeter/over-limit-report
```

No JMeter multi-tenant, passar `-JtokenA1`, `-JtokenA2`, `-JtokenB` e
`-JtokenC`. `429` é comportamento esperado no over-limit e deve ser separado
de `5xx`; resultados não executados ficam marcados como `NOT RUN` no relatório.

## Metas iniciais

- abaixo do limite: `429` aproximadamente zero;
- acima do limite: `429` esperado e `5xx < 1%`;
- endpoints aceitos: p95 menor que 500 ms e p99 menor que 1 s;
- capacity com limiter desligado: `429 = 0`.

Resultados locais não representam capacidade do Render Free (CPU/memória e
instância são diferentes).
