"""Cruza as instituições citantes com rankings globais de Computação.

Rankings usados (arquivos em `dados/rankings/`): CSRankings (posição
recalculada a partir dos dados abertos), QS, THE e ShanghaiRanking (GRAS).
Os nomes de cada instituição vêm do ROR (rótulos em várias línguas e
apelidos) e do OpenAlex; a comparação é feita por nome normalizado dentro do
mesmo país e, no CSRankings, também pelo domínio da página do departamento.
"""

from __future__ import annotations

import csv
import difflib
import logging
import math
import re
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import urlparse

from modelo import RAIZ, Registro, chave_titulo, le_json_opcional

log = logging.getLogger(__name__)

RANKINGS = RAIZ / "dados" / "rankings"

ANO_FINAL_CSR = 2026
ANOS_CSR = 10
"""Janela padrão do csrankings.org: do ano corrente menos 10 até o ano corrente."""

PAI_CSR = {
    **dict.fromkeys(("aaai", "ijcai"), "ai"),
    **dict.fromkeys(("cvpr", "eccv", "iccv"), "vision"),
    **dict.fromkeys(("icml", "iclr", "kdd", "nips"), "mlmining"),
    **dict.fromkeys(("acl", "emnlp", "naacl"), "nlp"),
    **dict.fromkeys(("sigir", "www"), "inforet"),
    **dict.fromkeys(("asplos", "isca", "micro", "hpca"), "arch"),
    **dict.fromkeys(("ccs", "oakland", "usenixsec", "ndss"), "sec"),
    **dict.fromkeys(("vldb", "sigmod", "icde", "pods"), "mod"),
    **dict.fromkeys(("dac", "iccad"), "da"),
    **dict.fromkeys(("emsoft", "rtas", "rtss"), "bed"),
    **dict.fromkeys(("sc", "hpdc", "ics"), "hpc"),
    **dict.fromkeys(("mobicom", "mobisys", "sensys"), "mobile"),
    **dict.fromkeys(("imc", "sigmetrics"), "metrics"),
    **dict.fromkeys(("osdi", "sosp", "eurosys", "fast", "usenixatc"), "ops"),
    **dict.fromkeys(("popl", "pldi", "oopsla", "icfp"), "plan"),
    **dict.fromkeys(("fse", "icse", "ase", "issta"), "soft"),
    **dict.fromkeys(("nsdi", "sigcomm"), "comm"),
    **dict.fromkeys(("siggraph", "siggraph-asia", "eurographics"), "graph"),
    **dict.fromkeys(("focs", "soda", "stoc"), "act"),
    **dict.fromkeys(("crypto", "eurocrypt"), "crypt"),
    **dict.fromkeys(("cav", "lics"), "log"),
    **dict.fromkeys(("ismb", "recomb"), "bio"),
    **dict.fromkeys(("ec", "wine"), "ecom"),
    **dict.fromkeys(("chiconf", "ubicomp", "uist"), "chi"),
    **dict.fromkeys(("icra", "iros", "rss"), "robotics"),
    **dict.fromkeys(("vis", "vr"), "visualization"),
    "sigcse": "csed",
}
"""Conferência do CSRankings e a área a que ela soma (cópia de `parentMap`)."""

SEGUNDO_NIVEL_CSR = frozenset(
    "ase issta icde pods hpca ndss eurosys eurographics fast usenixatc icfp oopsla kdd".split()
)
"""Conferências desligadas por padrão no csrankings.org (`nextTier`)."""

AREAS_CSR = 27
"""Áreas de topo do CSRankings (IA, sistemas, teoria e interdisciplinares)."""

PAISES_EXTRA = {
    "hong kong sar china": "HK",
    "china hong kong": "HK",
    "macao sar china": "MO",
    "china macau": "MO",
    "china taiwan": "TW",
    "china mainland": "CN",
    "netherlands": "NL",
    "czech republic": "CZ",
    "russian federation": "RU",
    "turkey": "TR",
    "brunei darussalam": "BN",
    "iceland": "IS",
    "northern cyprus": "CY",
}
"""Grafias de país dos rankings que o ROR escreve de outro jeito."""

PALAVRAS_VAZIAS = frozenset(
    {"the", "of", "at", "in", "and", "de", "del", "da", "do", "di", "du", "la", "le", "der"}
)
ABREVIACOES = {
    "univ": "university",
    "inst": "institute",
    "tech": "technology",
    "info": "information",
    "eng": "engineering",
    "sci": "science",
}
"""Abreviações do CSRankings ("Univ. of California - Davis")."""

DIGRAFOS = (("ae", "a"), ("oe", "o"), ("ue", "u"))
"""Transliteração alemã (Universitaet, Universität): aplicada dos dois lados."""

TRECHOS = re.compile(r",|\s[-\u2013]\s|\u2013|\s-(?=\w)|(?<=\w)-\s")
PARENTESES = re.compile(r"\s*\([^)]*\)")
EQUIVALENCIAS = "equivalencias.json"
TIPO_ENSINO = "education"

SUFIXOS_DOMINIO = frozenset(
    {"ac", "co", "com", "edu", "gov", "net", "org", "or", "go", "ne", "res"}
)


@dataclass(frozen=True)
class Entrada:
    """Uma linha de um ranking de universidades."""

    posicao: int
    texto: str
    nome: str
    cc: str
    dominio: str = ""


@dataclass(frozen=True)
class Ranking:
    """Ranking de universidades já carregado."""

    chave: str
    nome: str
    edicao: str
    url: str
    entradas: tuple[Entrada, ...]


@dataclass
class Indice:
    """Instituições citantes indexadas por nome normalizado e por domínio.

    `manuais` guarda as equivalências conferidas à mão; uma lista vazia lá
    quer dizer "esta entrada não corresponde a nenhuma instituição citante".
    """

    por_nome: dict[tuple[str, str], set[str]]
    por_dominio: dict[tuple[str, str], set[str]]
    nomes: dict[str, str] = field(default_factory=dict)
    manuais: dict[str, set[str]] = field(default_factory=dict)


def chave_inst(nome: str) -> str:
    """Normaliza o nome de uma instituição para comparação.

    Args:
        nome: nome como a fonte escreve.

    Returns:
        As palavras em minúsculas, sem acentos, pontuação, apóstrofos nem
        palavras de ligação ("the", "of", "de"...).
    """
    base = re.sub(r"['\u2019]", "", nome)
    palavras = [
        ABREVIACOES.get(p, p)
        for p in chave_titulo(base).split()
        if p not in PALAVRAS_VAZIAS
    ]
    texto = " ".join(palavras)
    for de, para in DIGRAFOS:
        texto = texto.replace(de, para)
    return texto


def variantes(nome: str) -> set[str]:
    """Formas comparáveis de um nome de ranking, com e sem a parte entre parênteses.

    Args:
        nome: nome como o ranking escreve.

    Returns:
        As chaves normalizadas, sem as vazias.
    """
    chaves = {chave_inst(nome), chave_inst(PARENTESES.sub("", nome))}
    return {c for c in chaves if c}


def trechos(nome: str) -> list[str]:
    """Trechos de um nome separados por vírgula ou traço que valem como nome próprio.

    Vale o primeiro trecho; os seguintes só quando os anteriores são siglas
    ("KIT, Karlsruhe Institute of Technology"). Assim "Royal Holloway,
    University of London" não vira "University of London".

    Args:
        nome: nome como o ranking escreve.

    Returns:
        As chaves normalizadas dos trechos utilizáveis, na ordem.
    """
    saida = []
    for parte in TRECHOS.split(PARENTESES.sub("", nome)):
        chave = chave_inst(parte)
        if len(chave.split()) >= 2:
            saida.append(chave)
            break
    return saida


def dominio_base(url: str) -> str:
    """Domínio registrável de um endereço (ex.: `informatyka.agh.edu.pl` vira `agh.edu.pl`).

    Args:
        url: endereço da página ou domínio puro.

    Returns:
        O domínio, ou texto vazio se não houver.
    """
    host = (urlparse(url if "//" in url else "//" + url).hostname or "").lower()
    partes = [p for p in host.split(".") if p and p != "www"]
    if len(partes) < 2:
        return ""
    tamanho = 3 if len(partes) >= 3 and partes[-2] in SUFIXOS_DOMINIO else 2
    return ".".join(partes[-tamanho:])


def codigos_pais(ror: list[Registro]) -> dict[str, str]:
    """Mapa de nome de país (normalizado) para código ISO, tirado do ROR.

    Args:
        ror: registros do ROR das instituições citantes.

    Returns:
        O mapa, já com as grafias de `PAISES_EXTRA`.
    """
    mapa = dict(PAISES_EXTRA)
    for org in ror:
        for loc in org.get("locations", []):
            det = loc.get("geonames_details", {})
            if det.get("country_name") and det.get("country_code"):
                mapa[chave_inst(det["country_name"])] = det["country_code"]
    return mapa


def _nomes_ror(org: Registro) -> set[str]:
    """Nomes de uma organização do ROR, sem as siglas (ambíguas demais)."""
    return {
        n["value"] for n in org.get("names", []) if "acronym" not in n.get("types", [])
    }


def _dominios_ror(org: Registro) -> set[str]:
    """Domínios registráveis de uma organização do ROR."""
    urls = list(org.get("domains", []))
    urls += [lk["value"] for lk in org.get("links", []) if lk.get("type") == "website"]
    return {d for d in map(dominio_base, urls) if d}


def indexa(insts: dict[str, Registro], ror: list[Registro]) -> Indice:
    """Indexa as instituições citantes por (nome normalizado, país) e por domínio.

    O índice de domínios só tem instituições de ensino, para que o domínio de
    uma universidade não traga junto os laboratórios que o compartilham.

    Args:
        insts: instituições agregadas, pelo ID do OpenAlex.
        ror: registros do ROR das instituições citantes.

    Returns:
        O índice.
    """
    por_ror = {org["id"].rsplit("/", 1)[-1]: org for org in ror}
    idx = Indice(defaultdict(set), defaultdict(set))
    for iid, inst in insts.items():
        org = por_ror.get(inst.get("ror") or "", {})
        cc = inst.get("cc") or ""
        idx.nomes[iid] = chave_inst(inst.get("nome") or "")
        for nome in _nomes_ror(org) | {inst.get("nome") or ""}:
            if chave := chave_inst(nome):
                idx.por_nome[(chave, cc)].add(iid)
        if inst.get("tipo") == TIPO_ENSINO:
            for dom in _dominios_ror(org):
                idx.por_dominio[(dom, cc)].add(iid)
    idx.manuais = _manuais(insts)
    return idx


def _manuais(insts: dict[str, Registro]) -> dict[str, set[str]]:
    """Equivalências conferidas à mão: nome no ranking para nomes no OpenAlex.

    Args:
        insts: instituições agregadas, pelo ID do OpenAlex.

    Returns:
        A chave normalizada do nome no ranking e os IDs correspondentes.
    """
    pares: dict[str, list[str]] = le_json_opcional(RANKINGS / EQUIVALENCIAS, {})
    por_nome: dict[str, set[str]] = defaultdict(set)
    for iid, inst in insts.items():
        por_nome[inst.get("nome") or ""].add(iid)
    saida: dict[str, set[str]] = {}
    for nome_rk, nomes_oa in pares.items():
        ids = set().union(*(por_nome.get(n, set()) for n in nomes_oa))
        if nomes_oa and not ids:
            log.warning("equivalência sem instituição citante: %s", nome_rk)
        saida[chave_inst(nome_rk)] = ids
    return saida


def _pelo_dominio(entrada: Entrada, idx: Indice) -> set[str]:
    """Instituição de ensino do mesmo país com o domínio da entrada, a de nome mais parecido."""
    candidatos = idx.por_dominio.get((entrada.dominio, entrada.cc), set())
    if not candidatos:
        return set()
    alvo = chave_inst(entrada.nome)
    melhor = max(
        sorted(candidatos),
        key=lambda iid: difflib.SequenceMatcher(None, alvo, idx.nomes[iid]).ratio(),
    )
    return {melhor}


def casa(entrada: Entrada, idx: Indice) -> set[str]:
    """Instituições citantes que correspondem a uma entrada de ranking.

    Na ordem: equivalência manual; nome completo no mesmo país; primeiro
    trecho do nome; domínio da página (só no CSRankings).

    Args:
        entrada: linha do ranking.
        idx: índice das instituições citantes.

    Returns:
        Os IDs do OpenAlex encontrados (vazio se nenhum).
    """
    manual = idx.manuais.get(chave_inst(entrada.nome))
    if manual is not None:
        return set(manual)
    achados: set[str] = set()
    for chave in variantes(entrada.nome):
        achados |= idx.por_nome.get((chave, entrada.cc), set())
    for chave in [] if achados else trechos(entrada.nome):
        achados |= idx.por_nome.get((chave, entrada.cc), set())
    if not achados and entrada.dominio:
        achados = _pelo_dominio(entrada, idx)
    return achados


def le_ranking_csv(chave: str, nome: str, url: str, paises: dict[str, str]) -> Ranking | None:
    """Lê um ranking no formato `posicao,posicao_texto,nome,pais,edicao`.

    Args:
        chave: pasta e prefixo do arquivo (ex.: `qs` para `qs/qs_cs.csv`).
        nome: nome do ranking para a página.
        url: página pública do ranking.
        paises: mapa de nome de país para código ISO.

    Returns:
        O ranking, ou `None` se o arquivo não existir.
    """
    caminho = RANKINGS / chave / f"{chave}_cs.csv"
    if not caminho.exists():
        log.warning("ranking ausente: %s", caminho)
        return None
    with caminho.open(encoding="utf-8", newline="") as f:
        linhas = list(csv.DictReader(f))
    entradas = tuple(
        Entrada(
            int(lin["posicao"]),
            lin["posicao_texto"].replace("\u2013", "-"),
            lin["nome"],
            paises.get(chave_inst(lin["pais"]), ""),
        )
        for lin in linhas
    )
    sem_pais = sorted({lin["pais"] for lin in linhas if not paises.get(chave_inst(lin["pais"]))})
    if sem_pais:
        log.warning("%s: países sem código: %s", chave, sem_pais)
    return Ranking(chave, nome, linhas[0]["edicao"] if linhas else "", url, entradas)


def pontos_csr(caminho: Path, ano_final: int = ANO_FINAL_CSR) -> dict[str, float]:
    """Pontuação de cada departamento pelo critério padrão do csrankings.org.

    Média geométrica, nas áreas de topo, de (publicações ajustadas + 1),
    contando só as conferências de primeiro nível na janela de anos padrão.

    Args:
        caminho: `generated-author-info.csv` do CSRankings.
        ano_final: último ano da janela.

    Returns:
        A pontuação de cada departamento.
    """
    por_area: dict[tuple[str, str], float] = defaultdict(float)
    with caminho.open(encoding="utf-8", newline="") as f:
        for lin in csv.DictReader(f):
            conf = lin["area"]
            if conf in SEGUNDO_NIVEL_CSR or not ano_final - ANOS_CSR <= int(lin["year"]) <= ano_final:
                continue
            por_area[(lin["dept"], PAI_CSR.get(conf, conf))] += float(lin["adjustedcount"])
    log_soma: dict[str, float] = defaultdict(float)
    for (dept, _), soma in por_area.items():
        log_soma[dept] += math.log(soma + 1.0)
    return {dept: math.exp(v / AREAS_CSR) for dept, v in log_soma.items()}


def posicoes(pontos: dict[str, float]) -> dict[str, int]:
    """Posição de cada um pela pontuação, com empates na mesma posição.

    Args:
        pontos: pontuação de cada departamento.

    Returns:
        A posição (1 é a maior pontuação).
    """
    ordem = sorted(pontos.items(), key=lambda kv: -kv[1])
    pos: dict[str, int] = {}
    for i, (dept, valor) in enumerate(ordem):
        anterior = ordem[i - 1] if i else None
        empate = anterior is not None and round(anterior[1], 6) == round(valor, 6)
        pos[dept] = pos[anterior[0]] if empate and anterior else i + 1
    return pos


def le_csrankings(paises_iso: set[str]) -> Ranking | None:
    """Recalcula o CSRankings mundial a partir dos dados abertos.

    Args:
        paises_iso: códigos ISO válidos (para conferir os do CSRankings).

    Returns:
        O ranking, ou `None` se os arquivos não existirem.
    """
    pasta = RANKINGS / "csrankings"
    autores, insts = pasta / "generated-author-info.csv", pasta / "institutions.csv"
    if not autores.exists() or not insts.exists():
        log.warning("CSRankings ausente em %s", pasta)
        return None
    with insts.open(encoding="utf-8", newline="") as f:
        info = {lin["institution"]: lin for lin in csv.DictReader(f)}
    pos = posicoes(pontos_csr(autores))
    entradas = []
    for dept, p in sorted(pos.items(), key=lambda kv: kv[1]):
        lin = info.get(dept, {})
        cc = (lin.get("countryabbrv") or "").upper()
        cc = "GB" if cc == "UK" else cc
        entradas.append(
            Entrada(p, str(p), dept, cc if cc in paises_iso else "", dominio_base(lin.get("homepage") or ""))
        )
    edicao = f"{ANO_FINAL_CSR - ANOS_CSR}-{ANO_FINAL_CSR}"
    return Ranking("csr", "CSRankings", edicao, "https://csrankings.org", tuple(entradas))


def carrega_rankings(ror: list[Registro]) -> list[Ranking]:
    """Carrega os quatro rankings de universidades disponíveis.

    Args:
        ror: registros do ROR das instituições citantes.

    Returns:
        Os rankings encontrados, na ordem de exibição.
    """
    paises = codigos_pais(ror)
    fontes = [
        le_csrankings(set(paises.values())),
        le_ranking_csv(
            "qs",
            "QS",
            "https://www.topuniversities.com/university-subject-rankings/computer-science-information-systems",
            paises,
        ),
        le_ranking_csv(
            "the",
            "THE",
            "https://www.timeshighereducation.com/world-university-rankings/2026/subject-ranking/computer-science",
            paises,
        ),
        le_ranking_csv(
            "gras", "ShanghaiRanking", "https://www.shanghairanking.com/rankings/gras/2026/AS0210", paises
        ),
    ]
    return [r for r in fontes if r]


def le_ror() -> list[Registro]:
    """Lê o recorte do ROR com as instituições citantes.

    Returns:
        Os registros (lista vazia se o arquivo não existir).
    """
    dados: list[Registro] = le_json_opcional(RANKINGS / "ror" / "ror_citantes.json", [])
    return dados


@dataclass
class Resultado:
    """Posições encontradas e o resumo de cada ranking."""

    por_inst: dict[str, dict[str, Entrada]]
    resumo: list[Registro]


FAIXAS = (10, 50, 100, 200, 500)


def _resumo(rk: Ranking, casadas: list[Entrada]) -> Registro:
    """Resumo de um ranking: tamanho, edição e quantas das primeiras citam."""
    return {
        "k": rk.chave,
        "n": rk.nome,
        "ed": rk.edicao,
        "url": rk.url,
        "tam": len(rk.entradas),
        "cit": len(casadas),
        "faixas": [[f, sum(1 for e in casadas if e.posicao <= f)] for f in FAIXAS if f < len(rk.entradas)],
    }


def cruza_universidades(insts: dict[str, Registro]) -> Resultado:
    """Acha a posição de cada instituição citante em cada ranking.

    Args:
        insts: instituições agregadas, pelo ID do OpenAlex.

    Returns:
        As posições por instituição (chave do ranking para a entrada) e o
        resumo de cada ranking.
    """
    ror = le_ror()
    idx = indexa(insts, ror)
    res = Resultado(defaultdict(dict), [])
    for rk in carrega_rankings(ror):
        casadas = []
        for ent in rk.entradas:
            achados = casa(ent, idx)
            for iid in achados:
                atual = res.por_inst[iid].get(rk.chave)
                if atual is None or ent.posicao < atual.posicao:
                    res.por_inst[iid][rk.chave] = ent
            if achados:
                casadas.append(ent)
        res.resumo.append(_resumo(rk, casadas))
        log.info("%s: %d de %d entradas citam", rk.nome, len(casadas), len(rk.entradas))
    return res
