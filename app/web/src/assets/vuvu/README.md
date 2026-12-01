<!-- Registra a origem e a geometria da arte da Vuvu para preservar a personagem; consumido pela manutenção do renderizador web e mobile. -->

# Arte da Vuvu

## Camadas — 2026-11-27 (atual)

`layers/` contém a arte frontal original da Vuvu (1254 × 1254, fundo transparente, fornecida pelo responsável) recortada em camadas WebP.

| Arquivo | Caixa na arte original `[x0, y0, x1, y1]` | Conteúdo |
|---|---|---|
| `head.webp` | 200, 30, 1000, 770 | cabeça e orelhas, **sem** olhos, boca e listra |
| `body.webp` | 240, 560, 980, 1215 | corpo, com as áreas atrás dos braços e da cabeça completadas |
| `shoulders.webp` | 250, 735, 960, 840 | encosta dos ombros, fixa no corpo |
| `armL.webp`, `armR.webp` | 250/780, 735, 430/960, 1000 | bracinhos fechados, giram pelo ombro |
| `fallback.webp` | — | Vuvu inteira em 320 px, usada quando não há WebGL |

- Remontadas na pose neutra, as camadas reproduzem a arte original; apenas ~3% dos pixels diferem de forma perceptível, concentrados nas emendas do ombro.
- O rosto (olhos em lua crescente, boca e listra da testa) foi removido da pintura e é redesenhado em vetor por `components/assistant/vuvu-renderer.ts`, com as cores medidas na arte. Isso permite piscar e trocar de expressão.
- A borda clara que a renderização original trazia do fundo branco foi tingida com o roxo do brilho da personagem, para não virar contorno cinza em fundo escuro.
- As coordenadas acima também estão em `components/assistant/vuvu-rig.ts` (`VUVU_BOX`). Ao trocar a arte, atualize os dois e regenere a página do mobile com `npm run build:vuvu-mobile`.

O renderizador anima o esqueleto em WebGL. O laço de animação só roda enquanto a Vuvu está visível e ativa: pausa em movimento reduzido, alto contraste, modais, aba oculta e desmontagem. No repouso ela respira e pisca de leve, sem flutuar nem passear (decisão do responsável em 2026-11-27). Nenhum serviço externo recebe eventos do cursor.

## Histórico

- **2026-11-15 a 2026-11-26 — atlas de quadros (substituído).** `spritesheet.png` (1536 × 2288, grade 8 × 11 de 192 × 208, SHA-256 `b39a95177f8df53c072846d23654a5b029dad35a21632b0df08e9abb9e4af734`) e `six-seven.png` (2048 × 1024, grade 4 × 2 de 512 × 512, SHA-256 `265e90dea0a6f4b8885c0c7506fe7c7a21a159f2c9533b2a0568f6463b630565`). Cada quadro havia sido gerado separadamente por IA, com 4 a 10 quadros por segundo e variação de forma entre quadros. Removidos em 2026-11-27 após a troca pelas camadas; continuam disponíveis no histórico do git.
- Os tempos das reações (aceno, resposta, erro e six seven de 2,88 s), o disparo do six seven por duplo clique ou Shift+Enter e as regras de pausa do atlas foram preservados no renderizador em camadas.
