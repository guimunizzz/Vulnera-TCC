"""Gera os SVGs do README (banner, números, funil do Threat Intel, ciclo) em tema escuro e claro.

Uso (na raiz, com fonttools e brotli instalados):
    python docs/assets/readme/gerar_svgs.py . docs/assets/readme
A fonte Archivo (a mesma da plataforma) é reduzida aos caracteres usados e embutida em base64,
porque um SVG exibido como <img> no GitHub não carrega recursos externos.
"""
import base64, io, re, sys
from html import unescape
from fontTools import subset
from fontTools.ttLib import TTFont

RAIZ, SAIDA = sys.argv[1], sys.argv[2]
FONTE = f"{RAIZ}/node_modules/@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2"

TEMAS = {
    "dark": dict(bg="#0c1015", bg2="#11161d", surface="#151b21", raised="#1c232b", line="#2a313a",
                 soft="#1b2129", text="#f3f4f6", muted="#9ea4ab", faint="#6b737c",
                 iris="#7046cf", irisInk="#bdb0f9", irisMid="#855fea", glow=0.22,
                 crit="#e13331", high="#eb8023", med="#c79823", low="#287bed", frame="#2a313a"),
    "light": dict(bg="#ffffff", bg2="#f5f4fb", surface="#ffffff", raised="#f3f4f6", line="#d5d9de",
                  soft="#e9ecef", text="#151b21", muted="#545c65", faint="#7b838c",
                  iris="#7046cf", irisInk="#5b2bb5", irisMid="#7046cf", glow=0.10,
                  crit="#c11c1f", high="#bb651b", med="#836414", low="#1464cd", frame="#d5d9de"),
}


def fonte_embutida(svg: str) -> str:
    textos = re.findall(r">([^<>]+)<", svg)
    chars = set(unescape("".join(textos))) | set("0123456789 .,")
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    fonte = TTFont(FONTE)
    sub = subset.Subsetter(opts)
    sub.populate(text="".join(sorted(chars)))
    sub.subset(fonte)
    buf = io.BytesIO()
    fonte.flavor = "woff2"
    fonte.save(buf)
    return base64.b64encode(buf.getvalue()).decode()


def documento(w, h, titulo, desc, corpo, css=""):
    base = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-labelledby="t d">
<title id="t">{titulo}</title>
<desc id="d">{desc}</desc>
<style>
@font-face{{font-family:"Archivo V";src:url(data:font/woff2;base64,__FONTE__) format("woff2");font-weight:100 900}}
text{{font-family:"Archivo V","Segoe UI",Helvetica,Arial,sans-serif;font-feature-settings:"tnum" 1}}
{css}
@media (prefers-reduced-motion: reduce){{*{{animation:none!important}}}}
</style>
{corpo}
</svg>
"""
    return base.replace("__FONTE__", fonte_embutida(base))


def fundo(t, w, h, cx, cy, r, idp=""):
    """Moldura com grade de pontos que se apaga nas bordas e um halo de íris."""
    return f"""<defs>
<radialGradient id="halo{idp}" cx="{cx}" cy="{cy}" r="{r}" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="{t['iris']}" stop-opacity="{t['glow']}"/><stop offset="1" stop-color="{t['iris']}" stop-opacity="0"/></radialGradient>
<pattern id="pontos{idp}" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="{t['line']}"/></pattern>
<radialGradient id="fade{idp}" cx="{cx}" cy="{cy}" r="{r*1.15}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="mascara{idp}"><rect width="{w}" height="{h}" fill="url(#fade{idp})"/></mask>
<clipPath id="moldura{idp}"><rect x="0.5" y="0.5" width="{w-1}" height="{h-1}" rx="18"/></clipPath>
</defs>
<g clip-path="url(#moldura{idp})">
<rect width="{w}" height="{h}" fill="{t['bg']}"/>
<rect width="{w}" height="{h}" fill="url(#pontos{idp})" mask="url(#mascara{idp})"/>
<rect width="{w}" height="{h}" fill="url(#halo{idp})"/>
</g>
<rect x="0.5" y="0.5" width="{w-1}" height="{h-1}" rx="18" fill="none" stroke="{t['frame']}"/>"""


# ---------------------------------------------------------------- banner
def banner(t):
    W, H = 1280, 400
    # nós do mini CyberGraph: Internet → alvo → endpoints → findings
    I, A = (690, 205), (812, 205)
    E = {"login": (948, 112), "search": (948, 205), "api": (948, 298)}
    F = [  # (endpoint, y, severidade, rótulo)
        ("login", 78, "med", "Cookie sem HttpOnly"), ("login", 136, "low", "Header X-Powered-By"),
        ("search", 205, "high", "SQL Injection"),
        ("api", 268, "med", "CSP ausente"), ("api", 326, "low", "TLS 1.0 aceito"),
    ]
    fx = 1088

    def curva(a, b):
        mx = (a[0] + b[0]) / 2
        return f"M{a[0]},{a[1]} C{mx},{a[1]} {mx},{b[1]} {b[0]},{b[1]}"

    arestas = [curva(I, A)] + [curva(A, p) for p in E.values()] + [curva(E[e], (fx, y)) for e, y, *_ in F]
    criticas = [curva(I, A), curva(A, E["search"]), curva(E["search"], (fx, 205))]
    dim = "".join(f'<path d="{d}" fill="none" stroke="{t["line"]}" stroke-width="1.6"/>' for d in arestas)
    cam = " ".join(criticas)

    nos_f = ""
    for e, y, sev, rot in F:
        destaque = sev == "high"
        cor = t[sev]
        if destaque:
            nos_f += f"""<circle class="pulso" cx="{fx}" cy="{y}" r="11" fill="none" stroke="{cor}" stroke-width="2"/>
<circle cx="{fx}" cy="{y}" r="11" fill="{cor}" filter="url(#brilho)"/>
<circle cx="{fx}" cy="{y}" r="4" fill="{t['bg']}"/>
<rect x="{fx+22}" y="{y-27}" width="152" height="54" rx="10" fill="{t['surface']}" stroke="{cor}" stroke-opacity=".7"/>
<text x="{fx+36}" y="{y-4}" font-size="16" font-weight="700" fill="{t['text']}">{rot}</text>
<text x="{fx+36}" y="{y+16}" font-size="13" fill="{t['muted']}">alto · CWE-89</text>"""
        else:
            nos_f += f"""<circle cx="{fx}" cy="{y}" r="7" fill="{t['surface']}" stroke="{cor}" stroke-width="2.5"/>
<text x="{fx+16}" y="{y+4.5}" font-size="13" fill="{t['faint']}">{rot}</text>"""

    def no(c, r, icone, rotulo, ativo):
        borda = t["irisInk"] if ativo else t["line"]
        return f"""<circle cx="{c[0]}" cy="{c[1]}" r="{r}" fill="{t['surface']}" stroke="{borda}" stroke-width="{2 if ativo else 1.5}"/>
{icone}
<text x="{c[0]}" y="{c[1]+r+20}" font-size="13" text-anchor="middle" fill="{t['muted'] if ativo else t['faint']}">{rotulo}</text>"""

    globo = f"""<g fill="none" stroke="{t['irisInk']}" stroke-width="1.6"><circle cx="{I[0]}" cy="{I[1]}" r="10"/>
<ellipse cx="{I[0]}" cy="{I[1]}" rx="4.5" ry="10"/><path d="M{I[0]-10},{I[1]} H{I[0]+10}"/></g>"""
    servidor = f"""<g fill="none" stroke="{t['irisInk']}" stroke-width="1.6"><rect x="{A[0]-9}" y="{A[1]-9}" width="18" height="7" rx="2"/>
<rect x="{A[0]-9}" y="{A[1]+2}" width="18" height="7" rx="2"/></g>"""

    def endpoint(c, ativo):
        cor = t["irisInk"] if ativo else t["faint"]
        return f'<g fill="none" stroke="{cor}" stroke-width="1.5"><circle cx="{c[0]}" cy="{c[1]}" r="7"/><path d="M{c[0]-7},{c[1]} H{c[0]+7} M{c[0]},{c[1]-7} C{c[0]+4},{c[1]-3} {c[0]+4},{c[1]+3} {c[0]},{c[1]+7} C{c[0]-4},{c[1]+3} {c[0]-4},{c[1]-3} {c[0]},{c[1]-7}"/></g>'

    nos = no(I, 24, globo, "Internet", True) + no(A, 22, servidor, "loja.exemplo.com", True)
    for nome, c in E.items():
        ativo = nome == "search"
        nos += no(c, 18, endpoint(c, ativo), {"login": "/login", "search": "/search", "api": "/api/ping"}[nome], ativo)

    css = """.fluxo{stroke-dasharray:3 26;animation:fluxo 1.3s linear infinite}
@keyframes fluxo{to{stroke-dashoffset:-29}}
.pulso{transform-box:fill-box;transform-origin:center;animation:pulso 2.4s ease-out infinite}
@keyframes pulso{0%{transform:scale(1);opacity:.8}100%{transform:scale(2.6);opacity:0}}"""

    corpo = fundo(t, W, H, 920, 205, 430) + f"""
<defs>
<linearGradient id="caminho" x1="{I[0]}" y1="0" x2="{fx}" y2="0" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="{t['irisInk']}"/><stop offset=".55" stop-color="{t['irisMid']}"/><stop offset="1" stop-color="{t['high']}"/></linearGradient>
<filter id="brilho" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<g transform="translate(76 0)">
<path transform="translate(10 78) scale(.1583)" fill="{t['irisInk']}" d="M0 14L24 25L167 339L307 37L261 56L167 253L70 45L147 74L102 69L167 211L247 40L342 0L167 379Z"/>
<text x="80" y="112" font-size="42" font-weight="800" letter-spacing="2" fill="{t['text']}">VULNERA</text>
<text x="82" y="136" font-size="14" font-weight="600" letter-spacing="7.5" fill="{t['muted']}">SECURITY</text>
<text x="0" y="214" font-size="34" font-weight="650" fill="{t['text']}">Da descoberta ao</text>
<text x="0" y="256" font-size="34" font-weight="650" fill="{t['text']}">acompanhamento da correção.</text>
<text x="0" y="300" font-size="17" fill="{t['muted']}">Gestão de vulnerabilidades com DAST, SAST/SCA</text>
<text x="0" y="324" font-size="17" fill="{t['muted']}">e Threat Intel, com isolamento por empresa.</text>
<rect x="0" y="348" width="74" height="28" rx="14" fill="{t['iris']}" fill-opacity=".16" stroke="{t['irisInk']}" stroke-opacity=".55"/>
<text x="37" y="367" font-size="14" font-weight="700" text-anchor="middle" fill="{t['irisInk']}">v1.0.0</text>
<text x="88" y="367" font-size="14" fill="{t['faint']}">versão da banca, dezembro de 2026</text>
</g>
{dim}
<path d="{cam}" fill="none" stroke="url(#caminho)" stroke-width="9" stroke-opacity=".32" filter="url(#brilho)"/>
<path d="{cam}" fill="none" stroke="url(#caminho)" stroke-width="3.2" stroke-linecap="round"/>
<path class="fluxo" d="{cam}" fill="none" stroke="#ffffff" stroke-opacity=".9" stroke-width="2.4" stroke-linecap="round"/>
{nos}
{nos_f}
<text x="1248" y="384" font-size="12" text-anchor="end" fill="{t['faint']}">Caminho mais crítico no CyberGraph</text>"""
    return documento(W, H, "Vulnera Security, versão 1.0.0",
                     "Marca do Vulnera e o slogan Da descoberta ao acompanhamento da correção, ao lado de um grafo de exposição em que o caminho da Internet até um SQL Injection de severidade alta está destacado.",
                     corpo, css)


# ---------------------------------------------------------------- números da release
def numeros(t):
    W, H = 1280, 250
    cols = [48, 286, 560, 834, 1040]
    sep = "".join(f'<path d="M{x-24},44 V206" stroke="{t["line"]}"/>' for x in cols[1:])

    def bloco(x, num, l1, l2):
        return f"""<text x="{x}" y="96" font-size="60" font-weight="800" fill="{t['text']}">{num}</text>
<text x="{x}" y="126" font-size="15" fill="{t['muted']}">{l1}</text>
<text x="{x}" y="146" font-size="15" fill="{t['muted']}">{l2}</text>"""

    def unidades(x, y, n, cores, por_linha, tam=9, gap=4, atraso=0.018):
        out = ""
        for i in range(n):
            cx = x + (i % por_linha) * (tam + gap)
            cy = y + (i // por_linha) * (tam + gap)
            cor = cores[i] if isinstance(cores, list) else cores
            out += f'<rect class="u" style="animation-delay:{i*atraso:.3f}s" x="{cx}" y="{cy}" width="{tam}" height="{tam}" rx="2" fill="{cor}"/>'
        return out

    def barra(x, y, antes, agora, rot_antes):
        larg = 210
        a = larg * antes / agora
        return f"""<rect x="{x}" y="{y}" width="{larg}" height="8" rx="4" fill="{t['soft']}"/>
<rect class="b" x="{x}" y="{y}" width="{larg}" height="8" rx="4" fill="{t['iris']}"/>
<rect x="{x}" y="{y}" width="{a:.1f}" height="8" rx="4" fill="{t['irisInk']}"/>
<text x="{x}" y="{y+28}" font-size="12.5" fill="{t['faint']}">{rot_antes} em 09/10</text>
<text x="{x+larg}" y="{y+28}" font-size="12.5" text-anchor="end" fill="{t['faint']}">agora</text>"""

    autores = [t["irisInk"]] * 32 + [t["irisMid"]] * 6 + [t["faint"]] * 3
    corpo = fundo(t, W, H, 640, 125, 700, "n") + f"""
{sep}
{bloco(cols[0], "41", "PRs mesclados", "desde a #61")}
{unidades(cols[0], 166, 41, autores, 14)}
{bloco(cols[1], "1.670", "testes da API passando", "em 106 suítes")}
{barra(cols[1], 170, 642, 1670, "642")}
{bloco(cols[2], "1.099", "testes da web passando", "em 122 arquivos")}
{barra(cols[2], 170, 338, 1099, "338")}
{bloco(cols[3], "16", "migrations", "novas")}
{unidades(cols[3], 166, 16, t['low'], 8)}
{bloco(cols[4], "25", "decisões registradas", "ADR-045 a ADR-069")}
{unidades(cols[4], 166, 25, t['med'], 13)}
<text x="{cols[0]}" y="224" font-size="12" fill="{t['faint']}">cada quadrado é um PR, por autor</text>"""
    css = """.u{animation:surge .35s ease-out backwards}
@keyframes surge{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.b{transform-box:fill-box;transform-origin:left;animation:cresce 1.6s .3s cubic-bezier(.2,.7,.2,1) both}
@keyframes cresce{from{transform:scaleX(.38)}to{transform:scaleX(1)}}"""
    return documento(W, H, "Números da versão 1.0.0",
                     "41 PRs mesclados desde a #61; 1.670 testes da API, ante 642 em 9 de outubro; 1.099 testes da web, ante 338; 16 migrations novas; 25 decisões registradas, do ADR-045 ao ADR-069.",
                     corpo, css)


# ---------------------------------------------------------------- funil do Threat Intel
def funil(t):
    W, H = 1280, 440
    x0, x1, x2, x3 = 56, 430, 800, 1000
    cy = 222
    h0, h1, h2, h3 = 236, 236, 120, 64
    top = f"M{x0},{cy-h0/2} L{x1},{cy-h1/2} C{(x1+x2)/2},{cy-h1/2} {(x1+x2)/2},{cy-h2/2} {x2},{cy-h2/2} C{(x2+x3)/2},{cy-h2/2} {(x2+x3)/2},{cy-h3/2} {x3},{cy-h3/2}"
    bot = f"L{x3},{cy+h3/2} C{(x2+x3)/2},{cy+h3/2} {(x2+x3)/2},{cy+h2/2} {x2},{cy+h2/2} C{(x1+x2)/2},{cy+h2/2} {(x1+x2)/2},{cy+h1/2} {x1},{cy+h1/2} L{x0},{cy+h0/2} Z"
    banda = top + " " + bot

    # partículas: quase todas param ao cruzar o inventário; poucas chegam ao fim
    part = ""
    for i in range(16):
        dy = ((i * 37) % 9 - 4) * 22
        chega = i % 5 == 0
        caminho = f"M{x0+6},{cy+dy} C{x1},{cy+dy} {x1+60},{cy+dy*0.3} {x3+30},{cy+dy*0.12}"
        anim = "passa" if chega else "barra"
        cor = t["high"] if chega else t["muted"]
        part += f'<circle class="p {anim}" style="offset-path:path(\'{caminho}\');animation-delay:{i*0.37:.2f}s" r="{3.2 if chega else 2.4}" fill="{cor}"/>'

    def rotulo(x, titulo, linha):
        return f"""<text x="{x}" y="58" font-size="16" font-weight="700" fill="{t['text']}">{titulo}</text>
<text x="{x}" y="80" font-size="14" fill="{t['muted']}">{linha}</text>"""

    corpo = fundo(t, W, H, 640, 220, 720, "f") + f"""
<defs>
<linearGradient id="g" x1="{x0}" y1="0" x2="{x3}" y2="0" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="{t['faint']}" stop-opacity=".22"/><stop offset=".45" stop-color="{t['iris']}" stop-opacity=".30"/>
<stop offset="1" stop-color="{t['high']}" stop-opacity=".45"/></linearGradient>
<clipPath id="bandaclip"><path d="{banda}"/></clipPath>
</defs>
{rotulo(x0, "Fontes públicas", "NVD, OSV, CISA KEV e FIRST EPSS")}
{rotulo(x1+40, "Inventário da empresa", "SBOM, fingerprint DAST ou cadastro")}
{rotulo(x3+28, "Afeta você", "triagem e promoção")}
<path d="{banda}" fill="url(#g)" stroke="{t['line']}"/>
<path d="M{x1},{cy-h1/2} V{cy+h1/2}" stroke="{t['irisInk']}" stroke-opacity=".6" stroke-dasharray="3 5"/>
<g clip-path="url(#bandaclip)">{part}</g>
<text x="{x0+28}" y="{cy-30}" font-size="50" font-weight="800" fill="{t['text']}">811</text>
<text x="{x0+28}" y="{cy-6}" font-size="14" fill="{t['muted']}">CVEs publicadas no NVD em 2 dias</text>
<text x="{x0+28}" y="{cy+58}" font-size="50" font-weight="800" fill="{t['text']}">1.781</text>
<text x="{x0+28}" y="{cy+82}" font-size="14" fill="{t['muted']}">entradas no CISA KEV</text>
<text x="{x1+40}" y="{cy+8}" font-size="50" font-weight="800" fill="{t['text']}">381</text>
<text x="{x1+40}" y="{cy+32}" font-size="14" fill="{t['muted']}">componentes no SBOM do OWASP NodeGoat</text>
<path d="M{x3},{cy} H{x3+26}" stroke="{t['high']}" stroke-width="2" stroke-opacity=".8"/>
<rect x="{x3+28}" y="{cy-62}" width="196" height="124" rx="14" fill="{t['surface']}" stroke="{t['high']}" stroke-opacity=".65"/>
<text x="{x3+48}" y="{cy+4}" font-size="58" font-weight="800" fill="{t['high']}">90</text>
<text x="{x3+48}" y="{cy+34}" font-size="14" fill="{t['muted']}">CVEs que casaram</text>
<text x="{x3+48}" y="{cy+52}" font-size="14" fill="{t['muted']}">com o inventário</text>
<text x="{x0}" y="380" font-size="14" font-weight="650" fill="{t['text']}">A versão faz diferença.</text>
<text x="{x0+170}" y="380" font-size="14" fill="{t['muted']}">nginx 1.27.5 no NVD:</text>
<rect x="{x0+318}" y="370" width="246" height="12" rx="6" fill="{t['faint']}" fill-opacity=".55"/>
<text x="{x0+574}" y="380" font-size="14" fill="{t['muted']}">41 CVEs sem a versão</text>
<rect x="{x0+738}" y="370" width="4" height="12" rx="2" fill="{t['irisInk']}"/>
<text x="{x0+752}" y="380" font-size="14" fill="{t['muted']}">0 com a versão confirmada</text>
<text x="{x0}" y="412" font-size="12" fill="{t['faint']}">Medição real de 15/11/2026, sincronização completa em 25 s.</text>"""
    css = """.p{offset-rotate:0deg;opacity:0}
.barra{animation:barra 5.9s linear infinite}
.passa{animation:passa 5.9s linear infinite}
@keyframes barra{0%{offset-distance:0%;opacity:0}6%{opacity:.9}36%{opacity:.9}46%{offset-distance:46%;opacity:0}100%{offset-distance:46%;opacity:0}}
@keyframes passa{0%{offset-distance:0%;opacity:0}6%{opacity:1}92%{opacity:1}100%{offset-distance:100%;opacity:0}}"""
    return documento(W, H, "Funil do Threat Intel",
                     "811 CVEs publicadas no NVD em 2 dias e 1.781 entradas do CISA KEV passam pelo inventário de 381 componentes do SBOM do OWASP NodeGoat e resultam em 90 CVEs que afetam a empresa. No nginx 1.27.5, o NVD tem 41 CVEs sem a versão e 0 com a versão confirmada.",
                     corpo, css)


# ---------------------------------------------------------------- ciclo do produto
def ciclo(t):
    W, H = 1280, 400
    y = 214
    xs = [300, 470, 640, 810, 980, 1150]
    est = [
        ("Descobrir", "scan DAST, SAST/SCA", "e CVEs novas"),
        ("Triar", "pré-triagem com", "KEV, EPSS e contexto"),
        ("Priorizar", "CVSS revisado,", "VRS e SLA"),
        ("Corrigir", "responsável e", "correção sugerida"),
        ("Verificar", "reimportação ou", "rescan DAST real"),
        ("Acompanhar", "PDF, Excel e", "conformidade"),
    ]
    fontes = [("DAST", t["iris"], 150), ("SAST/SCA", t["low"], y), ("Threat Intel", t["high"], 278)]

    entradas = ""
    for nome, cor, fy in fontes:
        entradas += f"""<path d="M176,{fy} C230,{fy} 236,{y} {xs[0]-26},{y}" fill="none" stroke="{t['line']}" stroke-width="1.6"/>
<rect x="40" y="{fy-18}" width="136" height="36" rx="18" fill="{t['surface']}" stroke="{t['line']}"/>
<circle cx="60" cy="{fy}" r="5" fill="{cor}"/>
<text x="74" y="{fy+5}" font-size="14.5" font-weight="600" fill="{t['text']}">{nome}</text>"""

    trilho = f'<path d="M{xs[0]},{y} H{xs[-1]}" stroke="{t["line"]}" stroke-width="4" stroke-linecap="round"/>'
    trilho += f'<path class="trem" d="M{xs[0]},{y} H{xs[-1]}" stroke="url(#rastro)" stroke-width="5" stroke-linecap="round" pathLength="100" filter="url(#brilhoc)"/>'
    estacoes = ""
    for i, (x, (nome, d1, d2)) in enumerate(zip(xs, est)):
        estacoes += f"""<circle cx="{x}" cy="{y}" r="22" fill="{t['surface']}" stroke="{t['line']}" stroke-width="2"/>
<circle class="luz" style="animation-delay:{i*1.02:.2f}s" cx="{x}" cy="{y}" r="22" fill="{t['iris']}" fill-opacity=".18" stroke="{t['irisInk']}" stroke-width="2"/>
<text x="{x}" y="{y+6}" font-size="17" font-weight="800" text-anchor="middle" fill="{t['irisInk']}">{i+1}</text>
<text x="{x}" y="{y+58}" font-size="17" font-weight="700" text-anchor="middle" fill="{t['text']}">{nome}</text>
<text x="{x}" y="{y+80}" font-size="13" text-anchor="middle" fill="{t['muted']}">{d1}</text>
<text x="{x}" y="{y+98}" font-size="13" text-anchor="middle" fill="{t['muted']}">{d2}</text>"""

    a, b = xs[4], xs[0]
    retorno = f"M{a},{y-24} C{a},{y-118} {b},{y-118} {b},{y-26}"
    corpo = fundo(t, W, H, 700, 214, 720, "c") + f"""
<defs>
<linearGradient id="rastro" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{t['irisInk']}"/><stop offset="1" stop-color="{t['irisInk']}"/></linearGradient>
<filter id="brilhoc" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<marker id="seta" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M0,0 L10,5 L0,10 z" fill="{t['irisInk']}"/></marker></defs>
{entradas}
<path class="volta" d="{retorno}" fill="none" stroke="{t['irisInk']}" stroke-opacity=".75" stroke-width="1.8" stroke-dasharray="5 7" marker-end="url(#seta)"/>
<text x="{(a+b)/2}" y="{y-104}" font-size="14" text-anchor="middle" fill="{t['muted']}">reteste: a correção só é marcada como verificada com evidência nova</text>
{trilho}
{estacoes}
<text x="40" y="384" font-size="12" fill="{t['faint']}">Tudo dentro de empresa, aplicação e projeto, com isolamento entre empresas.</text>"""
    css = """.luz{opacity:0;animation:luz 5.4s ease-in-out infinite}
@keyframes luz{0%,100%{opacity:0}8%,22%{opacity:1}34%{opacity:0}}
.trem{stroke-dasharray:14 100;animation:trem 5.4s linear infinite}
@keyframes trem{from{stroke-dashoffset:14}to{stroke-dashoffset:-100}}
.volta{animation:volta 1.4s linear infinite}
@keyframes volta{to{stroke-dashoffset:-24}}"""
    return documento(W, H, "Ciclo do produto",
                     "Entradas DAST, SAST/SCA e Threat Intel levam a seis etapas: descobrir, triar, priorizar, corrigir, verificar e acompanhar. De verificar, um reteste volta a descobrir: a correção só é marcada como verificada com evidência nova.",
                     corpo, css)


for nome, fn in {"banner": banner, "numeros": numeros, "funil-threat-intel": funil, "ciclo": ciclo}.items():
    for tema, t in TEMAS.items():
        caminho = f"{SAIDA}/{nome}-{tema}.svg"
        with open(caminho, "w", encoding="utf-8", newline="\n") as f:
            f.write(fn(t))
        print(caminho, len(open(caminho, encoding="utf-8").read()) // 1024, "KB")
