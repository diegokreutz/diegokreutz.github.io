"""Testes da coleta sem rede: mesmas URLs, mesmos arquivos e mesmo conteúdo.

A coleta inteira roda numa cópia temporária da árvore, com um `ssh` falso no
`PATH` (`tests/ssh_falso.py`) que registra cada pedido e devolve respostas
fixas. O resultado (código de saída, mensagens sem data e hora, URLs pedidas,
arquivos gravados em `dados/` e itens criados na fila) é comparado com a
referência `tests/dados/referencia_coleta.json`, gerada com o código anterior
à reorganização em módulos. Para gerar a referência de novo, rode com
`GERA_REFERENCIA_COLETA=1`.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

import pytest

# as fixtures do pytest entram como parâmetros de mesmo nome
# pylint: disable=redefined-outer-name

PASTA_SCRIPTS = Path(__file__).resolve().parents[1]
PASTA_TESTES = Path(__file__).resolve().parent
REFERENCIA = PASTA_TESTES / "dados" / "referencia_coleta.json"

PASSOS: list[list[str]] = [
    [],
    ["desconhecido"],
    ["citantes", "W1"],
    ["obras"],
    ["obras"],
    ["citantes", "W1"],
    ["citantes", "W3"],
    ["citantes", "W1"],
    ["instituicoes", "2"],
    ["planeja"],
    ["ocmeta"],
    ["oc", "W1"],
    ["oc", "W2"],
    ["oc", "W3"],
    ["scholar"],
    ["s2", "W1"],
    ["s2", "W2"],
    ["s2", "W3"],
    ["s2", "W4"],
    ["s2", "W9"],
    ["s2reforco", "W1"],
    ["s2reforco", "W3"],
    ["s2reforco", "W1"],
    ["s2reforco", "W4"],
    ["ocmeta"],
    ["instituicoes"],
    ["instituicoes", "2"],
    ["planeja"],
    ["indiretas", "0000"],
    ["indiretas", "0000"],
]

DATA_HORA = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z ", re.M)


def _prepara(base: Path) -> dict[str, str]:
    """Monta a árvore temporária, o `ssh` falso e o ambiente da execução."""
    scripts = base / "projeto" / "scripts"
    scripts.mkdir(parents=True)
    for arq in PASTA_SCRIPTS.glob("coleta*.py"):
        shutil.copy(arq, scripts / arq.name)
    binarios = base / "bin"
    binarios.mkdir()
    ssh = binarios / "ssh"
    falso = PASTA_TESTES / "ssh_falso.py"
    ssh.write_text(
        f'#!/bin/sh\nexec "{sys.executable}" -B "{falso}" "$@"\n', encoding="utf-8"
    )
    ssh.chmod(0o755)
    return dict(
        os.environ,
        PATH=f"{binarios}{os.pathsep}{os.environ.get('PATH', '')}",
        FILA_BASE=str(base / "fila-base"),
        SSH_FALSO_LOG=str(base / "ssh.log"),
        PYTHONDONTWRITEBYTECODE="1",
    )


def _pedidos(registro: Path, ja_lidos: int) -> tuple[list[dict[str, Any]], int]:
    """Pedidos novos do `ssh` falso desde a última leitura (sem o host)."""
    if not registro.exists():
        return [], ja_lidos
    linhas = registro.read_text(encoding="utf-8").splitlines()
    novos = [json.loads(linha) for linha in linhas[ja_lidos:]]
    for pedido in novos:
        pedido.pop("host")
    return novos, len(linhas)


def _arvore(pasta: Path) -> dict[str, str]:
    """Conteúdo de todos os arquivos sob `pasta`, pelo caminho relativo."""
    if not pasta.exists():
        return {}
    return {
        str(arq.relative_to(pasta)): arq.read_text(encoding="utf-8")
        for arq in sorted(pasta.rglob("*"))
        if arq.is_file() and arq.name != "hosts.lock"
    }


def executa_coleta(base: Path) -> dict[str, Any]:
    """Roda todos os passos e devolve o registro completo do que aconteceu."""
    env = _prepara(base)
    coleta = base / "projeto" / "scripts" / "coleta.py"
    registro = base / "ssh.log"
    lidos = 0
    passos = []
    for args in PASSOS:
        proc = subprocess.run(  # noqa: S603 (comando fixo do próprio teste)
            [sys.executable, "-B", str(coleta), *args],
            capture_output=True,
            text=True,
            env=env,
            timeout=120,
            check=False,
        )
        pedidos, lidos = _pedidos(registro, lidos)
        passos.append(
            {
                "args": args,
                "rc": proc.returncode,
                "stdout": proc.stdout,
                "stderr": DATA_HORA.sub("", proc.stderr),
                "pedidos": pedidos,
            }
        )
    return {
        "passos": passos,
        "dados": _arvore(base / "projeto" / "dados"),
        "fila": sorted(_arvore(base / "fila-base")),
    }


@pytest.fixture(scope="module")
def resultado(tmp_path_factory: pytest.TempPathFactory) -> dict[str, Any]:
    """Execução única da coleta inteira, compartilhada pelos testes."""
    obtido = executa_coleta(tmp_path_factory.mktemp("coleta"))
    if os.environ.get("GERA_REFERENCIA_COLETA") == "1":
        REFERENCIA.parent.mkdir(parents=True, exist_ok=True)
        REFERENCIA.write_text(
            json.dumps(obtido, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
        )
    return obtido


@pytest.fixture(scope="module")
def referencia() -> dict[str, Any]:
    """Registro gravado com o código original da coleta."""
    dados: dict[str, Any] = json.loads(REFERENCIA.read_text(encoding="utf-8"))
    return dados


def test_mesmas_urls_e_comandos_remotos_em_cada_passo(resultado, referencia):
    """Cada subcomando pede as mesmas URLs, na mesma ordem e com o mesmo `curl`."""
    for obtido, esperado in zip(resultado["passos"], referencia["passos"], strict=True):
        assert obtido["args"] == esperado["args"]
        assert obtido["pedidos"] == esperado["pedidos"], obtido["args"]


def test_mesmos_codigos_de_saida_e_mensagens(resultado, referencia):
    """Códigos de saída (0, 2 e 75), ajuda e mensagens do log são os mesmos."""
    for obtido, esperado in zip(resultado["passos"], referencia["passos"], strict=True):
        assert obtido["rc"] == esperado["rc"], obtido["args"]
        assert obtido["stdout"] == esperado["stdout"], obtido["args"]
        assert obtido["stderr"] == esperado["stderr"], obtido["args"]


def test_mesmos_arquivos_brutos_e_de_cache(resultado, referencia):
    """Os arquivos em `dados/brutos` e `dados/cache` têm os mesmos nomes e conteúdo."""
    assert sorted(resultado["dados"]) == sorted(referencia["dados"])
    for nome, conteudo in referencia["dados"].items():
        assert resultado["dados"][nome] == conteudo, nome


def test_mesmos_itens_na_fila(resultado, referencia):
    """A coleta enfileira os mesmos itens."""
    assert resultado["fila"] == referencia["fila"]


def test_referencia_cobre_todas_as_fontes(referencia):
    """A referência passa por OpenAlex, S2, OpenCitations, Crossref e Scholar."""
    urls = [p["url"] for passo in referencia["passos"] for p in passo["pedidos"]]
    for prefixo in (
        "https://api.openalex.org/works?",
        "https://api.openalex.org/authors/",
        "https://api.openalex.org/institutions?",
        "https://api.semanticscholar.org/graph/v1/paper/",
        "https://api.opencitations.net/",
        "https://api.crossref.org/",
        "https://scholar.google.com/",
    ):
        assert any(u.startswith(prefixo) for u in urls), prefixo
    assert {p["rc"] for p in referencia["passos"]} == {0, 2, 75}
