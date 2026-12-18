"""Mede páginas web e detecta bibliotecas de interatividade, 3D e animação.

Para cada URL, baixa o HTML, os scripts externos e as folhas de estilo
externas (sem imagens, fontes ou vídeos) e grava uma linha CSV com o status
HTTP, os bytes transferidos, a contagem de recursos, sinais de
acessibilidade e as bibliotecas reconhecidas por assinaturas textuais.

Uso:
    python3 -I mede_dinamico.py URL [URL ...] --saida medicoes.csv
"""

from __future__ import annotations

import argparse
import csv
import gzip
import http.client
import logging
import re
import urllib.error
import urllib.parse
import urllib.request
import zlib
from dataclasses import asdict, dataclass, field, fields
from datetime import UTC, datetime
from html.parser import HTMLParser
from pathlib import Path

log = logging.getLogger("mede_dinamico")

AGENTE = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0 Safari/537.36"
)
LIMITE_RECURSOS = 60
LIMITE_BYTES = 8 * 1024 * 1024
TEMPO_MAXIMO = 30

ASSINATURAS: dict[str, str] = {
    "three.js": r"three(?:\.module|\.core)?(?:\.min)?\.(?:c?js)|THREE\.WebGLRenderer"
    r"|__THREE__|@react-three",
    "react-three-fiber": r"@react-three/fiber|react-three-fiber",
    "babylon.js": r"babylon(?:js)?(?:\.max|\.min)?\.js|BABYLON\.Engine",
    "spline": r"@splinetool|spline\.design",
    "globe.gl": r"globe\.gl|ThreeGlobe",
    "webgl (uso direto)": r"getContext\(\s*[\"'](?:webgl2?|experimental-webgl)",
    "webgpu": r"navigator\.gpu\b",
    "D3": r"d3js\.org|\bd3@\d|d3(?:\.v\d)?(?:\.min)?\.js|forceSimulation|d3-force"
    r"|d3-selection",
    "Observable": r"observablehq",
    "cytoscape": r"cytoscape",
    "sigma.js": r"sigma(?:\.min)?\.js|graphology",
    "vis-network": r"vis-network|vis\.min\.js",
    "plotly": r"plotly",
    "vega": r"vega-embed|vega-lite|\bvega@",
    "p5.js": r"p5(?:\.min)?\.js|p5@",
    "pixi.js": r"pixi(?:\.min)?\.js|PIXI\.Application",
    "regl": r"\bregl(?:\.min)?\.js|\bregl@",
    "GSAP": r"\bgsap\b|GreenSock|ScrollTrigger",
    "anime.js": r"anime(?:\.min)?\.js|animejs",
    "lottie": r"lottie",
    "framer-motion": r"framer-motion|framerusercontent",
    "lenis": r"\blenis\b",
    "scrollama": r"scrollama",
    "React": r"react-dom|__reactFiber|__reactContainer|_next/static|__NEXT_DATA__",
    "Next.js": r"_next/static|__NEXT_DATA__",
    "Vue": r"__VUE__|vue(?:\.runtime)?(?:\.global)?(?:\.prod)?(?:\.min)?\.js"
    r"|data-v-[0-9a-f]{8}",
    "Nuxt": r"__NUXT__|/_nuxt/",
    "Svelte": r"\bsvelte-[a-z0-9]{6}\b|__svelte|sveltekit",
    "Astro": r"astro-island|/_astro/",
    "Gatsby": r"___gatsby",
    "Vite": r"vite/modulepreload-polyfill|/assets/index-[A-Za-z0-9_-]{8}\.js",
    "jQuery": r"jquery(?:[.-]\d[\d.]*)?(?:\.min)?\.js|jQuery\.fn",
    "Bootstrap": r"bootstrap(?:\.bundle)?(?:\.min)?\.(?:js|css)",
    "Tailwind": r"tailwindcss|--tw-",
    "Leaflet": r"leaflet",
    "Mapbox/MapLibre": r"mapbox-gl|maplibre",
    "MathJax/KaTeX": r"mathjax|katex",
    "TensorFlow.js": r"tensorflow/tfjs|@tensorflow",
    "Hugo": r'generator"?\s+content="Hugo|content="Hugo',
    "Jekyll": r'content="Jekyll',
    "WordPress": r"wp-content/|wp-includes/",
    "Squarespace": r"squarespace",
    "Webflow": r"webflow",
    "Framer": r"framer\.com|framerusercontent",
}
REGEX_ASSINATURAS = {
    nome: re.compile(padrao, re.IGNORECASE) for nome, padrao in ASSINATURAS.items()
}
# Geradores e CMS: procurados só no HTML, porque ícones e textos nos scripts
# citam esses nomes (caso real: kapelinski.dev acusado de WordPress).
SO_NO_HTML = frozenset({"Hugo", "Jekyll", "WordPress", "Squarespace", "Webflow"})
REVISAO_THREE = re.compile(r"""REVISION\s*=\s*["'](\d{2,3})(?:dev)?["']""")
MOVIMENTO_REDUZIDO = re.compile(r"prefers-reduced-motion", re.IGNORECASE)


@dataclass
class Resposta:
    """Resultado de um download: status, endereço final, bytes e texto."""

    status: int
    url_final: str
    bytes_transferidos: int
    texto: str
    erro: str = ""


@dataclass
class ExtratorHtml(HTMLParser):
    """Coleta scripts, folhas de estilo, imagens e sinais de acessibilidade."""

    scripts: list[str] = field(default_factory=list)
    scripts_inline: list[str] = field(default_factory=list)
    folhas: list[str] = field(default_factory=list)
    imagens: int = 0
    imagens_sem_alt: int = 0
    lang: str = ""
    viewport: bool = False
    noscript: bool = False
    canvas: int = 0
    _em_script: bool = False

    def __post_init__(self) -> None:
        """Inicializa o analisador HTML da biblioteca padrão."""
        super().__init__(convert_charrefs=True)

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        """Registra a etiqueta de abertura conforme o tipo."""
        mapa = {k.lower(): (v or "") for k, v in attrs}
        tratadores = {
            "html": self._abre_html,
            "script": self._abre_script,
            "link": self._abre_link,
            "img": self._abre_img,
            "meta": self._abre_meta,
        }
        if tag in tratadores:
            tratadores[tag](mapa)
        elif tag == "noscript":
            self.noscript = True
        elif tag == "canvas":
            self.canvas += 1

    def _abre_html(self, mapa: dict[str, str]) -> None:
        """Guarda o idioma declarado em `<html lang>`."""
        self.lang = mapa.get("lang", "") or self.lang

    def _abre_link(self, mapa: dict[str, str]) -> None:
        """Registra folhas de estilo e módulos pré-carregados."""
        rel, href = mapa.get("rel", "").lower(), mapa.get("href", "")
        if not href:
            return
        if "stylesheet" in rel:
            self.folhas.append(href)
        elif "modulepreload" in rel:
            self.scripts.append(href)

    def _abre_img(self, mapa: dict[str, str]) -> None:
        """Conta imagens e as que não têm o atributo `alt`."""
        self.imagens += 1
        if "alt" not in mapa:
            self.imagens_sem_alt += 1

    def _abre_meta(self, mapa: dict[str, str]) -> None:
        """Marca a presença da meta `viewport`."""
        if mapa.get("name", "").lower() == "viewport":
            self.viewport = True

    def _abre_script(self, mapa: dict[str, str]) -> None:
        """Separa script externo de script embutido (ignora JSON e modelos)."""
        if mapa.get("src"):
            self.scripts.append(mapa["src"])
            return
        tipo = mapa.get("type", "").lower()
        if tipo in {"", "module", "text/javascript", "application/javascript"}:
            self._em_script = True
            self.scripts_inline.append("")

    def handle_endtag(self, tag: str) -> None:
        """Fecha a captura de script embutido."""
        if tag == "script":
            self._em_script = False

    def handle_data(self, data: str) -> None:
        """Acumula o texto do script embutido em andamento."""
        if self._em_script and self.scripts_inline:
            self.scripts_inline[-1] += data


@dataclass
class Medicao:
    """Linha de saída do CSV de medições."""

    url: str
    url_final: str = ""
    http: int = 0
    bytes_html: int = 0
    n_scripts_externos: int = 0
    n_scripts_inline: int = 0
    bytes_js: int = 0
    n_css_externo: int = 0
    bytes_css: int = 0
    bytes_html_js_css: int = 0
    n_img: int = 0
    img_sem_alt: int = 0
    canvas_no_html: int = 0
    lang: str = ""
    viewport: str = "nao"
    noscript: str = "nao"
    reduced_motion: str = "nao"
    bibliotecas: str = ""
    three_revision: str = ""
    recursos_com_falha: int = 0
    data_medicao: str = ""
    observacao: str = ""


def decodifica(corpo: bytes, codificacao: str) -> bytes:
    """Descompacta o corpo conforme o cabeçalho `Content-Encoding`.

    Args:
        corpo: bytes recebidos.
        codificacao: valor do cabeçalho (vazio, `gzip` ou `deflate`).

    Returns:
        Os bytes descompactados, ou os originais se a codificação for outra.
    """
    if codificacao == "gzip":
        return gzip.decompress(corpo)
    if codificacao == "deflate":
        return zlib.decompress(corpo)
    return corpo


def baixa(url: str) -> Resposta:
    """Baixa um endereço com compressão gzip e limite de tamanho.

    Args:
        url: endereço absoluto.

    Returns:
        A resposta; em falha de rede, status 0 e o motivo em `erro`.
    """
    if urllib.parse.urlsplit(url).scheme not in {"http", "https"}:
        return Resposta(0, url, 0, "", "esquema não suportado")
    # O esquema foi restrito a http/https na linha acima.
    pedido = urllib.request.Request(  # noqa: S310
        url, headers={"User-Agent": AGENTE, "Accept-Encoding": "gzip, deflate"}
    )
    try:
        with urllib.request.urlopen(pedido, timeout=TEMPO_MAXIMO) as resp:  # noqa: S310  # nosec B310
            corpo = resp.read(LIMITE_BYTES)
            final = resp.geturl()
            status = resp.status
            codificacao = (resp.headers.get("Content-Encoding") or "").lower()
    except urllib.error.HTTPError as err:
        log.info("HTTP %s em %s", err.code, url)
        return Resposta(err.code, url, 0, "", f"HTTP {err.code}")
    except (OSError, ValueError, http.client.HTTPException) as err:
        log.info("falha de rede em %s: %s", url, err)
        return Resposta(0, url, 0, "", str(err)[:120])  # corte-intencional (log)
    try:
        texto = decodifica(corpo, codificacao).decode("utf-8", errors="replace")
    except (OSError, zlib.error, EOFError) as err:
        log.info("falha ao descompactar %s: %s", url, err)
        texto = ""
    return Resposta(status, final, len(corpo), texto)


def detecta_bibliotecas(texto: str, html: str | None = None) -> list[str]:
    """Lista as bibliotecas cujas assinaturas aparecem no texto.

    Args:
        texto: HTML, endereços e código dos scripts concatenados.
        html: só o HTML da página; quando informado, os geradores e CMS de
            `SO_NO_HTML` são procurados apenas nele.

    Returns:
        Nomes das bibliotecas reconhecidas, na ordem de `ASSINATURAS`.
    """
    achadas = []
    for nome, rx in REGEX_ASSINATURAS.items():
        alvo = html if html is not None and nome in SO_NO_HTML else texto
        if rx.search(alvo):
            achadas.append(nome)
    return achadas


def revisao_three(texto: str) -> str:
    """Extrai a revisão do three.js (ex.: `r170`) se o código estiver presente."""
    achado = REVISAO_THREE.search(texto)
    return f"r{achado.group(1)}" if achado else ""


def resolve(base: str, enderecos: list[str]) -> list[str]:
    """Converte endereços relativos em absolutos, sem repetições.

    Args:
        base: endereço da página.
        enderecos: valores de `src` e `href` encontrados.

    Returns:
        Endereços absolutos http/https, na ordem original.
    """
    vistos: list[str] = []
    for item in enderecos:
        absoluto = urllib.parse.urljoin(base, item.strip()).replace(" ", "%20")
        esquema = urllib.parse.urlsplit(absoluto).scheme
        if esquema in {"http", "https"} and absoluto not in vistos:
            vistos.append(absoluto)
    return vistos


def baixa_recursos(enderecos: list[str]) -> tuple[int, int, str]:
    """Baixa recursos e devolve bytes somados, falhas e texto concatenado."""
    total, falhas, partes = 0, 0, []
    for endereco in enderecos[:LIMITE_RECURSOS]:
        resp = baixa(endereco)
        if resp.status != 200:
            falhas += 1
            continue
        total += resp.bytes_transferidos
        partes.append(resp.texto)
    return total, falhas, "\n".join(partes)


def mede(url: str) -> Medicao:
    """Mede uma página e seus scripts e estilos externos.

    Args:
        url: endereço da página.

    Returns:
        A medição; em falha, `http` traz o código (0 sem resposta).
    """
    agora = datetime.now(UTC).strftime("%Y-%m-%dT%H:%MZ")
    med = Medicao(url=url, data_medicao=agora)
    resp = baixa(url)
    med.http, med.url_final, med.bytes_html = (
        resp.status,
        resp.url_final,
        resp.bytes_transferidos,
    )
    if resp.status != 200:
        med.observacao = resp.erro or "sem corpo"
        return med
    ext = ExtratorHtml()
    ext.feed(resp.texto)
    scripts = resolve(resp.url_final, ext.scripts)
    folhas = resolve(resp.url_final, ext.folhas)
    med.bytes_js, falhas_js, codigo = baixa_recursos(scripts)
    med.bytes_css, falhas_css, estilo = baixa_recursos(folhas)
    tudo = "\n".join([resp.texto, *scripts, *folhas, codigo, estilo])
    med.n_scripts_externos, med.n_scripts_inline = len(scripts), len(ext.scripts_inline)
    med.n_css_externo = len(folhas)
    med.bytes_html_js_css = med.bytes_html + med.bytes_js + med.bytes_css
    med.n_img, med.img_sem_alt, med.canvas_no_html = (
        ext.imagens,
        ext.imagens_sem_alt,
        ext.canvas,
    )
    med.lang = ext.lang or "ausente"
    med.viewport = "sim" if ext.viewport else "nao"
    med.noscript = "sim" if ext.noscript else "nao"
    med.reduced_motion = "sim" if MOVIMENTO_REDUZIDO.search(tudo) else "nao"
    med.bibliotecas = "; ".join(detecta_bibliotecas(tudo, resp.texto))
    med.three_revision = revisao_three(tudo)
    med.recursos_com_falha = falhas_js + falhas_css
    return med


def grava(medicoes: list[Medicao], saida: Path) -> None:
    """Acrescenta as medições ao CSV, escrevendo o cabeçalho se for novo."""
    novo = not saida.exists() or saida.stat().st_size == 0
    nomes = [f.name for f in fields(Medicao)]
    with saida.open("a", encoding="utf-8", newline="") as arq:
        escritor = csv.DictWriter(arq, fieldnames=nomes)
        if novo:
            escritor.writeheader()
        for med in medicoes:
            escritor.writerow(asdict(med))


def main() -> int:
    """Lê os argumentos, mede cada URL e grava o CSV."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("urls", nargs="+", help="endereços a medir")
    parser.add_argument("--saida", type=Path, required=True, help="CSV de saída")
    args = parser.parse_args()
    logging.basicConfig(level=logging.WARNING, format="%(levelname)s %(message)s")
    medicoes = []
    for url in args.urls:
        med = mede(url)
        print(
            f"{med.http} html={med.bytes_html} js={med.bytes_js} css={med.bytes_css}"
            f" scripts={med.n_scripts_externos}+{med.n_scripts_inline}"
            f" libs=[{med.bibliotecas}] rm={med.reduced_motion} {url}"
        )
        medicoes.append(med)
    grava(medicoes, args.saida)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
