"""Caminhos, constantes e utilidades comuns às tarefas da coleta."""

from __future__ import annotations

import json
import os
import re
import sys
import time
import unicodedata
from pathlib import Path
from typing import Any

RAIZ = Path(__file__).resolve().parent.parent
DADOS = RAIZ / "dados"
BRUTOS = DADOS / "brutos"
CACHE = DADOS / "cache"
ESTADO_HOSTS = DADOS / "hosts.json"
FILA = (
    Path(os.environ.get("FILA_BASE", str(Path.home() / "filas" / "citacoes-dk")))
    / "fila"
)

AUTORES_DK = ("A5088960174", "A5085770334")
HOSTS = ("l08", "l13", "l06", "l07", "l09", "l12", "l01", "gama")
OA = "https://api.openalex.org"
S2 = "https://api.semanticscholar.org/graph/v1"
CAMPOS_CITANTE = ",".join(
    [
        "id",
        "doi",
        "title",
        "publication_year",
        "publication_date",
        "type",
        "language",
        "cited_by_count",
        "authorships",
        "primary_location",
        "counts_by_year",
        "primary_topic",
        "referenced_works_count",
    ]
)
TAM_LOTE_IND = 50
SAIDA_TEMPORARIA = 75


def grava_json(caminho: Path, dados: Any) -> None:
    """Grava JSON de forma atômica (arquivo `.part` e depois rename).

    Args:
        caminho: Arquivo de destino; as pastas são criadas se faltarem.
        dados: Valor serializável em JSON.
    """
    caminho.parent.mkdir(parents=True, exist_ok=True)
    parte = caminho.with_suffix(caminho.suffix + ".part")
    parte.write_text(json.dumps(dados, ensure_ascii=False), encoding="utf-8")
    parte.replace(caminho)


def le_json(caminho: Path) -> Any:
    """Lê um JSON gravado por `grava_json`.

    Args:
        caminho: Arquivo a ler.

    Returns:
        O valor decodificado.
    """
    return json.loads(caminho.read_text(encoding="utf-8"))


def sufixo(url: str | None) -> str:
    """Última parte de uma URL do OpenAlex (o ID).

    Args:
        url: URL completa ou `None`.

    Returns:
        O trecho depois da última barra (vazio para `None`).
    """
    return (url or "").rstrip("/").rsplit("/", 1)[-1]


def sem_doi_org(doi: str | None) -> str:
    """DOI sem o prefixo `https://doi.org/`.

    Args:
        doi: DOI como o OpenAlex o devolve, ou `None`.

    Returns:
        O DOI puro (vazio para `None`).
    """
    return (doi or "").replace("https://doi.org/", "")


def chave_titulo(titulo: str) -> str:
    """Título normalizado: sem acentos, sem pontuação, minúsculo.

    Args:
        titulo: Título original.

    Returns:
        A chave usada para comparar títulos.
    """
    sem = unicodedata.normalize("NFKD", titulo or "")
    sem = "".join(c for c in sem if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", " ", sem).strip()


def enfileira(item: str) -> None:
    """Cria um item novo na fila, se ainda não existir em nenhum estado.

    Args:
        item: Nome do item (ex.: `20_cit_W123`).
    """
    for estado in ("pendente", "rodando", "feito", "falha"):
        if (FILA / estado / item).exists():
            return
    (FILA / "pendente").mkdir(parents=True, exist_ok=True)
    (FILA / "pendente" / item).touch()


def falhou_de_vez(item: str) -> bool:
    """Diz se o item da fila esgotou as tentativas.

    Args:
        item: Nome do item.

    Returns:
        Verdadeiro se o item está na pasta `falha` da fila.
    """
    return (FILA / "falha" / item).exists()


def log(msg: str) -> None:
    """Mensagem com data e hora na saída de erro (vai para o log do item).

    Args:
        msg: Texto da mensagem.
    """
    instante = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    print(instante, msg, file=sys.stderr, flush=True)


def adia(msg: str | None = None) -> None:
    """Encerra a tarefa com 75 (causa externa, não conta tentativa).

    Args:
        msg: Motivo registrado no log antes de sair, se houver.

    Raises:
        SystemExit: Sempre, com o código 75.
    """
    if msg:
        log(msg)
    sys.exit(SAIDA_TEMPORARIA)


def obras_dk() -> list[dict[str, Any]]:
    """Obras de Diego Kreutz já baixadas; sai com 75 se ainda não existem.

    Returns:
        A lista de obras do OpenAlex gravada pela tarefa `obras`.
    """
    arq = BRUTOS / "obras_oa.json"
    if not arq.exists():
        adia("obras ainda não baixadas")
    obras: list[dict[str, Any]] = le_json(arq)
    return obras


def obra_por_id(wid: str) -> dict[str, Any] | None:
    """Obra de Diego Kreutz com o ID dado, ou `None`.

    Args:
        wid: ID do OpenAlex (ex.: `W123`).

    Returns:
        O registro da obra, se existir.
    """
    return next((o for o in obras_dk() if sufixo(o["id"]) == wid), None)
