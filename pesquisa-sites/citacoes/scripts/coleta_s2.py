"""Tarefas da coleta no Semantic Scholar e no Google Scholar (fontes de conferência)."""

from __future__ import annotations

import re
import time
import urllib.parse
from typing import Any

from coleta_base import (
    BRUTOS,
    S2,
    chave_titulo,
    grava_json,
    le_json,
    log,
    obra_por_id,
    obras_dk,
    sem_doi_org,
    sufixo,
)
from coleta_rede import _curl, busca, hosts_livres

CAMPOS_CITACAO_S2 = (
    "title,year,venue,publicationVenue,citationCount,externalIds,authors,"
    "publicationTypes"
)
CAMPOS_BUSCA_S2 = "paperId,title,citationCount"
LIMITE_OFFSET_S2 = 9000
SCHOLAR_URL = (
    "https://scholar.google.com/citations?user=JcL8biEAAAAJ&hl=en"
    "&cstart={inicio}&pagesize=100"
)
SCHOLAR_POR_PAGINA = 100
SCHOLAR_MAX_ITENS = 400

Registro = dict[str, Any]


def _busca_titulo_s2(titulo: str, limite: str) -> list[Registro]:
    """Candidatos do S2 cujo título normalizado é igual ao `titulo`."""
    query = urllib.parse.urlencode(
        {"query": titulo[:300], "fields": CAMPOS_BUSCA_S2, "limit": limite}
    )
    dados = busca(f"{S2}/paper/search?{query}", "s2") or {}
    chave = chave_titulo(titulo)
    return [
        c
        for c in dados.get("data") or []
        if chave_titulo(c.get("title") or "") == chave
    ]


def _s2_id(obra: Registro) -> str | None:
    """Identificador do Semantic Scholar para a obra: DOI ou busca por título.

    Args:
        obra: Registro da obra no OpenAlex.

    Returns:
        O `paperId`, ou `None` se não achar.
    """
    doi = sem_doi_org(obra.get("doi"))
    if doi:
        url = f"{S2}/paper/DOI:{urllib.parse.quote(doi)}?fields={CAMPOS_BUSCA_S2}"
        dados = busca(url, "s2")
        if dados and dados.get("paperId"):
            pid: str = dados["paperId"]
            return pid
    titulo = obra.get("title") or ""
    if not titulo:
        return None
    candidatos = _busca_titulo_s2(titulo, "3")
    return candidatos[0]["paperId"] if candidatos else None


def _citacoes_s2(pid: str) -> list[Registro]:
    """Trabalhos que citam o registro `pid` do S2 (paginação por offset)."""
    citantes: list[Registro] = []
    offset: int | None = 0
    while offset is not None and offset < LIMITE_OFFSET_S2:
        url = (
            f"{S2}/paper/{pid}/citations?fields={CAMPOS_CITACAO_S2}"
            f"&limit=1000&offset={offset}"
        )
        dados = busca(url, "s2") or {}
        citantes.extend(c.get("citingPaper") or {} for c in dados.get("data") or [])
        offset = dados.get("next")
    return citantes


def _scholar_cita(obra: Registro) -> bool:
    """Diz se o perfil do Scholar (se já baixado) registra citação da obra.

    Sem o perfil baixado, a resposta é verdadeira (na dúvida, consulta o S2).
    """
    perfil = BRUTOS / "scholar_perfil.json"
    if not perfil.exists():
        return True
    chave = chave_titulo(obra.get("title") or "")
    return any(
        chave_titulo(i["titulo"]) == chave and i["citacoes"] > 0
        for i in le_json(perfil)["itens"]
    )


def _sem_citacao_conhecida(obra: Registro) -> bool:
    """Diz se nem o OpenAlex, nem o OpenCitations, nem o Scholar registram citação.

    Evita consultas ao Semantic Scholar (limite de taxa apertado) para obras
    que nenhuma outra fonte vê citadas.

    Args:
        obra: Registro da obra no OpenAlex.

    Returns:
        Verdadeiro se nenhuma fonte registra citação.
    """
    if obra.get("cited_by_count", 0) > 0:
        return False
    oc = BRUTOS / "oc" / f"{sufixo(obra['id'])}.json"
    if oc.exists() and le_json(oc):
        return False
    return not _scholar_cita(obra)


def tarefa_s2(wid: str) -> None:
    """Citantes segundo o Semantic Scholar (fonte de conferência).

    Args:
        wid: ID do OpenAlex da obra.
    """
    saida = BRUTOS / "s2" / f"{wid}.json"
    if saida.exists():
        return
    obra = obra_por_id(wid)
    if obra is None or _sem_citacao_conhecida(obra):
        grava_json(saida, {"paperId": None, "citantes": [], "pulado": obra is not None})
        return
    pid = _s2_id(obra)
    citantes = _citacoes_s2(pid) if pid else []
    log(f"{wid}: S2 {pid} com {len(citantes)} citantes")
    grava_json(saida, {"paperId": pid, "citantes": citantes})


def _sem_repetidos(antigos: list[Registro], novos: list[Registro]) -> list[Registro]:
    """Citantes `antigos` cujo `paperId` não aparece entre os `novos`."""
    vistos = {c.get("paperId") for c in novos}
    return [c for c in antigos if c.get("paperId") not in vistos]


def _registro_maior(titulo: str, atual: Registro) -> str | None:
    """Outro registro do S2, de título idêntico, com mais citações que o atual.

    Args:
        titulo: Título da obra.
        atual: Conteúdo gravado por `tarefa_s2`.

    Returns:
        O `paperId` do registro mais citado, se for outro e tiver mais
        citações que os citantes já coletados; senão, `None`.
    """
    candidatos = _busca_titulo_s2(titulo, "10")
    melhor = max(candidatos, key=lambda c: c.get("citationCount") or 0, default=None)
    if not melhor or melhor["paperId"] == atual.get("paperId"):
        return None
    if (melhor.get("citationCount") or 0) <= len(atual.get("citantes") or []):
        return None
    pid: str = melhor["paperId"]
    return pid


def tarefa_s2_reforco(wid: str) -> None:
    """Procura pelo título um registro do S2 com mais citações que o achado pelo DOI.

    O S2 às vezes divide um trabalho em registros diferentes (o DOI cai num
    registro com poucas citações); vale o registro de título idêntico com
    mais citações.

    Args:
        wid: ID do OpenAlex da obra.
    """
    arq = BRUTOS / "s2" / f"{wid}.json"
    marca = BRUTOS / "s2" / f"{wid}.reforco"
    if marca.exists() or not arq.exists():
        return
    atual = le_json(arq)
    obra = next(o for o in obras_dk() if sufixo(o["id"]) == wid)
    melhor = _registro_maior(obra.get("title") or "", atual)
    if melhor:
        citantes = _citacoes_s2(melhor)
        log(
            f"{wid}: registro S2 {melhor} com {len(citantes)} citantes "
            f"substitui {atual.get('paperId')}"
        )
        citantes += _sem_repetidos(atual.get("citantes") or [], citantes)
        novo = {
            "paperId": melhor,
            "paperId_doi": atual.get("paperId"),
            "citantes": citantes,
        }
        grava_json(arq, novo)
    marca.touch()


def _pagina_scholar(url: str) -> tuple[int, str]:
    """Pede a página do Scholar a cada host livre até vir a tabela de itens."""
    codigo, corpo = 0, ""
    for host in hosts_livres("scholar"):
        codigo, corpo = _curl(host, url)
        if codigo == 200 and "gsc_a_tr" in corpo:
            break
        time.sleep(5)
    return codigo, corpo


def _numero(achado: re.Match[str] | None) -> int | None:
    """Inteiro do primeiro grupo da expressão, ou `None` se vazio ou ausente."""
    return int(achado.group(1)) if achado and achado.group(1) else None


def _item_scholar(linha: str) -> Registro:
    """Título, citações, ano e ID de citações de uma linha da tabela do Scholar."""
    titulo = re.search(r'class="gsc_a_at">(.*?)</a>', linha, re.S)
    cit = re.search(r'class="gsc_a_ac gs_ibl"[^>]*>(\d*)</a>', linha)
    ano = re.search(r'class="gsc_a_h gsc_a_hc gs_ibl">(\d*)<', linha)
    cites = re.search(r"cites=([\d,]+)", linha)
    return {
        "titulo": re.sub(r"<[^>]+>", "", titulo.group(1)) if titulo else "",
        "citacoes": _numero(cit) or 0,
        "ano": _numero(ano),
        "cites_id": cites.group(1) if cites else "",
    }


def _resumo_scholar(primeira: str) -> dict[str, int]:
    """Citações, índice h e índice i10 da tabela de resumo do perfil."""
    tabela = re.findall(r'<td class="gsc_rsb_std">(\d+)</td>', primeira)
    if len(tabela) < 6:
        return {}
    return {"citacoes": int(tabela[0]), "h": int(tabela[2]), "i10": int(tabela[4])}


def tarefa_scholar() -> None:
    """Perfil do Google Scholar: citações por item (listagem paginada)."""
    saida = BRUTOS / "scholar_perfil.json"
    if saida.exists():
        return
    itens: list[Registro] = []
    paginas: list[str] = []
    for inicio in range(0, SCHOLAR_MAX_ITENS, SCHOLAR_POR_PAGINA):
        codigo, corpo = _pagina_scholar(SCHOLAR_URL.format(inicio=inicio))
        if codigo != 200:
            log(f"Scholar recusou a página {inicio} (HTTP {codigo})")
            break
        paginas.append(corpo)
        linhas = re.findall(r'<tr class="gsc_a_tr">(.*?)</tr>', corpo, re.S)
        itens.extend(_item_scholar(linha) for linha in linhas)
        if len(linhas) < SCHOLAR_POR_PAGINA:
            break
    resumo = _resumo_scholar(paginas[0]) if paginas else {}
    log(f"Scholar: {len(itens)} itens, resumo {resumo}")
    grava_json(saida, {"resumo": resumo, "itens": itens})
