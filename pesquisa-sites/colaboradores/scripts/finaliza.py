"""Gera os entregáveis do levantamento de colaboradores de Diego Kreutz.

Junta a base consolidada (publicações e coautores) com a pesquisa de
afiliação atual feita por lotes (`dados/pesquisa/saida_lote_*.json`),
geocodifica as cidades e grava `publicacoes.csv`, `colaboradores.csv`,
`colaboradores.json` e `dados/tabelas_relatorio.md`.
"""

from __future__ import annotations

import csv
import http.client
import json
import logging
import re
import time
import urllib.parse
import urllib.request
from collections import Counter, defaultdict

from consolida import RAIZ, Ocorrencia, Publicacao, le_ajustes, monta, resume_coautor

log = logging.getLogger("finaliza")
PESQUISA = RAIZ / "dados" / "pesquisa"
CACHE_GEO = RAIZ / "dados" / "geocache.json"
NOMINATIM = "https://nominatim.openstreetmap.org/search"
AGENTE = "mapa-colaboradores/1.0 (script academico)"
SEDE = {
    "nome": "Diego Kreutz",
    "instituicao": "Universidade Federal do Pampa (UNIPAMPA)",
    "cidade": "Alegrete",
    "estado": "RS",
    "pais": "Brasil",
    "lat": -29.7831,
    "lon": -55.7919,
}
TIPOS = {
    "article": "artigo em periódico",
    "book-chapter": "capítulo de livro",
    "book": "livro",
    "preprint": "preprint",
    "dissertation": "dissertação ou tese",
    "report": "relatório técnico",
    "editorial": "editorial",
    "data-paper": "artigo de dados",
}
PALAVRAS_EVENTO = (
    "simpósio",
    "simposio",
    "workshop",
    "escola",
    "conference",
    "proceedings",
    "anais",
    "congresso",
    "seminário",
    "symposium",
    "sbseg",
    "sbrc",
    "eniac",
    "forum",
    "colóquio",
    "inforum",
    "sirc",
    "errc",
    "eres",
    "bracis",
)


INFERENCIA_TIPO = (
    (("arxiv", "eprint", "review"), "preprint"),
    (("rep", "relatório"), "relatório técnico"),
    (PALAVRAS_EVENTO, "artigo em evento"),
    (("revista", "journal"), "artigo em periódico"),
)


def tipo_pt(pub: Publicacao) -> str:
    """Traduz o tipo da publicação, inferindo pelo veículo quando falta."""
    tipo = pub.tipo.lower()
    if tipo.startswith("conference") or tipo == "proceedings-article":
        return "artigo em evento"
    if tipo in TIPOS:
        return TIPOS[tipo]
    veiculo = pub.veiculo.lower()
    for palavras, nome in INFERENCIA_TIPO:
        if any(p in veiculo for p in palavras):
            return nome
    return "não informado"


def carrega_pesquisa() -> tuple[dict[str, dict], dict[str, str]]:
    """Lê as entradas e saídas dos lotes de pesquisa.

    Returns:
        Resultados por id (`C001`) e mapa de variante de nome para id.
    """
    resultados, por_variante = _le_lotes()
    _aplica_correcoes(resultados, por_variante, le_ajustes())
    return resultados, por_variante


def _le_lotes() -> tuple[dict[str, dict], dict[str, str]]:
    """Lê os arquivos de entrada e saída dos lotes de pesquisa."""
    resultados: dict[str, dict] = {}
    por_variante: dict[str, str] = {}
    for arq in sorted(PESQUISA.glob("entrada_lote_*.json")):
        for ent in json.loads(arq.read_text(encoding="utf-8")):
            for var in ent["variantes"]:
                por_variante.setdefault(var, ent["id"])
    for arq in sorted(PESQUISA.glob("saida_lote_*.json")):
        for res in json.loads(arq.read_text(encoding="utf-8")):
            resultados[res["id"]] = res
            if res.get("nome_canonico"):
                por_variante.setdefault(res["nome_canonico"], res["id"])
    return resultados, por_variante


def _aplica_correcoes(
    resultados: dict[str, dict], por_variante: dict[str, str], ajustes: dict
) -> None:
    """Aplica as correções manuais e a pesquisa complementar de `ajustes.json`."""
    for cid, campos in ajustes.get("correcoes_pesquisa", {}).items():
        resultados.setdefault(cid, {"id": cid}).update(campos)
    for extra in ajustes.get("pesquisa_extra", []):
        campos = {k: v for k, v in extra.items() if k != "variantes"}
        resultados.setdefault(extra["id"], {}).update(campos)
        for var in extra.get("variantes", []):
            por_variante[var] = extra["id"]


def acha_pesquisa(
    grupo: list[Ocorrencia], resultados: dict[str, dict], por_variante: dict[str, str]
) -> dict:
    """Escolhe o resultado de pesquisa do lote cujo nome mais coincide."""
    votos = Counter(
        por_variante[o.autor.nome.strip()]
        for o in grupo
        if o.autor.nome.strip() in por_variante
    )
    for cid, _ in votos.most_common():
        if cid in resultados:
            return resultados[cid]
    return {}


def _consulta_nominatim(consulta: dict[str, str]) -> tuple[float, float] | None:
    """Consulta o Nominatim (OpenStreetMap) e devolve latitude e longitude."""
    params = urllib.parse.urlencode({**consulta, "format": "json", "limit": 1})
    # URL fixa https do Nominatim; nenhum esquema vem de dados externos.
    pedido = urllib.request.Request(  # noqa: S310
        f"{NOMINATIM}?{params}", headers={"User-Agent": AGENTE}
    )
    try:
        with urllib.request.urlopen(pedido, timeout=30) as resp:  # noqa: S310  # nosec B310
            dados = json.loads(resp.read().decode("utf-8"))
    except (OSError, http.client.HTTPException, json.JSONDecodeError) as erro:
        log.warning("geocodificação falhou para %s: %s", consulta, erro)
        return None
    finally:
        time.sleep(1.1)
    if not dados:
        log.info("sem resultado no Nominatim para %s", consulta)
        return None
    return round(float(dados[0]["lat"]), 4), round(float(dados[0]["lon"]), 4)


def geocodifica(locais: set[tuple[str, str, str]]) -> dict[str, list[float] | None]:
    """Obtém coordenadas aproximadas (centro da cidade) com cache em disco.

    Args:
        locais: trios (cidade, estado, país).

    Returns:
        Mapa da chave "cidade|estado|país" para [lat, lon] ou `None`.
    """
    cache = (
        json.loads(CACHE_GEO.read_text(encoding="utf-8")) if CACHE_GEO.exists() else {}
    )
    for cidade, estado, pais in sorted(locais):
        chave = f"{cidade}|{estado}|{pais}"
        if chave in cache:
            continue
        coord = _consulta_nominatim({"city": cidade, "state": estado, "country": pais})
        if coord is None:
            coord = _consulta_nominatim({"q": f"{cidade}, {pais}"})
        cache[chave] = list(coord) if coord else None
        CACHE_GEO.write_text(
            json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8"
        )
    return cache


CAMPOS_PESQUISA = (
    "instituicao_atual",
    "cargo",
    "cidade",
    "estado",
    "pais",
    "situacao",
    "confirmado",
    "confianca",
    "ano_evidencia",
    "evidencia_url",
    "evidencia_resumo",
    "ultima_afiliacao_conhecida",
    "ano_ultima_afiliacao",
    "observacoes",
)


def sigla(instituicao: str) -> str:
    """Extrai a sigla principal da instituição (primeira entre parênteses)."""
    achado = re.search(r"\(([A-Z][A-Za-z/\-]{1,14})\)", instituicao or "")
    if achado:
        return achado.group(1)
    return (instituicao or "").split(",")[0].strip()


def limpa_nome(pesquisado: str, bibliografico: str) -> str:
    """Escolhe o nome final, sem comentários entre parênteses.

    Nome marcado como hipótese não substitui o nome bibliográfico; a
    hipótese continua registrada nas observações.
    """
    if not pesquisado or "hipótese" in pesquisado:
        return bibliografico
    return re.sub(r"\s*\([^)]*\)", "", pesquisado).strip() or bibliografico


def ids_pesquisa(grupo: list[Ocorrencia], por_variante: dict[str, str]) -> set[str]:
    """Lista os IDs dos lotes de pesquisa associados às variantes do grupo."""
    nomes = {o.autor.nome.strip() for o in grupo}
    return {por_variante[n] for n in nomes if n in por_variante}


def remapeia_ids(cols: list[dict], mapa: dict[str, str]) -> None:
    """Troca, nas observações, os IDs dos lotes pelos IDs finais."""
    for col in cols:
        col["observacoes"] = re.sub(
            r"\bC\d{3}\b",
            lambda m: mapa.get(m.group(0), m.group(0)),
            col["observacoes"],
        )


def monta_colaborador(
    cid: str, grupo: list[Ocorrencia], pubs: list[Publicacao], pesq: dict
) -> dict:
    """Combina o resumo bibliográfico do coautor com a pesquisa de afiliação."""
    base = resume_coautor(grupo, pubs)
    orcids = sorted({*base["orcid"], *([pesq["orcid"]] if pesq.get("orcid") else [])})
    variantes = sorted({*base["variantes"], base["nome"]})
    nome = limpa_nome(pesq.get("nome_canonico") or "", base["nome"])
    col = {
        "id": cid,
        "nome": nome,
        "variantes": [v for v in variantes if v != nome],
        "n_publicacoes": base["n_publicacoes"],
        "primeiro_ano": base["primeiro_ano"],
        "ultimo_ano": base["ultimo_ano"],
        "openalex": base["openalex"],
        "orcid": orcids,
        "dblp": pesq.get("dblp", ""),
        "lattes": pesq.get("lattes", ""),
        "pagina_pessoal": pesq.get("pagina_pessoal", ""),
        "afiliacao_epoca": pesq.get("afiliacao_na_epoca")
        or "; ".join(base["afiliacao_epoca"][:3]),
        "afiliacao_epoca_openalex": base["afiliacao_epoca"],
    }
    for campo in CAMPOS_PESQUISA:
        col[campo] = pesq.get(campo, "")
    col["instituicao_sigla"] = sigla(col["instituicao_atual"])
    if not pesq:
        col.update(
            situacao="desconhecido",
            confirmado=False,
            confianca="baixa",
            observacoes="sem resultado de pesquisa",
        )
    col["publicacoes"] = [pubs[i].titulo for i in base["indices_publicacoes"]]
    return col


def autores_canonicos(pub_idx: int, pub: Publicacao, nome_por_oc: dict) -> list[str]:
    """Lista os autores da publicação com os nomes canônicos dos coautores."""
    nomes = []
    for autor in pub.autores:
        nomes.append(nome_por_oc.get((pub_idx, autor.nome), autor.nome.strip()))
    return [("Diego Kreutz" if "kreutz" in n.lower() else n) for n in nomes]


def grava_publicacoes(pubs: list[Publicacao], nome_por_oc: dict) -> None:
    """Grava `publicacoes.csv` (uma linha por publicação deduplicada)."""
    with (RAIZ / "publicacoes.csv").open("w", encoding="utf-8", newline="") as arq:
        w = csv.writer(arq)
        w.writerow(
            [
                "id",
                "ano",
                "titulo",
                "veiculo",
                "tipo",
                "doi",
                "url",
                "autores",
                "n_autores",
                "coautoria_contada",
                "fontes",
                "observacoes",
            ]
        )
        for i, pub in enumerate(pubs):
            url = f"https://doi.org/{pub.doi}" if pub.doi else pub.url
            autores = autores_canonicos(i, pub, nome_por_oc)
            w.writerow(
                [
                    f"P{i + 1:03d}",
                    pub.ano or "",
                    pub.titulo,
                    pub.veiculo,
                    tipo_pt(pub),
                    pub.doi,
                    url,
                    "; ".join(autores),
                    len(autores),
                    "sim" if pub.coautoria else "não",
                    "; ".join(pub.fontes),
                    pub.obs,
                ]
            )


def _texto(valor: object) -> str:
    """Converte listas e booleanos em texto de CSV."""
    if isinstance(valor, list):
        return "; ".join(str(v) for v in valor)
    if isinstance(valor, bool):
        return "sim" if valor else "não"
    return "" if valor is None else str(valor)


def grava_colaboradores(cols: list[dict]) -> None:
    """Grava `colaboradores.csv`."""
    campos = [
        k for k in cols[0] if k not in {"publicacoes", "afiliacao_epoca_openalex"}
    ]
    with (RAIZ / "colaboradores.csv").open("w", encoding="utf-8", newline="") as arq:
        w = csv.writer(arq)
        w.writerow([*campos, "publicacoes_conjuntas"])
        for col in cols:
            w.writerow([*(_texto(col[k]) for k in campos), _texto(col["publicacoes"])])


def agrupa_cidades(cols: list[dict]) -> list[dict]:
    """Agrupa os colaboradores por cidade atual, para os marcadores do mapa."""
    cidades: dict[tuple, dict] = {}
    for col in cols:
        if col["lat"] is None:
            continue
        chave = (col["cidade"], col["pais"])
        item = cidades.setdefault(
            chave,
            {
                "cidade": col["cidade"],
                "estado": col["estado"],
                "pais": col["pais"],
                "lat": col["lat"],
                "lon": col["lon"],
                "n_colaboradores": 0,
                "n_confirmados": 0,
                "n_publicacoes_conjuntas": 0,
                "instituicoes": [],
                "colaboradores": [],
            },
        )
        item["n_colaboradores"] += 1
        item["n_confirmados"] += int(bool(col["confirmado"]))
        item["n_publicacoes_conjuntas"] += col["n_publicacoes"]
        if (
            col["instituicao_atual"]
            and col["instituicao_atual"] not in item["instituicoes"]
        ):
            item["instituicoes"].append(col["instituicao_atual"])
        item["colaboradores"].append(
            {
                "id": col["id"],
                "nome": col["nome"],
                "instituicao": col["instituicao_atual"],
                "situacao": col["situacao"],
                "n_publicacoes": col["n_publicacoes"],
                "confianca": col["confianca"],
                "confirmado": col["confirmado"],
            }
        )
    return sorted(cidades.values(), key=lambda c: (-c["n_colaboradores"], c["cidade"]))


def resumo_por(cols: list[dict], campo: str) -> list[dict]:
    """Conta colaboradores e publicações conjuntas por país, instituição etc."""
    cont: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    for col in cols:
        chave = col[campo] or "não confirmado"
        cont[chave][0] += 1
        cont[chave][1] += col["n_publicacoes"]
    return [
        {campo: k, "n_colaboradores": v[0], "n_publicacoes_conjuntas": v[1]}
        for k, v in sorted(cont.items(), key=lambda kv: (-kv[1][0], kv[0]))
    ]


def totais(cols: list[dict], n_pubs: int) -> dict:
    """Calcula os totais gerais do levantamento."""
    no_mapa = [c for c in cols if c["lat"] is not None]
    return {
        "publicacoes": n_pubs,
        "colaboradores": len(cols),
        "confirmados": sum(1 for c in cols if c["confirmado"]),
        "no_mapa": len(no_mapa),
        "paises": len({c["pais"] for c in no_mapa}),
        "cidades": len({(c["cidade"], c["pais"]) for c in no_mapa}),
    }


def grava_json(cols: list[dict], n_pubs: int) -> None:
    """Grava `colaboradores.json`, pronto para desenhar o mapa."""
    dados = {
        "gerado_em": time.strftime("%Y-%m-%d"),
        "referencia": "dezembro de 2026",
        "autor_central": SEDE,
        "totais": totais(cols, n_pubs),
        "cidades": agrupa_cidades(cols),
        "paises": resumo_por(cols, "pais"),
        "colaboradores": [
            {k: v for k, v in c.items() if k != "afiliacao_epoca_openalex"}
            for c in cols
        ],
    }
    (RAIZ / "colaboradores.json").write_text(
        json.dumps(dados, ensure_ascii=False, indent=1), encoding="utf-8"
    )


def main() -> int:
    """Executa a etapa final completa."""
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    pubs, grupos, _ = monta()
    resultados, por_variante = carrega_pesquisa()
    cols, nome_por_oc, mapa = [], {}, {}
    for k, grupo in enumerate(grupos):
        col = monta_colaborador(
            f"C{k + 1:03d}", grupo, pubs, acha_pesquisa(grupo, resultados, por_variante)
        )
        cols.append(col)
        mapa.update(dict.fromkeys(ids_pesquisa(grupo, por_variante), col["id"]))
        for oc in grupo:
            nome_por_oc[(oc.pub, oc.autor.nome)] = col["nome"]
    remapeia_ids(cols, mapa)
    locais = {(c["cidade"], c["estado"], c["pais"]) for c in cols if c["cidade"]}
    geo = geocodifica(locais)
    for col in cols:
        coord = (
            geo.get(f"{col['cidade']}|{col['estado']}|{col['pais']}")
            if col["cidade"]
            else None
        )
        col["lat"], col["lon"] = (coord[0], coord[1]) if coord else (None, None)
    grava_publicacoes(pubs, nome_por_oc)
    grava_colaboradores(cols)
    grava_json(cols, len(pubs))
    sem_pesquisa = [
        c["nome"] for c in cols if c["observacoes"] == "sem resultado de pesquisa"
    ]
    log.info(
        "publicações %d, colaboradores %d, sem pesquisa %d: %s",
        len(pubs),
        len(cols),
        len(sem_pesquisa),
        sem_pesquisa,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
