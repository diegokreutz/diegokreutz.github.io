"""Substituto do `ssh` usado nos testes da coleta: responde sem ir à rede.

Recebe a mesma linha de comando que `coleta.py` passa ao `ssh`, grava num
registro (variável `SSH_FALSO_LOG`) o host e o comando remoto e imprime uma
resposta fixa, montada a partir da URL, no formato do `curl -w '\\n%{http_code}'`.
"""

from __future__ import annotations

import json
import os
import shlex
import sys
import urllib.parse
from collections.abc import Callable
from pathlib import Path
from typing import Any

OA = "https://api.openalex.org"
S2 = "https://api.semanticscholar.org/graph/v1"

INST = {
    "I1": {"id": "https://openalex.org/I1", "display_name": "Univ Um"},
    "I2": {"id": "https://openalex.org/I2", "display_name": "Univ Dois"},
    "I3": {"id": "https://openalex.org/I3", "display_name": "Univ Três"},
}


def _autoria(*insts: str) -> list[dict[str, Any]]:
    return [{"institutions": [{"id": f"https://openalex.org/{i}"} for i in insts]}]


def _citante(wid: str, citado: int, doi: str | None, *insts: str) -> dict[str, Any]:
    return {
        "id": f"https://openalex.org/{wid}",
        "doi": f"https://doi.org/{doi}" if doi else None,
        "title": f"Citante {wid}",
        "cited_by_count": citado,
        "publication_year": 2020,
        "authorships": _autoria(*insts),
    }


OBRAS: list[dict[str, Any]] = [
    {
        "id": "https://openalex.org/W1",
        "doi": "https://doi.org/10.1/abc",
        "title": "Alpha Study",
        "cited_by_count": 3,
    },
    {"id": "https://openalex.org/W2", "doi": None, "title": "Beta Paper"},
    {
        "id": "https://openalex.org/W3",
        "doi": "https://doi.org/10.1/xyz",
        "title": "Gamma: Ação",
        "cited_by_count": 1,
    },
    {"id": "https://openalex.org/W4", "doi": None, "title": "Delta"},
]

CITANTES = {
    "W1": [
        _citante("C1", 5, "10.9/c1", "I1"),
        _citante("C2", 0, None, "I1", "I2"),
        _citante("C3", 2, "10.9/c3"),
    ],
    "W3": [_citante("C3", 2, "10.9/c3"), _citante("C4", 1, None, "I2")],
}

SCHOLAR = (
    '<td class="gsc_rsb_std">120</td><td class="gsc_rsb_std">80</td>'
    '<td class="gsc_rsb_std">6</td><td class="gsc_rsb_std">5</td>'
    '<td class="gsc_rsb_std">4</td><td class="gsc_rsb_std">3</td>'
    '<tr class="gsc_a_tr"><a class="gsc_a_at">Alpha <b>Study</b></a>'
    '<a class="gsc_a_ac gs_ibl" href="x?cites=111,222">7</a>'
    '<span class="gsc_a_h gsc_a_hc gs_ibl">2019</span></tr>'
    '<tr class="gsc_a_tr"><a class="gsc_a_at">Beta Paper</a>'
    '<a class="gsc_a_ac gs_ibl"></a>'
    '<span class="gsc_a_h gsc_a_hc gs_ibl"></span></tr>'
    '<tr class="gsc_a_tr"><a class="gsc_a_at">Beta  paper!</a>'
    '<a class="gsc_a_ac gs_ibl" href="y?cites=333">2</a>'
    '<span class="gsc_a_h gsc_a_hc gs_ibl">2021</span></tr>'
)

Resposta = tuple[int, Any]


def _pagina(lista: list[dict[str, Any]], pagina: int, total: int) -> Resposta:
    """Página do OpenAlex com 2 resultados por página (só nos testes)."""
    inicio = (pagina - 1) * 2
    return 200, {"meta": {"count": total}, "results": lista[inicio : inicio + 2]}


def _works(q: dict[str, str]) -> Resposta:
    filtro, pagina = q.get("filter", ""), int(q.get("page", "1"))
    if filtro.startswith("author.id:"):
        return _pagina(OBRAS, pagina, len(OBRAS))
    if filtro.startswith("cites:"):
        alvo = filtro.removeprefix("cites:")
        if "|" in alvo:
            return 200, {"meta": {"count": 20000}, "results": []}
        if alvo == "C1":
            return 200, {"meta": {"count": 15000}, "results": []}
        if "," in alvo:
            wid, ano = alvo.split(",", 1)
            itens = [{"id": f"https://openalex.org/X{wid}{len(ano)}"}]
            return _pagina(itens, pagina, 1)
        lista = CITANTES.get(alvo, [{"id": f"https://openalex.org/Y{alvo}"}])
        return _pagina(lista, pagina, len(lista))
    if filtro.startswith("openalex_id:"):
        return 200, {"results": [_citante("C9", 2, "10.9/new1", "I3")]}
    if filtro.startswith("doi:"):
        return 200, {"results": [_citante("C8", 0, "10.9/OAONLY")]}
    return 404, None


def _institucoes(q: dict[str, str]) -> Resposta:
    ids = q["filter"].removeprefix("openalex_id:").split("|")
    return 200, {"results": [INST[i] for i in ids if i in INST]}


def _s2(url: str, q: dict[str, str]) -> Resposta:
    caminho = urllib.parse.urlsplit(url).path
    if "/paper/DOI:" in caminho:
        if caminho.endswith("10.1/abc"):
            return 200, {"paperId": "P1", "title": "Alpha Study"}
        return 404, None
    if caminho.endswith("/paper/search"):
        titulo = q["query"]
        dados = [
            {"paperId": "P0", "title": "Outro", "citationCount": 99},
            {"paperId": f"T{len(titulo)}", "title": titulo, "citationCount": 1},
        ]
        if q.get("limit") == "10":
            dados.append(
                {"paperId": "P9", "title": titulo.upper(), "citationCount": 50}
            )
        return 200, {"data": dados}
    pid = caminho.split("/")[-2]
    offset = int(q["offset"])
    dados = [{"citingPaper": {"paperId": f"{pid}-{offset}-{n}"}} for n in range(2)]
    dados.append({"citingPaper": None})
    corpo: dict[str, Any] = {"data": dados}
    if offset == 0:
        corpo["next"] = 1000
    return 200, corpo


def _oc(url: str) -> Resposta:
    if url.endswith("10.1/abc"):
        return 200, [
            {"citing": "omid:br/1 doi:10.9/c1 openalex:C1"},
            {"citing": "doi:10.9/new1 openalex:C9"},
            {"citing": "doi:10.9/ONLY"},
            {"citing": "doi:10.9/oaonly"},
            {"citing": "sem-dois-pontos"},
        ]
    return 200, []


def _crossref(_url: str) -> Resposta:
    autores = [
        {"given": "Ana", "family": "Silva", "affiliation": [{"name": "UFX"}]},
        {"family": "Souza"},
    ]
    mensagem = {
        "title": ["Só", "Crossref"],
        "issued": {"date-parts": [[2022, 3]]},
        "container-title": ["Revista"],
        "type": "journal-article",
        "publisher": "Editora",
        "is-referenced-by-count": 4,
        "author": autores,
    }
    return 200, {"message": mensagem}


def _openalex(url: str, q: dict[str, str]) -> Resposta:
    caminho = urllib.parse.urlsplit(url).path
    if caminho.startswith("/authors/"):
        return 200, {"id": caminho.rsplit("/", 1)[-1]}
    if caminho == "/institutions":
        return _institucoes(q)
    return _works(q)


def responde(url: str) -> tuple[int, str]:
    """Resposta fixa (código HTTP, corpo) para a URL pedida."""
    q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(url).query))
    if url.startswith("https://scholar.google.com/"):
        return 200, SCHOLAR
    rotas: list[tuple[str, Callable[[], Resposta]]] = [
        (OA, lambda: _openalex(url, q)),
        (S2, lambda: _s2(url, q)),
        ("https://api.opencitations.net/", lambda: _oc(url)),
        ("https://api.crossref.org/", lambda: _crossref(url)),
    ]
    for prefixo, rota in rotas:
        if url.startswith(prefixo):
            codigo, dados = rota()
            return codigo, json.dumps(dados)
    return 404, "null"


def main(argv: list[str]) -> int:
    """Registra a chamada e imprime a resposta como o `curl` remoto faria."""
    host, remoto = argv[-2], argv[-1]
    url = shlex.split(remoto)[-1]
    registro = Path(os.environ["SSH_FALSO_LOG"])
    with registro.open("a", encoding="utf-8") as saida:
        linha = {"opcoes": argv[:-2], "host": host, "remoto": remoto, "url": url}
        saida.write(json.dumps(linha, ensure_ascii=False) + "\n")
    codigo, corpo = responde(url)
    sys.stdout.write(f"{corpo}\n{codigo}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
