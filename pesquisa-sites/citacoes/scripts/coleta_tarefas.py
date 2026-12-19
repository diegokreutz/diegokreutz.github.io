"""Tarefas da coleta no OpenAlex, no OpenCitations e no Crossref.

Cada tarefa é idempotente: confere se a saída já existe e grava de forma
atômica no fim. Quando depende de outra tarefa ainda não concluída, sai com
75 (causa externa, não conta tentativa).
"""

from __future__ import annotations

import urllib.parse
from typing import Any

from coleta_base import (
    AUTORES_DK,
    BRUTOS,
    CAMPOS_CITANTE,
    OA,
    TAM_LOTE_IND,
    adia,
    enfileira,
    falhou_de_vez,
    grava_json,
    le_json,
    log,
    obra_por_id,
    obras_dk,
    sem_doi_org,
    sufixo,
)
from coleta_rede import GrandeDemaisError, busca, oa_paginas, url_oa

CAMPOS_OBRA = (
    "id,doi,title,publication_year,type,cited_by_count,authorships,"
    "primary_location,counts_by_year,ids"
)
CAMPOS_INSTITUICAO = (
    "id,display_name,ror,country_code,type,geo,homepage_url,works_count,cited_by_count"
)
TAM_LOTE_OA = 50
TAM_LOTE_DOI = 40
FAIXAS_ANO = (
    "publication_year:<2020",
    "publication_year:2020-2022",
    "publication_year:>2022",
)

Registro = dict[str, Any]


def _enfileira_seguintes(obras: list[Registro]) -> None:
    """Enfileira as coletas que dependem da lista de obras."""
    for obra in obras:
        wid = sufixo(obra["id"])
        if obra.get("cited_by_count", 0) > 0:
            enfileira(f"20_cit_{wid}")
        enfileira(f"40_s2_{wid}")
        if obra.get("doi"):
            enfileira(f"15_oc_{wid}")
    for item in (
        "25_ocmeta",
        "26_instituicoes2",
        "30_instituicoes",
        "35_scholar",
        "27_planeja",
    ):
        enfileira(item)


def tarefa_obras() -> None:
    """Trabalhos de Diego Kreutz no OpenAlex; enfileira a coleta dos citantes."""
    saida = BRUTOS / "obras_oa.json"
    if not saida.exists():
        filtro = "author.id:" + "|".join(AUTORES_DK)
        obras = oa_paginas(filtro, CAMPOS_OBRA)
        autores = [busca(f"{OA}/authors/{a}") for a in AUTORES_DK]
        grava_json(BRUTOS / "autores_dk.json", autores)
        grava_json(saida, obras)
    obras = le_json(saida)
    log(f"{len(obras)} obras")
    _enfileira_seguintes(obras)


def tarefa_citantes(wid: str) -> None:
    """Todos os trabalhos que citam a obra `wid`.

    Args:
        wid: ID do OpenAlex da obra.
    """
    saida = BRUTOS / "citantes" / f"{wid}.json"
    if saida.exists():
        return
    obras_dk()
    citantes = oa_paginas(f"cites:{wid}", CAMPOS_CITANTE)
    log(f"{wid}: {len(citantes)} citantes")
    grava_json(saida, citantes)


def citantes_prontos() -> dict[str, list[Registro]]:
    """Citantes de todas as obras; sai com 75 se alguma coleta não terminou.

    Returns:
        Mapa ID da obra -> lista de citantes do OpenAlex.
    """
    faltam = []
    todos: dict[str, list[Registro]] = {}
    for obra in obras_dk():
        wid = sufixo(obra["id"])
        if obra.get("cited_by_count", 0) <= 0:
            continue
        arq = BRUTOS / "citantes" / f"{wid}.json"
        if arq.exists():
            todos[wid] = le_json(arq)
        elif falhou_de_vez(f"20_cit_{wid}"):
            log(f"citantes de {wid} falharam de vez; seguindo sem eles")
        else:
            faltam.append(wid)
    if faltam:
        adia(f"faltam citantes de {len(faltam)} obras")
    return todos


def _ids_instituicoes(obras: list[Registro], existentes: dict[str, Any]) -> list[str]:
    """IDs, em ordem, das instituições das obras que ainda não têm detalhes."""
    ids: set[str] = set()
    for obra in obras:
        for aut in obra.get("authorships") or []:
            for inst in aut.get("institutions") or []:
                if inst.get("id") and sufixo(inst["id"]) not in existentes:
                    ids.add(sufixo(inst["id"]))
    return sorted(ids)


def _detalha_instituicoes(ids: list[str]) -> dict[str, Registro]:
    """Detalhes do OpenAlex das instituições dadas, em lotes de 50."""
    detalhes: dict[str, Registro] = {}
    for i in range(0, len(ids), TAM_LOTE_OA):
        query = {
            "filter": "openalex_id:" + "|".join(ids[i : i + TAM_LOTE_OA]),
            "per-page": "50",
            "select": CAMPOS_INSTITUICAO,
        }
        dados = busca(url_oa("institutions", query))
        for inst in (dados or {}).get("results") or []:
            detalhes[sufixo(inst["id"])] = inst
    return detalhes


def _citantes_oc_meta() -> list[Registro] | None:
    """Citantes do OpenAlex trazidos pelo OpenCitations, para a etapa 2.

    Returns:
        A lista, ou `None` se a coleta dos metadados falhou de vez (a etapa
        2 termina sem fazer nada). Sai com 75 se ela ainda não terminou.
    """
    meta = BRUTOS / "oc_meta.json"
    if not meta.exists():
        if falhou_de_vez("25_ocmeta"):
            return None
        adia()
    extras: list[Registro] = le_json(meta)["openalex"]
    return extras


def tarefa_instituicoes(etapa: str = "1") -> None:
    """Detalhes (cidade, país, coordenadas, tipo) de cada instituição citante.

    A etapa 2 completa o arquivo com as instituições dos citantes que só o
    OpenCitations trouxe.

    Args:
        etapa: `1` (citantes do OpenAlex) ou `2` (inclui os do OpenCitations).
    """
    saida = BRUTOS / "instituicoes.json"
    if etapa == "1" and saida.exists():
        return
    obras = [o for lista in citantes_prontos().values() for o in lista]
    if etapa == "2":
        extras = _citantes_oc_meta()
        if extras is None:
            return
        obras += extras
    existentes: dict[str, Registro] = le_json(saida) if saida.exists() else {}
    ordenados = _ids_instituicoes(obras, existentes)
    detalhes: dict[str, Registro] = dict(existentes)
    detalhes.update(_detalha_instituicoes(ordenados))
    log(f"{len(detalhes)} de {len(ordenados)} instituições detalhadas")
    grava_json(saida, detalhes)


def tarefa_oc(wid: str) -> None:
    """Citantes segundo o OpenCitations (índice aberto, por DOI).

    Args:
        wid: ID do OpenAlex da obra.
    """
    saida = BRUTOS / "oc" / f"{wid}.json"
    if saida.exists():
        return
    doi = sem_doi_org((obra_por_id(wid) or {}).get("doi"))
    lista: list[Registro] = []
    if doi:
        url = f"https://api.opencitations.net/index/v2/citations/doi:{doi}"
        for reg in busca(url, "oc") or []:
            partes = (reg.get("citing") or "").split()
            ids = dict(p.split(":", 1) for p in partes if ":" in p)
            lista.append(
                {"doi": ids.get("doi", "").lower(), "openalex": ids.get("openalex", "")}
            )
    log(f"{wid}: OpenCitations {len(lista)} citantes")
    grava_json(saida, lista)


def _ja_conhecidos() -> tuple[set[str], set[str]]:
    """IDs do OpenAlex e DOIs dos citantes já coletados pelo OpenAlex."""
    conhecidos: set[str] = set()
    dois: set[str] = set()
    for lista in citantes_prontos().values():
        for o in lista:
            conhecidos.add(sufixo(o["id"]))
            if o.get("doi"):
                dois.add(sem_doi_org(o["doi"]).lower())
    return conhecidos, dois


def _espera_opencitations() -> None:
    """Sai com 75 se falta a coleta do OpenCitations de alguma obra com DOI."""
    faltam = []
    for obra in obras_dk():
        wid = sufixo(obra["id"])
        pronto = (BRUTOS / "oc" / f"{wid}.json").exists()
        if obra.get("doi") and not pronto and not falhou_de_vez(f"15_oc_{wid}"):
            faltam.append(wid)
    if faltam:
        adia(f"faltam OpenCitations de {len(faltam)} obras")


def _novos_do_oc(conhecidos: set[str], dois: set[str]) -> tuple[set[str], set[str]]:
    """IDs do OpenAlex e DOIs que só o OpenCitations conhece."""
    novos_oa: set[str] = set()
    novos_doi: set[str] = set()
    for arq in (BRUTOS / "oc").glob("*.json"):
        for reg in le_json(arq):
            if reg["openalex"] and reg["openalex"] not in conhecidos:
                novos_oa.add(reg["openalex"])
            elif not reg["openalex"] and reg["doi"] and reg["doi"] not in dois:
                novos_doi.add(reg["doi"])
    return novos_oa, novos_doi


def _works_por_id(ids: list[str]) -> list[Registro]:
    """Registros do OpenAlex dos IDs dados, em lotes de 50."""
    registros: list[Registro] = []
    for i in range(0, len(ids), TAM_LOTE_OA):
        query = {
            "filter": "openalex_id:" + "|".join(ids[i : i + TAM_LOTE_OA]),
            "per-page": "50",
            "select": CAMPOS_CITANTE,
        }
        registros.extend((busca(url_oa("works", query)) or {}).get("results") or [])
    return registros


def _works_por_doi(dois: list[str]) -> tuple[list[Registro], list[str]]:
    """Registros do OpenAlex dos DOIs dados, em lotes de 40.

    Returns:
        Os registros achados e os DOIs que o OpenAlex não conhece.
    """
    registros: list[Registro] = []
    sem_oa: list[str] = []
    for i in range(0, len(dois), TAM_LOTE_DOI):
        parte = dois[i : i + TAM_LOTE_DOI]
        query = {
            "filter": "doi:" + "|".join(parte),
            "per-page": "50",
            "select": CAMPOS_CITANTE,
        }
        lote = (busca(url_oa("works", query, ":|,/")) or {}).get("results") or []
        registros.extend(lote)
        vistos = {sem_doi_org(r.get("doi")).lower() for r in lote}
        sem_oa.extend(d for d in parte if d not in vistos)
    return registros, sem_oa


def _autores_crossref(autores: list[Registro]) -> Registro:
    """Nomes e afiliações dos autores de um registro do Crossref."""
    return {
        "authors": [
            " ".join(filter(None, [a.get("given"), a.get("family")])) for a in autores
        ],
        "affiliations": [
            [af.get("name") for af in a.get("affiliation") or []] for a in autores
        ],
    }


def _ano_crossref(m: Registro) -> Any:
    """Ano de publicação (`issued`) de um registro do Crossref, ou `None`."""
    return ((m.get("issued") or {}).get("date-parts") or [[None]])[0][0]


def _resumo_crossref(doi: str, m: Registro) -> Registro:
    """Campos usados pela consolidação, tirados da mensagem do Crossref."""
    return {
        "doi": doi,
        "title": " ".join(m.get("title") or []),
        "year": _ano_crossref(m),
        "venue": " ".join(m.get("container-title") or []),
        "type": m.get("type") or "",
        "publisher": m.get("publisher") or "",
        "citations": m.get("is-referenced-by-count") or 0,
        **_autores_crossref(m.get("author") or []),
    }


def _crossref(dois: list[str]) -> list[Registro]:
    """Metadados do Crossref para os DOIs dados (os que ele conhece)."""
    registros = []
    for doi in dois:
        url = f"https://api.crossref.org/works/{urllib.parse.quote(doi)}"
        dados = busca(url, "crossref")
        if dados and dados.get("message"):
            registros.append(_resumo_crossref(doi, dados["message"]))
    return registros


def tarefa_ocmeta() -> None:
    """Metadados (OpenAlex ou Crossref) dos citantes que só o OpenCitations conhece."""
    saida = BRUTOS / "oc_meta.json"
    if saida.exists():
        return
    conhecidos, dois = _ja_conhecidos()
    _espera_opencitations()
    novos_oa, novos_doi = _novos_do_oc(conhecidos, dois)
    registros = _works_por_id(sorted(novos_oa))
    achados = {sem_doi_org(r.get("doi")).lower() for r in registros}
    por_doi, sem_oa = _works_por_doi(sorted(novos_doi - achados))
    registros.extend(por_doi)
    crossref = _crossref(sem_oa)
    log(
        f"OpenCitations: {len(novos_oa)} IDs e {len(novos_doi)} DOIs novos; "
        f"{len(registros)} no OpenAlex, {len(crossref)} só no Crossref"
    )
    grava_json(saida, {"openalex": registros, "crossref": crossref})


def _ids_citantes() -> list[str]:
    """IDs únicos dos trabalhos citantes (com citações próprias), ordenados."""
    ids: set[str] = set()
    for lista in citantes_prontos().values():
        ids.update(sufixo(o["id"]) for o in lista if o.get("cited_by_count", 0) > 0)
    return sorted(ids)


def tarefa_planeja() -> None:
    """Divide os citantes em lotes e enfileira a coleta das citações indiretas."""
    meta = BRUTOS / "oc_meta.json"
    if not meta.exists() and not falhou_de_vez("25_ocmeta"):
        adia("aguardando os metadados do OpenCitations")
    ids = _ids_citantes()
    if meta.exists():
        extras = le_json(meta)["openalex"]
        com_citacao = {
            sufixo(o["id"]) for o in extras if o.get("cited_by_count", 0) > 0
        }
        ids = sorted(set(ids) | com_citacao)
    lotes = [ids[i : i + TAM_LOTE_IND] for i in range(0, len(ids), TAM_LOTE_IND)]
    grava_json(BRUTOS / "lotes_indiretas.json", lotes)
    for n in range(len(lotes)):
        enfileira(f"28_ind_{n:04d}")
    log(f"{len(ids)} citantes com citações, {len(lotes)} lotes")


def _cita_algum(ids: list[str]) -> list[Registro]:
    """Trabalhos que citam algum dos `ids`, dividindo a consulta se passar de 10 mil."""
    try:
        return oa_paginas("cites:" + "|".join(ids), "id,publication_year")
    except GrandeDemaisError:
        if len(ids) == 1:
            return [
                o
                for a in FAIXAS_ANO
                for o in oa_paginas(f"cites:{ids[0]},{a}", "id,publication_year")
            ]
        meio = len(ids) // 2
        return _cita_algum(ids[:meio]) + _cita_algum(ids[meio:])


def tarefa_indiretas(lote: str) -> None:
    """Trabalhos que citam algum citante do lote (citações de segunda geração).

    Args:
        lote: Número do lote com quatro dígitos (ex.: `0007`).
    """
    saida = BRUTOS / "indiretas" / f"{lote}.json"
    if saida.exists():
        return
    lotes = le_json(BRUTOS / "lotes_indiretas.json")
    ids = lotes[int(lote)]
    pares = [[sufixo(o["id"]), o.get("publication_year")] for o in _cita_algum(ids)]
    log(f"lote {lote}: {len(pares)} trabalhos de segunda geração")
    grava_json(saida, pares)
