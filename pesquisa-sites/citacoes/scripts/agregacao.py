"""Agregação dos citantes por autor, instituição, cidade, país, veículo e obra."""

from __future__ import annotations

import re
from collections import Counter, defaultdict
from dataclasses import dataclass

from carga import Dados
from modelo import (
    Citante,
    Registro,
    chave_autor,
    chave_titulo,
    eh_diego,
    indice_h,
    limpa,
    partes_nome,
    sem_prefixo_doi,
    sufixo,
    valor,
)

VEICULO_POR_NOME: dict[str, str] = {}
"""ID do OpenAlex de cada veículo, pelo nome normalizado (preenchido em `agrega`)."""

SINONIMOS_VEICULO = {"arxiv org": "arxiv", "arxiv cornell university": "arxiv"}
PREFIXOS_SEM_ID = ("S2V:", "CR:")
"""Prefixos de IDs de veículo montados a partir do nome (sem ID do OpenAlex)."""

TESE = "tese ou dissertação"


@dataclass
class Agregado:
    """Registros agregados, cada um com os conjuntos de trabalhos e autores."""

    autores: dict[str, Registro]
    instituicoes: dict[str, Registro]
    paises: dict[str, Registro]
    veiculos: dict[str, Registro]
    cidades: dict[str, Registro]
    obras: list[Registro]


def chave_veiculo(nome: str) -> str:
    """Normaliza o nome de um veículo (arXiv.org = arXiv, & = and).

    Args:
        nome: nome do veículo.

    Returns:
        O nome normalizado.
    """
    k = re.sub(r"^the ", "", chave_titulo(nome))
    return SINONIMOS_VEICULO.get(k, k)


def id_veiculo(c: Citante) -> str:
    """Identifica o veículo de um citante, unificando nomes entre as fontes.

    Args:
        c: trabalho citante.

    Returns:
        O ID do OpenAlex, ou `N:` seguido do nome normalizado.
    """
    if c.veiculo_id and not c.veiculo_id.startswith(PREFIXOS_SEM_ID):
        return c.veiculo_id
    k = chave_veiculo(c.veiculo)
    if len(k) < 3:
        return "N:" + (k or c.veiculo)
    return VEICULO_POR_NOME.get(k, "N:" + k)


def registra_veiculos_por_nome(citantes: dict[str, Citante]) -> None:
    """Preenche `VEICULO_POR_NOME` com os veículos que têm ID do OpenAlex.

    Args:
        citantes: catálogo deduplicado.
    """
    for c in citantes.values():
        if c.veiculo_id and not c.veiculo_id.startswith(PREFIXOS_SEM_ID) and c.veiculo:
            k = chave_veiculo(c.veiculo)
            if len(k) >= 3:
                VEICULO_POR_NOME.setdefault(k, c.veiculo_id)


SOBRENOMES_COMUNS = {
    "silva", "santos", "souza", "sousa", "oliveira", "pereira", "costa",
    "ferreira", "rodrigues", "almeida", "lima", "gomes", "martins", "alves",
    "wang", "li", "zhang", "liu", "chen", "yang", "huang", "zhao", "wu",
    "zhou", "kumar", "singh", "kim", "lee", "park", "nguyen", "garcia",
    "jimenez", "lopez", "martinez", "gonzalez", "hernandez", "perez",
}  # fmt: skip


def _meios_compativeis(meio_a: list[str], meio_b: list[str]) -> bool:
    """Diz se os nomes do meio de duas formas de nome podem ser da mesma pessoa.

    Cada nome do meio da forma mais curta precisa ter correspondente, pelo
    nome inteiro ou pela inicial, na outra forma.
    """
    curto, longo = sorted((meio_a, meio_b), key=len)
    return all(
        any(p == q or (min(len(p), len(q)) == 1 and p[0] == q[0]) for q in longo)
        for p in curto
    )


def de_coautor(
    a: Registro, coautores: set[str], nomes: dict[str, list[list[str]]]
) -> bool:
    """Diz se o autor é coautor de Diego Kreutz (e não o próprio).

    Pelo ID do OpenAlex, ou pelo nome: primeiro e último nomes iguais e nomes
    do meio compatíveis. Com sobrenome comum (Silva, Santos, Wang), um nome sem
    nome do meio só vale se o coautor também for conhecido assim.

    Args:
        a: registro do autor.
        coautores: IDs do OpenAlex dos coautores.
        nomes: nomes do meio dos coautores, por par "primeiro último".

    Returns:
        Verdadeiro quando o autor é coautor.
    """
    if eh_diego(a):
        return False
    if a.get("id") in coautores:
        return True
    partes = partes_nome(a.get("nome", ""))
    if len(partes) < 2:
        return False
    meio = partes[1:-1]
    formas = nomes.get(f"{partes[0]} {partes[-1]}", [])
    if not meio and partes[-1] in SOBRENOMES_COMUNS:
        return any(not f for f in formas)
    return any(_meios_compativeis(meio, f) for f in formas)


# ---------------------------------------------------------------- por citante
def _nova_instituicao(iid: str, a: Registro, det: Registro) -> Registro:
    """Cria o registro agregado de uma instituição.

    Args:
        iid: ID da instituição no OpenAlex.
        a: autor em que a instituição apareceu (nome e país de reserva).
        det: detalhes da instituição coletados do OpenAlex.

    Returns:
        O registro, com conjuntos vazios de trabalhos, autores e obras.
    """
    geo = valor(det, "geo", {})
    return {
        "id": iid,
        "nome": valor(det, "display_name") or valor(a, "inst_nomes", {}).get(iid, iid),
        "tipo": valor(det, "type"),
        "ror": sufixo(det.get("ror")),
        "cc": valor(det, "country_code") or valor(valor(a, "inst_paises", {}), iid),
        "cidade": valor(geo, "city"),
        "geonames": valor(geo, "geonames_city_id"),
        "regiao": valor(geo, "region"),
        "lat": geo.get("latitude"),
        "lon": geo.get("longitude"),
        "trabalhos": set(),
        "sem_auto": set(),
        "autores": set(),
        "obras_dk": set(),
    }


def _novo_autor(a: Registro) -> Registro:
    """Cria o registro agregado de um autor citante.

    Args:
        a: registro do autor dentro de um citante.

    Returns:
        O registro, com contadores e conjuntos vazios.
    """
    return {
        "id": a.get("id", ""),
        "nome": a.get("nome", ""),
        "orcid": a.get("orcid", ""),
        "trabalhos": set(),
        "inst": Counter(),
        "paises": Counter(),
        "obras_dk": set(),
    }


def _soma_instituicoes(
    c: Citante, a: Registro, chave: str, ag: Agregado, insts_det: dict[str, Registro]
) -> None:
    """Soma o citante às instituições de um dos seus autores.

    Args:
        c: trabalho citante.
        a: autor do citante.
        chave: chave do autor.
        ag: agregado em construção (alterado aqui).
        insts_det: detalhes das instituições coletados do OpenAlex.
    """
    for iid in a.get("inst") or []:
        if iid not in ag.instituicoes:
            ag.instituicoes[iid] = _nova_instituicao(iid, a, insts_det.get(iid) or {})
        ri = ag.instituicoes[iid]
        ri["trabalhos"].add(c.id)
        if not c.auto:
            ri["sem_auto"].add(c.id)
        ri["autores"].add(chave)
        ri["obras_dk"] |= c.obras_dk


def _agrega_autores(c: Citante, ag: Agregado, insts_det: dict[str, Registro]) -> None:
    """Soma o citante aos seus autores e às instituições deles.

    Args:
        c: trabalho citante.
        ag: agregado em construção (alterado aqui).
        insts_det: detalhes das instituições coletados do OpenAlex.
    """
    for a in c.autores:
        chave = chave_autor(a)
        if chave in ("N:", "") or eh_diego(a):
            continue
        reg = ag.autores.setdefault(chave, _novo_autor(a))
        reg["trabalhos"].add(c.id)
        reg["obras_dk"] |= c.obras_dk
        reg["inst"].update(a.get("inst") or [])
        reg["paises"].update(a.get("paises") or [])
        _soma_instituicoes(c, a, chave, ag, insts_det)


def _agrega_paises(c: Citante, ag: Agregado) -> None:
    """Soma o citante aos seus países, com autores e instituições de cada um.

    Args:
        c: trabalho citante.
        ag: agregado em construção (alterado aqui).
    """
    for cc in c.paises:
        rp = ag.paises.setdefault(
            cc,
            {
                "cc": cc,
                "trabalhos": set(),
                "sem_auto": set(),
                "autores": set(),
                "instituicoes": set(),
                "obras_dk": set(),
            },
        )
        rp["trabalhos"].add(c.id)
        if not c.auto:
            rp["sem_auto"].add(c.id)
        rp["obras_dk"] |= c.obras_dk
    for a in c.autores:
        for cc in a.get("paises") or []:
            ag.paises[cc]["autores"].add(chave_autor(a))
    for iid in c.instituicoes:
        cc_inst = (ag.instituicoes.get(iid) or {}).get("cc")
        if cc_inst and cc_inst in ag.paises:
            ag.paises[cc_inst]["instituicoes"].add(iid)


def _agrega_veiculo(c: Citante, ag: Agregado) -> None:
    """Soma o citante ao seu veículo.

    Args:
        c: trabalho citante.
        ag: agregado em construção (alterado aqui).
    """
    if not c.veiculo:
        return
    vid = id_veiculo(c)
    rv = ag.veiculos.setdefault(
        vid,
        {
            "id": vid,
            "nome": c.veiculo,
            "classes": Counter(),
            "editora": c.editora,
            "trabalhos": set(),
            "citacoes": 0,
        },
    )
    rv["trabalhos"].add(c.id)
    rv["citacoes"] += c.citacoes
    rv["classes"][c.classe] += 1


# ---------------------------------------------------------------- pós-processamento
def define_classes_veiculos(veiculos: dict[str, Registro]) -> None:
    """Dá a cada veículo a classe mais frequente entre os seus citantes.

    Uma tese hospedada num repositório não transforma o repositório em "tese".

    Args:
        veiculos: veículos agregados (alterados aqui).
    """
    for rv in veiculos.values():
        rv["classe"] = rv["classes"].most_common(1)[0][0]
        if rv["classe"] == TESE and len(rv["classes"]) > 1:
            rv["classe"] = next(k for k, _ in rv["classes"].most_common() if k != TESE)


def agrega_cidades(instituicoes: dict[str, Registro]) -> dict[str, Registro]:
    """Agrega as instituições com coordenadas por cidade.

    Args:
        instituicoes: instituições agregadas.

    Returns:
        As cidades, por chave "geonames (ou nome)|país".
    """
    cidades: dict[str, Registro] = {}
    for ri in instituicoes.values():
        if ri["lat"] is None or not ri["cidade"]:
            continue
        chave = f"{ri['geonames'] or ri['cidade']}|{ri['cc']}"
        rc = cidades.setdefault(
            chave,
            {
                "chave": chave,
                "nome": ri["cidade"],
                "cc": ri["cc"],
                "lat": ri["lat"],
                "lon": ri["lon"],
                "instituicoes": [],
                "trabalhos": set(),
                "autores": set(),
            },
        )
        rc["instituicoes"].append(ri["id"])
        rc["trabalhos"] |= ri["trabalhos"]
        rc["autores"] |= ri["autores"]
    return cidades


def _impacto(lista: list[Citante]) -> Registro:
    """Calcula as métricas de impacto de uma obra a partir dos seus citantes.

    Args:
        lista: citantes da obra.

    Returns:
        Contagens diretas e indiretas e índices h, com e sem autocitações.
    """
    sem_auto = [c for c in lista if not c.auto]
    return {
        "diretas": len(lista),
        "diretas_sem_auto": len(sem_auto),
        "indiretas": sum(c.citacoes for c in lista),
        "indiretas_sem_auto": sum(c.citacoes for c in sem_auto),
        "h_citantes": indice_h([c.citacoes for c in lista]),
        "h_citantes_sem_auto": indice_h([c.citacoes for c in sem_auto]),
    }


def _alcance(lista: list[Citante]) -> Registro:
    """Conta países, instituições e autores (sem Diego Kreutz) dos citantes.

    Args:
        lista: citantes da obra.

    Returns:
        O número de países, instituições e autores distintos.
    """
    return {
        "paises": len({p for c in lista for p in c.paises}),
        "instituicoes": len({i for c in lista for i in c.instituicoes}),
        "autores": len(
            {
                a.get("id") or a.get("nome")
                for c in lista
                for a in c.autores
                if not eh_diego(a)
            }
        ),
    }


MOJIBAKE = {
    "§": "ç", "£": "ã", "©": "é", "¡": "á", "³": "ó", "\xad": "í", "ª": "ê",
    "µ": "õ", "º": "ú", "¢": "â", "\xb4": "ô", "‡": "Ç", "ƒ": "Ã",
}  # fmt: skip
"""Segundo byte do caractere corrompido e a letra que ele representa."""


def chave_scholar(titulo: str) -> str:
    """Chave de título do Google Scholar: reparada e sem espaços."""
    return chave_titulo(repara_mojibake(titulo)).replace(" ", "")


def repara_mojibake(texto: str) -> str:
    """Desfaz UTF-8 lido como Latin-1 ("Ã§" no lugar de "ç"), se for o caso.

    Args:
        texto: texto possivelmente corrompido.

    Returns:
        O texto reparado, ou o original quando não há o que reparar.
    """
    if "Ã" not in texto:
        return texto
    try:
        return texto.encode("latin-1").decode("utf-8")
    except UnicodeError:
        pass
    for par, letra in MOJIBAKE.items():
        texto = re.sub(rf"Ã\s?{re.escape(par)}\s?", letra, texto)
    return texto.replace("Ã ", "à")


def _contagens_scholar(scholar: Registro) -> dict[str, int]:
    """Maior contagem do Google Scholar para cada título normalizado.

    Args:
        scholar: perfil do Google Scholar coletado.

    Returns:
        As citações por título normalizado.
    """
    sch: dict[str, int] = {}
    for item in scholar.get("itens") or []:
        k = chave_scholar(item["titulo"])
        sch[k] = max(sch.get(k, 0), item["citacoes"])
    return sch


def _identificacao_obra(g: str, versoes: list[Registro]) -> Registro:
    """Dados de identificação de uma obra, tirados da versão principal.

    Args:
        g: grupo da obra (ID da versão principal).
        versoes: versões da obra, a principal primeiro.

    Returns:
        ID, título, ano, veículo, DOI, versões e maior contagem do OpenAlex.
    """
    base = versoes[0]
    fonte = valor(valor(base, "primary_location", {}), "source", {})
    return {
        "id": g,
        "titulo": limpa(base.get("title")),
        "ano": base.get("publication_year"),
        "veiculo": limpa(fonte.get("display_name")),
        "doi": sem_prefixo_doi(base.get("doi")),
        "versoes": [sufixo(v["id"]) for v in versoes],
        "oa_contagem": max(valor(v, "cited_by_count", 0) for v in versoes),
    }


def agrega_obras(d: Dados) -> list[Registro]:
    """Calcula o impacto de cada obra de Diego Kreutz (agrupadas por título).

    Args:
        d: dados consolidados.

    Returns:
        As obras, das mais citadas para as menos citadas.
    """
    sch = _contagens_scholar(d.scholar)
    por_obra: dict[str, list[Citante]] = defaultdict(list)
    for c in d.citantes.values():
        for g in c.obras_dk:
            por_obra[g].append(c)
    obras = [
        {
            **_identificacao_obra(g, versoes),
            **_impacto(por_obra.get(g, [])),
            **_alcance(por_obra.get(g, [])),
            "s2": d.s2_contagem.get(g, 0),
            "oc": d.oc_contagem.get(g, 0),
            "scholar": sch.get(chave_scholar(valor(versoes[0], "title")), 0),
            "por_ano": dict(Counter(c.ano for c in por_obra.get(g, []) if c.ano)),
            "top": sorted(por_obra.get(g, []), key=lambda c: -c.citacoes)[:5],
        }
        for g, versoes in d.principais.items()
    ]
    obras.sort(key=lambda o: (-o["diretas"], -o["indiretas"], o["titulo"]))
    return obras


def agrega(d: Dados) -> Agregado:
    """Agrega por autor, instituição, cidade, país, veículo e obra de Diego Kreutz.

    Também marca em cada citante se ele vem de coautor de Diego Kreutz.

    Args:
        d: dados consolidados (os citantes recebem o campo `coautoria`).

    Returns:
        Os registros agregados.
    """
    ag = Agregado(
        autores={}, instituicoes={}, paises={}, veiculos={}, cidades={}, obras=[]
    )
    registra_veiculos_por_nome(d.citantes)
    for c in d.citantes.values():
        c_coaut = any(de_coautor(a, d.coautores, d.nomes_coautores) for a in c.autores)
        c.coautoria = c_coaut and not c.auto
        _agrega_autores(c, ag, d.instituicoes)
        _agrega_paises(c, ag)
        _agrega_veiculo(c, ag)
    define_classes_veiculos(ag.veiculos)
    ag.cidades = agrega_cidades(ag.instituicoes)
    ag.obras = agrega_obras(d)
    return ag
