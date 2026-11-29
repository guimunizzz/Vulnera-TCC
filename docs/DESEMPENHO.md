# Desempenho — medição e ganhos rápidos (28/11/2026)

Branch `perf/ganhos-rapidos`. Medido na stack Docker local (`:8086` web,
`:3001` API, modo `production`), com o banco da demo e as branches da banca
integradas, antes e depois da mudança, com os mesmos scripts.

## O que a medição mostrou antes de mexer

- **A API não estava lenta.** As 18 rotas que a navegação usa respondem
  entre 2 e 16 ms de mediana no servidor. Cache no Redis não ganharia nada
  hoje (ver "Próximos passos").
- **A sensação de "fica buscando" vinha do rate limit e do cache curto:**
  - quem navegava pelo menu a cada ~1 s levava `429` em 19 de 30
    requisições na primeira volta (balde de 1/s por usuário, 5/s na
    instância e o `expensive` de 10/min somado entre 16 rotas, que inclui
    a lista de findings);
  - depois de um `429`, o React Query espera o `Retry-After` e a tela fica
    em "Carregando" até lá;
  - ao voltar a uma página depois de ~40 s, tudo era buscado de novo
    (`staleTime` de 30 s).
- **JSON sem compressão:** `/dast/scans` 57,5 KB, findings de um scan
  26,5 KB, lista de findings 18,7 KB.
- **Assets:** o `vite preview` já fazia gzip na hora, mas cada recarga
  revalidava os 35 arquivos.

## O que mudou

| Mudança | Onde |
|---|---|
| Baldes gerais: usuário 5/s (rajada 40), empresa 10/s (60), instância 30/s (120) | `app/api/src/config/rate-limit.config.ts` |
| Lista de findings em balde próprio `list` (60/min, rajada 15), fora do `expensive` | `vulnerability.routes.ts` |
| `staleTime` padrão de 2 min | `app/web/src/lib/query-client.ts` |
| `compression` (gzip/brotli) nas respostas da API | `app/api/src/app.ts` |
| `.br`/`.gz` gerados no build e `Cache-Control: immutable` em `/assets` | `app/web/config/assets-comprimidos.ts` |

Ficaram iguais: escrita, DAST, relatório, exportação, login, assistente e
o `expensive` das métricas, grafos, importações e sync. O `vite preview`
continua servindo a web (ADR-022), com a mesma CSP.

## Antes × depois

Navegação dentro do SPA como ADMIN, por 10 páginas (Dashboard, Achados,
SAST/SCA, DAST, detalhe de scan, Projetos, Threat Intel, Remediação,
Aplicações, Achados). Volta 1 = primeira visita; volta 2 = logo em
seguida; volta 3 = depois de 40 s. "Tempo" é a soma, por página, do
intervalo até a última resposta da API (rede ocupada), não do desenho.

| Ritmo | Volta | Requisições | 429 | Tempo de rede |
|---|---|---|---|---|
| rápido (800 ms) | 1 | 30 → 21 | 19 → 0 | 4,2 s → 3,6 s |
| rápido (800 ms) | 2 | 15 → 0 | 9 → 0 | 3,4 s → 0 s |
| rápido (800 ms) | 3 | 29 → 2 | 8 → 0 | 5,8 s → 0,5 s |
| pausado (3 s) | 1 | 24 → 21 | 1 → 0 | 7,8 s → 3,9 s |
| pausado (3 s) | 2 | 30 → 1 | 2 → 0 | 10,1 s → 1,1 s |
| pausado (3 s) | 3 | 33 → 8 | 3 → 0 | 9,5 s → 3,0 s |

| Medida | Antes | Depois |
|---|---|---|
| Bytes no fio das 18 rotas (uma chamada de cada) | 145,5 KB | 25,7 KB |
| Bundle principal da web (`index-*.js`) | ~177 KB (gzip na hora) | ~154 KB (brotli do build) |
| Recarga da página: arquivos revalidados / bytes | 35 / 25 KB | 0 / ~1 KB |
| Latência da API (mediana) | 2–16 ms | 2–22 ms (compressão custa 1–6 ms local; em rede real os bytes poupados valem mais) |

Validação: API 1420/1420 e web 880/880 com as branches da banca
integradas; testes novos PERF-01..03 (compressão e padrões do limite) e
ASC-01..05 (assets); o teste de rate limit prova que `expensive` e `list`
são baldes independentes. Cabeçalhos conferidos no `vite preview` real
(brotli, gzip, `immutable`, CSP intacta, `index.html` com `no-cache`).

## Como medir de novo

Com a stack de pé, em `app/web`:

```bash
node scripts/perf/navegacao.mjs ROTULO <id de um scan DAST concluído> saida.json 800   # ritmo rápido
node scripts/perf/navegacao.mjs ROTULO <id de um scan DAST concluído> saida.json 3000  # ritmo pausado
node scripts/perf/endpoints.mjs ROTULO <id de um scan DAST concluído> saida.json
```

Os dois usam o ADMIN da demo (`docs/DEMO.md`). Medir sempre antes e depois,
na mesma stack e com os mesmos dados.

## Próximos passos (fora desta branch)

- **Cache no Redis** só se uma rota passar de ~100 ms com dados reais: hoje
  nenhuma passa. Se entrar, chave com `companyId` e papel, TTL curto,
  invalidação por evento e uma instância separada da fila (a do BullMQ é
  `noeviction`).
- **Endpoint agregado do detalhe do scan** (hoje 4 GETs por abertura).
- **Rate limit no Redis** para valer entre instâncias (não muda velocidade).
- **Docker/WSL:** limitar memória da WSL (`.wslconfig`) e `mem_limit` no
  compose; o Jest em background foi morto por falta de memória em 28/11.
