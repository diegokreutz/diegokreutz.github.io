"""Saídas da consolidação: totais, catálogo em CSV e dados da página do site."""

from __future__ import annotations

import functools
import json
from collections import Counter
from collections.abc import Callable, Iterable
from dataclasses import dataclass
from datetime import date
from typing import Any

from agregacao import Agregado, id_veiculo
from carga import Dados
from modelo import (
    RAIZ,
    SAIDA,
    SITE,
    Citante,
    Registro,
    chave_autor,
    grava,
    grava_csv,
    indice_h,
    nome_pais,
)

CASA = {
    "nome": "Diego Kreutz",
    "instituicao": "Universidade Federal do Pampa (UNIPAMPA)",
    "cidade": "Alegrete",
    "pais": "Brasil",
    "lat": -29.7831,
    "lon": -55.7919,
}
"""Ponto de partida do mapa da página."""


def conta(citantes: Iterable[Citante], condicao: Callable[[Citante], bool]) -> int:
    """Conta os citantes que atendem a uma condição.

    Args:
        citantes: citantes a examinar.
        condicao: função que diz se o citante conta.

    Returns:
        O número de citantes que atendem à condição.
    """
    return sum(1 for c in citantes if condicao(c))


def mais_comum(contador: Counter[str]) -> str | None:
    """Devolve o item mais frequente de um contador, ou `None` se ele está vazio.

    Args:
        contador: contagem de itens.

    Returns:
        O item mais frequente (empate pela ordem de inserção).
    """
    return contador.most_common(1)[0][0] if contador else None


def por_trabalhos(registros: Iterable[Registro]) -> list[Registro]:
    """Ordena registros pelo número de trabalhos citantes e, no empate, pelo nome.

    Args:
        registros: registros agregados com `trabalhos` e `nome`.

    Returns:
        Os registros ordenados.
    """
    return sorted(registros, key=lambda r: (-len(r["trabalhos"]), r["nome"]))


def paises_ordenados(ag: Agregado) -> list[Registro]:
    """Ordena os países pelo número de trabalhos citantes.

    Args:
        ag: registros agregados.

    Returns:
        Os países ordenados (empate pela ordem de inserção).
    """
    return sorted(ag.paises.values(), key=lambda p: -len(p["trabalhos"]))


# ---------------------------------------------------------------- totais
def _totais_fontes(cit: dict[str, Citante]) -> Registro:
    """Totais de citantes por origem, autocitação e coautoria.

    Args:
        cit: catálogo deduplicado.

    Returns:
        Os totais, na ordem em que aparecem na saída.
    """
    valores = cit.values()
    sem_auto = conta(valores, lambda c: not c.auto)
    return {
        "citantes": len(cit),
        "citantes_sem_auto": sem_auto,
        "autocitacoes": len(cit) - sem_auto,
        "citacoes_coautores": conta(valores, lambda c: c.coautoria),
        "citantes_oa": conta(valores, lambda c: "OpenAlex" in c.fontes),
        "citantes_s2": conta(valores, lambda c: "Semantic Scholar" in c.fontes),
        "so_s2": conta(valores, lambda c: c.fontes == {"Semantic Scholar"}),
        "citantes_oc": conta(valores, lambda c: "OpenCitations" in c.fontes),
        "so_oc": conta(
            valores,
            lambda c: "OpenAlex" not in c.fontes and "Semantic Scholar" not in c.fontes,
        ),
    }


def _totais_agregados(ag: Agregado) -> Registro:
    """Totais de autores, instituições, países, cidades e veículos.

    Args:
        ag: registros agregados.

    Returns:
        Os totais, na ordem em que aparecem na saída.
    """
    classes = Counter(v["classe"] for v in ag.veiculos.values())
    return {
        "autores": len(ag.autores),
        "instituicoes": len(ag.instituicoes),
        "instituicoes_com_local": sum(
            1 for i in ag.instituicoes.values() if i["lat"] is not None
        ),
        "paises": len(ag.paises),
        "cidades": len(ag.cidades),
        "veiculos": len(ag.veiculos),
        "conferencias": classes.get("conferência", 0),
        "periodicos": classes.get("periódico", 0),
    }


def _totais_indiretos(d: Dados) -> Registro:
    """Totais de citações indiretas, exclusões e lotes de segunda geração.

    Args:
        d: dados consolidados.

    Returns:
        Os totais, na ordem em que aparecem na saída.
    """
    cit = d.citantes.values()
    return {
        "indiretas_soma": sum(c.citacoes for c in cit),
        "indiretas_soma_sem_auto": sum(c.citacoes for c in cit if not c.auto),
        "indiretas_distintas": len(d.segunda),
        "indiretas_distintas_brutas": d.segunda_bruta,
        "registros_excluidos": len(d.excluidos),
        "s2_descartados": sum(d.s2_descartados.values()),
        "s2_nao_confirmados": len(d.s2_sem_prova),
        "lotes_indiretas": list(d.lotes),
    }


def totais(d: Dados, ag: Agregado) -> Registro:
    """Reúne os números gerais do levantamento.

    Args:
        d: dados consolidados.
        ag: registros agregados.

    Returns:
        Os totais, na ordem em que aparecem no JSON e no relatório.
    """
    cit = d.citantes
    return {
        "obras_dk": len(d.obras),
        "obras_dk_grupos": len(d.principais),
        "obras_citadas": sum(1 for o in ag.obras if o["diretas"]),
        **_totais_fontes(cit),
        "duplicados_fundidos": d.duplicados,
        "relacoes": sum(len(c.obras_dk) for c in cit.values()),
        **_totais_agregados(ag),
        **_totais_indiretos(d),
        "h_citantes": indice_h([c.citacoes for c in cit.values()]),
        "citantes_com_100": conta(cit.values(), lambda c: c.citacoes >= 100),
        "citantes_com_1000": conta(cit.values(), lambda c: c.citacoes >= 1000),
        "scholar": d.scholar.get("resumo") or {},
        "oa_soma_contagens": sum(o.get("cited_by_count") or 0 for o in d.obras),
    }


# ---------------------------------------------------------------- CSV
def _linha_citante(
    c: Citante, titulos: dict[str, str], insts: dict[str, Registro]
) -> list[Any]:
    """Monta a linha de um citante no `citantes.csv`.

    Args:
        c: trabalho citante.
        titulos: título de cada obra de Diego Kreutz, por grupo.
        insts: instituições agregadas.

    Returns:
        Os valores das colunas.
    """
    return [
        c.id,
        c.doi,
        c.titulo,
        c.ano or "",
        c.tipo,
        c.veiculo,
        c.classe,
        c.editora,
        c.citacoes,
        len(c.obras_dk),
        " | ".join(sorted(titulos.get(g, g) for g in c.obras_dk)),
        "; ".join(a.get("nome", "") for a in c.autores),
        "; ".join(sorted({insts[i]["nome"] for i in c.instituicoes if i in insts})),
        "; ".join(sorted(nome_pais(p) for p in c.paises)),
        "sim" if c.auto else "não",
        "sim" if c.coautoria else "não",
        c.area,
        "; ".join(sorted(c.fontes)),
    ]


def csv_nao_confirmados(d: Dados) -> None:
    """Grava `citantes_nao_confirmados.csv` (só no Semantic Scholar, sem prova).

    Args:
        d: dados consolidados.
    """
    ordem = sorted(d.s2_sem_prova.values(), key=lambda c: (-(c.ano or 0), c.titulo))
    grava_csv(
        SAIDA / "citantes_nao_confirmados.csv",
        ["id", "doi", "titulo", "ano", "veiculo", "autores", "citacoes_recebidas"],
        [
            [
                c.id,
                c.doi,
                c.titulo,
                c.ano or "",
                c.veiculo,
                "; ".join(a.get("nome", "") for a in c.autores),
                c.citacoes,
            ]
            for c in ordem
        ],
    )


def csv_citantes(d: Dados, ag: Agregado) -> None:
    """Grava `citantes.csv`, do citante mais recente para o mais antigo.

    Args:
        d: dados consolidados.
        ag: registros agregados.
    """
    titulos = {o["id"]: o["titulo"] for o in ag.obras}
    ordem = sorted(d.citantes.values(), key=lambda c: (-(c.ano or 0), c.titulo))
    grava_csv(
        SAIDA / "citantes.csv",
        [
            "id",
            "doi",
            "titulo",
            "ano",
            "tipo",
            "veiculo",
            "classe_veiculo",
            "editora",
            "citacoes_recebidas",
            "n_obras_dk_citadas",
            "obras_dk_citadas",
            "autores",
            "instituicoes",
            "paises",
            "autocitacao",
            "citacao_por_coautor",
            "area",
            "fontes",
        ],
        [_linha_citante(c, titulos, ag.instituicoes) for c in ordem],
    )


def _linha_autor(a: Registro, insts: dict[str, Registro]) -> list[Any]:
    """Monta a linha de um autor no `autores_citantes.csv`.

    Args:
        a: autor agregado.
        insts: instituições agregadas.

    Returns:
        Os valores das colunas.
    """
    inst = mais_comum(a["inst"])
    pais = mais_comum(a["paises"])
    return [
        a["id"],
        a["nome"],
        a["orcid"],
        len(a["trabalhos"]),
        len(a["obras_dk"]),
        insts[inst]["nome"] if inst is not None and inst in insts else "",
        nome_pais(pais) if pais is not None else "",
    ]


def csv_autores(ag: Agregado) -> None:
    """Grava `autores_citantes.csv`.

    Args:
        ag: registros agregados.
    """
    grava_csv(
        SAIDA / "autores_citantes.csv",
        [
            "id_openalex",
            "nome",
            "orcid",
            "trabalhos_citantes",
            "obras_dk_citadas",
            "instituicao_principal",
            "pais_principal",
        ],
        [_linha_autor(a, ag.instituicoes) for a in por_trabalhos(ag.autores.values())],
    )


def csv_instituicoes(ag: Agregado) -> None:
    """Grava `instituicoes_citantes.csv`.

    Args:
        ag: registros agregados.
    """
    grava_csv(
        SAIDA / "instituicoes_citantes.csv",
        [
            "id_openalex",
            "nome",
            "tipo",
            "ror",
            "cidade",
            "regiao",
            "pais",
            "lat",
            "lon",
            "trabalhos_citantes",
            "trabalhos_sem_autocitacao",
            "autores",
            "obras_dk_citadas",
        ],
        [
            [
                i["id"],
                i["nome"],
                i["tipo"],
                i["ror"],
                i["cidade"],
                i["regiao"],
                nome_pais(i["cc"]),
                i["lat"],
                i["lon"],
                len(i["trabalhos"]),
                len(i["sem_auto"]),
                len(i["autores"]),
                len(i["obras_dk"]),
            ]
            for i in por_trabalhos(ag.instituicoes.values())
        ],
    )


def csv_paises_e_veiculos(ag: Agregado) -> None:
    """Grava `paises_citantes.csv` e `veiculos_citantes.csv`.

    Args:
        ag: registros agregados.
    """
    grava_csv(
        SAIDA / "paises_citantes.csv",
        [
            "codigo",
            "pais",
            "trabalhos_citantes",
            "trabalhos_sem_autocitacao",
            "autores",
            "instituicoes",
            "obras_dk_citadas",
        ],
        [
            [
                p["cc"],
                nome_pais(p["cc"]),
                len(p["trabalhos"]),
                len(p["sem_auto"]),
                len(p["autores"]),
                len(p["instituicoes"]),
                len(p["obras_dk"]),
            ]
            for p in paises_ordenados(ag)
        ],
    )
    grava_csv(
        SAIDA / "veiculos_citantes.csv",
        [
            "id",
            "veiculo",
            "classe",
            "editora",
            "trabalhos_citantes",
            "citacoes_desses_trabalhos",
        ],
        [
            [
                v["id"],
                v["nome"],
                v["classe"],
                v["editora"],
                len(v["trabalhos"]),
                v["citacoes"],
            ]
            for v in por_trabalhos(ag.veiculos.values())
        ],
    )


COLUNAS_IMPACTO = (
    ("id", "id_openalex"),
    ("titulo", "titulo"),
    ("ano", "ano"),
    ("veiculo", "veiculo"),
    ("doi", "doi"),
    ("diretas", "citantes_diretos"),
    ("diretas_sem_auto", "citantes_sem_autocitacao"),
    ("indiretas", "citacoes_indiretas_soma"),
    ("indiretas_sem_auto", "indiretas_sem_autocitacao"),
    ("h_citantes", "h_dos_citantes"),
    ("h_citantes_sem_auto", "h_dos_citantes_sem_autocitacao"),
    ("paises", "paises"),
    ("instituicoes", "instituicoes"),
    ("autores", "autores"),
    ("oa_contagem", "contagem_openalex"),
    ("oc", "opencitations"),
    ("s2", "semantic_scholar"),
    ("scholar", "google_scholar"),
)
"""Campo da obra agregada e coluna correspondente em `impacto_obras.csv`."""


def csv_impacto(ag: Agregado) -> None:
    """Grava `impacto_obras.csv`.

    Args:
        ag: registros agregados.
    """
    grava_csv(
        SAIDA / "impacto_obras.csv",
        [coluna for _, coluna in COLUNAS_IMPACTO],
        [[o[campo] for campo, _ in COLUNAS_IMPACTO] for o in ag.obras],
    )


def gera_csvs(d: Dados, ag: Agregado) -> None:
    """Grava o catálogo completo em CSV.

    Args:
        d: dados consolidados.
        ag: registros agregados.
    """
    csv_citantes(d, ag)
    csv_nao_confirmados(d)
    csv_autores(ag)
    csv_instituicoes(ag)
    csv_paises_e_veiculos(ag)
    csv_impacto(ag)


# ---------------------------------------------------------------- site
CAMPOS_OBRA_SITE = (
    ("id", "id"),
    ("t", "titulo"),
    ("a", "ano"),
    ("v", "veiculo"),
    ("doi", "doi"),
    ("d", "diretas"),
    ("ds", "diretas_sem_auto"),
    ("i", "indiretas"),
    ("is", "indiretas_sem_auto"),
    ("h", "h_citantes"),
    ("hs", "h_citantes_sem_auto"),
    ("p", "paises"),
    ("in", "instituicoes"),
    ("au", "autores"),
    ("oa", "oa_contagem"),
    ("s2", "s2"),
    ("oc", "oc"),
    ("gs", "scholar"),
    ("anos", "por_ano"),
)
"""Chave curta no `dados.js` e campo correspondente da obra agregada."""


def _pontos(geometria: Registro) -> list[list[float]]:
    """Todos os vértices de um Polygon ou MultiPolygon do GeoJSON."""
    poligonos = geometria["coordinates"]
    if geometria["type"] == "Polygon":
        poligonos = [poligonos]
    return [pt for poligono in poligonos for anel in poligono for pt in anel]


@functools.cache
def centros_geojson() -> dict[str, tuple[float, float]]:
    """Centro do retângulo envolvente de cada país em `paises.geojson`.

    É o centro de reserva para países cujos citantes não têm instituição
    com coordenadas.

    Returns:
        Latitude e longitude por código de país (vazio sem o arquivo).
    """
    arq = SITE / "paises.geojson"
    if not arq.exists():
        return {}
    centros: dict[str, tuple[float, float]] = {}
    for f in json.loads(arq.read_text(encoding="utf-8"))["features"]:
        pts = _pontos(f["geometry"])
        lons, lats = [p[0] for p in pts], [p[1] for p in pts]
        centros[f["properties"]["cc"]] = (
            round((min(lats) + max(lats)) / 2, 3),
            round((min(lons) + max(lons)) / 2, 3),
        )
    return centros


def centro(insts: list[Registro], cc: str) -> tuple[float | None, float | None]:
    """Calcula o centro de um país, ponderado pelos trabalhos de cada instituição.

    Args:
        insts: instituições, na ordem da página.
        cc: código do país.

    Returns:
        Latitude e longitude arredondadas, ou `None` sem instituição localizada.
    """
    pts = [
        (i["lat"], i["lon"], len(i["trabalhos"]))
        for i in insts
        if i["cc"] == cc and i["lat"] is not None
    ]
    if not pts:
        return centros_geojson().get(cc, (None, None))
    peso = sum(p[2] for p in pts)
    return (
        round(sum(p[0] * p[2] for p in pts) / peso, 3),
        round(sum(p[1] * p[2] for p in pts) / peso, 3),
    )


def _site_obra(o: Registro) -> Registro:
    """Registro compacto de uma obra citada para a página.

    Args:
        o: obra agregada.

    Returns:
        O registro, com as chaves curtas de `CAMPOS_OBRA_SITE`.
    """
    return {k: o[campo] for k, campo in CAMPOS_OBRA_SITE}


def _site_veiculo(v: Registro) -> Registro:
    """Registro compacto de um veículo para a página.

    Args:
        v: veículo agregado.

    Returns:
        O registro do veículo.
    """
    return {
        "n": v["nome"],
        "c": v["classe"],
        "e": v["editora"],
        "t": len(v["trabalhos"]),
        "ci": v["citacoes"],
    }


def _site_pais(p: Registro, insts: list[Registro]) -> Registro:
    """Registro compacto de um país para a página.

    Args:
        p: país agregado.
        insts: instituições, na ordem da página.

    Returns:
        O registro do país, com o centro calculado.
    """
    lat, lon = centro(insts, p["cc"])
    return {
        "cc": p["cc"],
        "nome": nome_pais(p["cc"]),
        "t": len(p["trabalhos"]),
        "ts": len(p["sem_auto"]),
        "au": len(p["autores"]),
        "in": len(p["instituicoes"]),
        "o": len(p["obras_dk"]),
        "lat": lat,
        "lon": lon,
    }


def _site_cidade(c: Registro, idx_inst: dict[str, int]) -> Registro:
    """Registro compacto de uma cidade para a página.

    Args:
        c: cidade agregada.
        idx_inst: posição de cada instituição na lista da página.

    Returns:
        O registro da cidade.
    """
    return {
        "n": c["nome"],
        "cc": c["cc"],
        "lat": round(c["lat"], 4),
        "lon": round(c["lon"], 4),
        "t": len(c["trabalhos"]),
        "au": len(c["autores"]),
        "in": [idx_inst[i] for i in c["instituicoes"]],
    }


def _site_instituicao(i: Registro) -> Registro:
    """Registro compacto de uma instituição para a página.

    Args:
        i: instituição agregada.

    Returns:
        O registro da instituição.
    """
    return {
        "n": i["nome"],
        "tp": i["tipo"],
        "cc": i["cc"],
        "ci": i["cidade"],
        "t": len(i["trabalhos"]),
        "ts": len(i["sem_auto"]),
        "au": len(i["autores"]),
        "o": len(i["obras_dk"]),
    }


def _site_autor(a: Registro, idx_inst: dict[str, int]) -> Registro:
    """Registro compacto de um autor para a página.

    Args:
        a: autor agregado.
        idx_inst: posição de cada instituição na lista da página.

    Returns:
        O registro do autor.
    """
    inst = mais_comum(a["inst"])
    pais = mais_comum(a["paises"])
    return {
        "n": a["nome"],
        "id": a["id"],
        "or": a["orcid"],
        "t": len(a["trabalhos"]),
        "o": len(a["obras_dk"]),
        "in": idx_inst.get(inst, -1) if inst is not None else -1,
        "cc": pais if pais is not None else "",
    }


@dataclass
class IndicesSite:
    """Posições de obras, veículos e autores nas listas da página."""

    obra: dict[str, int]
    veic: dict[str, int]
    aut: dict[str, int]

    @classmethod
    def das_listas(
        cls, obras: list[Registro], veics: list[Registro], auts: list[str]
    ) -> IndicesSite:
        """Indexa as listas na ordem em que vão para a página.

        Args:
            obras: obras citadas.
            veics: veículos.
            auts: chaves dos autores.

        Returns:
            As posições de cada obra, veículo e autor.
        """
        return cls(
            obra={o["id"]: n for n, o in enumerate(obras)},
            veic={v["id"]: n for n, v in enumerate(veics)},
            aut={k: n for n, k in enumerate(auts)},
        )

    def citante(self, c: Citante) -> Registro:
        """Registro compacto de um citante para a página.

        Args:
            c: trabalho citante.

        Returns:
            O registro, com obras, veículo e autores por posição.
        """
        chaves = (chave_autor(a) for a in c.autores)
        # 1: autocitação; 2: citação por coautor; 0: as demais
        marca = 1 if c.auto else (2 if c.coautoria else 0)
        return {
            "id": c.id,
            "t": c.titulo,
            "a": c.ano,
            "v": self.veic.get(id_veiculo(c), -1) if c.veiculo else -1,
            "c": c.citacoes,
            "o": sorted(self.obra[g] for g in c.obras_dk if g in self.obra),
            "au": [self.aut[k] for k in chaves if k in self.aut],
            "p": sorted(c.paises),
            "doi": c.doi,
            "x": marca,
        }


def autores_ordenados(ag: Agregado) -> list[tuple[str, Registro]]:
    """Ordena os autores pelo número de trabalhos citantes e, no empate, pelo nome.

    Args:
        ag: registros agregados.

    Returns:
        Pares (chave, autor) ordenados.
    """
    return sorted(
        ag.autores.items(), key=lambda kv: (-len(kv[1]["trabalhos"]), kv[1]["nome"])
    )


def _ordem_citante_site(c: Citante) -> tuple[int, str]:
    """Chave de ordenação dos citantes na página: mais citados primeiro.

    Args:
        c: trabalho citante.

    Returns:
        A chave de ordenação (empate pelo título).
    """
    return (-c.citacoes, c.titulo)


def _ordem_cidade(c: Registro) -> int:
    """Chave de ordenação das cidades na página: mais trabalhos primeiro.

    Args:
        c: cidade agregada.

    Returns:
        A chave de ordenação.
    """
    return -len(c["trabalhos"])


def _site_geografia(ag: Agregado, insts: list[Registro]) -> Registro:
    """Listas de países, cidades e instituições da página.

    Args:
        ag: registros agregados.
        insts: instituições, na ordem da página.

    Returns:
        As três listas, nas chaves `paises`, `cidades` e `instituicoes`.
    """
    idx_inst = {i["id"]: n for n, i in enumerate(insts)}
    cidades = sorted(ag.cidades.values(), key=_ordem_cidade)
    return {
        "paises": [_site_pais(p, insts) for p in paises_ordenados(ag)],
        "cidades": [_site_cidade(c, idx_inst) for c in cidades],
        "instituicoes": [_site_instituicao(i) for i in insts],
    }


def _site_pessoas(d: Dados, ag: Agregado, obras: list[Registro]) -> Registro:
    """Listas de autores e de citantes da página.

    Args:
        d: dados consolidados.
        ag: registros agregados.
        obras: obras citadas, na ordem da página.

    Returns:
        As duas listas, nas chaves `autores` e `citantes`.
    """
    insts = por_trabalhos(ag.instituicoes.values())
    idx_inst = {i["id"]: n for n, i in enumerate(insts)}
    auts = autores_ordenados(ag)
    veics = por_trabalhos(ag.veiculos.values())
    idx = IndicesSite.das_listas(obras, veics, [k for k, _ in auts])
    cits = sorted(d.citantes.values(), key=_ordem_citante_site)
    return {
        "autores": [_site_autor(a, idx_inst) for _, a in auts],
        "citantes": [idx.citante(c) for c in cits],
    }


def dados_site(d: Dados, ag: Agregado, tot: Registro) -> Registro:
    """Monta os dados compactos da página.

    Args:
        d: dados consolidados.
        ag: registros agregados.
        tot: totais do levantamento.

    Returns:
        O objeto `window.CITACOES`.
    """
    obras = [o for o in ag.obras if o["diretas"]]
    return {
        "gerado_em": date.today().isoformat(),
        "casa": CASA,
        "totais": tot,
        "obras": [_site_obra(o) for o in obras],
        "veiculos": [_site_veiculo(v) for v in por_trabalhos(ag.veiculos.values())],
        **_site_geografia(ag, por_trabalhos(ag.instituicoes.values())),
        **_site_pessoas(d, ag, obras),
    }


def gera_site(d: Dados, ag: Agregado, tot: Registro) -> None:
    """Grava os dados da página (`window.CITACOES`) em `citations/dados.js`.

    Grava também a mesma estrutura, legível, em `citacoes.json`.

    Args:
        d: dados consolidados.
        ag: registros agregados.
        tot: totais do levantamento.
    """
    saida = dados_site(d, ag, tot)
    compacto = json.dumps(saida, ensure_ascii=False, separators=(",", ":"))
    texto = (
        "/* Gerado por pesquisa-sites/citacoes/scripts/consolida.py. */\n"
        f"window.CITACOES = {compacto};\n"
    )
    grava(SITE / "dados.js", texto)
    grava(RAIZ / "citacoes.json", json.dumps(saida, ensure_ascii=False, indent=1))
