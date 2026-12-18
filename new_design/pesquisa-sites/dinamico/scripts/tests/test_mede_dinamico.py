"""Testes do medidor de páginas dinâmicas (sem acesso à rede)."""

from __future__ import annotations

import csv
import gzip
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import mede_dinamico as md

HTML = """<!doctype html><html lang="pt-BR"><head>
<meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="/estilo.css">
<link rel="modulepreload" href="/assets/vendor.js">
<script src="js/app.js"></script>
<script type="application/ld+json">{"a": 1}</script>
<script>window.x = 1;</script>
</head><body><img src="a.png" alt="a"><img src="b.png"><canvas></canvas>
<noscript>Ative o JavaScript</noscript></body></html>"""


def test_extrator_coleta_recursos_e_sinais() -> None:
    """O extrator separa scripts externos, embutidos, estilos e imagens sem `alt`."""
    ext = md.ExtratorHtml()
    ext.feed(HTML)
    assert ext.scripts == ["/assets/vendor.js", "js/app.js"]
    assert ext.scripts_inline == ["window.x = 1;"]
    assert ext.folhas == ["/estilo.css"]
    assert (ext.imagens, ext.imagens_sem_alt, ext.canvas) == (2, 1, 1)
    assert ext.lang == "pt-BR"
    assert ext.viewport
    assert ext.noscript


def test_resolve_torna_absoluto_e_remove_repetidos() -> None:
    """Endereços relativos viram absolutos; `data:` e repetidos são descartados."""
    base = "https://ex.org/pesquisa/index.html"
    saida = md.resolve(base, ["app.js", "/app.js", "app.js", "data:text/js,1"])
    assert saida == ["https://ex.org/pesquisa/app.js", "https://ex.org/app.js"]


@pytest.mark.parametrize(
    ("texto", "esperado"),
    [
        ("new THREE.WebGLRenderer({antialias:true})", "three.js"),
        ("<script src='https://d3js.org/d3.v7.min.js'>", "D3"),
        ("gsap.registerPlugin(ScrollTrigger)", "GSAP"),
        ('<div id="__next"></div><script src="/_next/static/a.js">', "Next.js"),
        ("canvas.getContext('webgl2')", "webgl (uso direto)"),
        ("<astro-island uid='x'>", "Astro"),
    ],
)
def test_detecta_bibliotecas_por_assinatura(texto: str, esperado: str) -> None:
    """Cada assinatura característica identifica a biblioteca correspondente."""
    assert esperado in md.detecta_bibliotecas(texto)


def test_texto_comum_nao_dispara_deteccao_3d() -> None:
    """Um texto sem código não deve ser confundido com three.js ou D3."""
    libs = md.detecta_bibliotecas("<p>Three papers on networks and security</p>")
    assert "three.js" not in libs
    assert "D3" not in libs


def test_revisao_three() -> None:
    """A constante `REVISION` do three.js vira o rótulo `r170`; sem ela, vazio."""
    assert md.revisao_three('const REVISION = "170";') == "r170"
    assert md.revisao_three("sem three") == ""


def test_decodifica_gzip_e_identidade() -> None:
    """Corpo gzip é descompactado; sem codificação, volta igual."""
    assert md.decodifica(gzip.compress(b"oi"), "gzip") == b"oi"
    assert md.decodifica(b"oi", "") == b"oi"


def test_baixa_rejeita_esquema_que_nao_e_http() -> None:
    """Esquemas como `file:` são recusados sem tentar abrir nada."""
    resp = md.baixa("file:///etc/passwd")
    assert resp.status == 0
    assert "esquema" in resp.erro


def _resposta(texto: str) -> md.Resposta:
    """Cria uma resposta 200 de mentira com o texto dado."""
    return md.Resposta(200, "https://ex.org/", len(texto), texto)


def test_mede_soma_pesos_e_detecta(monkeypatch: pytest.MonkeyPatch) -> None:
    """A medição soma HTML, JS e CSS e acusa `prefers-reduced-motion` no CSS."""
    respostas = {
        "https://ex.org/": _resposta(HTML),
        "https://ex.org/assets/vendor.js": _resposta('const REVISION="169";'),
        "https://ex.org/js/app.js": _resposta("new THREE.WebGLRenderer()"),
        "https://ex.org/estilo.css": _resposta(
            "@media (prefers-reduced-motion: reduce){*{animation:none}}"
        ),
    }
    monkeypatch.setattr(md, "baixa", lambda url: respostas[url])
    med = md.mede("https://ex.org/")
    assert med.http == 200
    assert med.n_scripts_externos == 2
    assert med.bytes_html_js_css == sum(
        r.bytes_transferidos for r in respostas.values()
    )
    assert med.reduced_motion == "sim"
    assert med.three_revision == "r169"
    assert "three.js" in med.bibliotecas


def test_mede_registra_falha_http(monkeypatch: pytest.MonkeyPatch) -> None:
    """Página com erro 403 é registrada com o código e o motivo."""
    monkeypatch.setattr(
        md, "baixa", lambda url: md.Resposta(403, url, 0, "", "HTTP 403")
    )
    med = md.mede("https://bloqueado.org/")
    assert med.http == 403
    assert med.observacao == "HTTP 403"


def test_baixa_recursos_conta_falhas(monkeypatch: pytest.MonkeyPatch) -> None:
    """Recurso que não volta 200 conta como falha e não soma bytes."""
    monkeypatch.setattr(
        md,
        "baixa",
        lambda url: (
            _resposta("x" * 10)
            if url.endswith("ok.js")
            else md.Resposta(404, url, 0, "", "HTTP 404")
        ),
    )
    total, falhas, texto = md.baixa_recursos(["https://a/ok.js", "https://a/x.js"])
    assert (total, falhas, texto) == (10, 1, "x" * 10)


def test_grava_cria_cabecalho_uma_vez(tmp_path: Path) -> None:
    """Duas gravações seguidas geram um único cabeçalho e duas linhas."""
    saida = tmp_path / "m.csv"
    md.grava([md.Medicao(url="https://a/")], saida)
    md.grava([md.Medicao(url="https://b/")], saida)
    with saida.open(encoding="utf-8") as arq:
        linhas = list(csv.DictReader(arq))
    assert [linha["url"] for linha in linhas] == ["https://a/", "https://b/"]


def test_cms_so_conta_no_html() -> None:
    """Menção a `wp-content/` num script não marca o site como WordPress."""
    libs = md.detecta_bibliotecas("<html></html>\nconst icone='wp-content/x'", "<html>")
    assert "WordPress" not in libs
    assert "WordPress" in md.detecta_bibliotecas("<link href='/wp-content/a.css'>")


def test_resolve_codifica_espaco() -> None:
    """Espaço no endereço (caso de folhas do Google Fonts) vira `%20`."""
    saida = md.resolve("https://ex.org/", ["css2?family=Open Sans"])
    assert saida == ["https://ex.org/css2?family=Open%20Sans"]


def test_baixa_converte_erro_http_client(monkeypatch: pytest.MonkeyPatch) -> None:
    """`InvalidURL` do `http.client` vira status 0 e não derruba a medição."""

    def falha(*_args: object, **_kwargs: object) -> None:
        raise md.http.client.InvalidURL("url inválida")

    monkeypatch.setattr(md.urllib.request, "urlopen", falha)
    resp = md.baixa("https://ex.org/a b")
    assert resp.status == 0
    assert "inválida" in resp.erro
