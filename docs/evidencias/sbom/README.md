<!-- Evidências do SBOM do próprio Vulnera: os três CycloneDX gerados em 2026-11-28 (depois das correções), com hash, procedência e como conferir; consumido pela banca e pela revisão do PR. -->

# Evidências — SBOM do Vulnera (2026-11-28)

Arquivos gerados pelo **Trivy 0.76.2** (imagem oficial
`aquasec/trivy@sha256:8f6bb947dbc528902e11f2f5be52f7b519f6a39d5d148f41166f2040499768fb`)
com a base de vulnerabilidades de 2026-11-28 13:03 UTC. Nenhum foi editado à
mão. Método, resultados e limites estão em [`docs/SBOM.md`](../../SBOM.md).

| Arquivo | Alvo | Componentes | Vulnerabilidades (entradas no arquivo) | Tamanho | SHA-256 |
|---|---|---|---|---|---|
| `vulnera-api.cdx.json` | imagem `vulnera-tcc-api` (`sha256:d71fbace9e1d…`), sem `app/prisma/seeds` | 957 | 2 | 1,25 MB | `b08733085b473fd8536e7dd1352a92ad0666a1fa25c95dda3462fc2869fdaa63` |
| `vulnera-web.cdx.json` | imagem `vulnera-tcc-web` (`sha256:09d01f49d442…`) | 619 | 4 | 0,82 MB | `0995d880cfbb4ee416a3415d8eea904647710822c8fb3846cfe524ccc74f630d` |
| `vulnera-mobile.cdx.json` | `app/mobile/package-lock.json` | 599 | 3 | 0,45 MB | `d7c32e49d1f34758c6f357e7404f6daa5f07e58a17e252cd077525c4257fccd6` |

Uma entrada de `vulnerabilities` pode afetar mais de um componente. Na
importação do Vulnera cada par (CVE, componente) vira um achado. Em 28/11 os
números coincidem com as entradas: 2, 4 e 3.

## Procedência

- Imagens construídas em 2026-11-28 com `docker compose up -d --build api web`,
  a partir da branch `fix/sbom-criticas-altas` (Alpine atualizado, Vite 7.3.8,
  `@typescript-eslint` 8.74 e os `overrides` da API).
- Formato: CycloneDX **1.7**, JSON.
- A API é escaneada com `--skip-dirs app/prisma/seeds`: as fixtures `.cdx.json`
  do seed vão dentro da imagem e o Trivy incorporaria os componentes delas (ver
  `docs/SBOM.md`, "As fixtures do seed ficam de fora").

## Primeira geração (2026-11-27)

Os arquivos de antes das correções (base de 2026-11-27 07:06 UTC, imagens
construídas da `dev` em `54c6f36`) estão no commit `d1acb5e`:

| Arquivo | Componentes | Entradas | Achados no Vulnera | SHA-256 |
|---|---|---|---|---|
| `vulnera-api.cdx.json` | 947 | 37 | 52 | `7b7b14195b3c892656c8139c73ecc03cbc479795f25adc826c428b637cc622a0` |
| `vulnera-web.cdx.json` | 626 | 102 | 108 | `d5a878a9db6643e3ae8cfdb0a187f895668e6c70d17223298febd4aa48fc84dc` |
| `vulnera-mobile.cdx.json` | 598 | 35 | 35 | `6a1aa3c0f73069cf43bde96e305ac599b764349f44716b16445d0cada08f724c` |

```bash
git show d1acb5e:docs/evidencias/sbom/vulnera-web.cdx.json > /tmp/vulnera-web-27-11.cdx.json
```

## Como conferir

```bash
sha256sum docs/evidencias/sbom/*.cdx.json
```

Para regenerar, siga os comandos de `docs/SBOM.md` → "Como regenerar". A lista
de componentes só muda com o código. A de vulnerabilidades muda com a base do
Trivy, então um arquivo novo raramente terá o mesmo hash.
