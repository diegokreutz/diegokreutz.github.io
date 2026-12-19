"""Carga dos dados brutos e montagem do grafo de citações deduplicado.

Junta os citantes do OpenAlex, do OpenCitations e do Semantic Scholar, tira os
registros que não são trabalhos, funde duplicatas e lê os dados auxiliares
(instituições, perfil do Google Scholar, segunda geração e coautores).
"""

from __future__ import annotations

import re
from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass, field
from pathlib import Path

from modelo import (
    BRUTOS,
    COLAB,
    EXCLUSOES,
    TAMANHO_MIN_TITULO,
    Citante,
    Registro,
    chave_titulo,
    citante_crossref,
    citante_oa,
    citante_s2,
    le_json,
    le_json_opcional,
    partes_nome,
    sem_prefixo_doi,
    sobrenomes,
    sufixo,
    valor,
)

TIPOS_EXCLUIDOS = {
    "paratext",
    "peer-review",
    "erratum",
    "retraction",
    "supplementary-materials",
}
TITULO_NAO_TRABALHO = re.compile(
    r"^(front matter|back matter|bibliography|references|index|contents|"
    r"table of contents|editorial board|volumen completo|proceedings|"
    r"title page|cover|preface|prefacio|apresentacao|untitled)$|"
    r"^(anais|anais do|anais da|proceedings of the \d|"
    r"proceedings of the [0-9a-z ]*(conference|symposium|workshop)|minicursos|"
    r"livro de minicursos|actas|atas|withdrawn|https? doi org|"
    r"proceedings and report|proceedings of [a-z]+ \d{4}$|"
    r"proceedings of international conference|"
    r"(communication|position) papers of the|xovetic \d{4}$|"
    r"current directions of development of information and communication)\b|"
    r"\bminicursos d[oae]s? |\bproceedings$|"
    r"^topicos em gerenciamento de dados|"
    r"\b\d+(st|nd|rd|th) (eai )?international (conference|workshop|symposium)"
    r"[a-z ]* \d{4}\b|"
    r"\bphd (position|student position|vacanc)|\bturnitin\b|we are intechopen|"
    r"this paper is included in the proceedings|repository istituzionale|"
    r"\buva dare\b",
)
ORDEM_CLASSE = {
    "periódico": 0,
    "conferência": 1,
    "livro ou série": 2,
    "tese ou dissertação": 3,
    "outro": 4,
    "repositório ou preprint": 5,
    "sem veículo": 6,
}
"""Preferência de versão ao fundir duplicatas (menor valor fica como base)."""

MIN_CITANTES_S2 = 10
"""Abaixo deste número de citantes no S2, a obra é aceita sem conferência."""

FRACAO_CASADOS_S2 = 0.3
"""Fração mínima de citantes do S2 que precisa coincidir com as outras fontes."""


@dataclass
class Dados:  # pylint: disable=too-many-instance-attributes
    """Resultado da carga: obras de Diego Kreutz, citantes e contagens auxiliares.

    Cada campo é um insumo distinto da agregação e do relatório; por isso a
    classe tem mais atributos do que o limite usual do pylint.
    """

    obras: list[Registro]
    principais: dict[str, list[Registro]]
    citantes: dict[str, Citante]
    instituicoes: dict[str, Registro] = field(default_factory=dict)
    scholar: Registro = field(default_factory=dict)
    s2_contagem: dict[str, int] = field(default_factory=dict)
    s2_novos: int = 0
    oc_contagem: dict[str, int] = field(default_factory=dict)
    oc_novos: int = 0
    duplicados: int = 0
    segunda: set[str] = field(default_factory=set)
    lotes: tuple[int, int] = (0, 0)
    coautores: set[str] = field(default_factory=set)
    nomes_coautores: dict[str, list[list[str]]] = field(default_factory=dict)
    faltam: list[str] = field(default_factory=list)
    excluidos: dict[str, str] = field(default_factory=dict)
    s2_descartados: dict[str, int] = field(default_factory=dict)
    s2_sem_prova: dict[str, Citante] = field(default_factory=dict)
    segunda_bruta: int = 0


@dataclass
class Indices:
    """Índices de citantes já conhecidos, por DOI e por título normalizado."""

    por_doi: dict[str, Citante]
    por_titulo: dict[str, Citante]

    @classmethod
    def do_catalogo(cls, citantes: dict[str, Citante]) -> Indices:
        """Indexa os citantes do catálogo por DOI e por título longo o bastante.

        Args:
            citantes: catálogo em construção.

        Returns:
            Os índices (em título repetido, vale o último citante).
        """
        return cls(
            por_doi={c.doi.lower(): c for c in citantes.values() if c.doi},
            por_titulo={
                k: c
                for c in citantes.values()
                if len(k := chave_titulo(c.titulo)) >= TAMANHO_MIN_TITULO
            },
        )

    def procura(self, novo: Citante) -> Citante | None:
        """Procura um citante conhecido com o mesmo DOI ou o mesmo título.

        Args:
            novo: citante recém-convertido.

        Returns:
            O citante conhecido, ou `None`.
        """
        alvo = self.por_doi.get(novo.doi) if novo.doi else None
        k = chave_titulo(novo.titulo)
        return alvo or (
            self.por_titulo.get(k) if len(k) >= TAMANHO_MIN_TITULO else None
        )

    def acrescenta(self, novo: Citante) -> None:
        """Registra um citante novo nos dois índices.

        Args:
            novo: citante acrescentado ao catálogo.
        """
        if novo.doi:
            self.por_doi[novo.doi] = novo
        if len(chave_titulo(novo.titulo)) >= TAMANHO_MIN_TITULO:
            self.por_titulo[chave_titulo(novo.titulo)] = novo


# ---------------------------------------------------------------- OpenAlex
def agrupa_obras(
    obras: list[Registro],
) -> tuple[dict[str, str], dict[str, list[Registro]]]:
    """Agrupa as versões de uma mesma obra de Diego Kreutz pelo título.

    A versão principal de cada grupo é a mais citada (empate pelo ID).

    Args:
        obras: trabalhos de Diego Kreutz no OpenAlex.

    Returns:
        O grupo de cada ID e as versões de cada grupo, a principal primeiro.
    """
    grupos: dict[str, list[Registro]] = defaultdict(list)
    for o in obras:
        grupos[chave_titulo(o.get("title") or "")].append(o)
    grupo_de = {}
    for lista in grupos.values():
        lista.sort(key=lambda o: (-(o.get("cited_by_count") or 0), o["id"]))
        for o in lista:
            grupo_de[sufixo(o["id"])] = sufixo(lista[0]["id"])
    principais = {sufixo(lista[0]["id"]): lista for lista in grupos.values()}
    return grupo_de, principais


def carrega_openalex(
    obras: list[Registro], grupo_de: dict[str, str]
) -> tuple[dict[str, Citante], list[str]]:
    """Lê os citantes de cada obra coletados do OpenAlex.

    Args:
        obras: trabalhos de Diego Kreutz no OpenAlex.
        grupo_de: grupo de cada obra.

    Returns:
        Os citantes por ID e as obras citadas cujos citantes ainda faltam.
    """
    citantes: dict[str, Citante] = {}
    faltam = []
    for o in obras:
        wid = sufixo(o["id"])
        if (o.get("cited_by_count") or 0) <= 0:
            continue
        arq = BRUTOS / "citantes" / f"{wid}.json"
        if not arq.exists():
            faltam.append(wid)
            continue
        for bruto in le_json(arq):
            cid = sufixo(bruto["id"])
            if cid not in citantes:
                citantes[cid] = citante_oa(bruto)
            citantes[cid].obras_dk.add(grupo_de[wid])
    return citantes, faltam


# ---------------------------------------------------------------- OpenCitations
@dataclass
class MetaOC:
    """Metadados dos citantes que só o OpenCitations liga às obras."""

    oa: dict[str, Registro]
    oa_doi: dict[str, Registro]
    cr: dict[str, Registro]

    @classmethod
    def de_meta(cls, meta: Registro) -> MetaOC:
        """Indexa os metadados do OpenAlex (por ID e DOI) e do Crossref (por DOI).

        Args:
            meta: conteúdo de `oc_meta.json`.

        Returns:
            Os metadados indexados.
        """
        return cls(
            oa={sufixo(o["id"]): o for o in meta["openalex"]},
            oa_doi={
                sem_prefixo_doi(o.get("doi")).lower(): o
                for o in meta["openalex"]
                if o.get("doi")
            },
            cr={r["doi"]: r for r in meta["crossref"]},
        )

    def novo_citante(self, reg: Registro) -> Citante | None:
        """Converte uma ligação do OpenCitations num citante ainda desconhecido.

        Args:
            reg: ligação do OpenCitations, com `openalex` e `doi`.

        Returns:
            O citante, ou `None` quando não há metadados para ele.
        """
        bruto = self.oa.get(reg["openalex"]) or self.oa_doi.get(reg["doi"])
        if bruto is not None:
            return citante_oa(bruto)
        if reg["doi"] in self.cr:
            return citante_crossref(self.cr[reg["doi"]])
        return None


def integra_opencitations(
    obras: list[Registro], grupo_de: dict[str, str], citantes: dict[str, Citante]
) -> tuple[dict[str, int], int]:
    """Confirma ligações e acrescenta citantes que o OpenAlex não liga.

    Args:
        obras: trabalhos de Diego Kreutz no OpenAlex.
        grupo_de: grupo de cada obra.
        citantes: catálogo em construção (alterado aqui).

    Returns:
        A contagem do OpenCitations por grupo e o número de citantes novos.
    """
    oc_contagem: dict[str, int] = {}
    oc_novos = 0
    meta = MetaOC.de_meta(
        le_json_opcional(BRUTOS / "oc_meta.json", {"openalex": [], "crossref": []})
    )
    por_doi_oa = {c.doi.lower(): c for c in citantes.values() if c.doi}
    for o in obras:
        wid = sufixo(o["id"])
        arq = BRUTOS / "oc" / f"{wid}.json"
        if not arq.exists():
            continue
        g = grupo_de[wid]
        lista = le_json(arq)
        oc_contagem[g] = max(oc_contagem.get(g, 0), len(lista))
        for reg in lista:
            alvo = citantes.get(reg["openalex"]) or por_doi_oa.get(reg["doi"])
            if alvo is None:
                alvo = meta.novo_citante(reg)
                if alvo is None:
                    continue
                alvo.fontes = {"OpenCitations"}
                citantes[alvo.id] = alvo
                if alvo.doi:
                    por_doi_oa[alvo.doi.lower()] = alvo
                oc_novos += 1
            alvo.fontes.add("OpenCitations")
            alvo.obras_dk.add(g)
    return oc_contagem, oc_novos


# ---------------------------------------------------------------- Semantic Scholar
def _liga_s2(
    pares: list[tuple[Citante, Citante | None]],
    g: str,
    confiavel: bool,
    citantes: dict[str, Citante],
    indices: Indices,
) -> int:
    """Liga os citantes do S2 de uma obra ao catálogo.

    Args:
        pares: cada citante do S2 com o citante conhecido que lhe corresponde.
        g: grupo da obra citada.
        confiavel: se os citantes exclusivos do S2 podem entrar.
        citantes: catálogo em construção (alterado aqui).
        indices: índices por DOI e título (alterados aqui).

    Returns:
        O número de citantes novos acrescentados.
    """
    novos = 0
    for novo, alvo in pares:
        if alvo:
            alvo.fontes.add("Semantic Scholar")
            alvo.obras_dk.add(g)
            continue
        if not novo.id[3:] or not confiavel:
            continue
        if novo.id not in citantes:
            citantes[novo.id] = novo
            novos += 1
            indices.acrescenta(novo)
        citantes[novo.id].obras_dk.add(g)
    return novos


def confiabilidade_s2(
    pares: Sequence[tuple[Citante, Citante | None]],
) -> tuple[bool, int]:
    """Diz se os citantes do S2 de uma obra são confiáveis.

    Com poucos citantes, aceita sempre; com muitos, exige que uma fração mínima
    deles coincida com citantes já conhecidos.

    Args:
        pares: cada citante do S2 com o citante conhecido que lhe corresponde.

    Returns:
        Se a lista é confiável e quantos citantes coincidiram.
    """
    casados = sum(1 for _, alvo in pares if alvo)
    total = len(pares)
    return total < MIN_CITANTES_S2 or casados >= FRACAO_CASADOS_S2 * total, casados


@dataclass
class ResultadoS2:
    """Contagens da integração do Semantic Scholar."""

    contagem: dict[str, int] = field(default_factory=dict)
    descartados: dict[str, int] = field(default_factory=dict)
    novos: int = 0


def integra_s2(
    obras: list[Registro], grupo_de: dict[str, str], citantes: dict[str, Citante]
) -> ResultadoS2:
    """Acrescenta os citantes do Semantic Scholar que as outras fontes não têm.

    Se poucos citantes do S2 para uma obra coincidem com as outras fontes, o
    registro do S2 é outro trabalho (DOI ou título que caiu no registro errado)
    e os exclusivos saem.

    Args:
        obras: trabalhos de Diego Kreutz no OpenAlex.
        grupo_de: grupo de cada obra.
        citantes: catálogo em construção (alterado aqui).

    Returns:
        A contagem do S2 por grupo, os descartados por grupo e os novos.
    """
    indices = Indices.do_catalogo(citantes)
    res = ResultadoS2()
    for o in obras:
        wid = sufixo(o["id"])
        arq = BRUTOS / "s2" / f"{wid}.json"
        if not arq.exists():
            continue
        brutos = [c for c in valor(le_json(arq), "citantes", []) if c.get("title")]
        g = grupo_de[wid]
        pares = [(novo, indices.procura(novo)) for novo in map(citante_s2, brutos)]
        confiavel, casados = confiabilidade_s2(pares)
        if not confiavel:
            res.descartados[g] = len(pares) - casados
        res.contagem[g] = max(
            res.contagem.get(g, 0), len(pares) if confiavel else casados
        )
        res.novos += _liga_s2(pares, g, confiavel, citantes, indices)
    return res


# ---------------------------------------------------------------- exclusões
def _motivo_exclusao(cid: str, c: Citante, manuais: Registro) -> str:
    """Diz por que um citante sai do catálogo.

    Args:
        cid: ID do citante.
        c: o citante.
        manuais: IDs excluídos à mão.

    Returns:
        O motivo, ou texto vazio quando o citante fica.
    """
    if cid in manuais:
        return "exclusão manual"
    if c.tipo in TIPOS_EXCLUIDOS:
        return f"tipo {c.tipo}"
    if not c.titulo or TITULO_NAO_TRABALHO.search(chave_titulo(c.titulo)):
        return (
            "não é um trabalho citante (capa, volume inteiro, cópia retirada, "
            "anúncio ou título inutilizável)"
        )
    return ""


def aplica_exclusoes(citantes: dict[str, Citante]) -> dict[str, str]:
    """Tira registros que não são trabalhos e falsos positivos conferidos à mão.

    Args:
        citantes: catálogo em construção (alterado aqui).

    Returns:
        Os registros excluídos, com título e motivo.
    """
    manuais = le_json(EXCLUSOES)["ids"] if EXCLUSOES.exists() else {}
    excluidos: dict[str, str] = {}
    for cid, c in list(citantes.items()):
        motivo = _motivo_exclusao(cid, c, manuais)
        if motivo:
            excluidos[cid] = f"{c.titulo} ({motivo})"
            del citantes[cid]
    return excluidos


# ---------------------------------------------------------------- deduplicação
def mesmo_trabalho(cand: Citante, c: Citante) -> bool:
    """Diz se dois citantes de mesmo título são o mesmo trabalho.

    São o mesmo trabalho quando há um sobrenome em comum ou, se falta autor
    num deles, quando o ano é o mesmo e o veículo não diverge.

    Args:
        cand: citante já no catálogo.
        c: citante examinado.

    Returns:
        Verdadeiro quando os dois devem ser fundidos.
    """
    s_a, s_b = sobrenomes(cand), sobrenomes(c)
    if s_a and s_b:
        return bool(s_a & s_b)
    v_a, v_b = chave_titulo(cand.veiculo), chave_titulo(c.veiculo)
    return cand.ano == c.ano and (not v_a or not v_b or v_a == v_b)


def funde(base: Citante, c: Citante) -> None:
    """Funde a duplicata `c` no citante `base`.

    Args:
        base: versão que fica no catálogo (alterada aqui).
        c: versão absorvida.
    """
    base.obras_dk |= c.obras_dk
    base.fontes |= c.fontes
    base.ids_extra.add(c.id)
    base.citacoes = max(base.citacoes, c.citacoes)
    if not base.instituicoes and c.instituicoes:
        base.autores, base.instituicoes, base.paises = (
            c.autores,
            c.instituicoes,
            c.paises,
        )


PREFIXOS_QUASE = re.compile(
    r"^(preprint|title|chapter \d+|illustrated technical paper|withdrawn) "
)
SUFIXOS_QUASE = re.compile(
    r" (full version|extended technical report|extended version|"
    r"version \d+ peer review.*)$"
)
PALAVRAS_VAZIAS = {"a", "an", "the"}


def chave_quase(titulo: str) -> str:
    """Chave tolerante de título: sem prefixos, sufixos, artigos e plurais.

    Junta "Toward" e "Towards", "PREPRINT: X" e "X", "X (Full Version)" e "X".

    Args:
        titulo: título original.

    Returns:
        A chave, ou texto vazio quando o título é curto demais para comparar.
    """
    k = SUFIXOS_QUASE.sub("", PREFIXOS_QUASE.sub("", chave_titulo(titulo)))
    palavras = [p.rstrip("s") for p in k.split() if p not in PALAVRAS_VAZIAS]
    chave = " ".join(palavras)
    return chave if len(chave) >= TAMANHO_MIN_TITULO + 10 else ""


def _quase_mesmo(base: Citante, c: Citante) -> bool:
    """Títulos quase iguais: mesmo trabalho se há sobrenome comum e DOI não diverge."""
    dois_diferentes = bool(base.doi and c.doi and base.doi.lower() != c.doi.lower())
    return bool(sobrenomes(base) & sobrenomes(c)) and not dois_diferentes


def funde_quase_iguais(citantes: dict[str, Citante]) -> int:
    """Segunda passada: funde títulos quase iguais com sobrenome em comum.

    Args:
        citantes: catálogo já deduplicado pela chave exata (alterado no lugar).

    Returns:
        O número de duplicatas fundidas.
    """
    por_chave: dict[str, list[Citante]] = defaultdict(list)
    fundidos = 0
    for c in sorted(citantes.values(), key=_ordem_dedup):
        k = chave_quase(c.titulo)
        base = next((b for b in por_chave.get(k, []) if _quase_mesmo(b, c)), None)
        if not k or base is None:
            if k:
                por_chave[k].append(c)
            continue
        funde(base, c)
        del citantes[c.id]
        fundidos += 1
    return fundidos


def _ordem_dedup(c: Citante) -> tuple[int, bool, int]:
    """Chave de ordenação: periódicos primeiro, S2 por último, mais citado antes.

    Args:
        c: citante.

    Returns:
        A chave de ordenação.
    """
    return (ORDEM_CLASSE.get(c.classe, 9), c.id.startswith("S2:"), -c.citacoes)


def deduplica(citantes: dict[str, Citante]) -> tuple[dict[str, Citante], int]:
    """Funde citantes repetidos (preprint e versão publicada, registros repetidos).

    Duplicatas têm o mesmo DOI, ou o mesmo título com um sobrenome em comum ou
    anos próximos.

    Args:
        citantes: catálogo sem duplicatas fundidas.

    Returns:
        O catálogo deduplicado e o número de duplicatas fundidas.
    """
    duplicados = 0
    por_chave: dict[str, Citante] = {}
    por_doi_final: dict[str, Citante] = {}
    for c in sorted(citantes.values(), key=_ordem_dedup):
        chave = chave_titulo(c.titulo)
        if len(chave) < TAMANHO_MIN_TITULO:
            chave = c.id
        base = por_doi_final.get(c.doi.lower()) if c.doi else None
        if base is None and chave in por_chave:
            if mesmo_trabalho(por_chave[chave], c):
                base = por_chave[chave]
            else:
                chave = f"{chave}|{c.id}"
        if base is not None:
            funde(base, c)
            duplicados += 1
        else:
            por_chave[chave] = c
            if c.doi:
                por_doi_final[c.doi.lower()] = c
    final = {c.id: c for c in por_chave.values()}
    duplicados += funde_quase_iguais(final)
    return final, duplicados


# ---------------------------------------------------------------- auxiliares
def carrega_segunda_geracao(lotes: list[Registro]) -> tuple[set[str], int]:
    """Lê os lotes de citantes de segunda geração já coletados.

    Args:
        lotes: lista de lotes de `lotes_indiretas.json`.

    Returns:
        Os IDs de segunda geração e o número de lotes lidos.
    """
    segunda: set[str] = set()
    lotes_ok = 0
    for n in range(len(lotes)):
        arq = BRUTOS / "indiretas" / f"{n:04d}.json"
        if arq.exists():
            segunda.update(p[0] for p in le_json(arq))
            lotes_ok += 1
    return segunda, lotes_ok


def carrega_coautores(
    caminho: Path = COLAB,
) -> tuple[set[str], dict[str, list[list[str]]]]:
    """Lê os coautores de Diego Kreutz (IDs do OpenAlex e nomes).

    Args:
        caminho: arquivo `colaboradores.json`.

    Returns:
        Os IDs do OpenAlex e, para cada par "primeiro último", os nomes do
        meio de cada forma conhecida do nome.
    """
    coautores: set[str] = set()
    nomes: dict[str, list[list[str]]] = defaultdict(list)
    if not caminho.exists():
        return coautores, nomes
    for p in le_json(caminho)["colaboradores"]:
        coautores.update(p.get("openalex") or [])
        for nome in [p.get("nome") or "", *list(p.get("variantes") or [])]:
            partes = partes_nome(nome)
            if len(partes) >= 2 and len(partes[0]) > 1:
                nomes[f"{partes[0]} {partes[-1]}"].append(partes[1:-1])
    return coautores, dict(nomes)


def _marcas_obra(versoes: list[Registro]) -> set[str]:
    """IDs, DOIs e títulos normalizados das versões de uma obra."""
    marcas = {sufixo(v["id"]) for v in versoes}
    for v in versoes:
        marcas.add((v.get("doi") or "").replace("https://doi.org/", "").lower())
        marcas.add(chave_titulo(v.get("title") or ""))
    return marcas - {""}


def remove_lacos(
    citantes: dict[str, Citante], principais: dict[str, list[Registro]]
) -> dict[str, str]:
    """Desfaz ligações em que o citante é o próprio trabalho citado.

    O OpenAlex às vezes registra um trabalho como citante de si mesmo (ou de
    outra versão sua). A ligação é desfeita pelo ID, pelo DOI ou pelo título;
    o citante que fica sem nenhuma obra citada sai do catálogo.

    Args:
        citantes: catálogo deduplicado, alterado no lugar.
        principais: versões de cada obra de Diego Kreutz, por grupo.

    Returns:
        Os citantes removidos, com o motivo.
    """
    marcas = {g: _marcas_obra(versoes) for g, versoes in principais.items()}
    removidos: dict[str, str] = {}
    for cid, c in list(citantes.items()):
        proprio = {cid, c.doi.lower(), chave_titulo(c.titulo), *c.ids_extra} - {""}
        lacos = {g for g in c.obras_dk if marcas.get(g, set()) & proprio}
        c.obras_dk -= lacos
        if lacos and not c.obras_dk:
            removidos[cid] = f"{c.titulo} (o próprio trabalho citado, laço de citação)"
            del citantes[cid]
    return removidos


def separa_s2_sem_prova(
    citantes: dict[str, Citante],
) -> tuple[dict[str, str], dict[str, Citante]]:
    """Separa os citantes que só o Semantic Scholar liga e que nada confirma.

    Um citante exclusivo do Semantic Scholar fica no catálogo quando a lista
    de referências depositada no Crossref cita Diego Kreutz ou quando o
    próprio Semantic Scholar traz o trecho do texto em que a citação aparece
    (`contexts`). Sai do catálogo quando o Crossref tem 5 ou mais referências
    e nenhuma é de Diego Kreutz. Sem prova nem refutação, vai para a lista à
    parte de não confirmados, fora dos totais. Sem os arquivos de verificação,
    nada muda.

    Args:
        citantes: catálogo deduplicado (alterado no lugar).

    Returns:
        Os refutados, com o motivo, e os não confirmados.
    """
    verif = le_json_opcional(BRUTOS / "s2_verificacao.json", {})
    contextos = le_json_opcional(BRUTOS / "s2_contextos.json", {})
    if not verif and not contextos:
        return {}, {}
    refutados: dict[str, str] = {}
    sem_prova: dict[str, Citante] = {}
    for cid, c in list(citantes.items()):
        if c.fontes != {"Semantic Scholar"}:
            continue
        situacao = (verif.get(cid) or {}).get("situacao", "indeterminado")
        if situacao == "confirmado" or contextos.get(cid):
            continue
        del citantes[cid]
        if situacao == "refutado":
            refutados[cid] = (
                f"{c.titulo} (só o Semantic Scholar liga este trabalho a Diego "
                "Kreutz, e a lista de referências no Crossref não o cita)"
            )
        else:
            sem_prova[cid] = c
    return refutados, sem_prova


def carrega(parcial: bool) -> Dados:
    """Lê os dados brutos e monta o grafo de citações deduplicado.

    Args:
        parcial: aceita obras cujos citantes ainda não foram coletados.

    Returns:
        Os dados consolidados.

    Raises:
        SystemExit: quando faltam citantes e `parcial` é falso.
    """
    obras = le_json(BRUTOS / "obras_oa.json")
    grupo_de, principais = agrupa_obras(obras)
    citantes, faltam = carrega_openalex(obras, grupo_de)
    if faltam and not parcial:
        raise SystemExit(f"faltam citantes de {len(faltam)} obras")
    d = Dados(obras=obras, principais=principais, citantes=citantes, faltam=faltam)
    d.oc_contagem, d.oc_novos = integra_opencitations(obras, grupo_de, citantes)
    s2 = integra_s2(obras, grupo_de, citantes)
    d.s2_contagem, d.s2_descartados, d.s2_novos = s2.contagem, s2.descartados, s2.novos
    d.excluidos = aplica_exclusoes(citantes)
    d.citantes, d.duplicados = deduplica(citantes)
    d.excluidos.update(remove_lacos(d.citantes, principais))
    refutados, d.s2_sem_prova = separa_s2_sem_prova(d.citantes)
    d.excluidos.update(refutados)
    d.instituicoes = le_json_opcional(BRUTOS / "instituicoes.json", {})
    d.scholar = le_json_opcional(
        BRUTOS / "scholar_perfil.json", {"resumo": {}, "itens": []}
    )
    lotes = le_json_opcional(BRUTOS / "lotes_indiretas.json", [])
    segunda, lotes_ok = carrega_segunda_geracao(lotes)
    d.lotes = (lotes_ok, len(lotes))
    d.coautores, d.nomes_coautores = carrega_coautores(COLAB)
    # obras de Diego e citantes diretos não contam como segunda geração nova
    proprios = {sufixo(o["id"]) for o in obras}
    diretos = set(d.citantes) | {i for c in d.citantes.values() for i in c.ids_extra}
    d.segunda_bruta = len(segunda)
    d.segunda = segunda - (proprios | diretos)
    return d
