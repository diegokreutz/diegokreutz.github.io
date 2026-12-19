"""Acesso à rede da coleta: rodízio de hosts, cota, cache em disco e paginação.

As consultas passam pelos hosts liberados (via `ssh` e `curl` remoto), porque
cada IP tem a própria cota diária gratuita do OpenAlex. O cache fica em
`dados/cache/<serviço>/<sha256 da URL>.json` e é chaveado pela URL exata.
"""

from __future__ import annotations

import contextlib
import fcntl
import hashlib
import json
import os
import random
import shlex
import subprocess
import time
import urllib.parse
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from coleta_base import CACHE, ESTADO_HOSTS, HOSTS, OA, grava_json, le_json, log

ERROS_DEFINITIVOS = (400, 401, 403)
ERROS_PASSAGEIROS = (0, 429, 500, 502, 503, 504)
SSH_SEM_CONEXAO = 255
LIMITE_PAGINACAO = 10000
_SEGUE = object()


class SemCotaError(Exception):
    """Nenhum host disponível agora (cota esgotada ou rede fora)."""


class GrandeDemaisError(Exception):
    """Consulta com mais de 10 mil resultados (limite da paginação por página)."""


@dataclass(frozen=True)
class Resposta:
    """Resposta de um GET feito por um host.

    Attributes:
        host: Máquina que fez o pedido.
        codigo: Código HTTP (0 quando não houve resposta).
        corpo: Corpo da resposta.
    """

    host: str
    codigo: int
    corpo: str


def _estado_hosts(alterar: dict[str, float] | None = None) -> dict[str, float]:
    """Lê (e opcionalmente atualiza) o mapa host -> instante em que a cota volta.

    Args:
        alterar: Entradas `serviço:host` a gravar, se houver.

    Returns:
        O mapa atual, já com as alterações.
    """
    ESTADO_HOSTS.parent.mkdir(parents=True, exist_ok=True)
    with ESTADO_HOSTS.with_suffix(".lock").open("w", encoding="utf-8") as trava:
        fcntl.flock(trava, fcntl.LOCK_EX)
        atual: dict[str, float] = le_json(ESTADO_HOSTS) if ESTADO_HOSTS.exists() else {}
        if alterar:
            atual.update(alterar)
            grava_json(ESTADO_HOSTS, atual)
        return atual


def hosts_livres(servico: str) -> list[str]:
    """Hosts cuja cota do serviço não está esgotada, em ordem aleatória.

    Args:
        servico: Nome do serviço (`oa`, `s2`, `oc`, `crossref`, `scholar`).

    Returns:
        Os hosts livres, embaralhados.
    """
    agora = time.time()
    estado = _estado_hosts()
    livres = [h for h in HOSTS if estado.get(f"{servico}:{h}", 0) <= agora]
    random.shuffle(livres)
    return livres


def _curl(host: str, url: str) -> tuple[int, str]:
    """Faz GET pela máquina `host` e devolve (código HTTP, corpo).

    Tempo esgotado e falha de conexão do `ssh` (código 255) viram código 0,
    tratado por `busca` como falha passageira do host.

    Args:
        host: Alias `ssh` da máquina.
        url: Endereço a pedir.

    Returns:
        O código HTTP (0 sem resposta) e o corpo.
    """
    remoto = (
        "curl -s -m 90 -A citacoes-pesquisa/1.0 -w '\\n%{http_code}' "
        + shlex.quote(url)
    )
    cmd = ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=10"]
    cmd += ["-o", "ServerAliveInterval=15", host, remoto]
    env = dict(os.environ, SSH_AUTH_SOCK="")
    try:
        saida = subprocess.run(  # noqa: S603 (URL passa por shlex.quote)
            cmd, capture_output=True, timeout=150, env=env, check=False
        )
    except subprocess.TimeoutExpired:
        return 0, ""
    if saida.returncode == SSH_SEM_CONEXAO:
        erro = saida.stderr.decode("utf-8", "replace").strip()
        log(f"ssh para {host} falhou: {erro[-200:]}")
        return 0, ""
    try:
        texto = saida.stdout.decode("utf-8")
    except UnicodeDecodeError:
        texto = saida.stdout.decode("latin-1")
    corpo, _, codigo = texto.rpartition("\n")
    return (int(codigo) if codigo.strip().isdigit() else 0), corpo


def _arquivo_cache(url: str, servico: str) -> Path:
    """Arquivo de cache da URL: `dados/cache/<serviço>/<sha256 da URL>.json`."""
    return CACHE / servico / (hashlib.sha256(url.encode()).hexdigest() + ".json")


def _conclui(arq: Path, url: str, resp: Resposta) -> Any:
    """Dados finais da resposta, ou `_SEGUE` se é preciso tentar de novo.

    Args:
        arq: Arquivo de cache da URL.
        url: Endereço pedido (para o log).
        resp: Resposta recebida.

    Returns:
        O JSON da resposta (`None` para 404) ou `_SEGUE`.

    Raises:
        RuntimeError: Em 400, 401 e 403, respostas definitivas.
    """
    if resp.codigo == 200:
        try:
            dados = json.loads(resp.corpo)
        except json.JSONDecodeError:
            return _SEGUE
        grava_json(arq, dados)
        return dados
    if resp.codigo in ERROS_DEFINITIVOS:
        log(f"HTTP {resp.codigo} em {url[:160]}: {resp.corpo[:200]}")
        raise RuntimeError(f"HTTP {resp.codigo}")
    if resp.codigo == 404:
        grava_json(arq, None)
        return None
    return _SEGUE


def _marca_cota_diaria(servico: str, resp: Resposta) -> None:
    """Registra o host como sem cota até o instante que a API informar."""
    espera = 3600.0
    with contextlib.suppress(json.JSONDecodeError, AttributeError):
        espera = float(json.loads(resp.corpo).get("retryAfter", espera))
    log(f"cota diária esgotada em {resp.host}; volta em {espera / 3600:.1f} h")
    _estado_hosts({f"{servico}:{resp.host}": time.time() + espera})


def _apos_falha(servico: str, url: str, resp: Resposta, falhas: int) -> int:
    """Trata uma resposta sem dados e devolve a nova contagem de falhas.

    Cota diária esgotada não conta falha (o host sai do rodízio); host sem
    resposta sai do rodízio por 5 minutos; falhas passageiras esperam com
    recuo exponencial e as demais, 5 segundos.

    Args:
        servico: Nome do serviço.
        url: Endereço pedido (para o log).
        resp: Resposta recebida.
        falhas: Falhas seguidas até aqui.

    Returns:
        A contagem de falhas atualizada.
    """
    falhas += 1
    if resp.codigo == 429 and "daily_budget" in resp.corpo:
        _marca_cota_diaria(servico, resp)
        return falhas - 1
    if resp.codigo in ERROS_PASSAGEIROS:
        if resp.codigo == 0:
            _estado_hosts({f"{servico}:{resp.host}": time.time() + 300})
        time.sleep(min(60, 2 ** min(falhas, 6)))
        return falhas
    log(f"HTTP {resp.codigo} em {url[:160]}: {resp.corpo[:200]}")
    time.sleep(5)
    return falhas


def busca(url: str, servico: str = "oa", tentativas: int = 12) -> Any:
    """GET com cache em disco, rodízio de hosts e espera em limite de taxa.

    Args:
        url: Endereço a pedir (também é a chave do cache).
        servico: Nome do serviço, que separa cache e cota.
        tentativas: Falhas seguidas aceitas antes de desistir.

    Returns:
        O JSON da resposta, ou `None` para 404.

    Raises:
        SemCotaError: Sem host com cota, ou falhas seguidas demais.
    """
    arq = _arquivo_cache(url, servico)
    if arq.exists():
        return le_json(arq)
    falhas = 0
    while falhas < tentativas:
        livres = hosts_livres(servico)
        if not livres:
            raise SemCotaError(f"nenhum host com cota para {servico}")
        host = livres[0]
        resp = Resposta(host, *_curl(host, url))
        dados = _conclui(arq, url, resp)
        if dados is not _SEGUE:
            return dados
        if resp.codigo == 200:
            falhas += 1
        else:
            falhas = _apos_falha(servico, url, resp, falhas)
    raise SemCotaError(f"falhas seguidas em {url[:160]}")


def url_oa(recurso: str, query: dict[str, str], seguros: str = ":|,") -> str:
    """URL de consulta ao OpenAlex, com os parâmetros na ordem dada.

    Args:
        recurso: Coleção (`works`, `institutions`).
        query: Parâmetros, na ordem em que entram na URL.
        seguros: Caracteres que não são codificados.

    Returns:
        A URL completa.
    """
    return f"{OA}/{recurso}?{urllib.parse.urlencode(query, safe=seguros)}"


def oa_paginas(filtro: str, select: str) -> list[dict[str, Any]]:
    """Todas as páginas de uma consulta /works do OpenAlex (paginação por página).

    Sem chave de API o OpenAlex não aceita cursor; a paginação por página vai
    até 10 mil resultados, e acima disso a consulta precisa ser dividida.

    Args:
        filtro: Valor do parâmetro `filter`.
        select: Campos pedidos.

    Returns:
        Todos os resultados da consulta.

    Raises:
        GrandeDemaisError: Se a consulta passa de 10 mil resultados.
    """
    resultados: list[dict[str, Any]] = []
    pagina, total = 1, None
    while total is None or len(resultados) < total:
        query = {
            "filter": filtro,
            "per-page": "200",
            "page": str(pagina),
            "select": select,
        }
        dados = busca(url_oa("works", query))
        if not dados:
            break
        total = (dados.get("meta") or {}).get("count") or 0
        if total > LIMITE_PAGINACAO:
            raise GrandeDemaisError(f"{total} resultados para {filtro[:80]}")
        lote = dados.get("results") or []
        if not lote:
            break
        resultados.extend(lote)
        pagina += 1
    return resultados
