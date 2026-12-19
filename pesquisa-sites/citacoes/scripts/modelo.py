"""Modelo de dados e utilidades da consolidação das citações.

Reúne os caminhos do projeto, a normalização de títulos e nomes, a classificação
de veículos e a conversão dos registros brutos (OpenAlex, Semantic Scholar e
Crossref) em `Citante`.
"""

from __future__ import annotations

import csv
import html
import json
import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from paises_pt import NOME_PAIS

Registro = dict[str, Any]
"""Registro JSON vindo das fontes ou montado na agregação."""

RAIZ = Path(__file__).resolve().parent.parent
BRUTOS = RAIZ / "dados" / "brutos"
SAIDA = RAIZ
SITE = RAIZ.parent.parent / "citations"
COLAB = RAIZ.parent / "colaboradores" / "colaboradores.json"
EXCLUSOES = RAIZ / "dados" / "exclusoes.json"
AUTORES_DK = {"A5088960174", "A5085770334", "A5169398124"}
ORCID_DK = "0000-0003-0830-0238"
PREFIXO_DOI = "https://doi.org/"
TAMANHO_MIN_TITULO = 20
"""Tamanho mínimo da chave de título para casar registros pelo título."""

TROCAS = str.maketrans(
    {
        "\u0131": "i",
        "\u0142": "l",
        "\u0141": "L",
        "\u00f8": "o",
        "\u00d8": "O",
        "\u00df": "ss",
        "\u00e6": "ae",
        "\u0153": "oe",
        "\u0111": "d",
    }
)
"""Letras sem decomposição Unicode trocadas pela forma latina simples."""

PALAVRAS_EVENTO = re.compile(
    r"proceedings|conference|symposium|workshop|congress|colloquium|simp[óo]sio|"
    r"anais|semin[áa]rio|congresso|encontro|jornada|escola regional|"
    r"confer[êe]ncia|summit|forum|meeting|\bsbrc\b|\bsbseg\b|wgrs|\bwtr",
    re.IGNORECASE,
)
PERIODICO_PROCEEDINGS = re.compile(
    r"^proceedings of the "
    r"(ieee|national academy|royal society|acm on|vldb|japan academy)",
    re.IGNORECASE,
)
SERIE_DE_ANAIS = re.compile(
    r"^(lecture notes|communications in computer and information science|"
    r"advances in intelligent systems and computing|"
    r"smart innovation, systems and technologies|ifip advances|"
    r"advances in science, technology|"
    r"algorithms for intelligent systems|"
    r"learning and analytics in intelligent systems)",
    re.IGNORECASE,
)
PARECE_PERIODICO = re.compile(
    r"journal|\bj\.|trans\.|transactions|letters|magazine|review|revista|"
    r"\bnetworks\b|computers|sensors|access",
    re.IGNORECASE,
)
REPOSITORIO = re.compile(r"rxiv\b|preprints?\b|research square|ssrn", re.IGNORECASE)


# ---------------------------------------------------------------- utilidades
def le_json(caminho: Path) -> Any:
    """Lê um arquivo JSON.

    Args:
        caminho: arquivo a ler.

    Returns:
        O conteúdo decodificado.
    """
    return json.loads(caminho.read_text(encoding="utf-8"))


def le_json_opcional(caminho: Path, padrao: Any) -> Any:
    """Lê um arquivo JSON que pode ainda não existir.

    Args:
        caminho: arquivo a ler.
        padrao: valor devolvido quando o arquivo não existe.

    Returns:
        O conteúdo decodificado ou `padrao`.
    """
    return le_json(caminho) if caminho.exists() else padrao


TRAVESSAO = re.compile("\\s*\u2014\\s*")
"""Travessão (com os espaços em volta), que não entra em nenhuma saída."""


def sem_travessao(texto: str) -> str:
    """Troca o travessão dos títulos alheios por dois-pontos ("SDN: A Survey").

    Args:
        texto: texto possivelmente com travessão.

    Returns:
        O texto sem travessão.
    """
    return TRAVESSAO.sub(": ", texto)


def grava(caminho: Path, texto: str) -> None:
    """Grava texto UTF-8 de forma atômica (arquivo `.part` e depois troca).

    Args:
        caminho: arquivo de destino.
        texto: conteúdo a gravar.
    """
    caminho.parent.mkdir(parents=True, exist_ok=True)
    parte = caminho.with_name(caminho.name + ".part")
    parte.write_text(sem_travessao(texto), encoding="utf-8")
    parte.replace(caminho)


def grava_csv(caminho: Path, cabecalho: list[str], linhas: list[list[Any]]) -> None:
    """Grava um CSV UTF-8 de forma atômica.

    Args:
        caminho: arquivo de destino.
        cabecalho: nomes das colunas.
        linhas: linhas de dados, na ordem das colunas.
    """
    parte = caminho.with_name(caminho.name + ".part")
    with parte.open("w", encoding="utf-8", newline="") as arq:
        escritor = csv.writer(arq)
        escritor.writerow(cabecalho)
        escritor.writerows(
            [sem_travessao(v) if isinstance(v, str) else v for v in linha]
            for linha in linhas
        )
    parte.replace(caminho)


def sufixo(url: str | None) -> str:
    """Devolve a última parte de uma URL do OpenAlex (o ID).

    Args:
        url: URL completa, ou `None`.

    Returns:
        O identificador final, ou texto vazio.
    """
    return (url or "").rstrip("/").rsplit("/", 1)[-1]


def valor(reg: Registro, chave: str, padrao: Any = "") -> Any:
    """Lê um campo que pode faltar ou vir nulo, com valor de reserva.

    Args:
        reg: registro JSON.
        chave: nome do campo.
        padrao: valor usado quando o campo falta ou é falso (nulo, vazio, zero).

    Returns:
        O valor do campo, ou `padrao`.
    """
    return reg.get(chave) or padrao


def sem_prefixo_doi(doi: str | None) -> str:
    """Tira o prefixo `https://doi.org/` de um DOI do OpenAlex.

    Args:
        doi: DOI em forma de URL, ou `None`.

    Returns:
        O DOI sem o prefixo.
    """
    return (doi or "").replace(PREFIXO_DOI, "")


def chave_titulo(titulo: str) -> str:
    """Normaliza um título: sem acentos, sem pontuação e em minúsculas.

    Args:
        titulo: título original, possivelmente com entidades HTML.

    Returns:
        As palavras do título separadas por um espaço.
    """
    base = html.unescape(titulo or "").translate(TROCAS).replace("&", " and ")
    sem = unicodedata.normalize("NFKD", base)
    sem = "".join(c for c in sem if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", " ", sem).strip()


def chave_nome(nome: str) -> str:
    """Normaliza um nome de pessoa para comparação.

    Args:
        nome: nome como veio da fonte.

    Returns:
        O nome normalizado, como em `chave_titulo`.
    """
    return chave_titulo(nome)


LIGACOES_NOME = {"da", "de", "do", "das", "dos", "e", "del", "van", "von", "der", "di"}
SUFIXOS_NOME = {"junior", "jr", "neto", "filho", "sobrinho"}


def partes_nome(nome: str) -> list[str]:
    """Partes de um nome sem ligações (da, de, dos) e sem Júnior, Neto, Filho.

    Args:
        nome: nome como veio da fonte.

    Returns:
        As partes normalizadas, do primeiro ao último nome.
    """
    partes = [p for p in chave_nome(nome).split() if p not in LIGACOES_NOME]
    while len(partes) > 2 and partes[-1] in SUFIXOS_NOME:
        partes.pop()
    return partes


def chave_autor(autor: Registro) -> str:
    """Identifica um autor pelo ID do OpenAlex ou, na falta dele, pelo nome.

    Args:
        autor: registro do autor dentro de um `Citante`.

    Returns:
        O ID do OpenAlex ou `N:` seguido do nome normalizado.
    """
    return autor.get("id") or ("N:" + chave_nome(autor.get("nome", "")))


def limpa(texto: str | None) -> str:
    """Remove marcação HTML, entidades e espaços repetidos.

    Args:
        texto: texto original, ou `None`.

    Returns:
        O texto limpo.
    """
    sem_tags = html.unescape(re.sub(r"<[^>]+>", " ", texto or ""))
    return re.sub(r"\s+", " ", sem_tags).strip()


def eh_diego(autor: Registro) -> bool:
    """Diz se o autor é Diego Kreutz (por ID do OpenAlex, ORCID ou nome).

    Args:
        autor: registro do autor, com `id`, `orcid` e `nome`.

    Returns:
        Verdadeiro quando o autor é Diego Kreutz.
    """
    if autor.get("id") in AUTORES_DK or autor.get("orcid") == ORCID_DK:
        return True
    partes = chave_nome(autor.get("nome", "")).split()
    if len(partes) < 2:
        return False
    if partes[-1] == "kreutz":
        return partes[0] in ("d", "diego", "dl")
    return partes[0] == "kreutz" and partes[1] in ("d", "diego", "dl")


def nome_pais(cc: str) -> str:
    """Dá o nome do país em português a partir do código ISO de duas letras.

    Args:
        cc: código ISO 3166-1 alfa-2.

    Returns:
        O nome em português, ou o próprio código quando ele não é conhecido.
    """
    return NOME_PAIS.get((cc or "").upper(), cc or "")


def indice_h(valores: list[int]) -> int:
    """Calcula o índice h de uma lista de contagens de citação.

    Args:
        valores: número de citações de cada trabalho.

    Returns:
        O maior h tal que h trabalhos têm ao menos h citações.
    """
    h = 0
    for i, v in enumerate(sorted(valores, reverse=True), start=1):
        if v < i:
            break
        h = i
    return h


def _classe_pelo_nome(tipo: str, nome: str) -> str | None:
    """Classe que o nome do veículo decide sozinho (preprint, periódico, evento).

    Args:
        tipo: tipo do veículo na fonte.
        nome: nome do veículo.

    Returns:
        A classe, ou `None` quando o nome não decide.
    """
    if tipo == "repository" or REPOSITORIO.search(nome):
        return "repositório ou preprint"
    if PERIODICO_PROCEEDINGS.search(nome):
        return "periódico"
    if tipo == "conference" or PALAVRAS_EVENTO.search(nome):
        return "conferência"
    if SERIE_DE_ANAIS.search(nome):
        return "conferência"
    return None


def _classe_pelo_tipo(tipo: str, nome: str) -> str:
    """Classe do veículo a partir do tipo declarado pela fonte.

    Args:
        tipo: tipo do veículo na fonte.
        nome: nome do veículo, usado quando o tipo falta.

    Returns:
        A classe do veículo.
    """
    if tipo == "journal":
        return "periódico"
    if tipo in ("book series", "ebook platform"):
        return "livro ou série"
    if not tipo and PARECE_PERIODICO.search(nome):
        return "periódico"
    return "outro"


def classifica_veiculo(fonte: Registro | None, tipo_obra: str) -> str:
    """Classifica o veículo: conferência, periódico, preprint, livro, tese ou outro.

    Args:
        fonte: registro do veículo (`type` e `display_name`), ou `None`.
        tipo_obra: tipo do trabalho na fonte (ex.: `dissertation`).

    Returns:
        A classe do veículo, em português.
    """
    if tipo_obra == "dissertation":
        return "tese ou dissertação"
    if not fonte:
        return "sem veículo"
    tipo = fonte.get("type") or ""
    nome = fonte.get("display_name") or ""
    return _classe_pelo_nome(tipo, nome) or _classe_pelo_tipo(tipo, nome)


# ---------------------------------------------------------------- modelo
@dataclass
class Citante:  # pylint: disable=too-many-instance-attributes
    """Trabalho que cita ao menos um trabalho de Diego Kreutz.

    Os campos espelham as colunas do catálogo; por isso a classe tem mais
    atributos do que o limite usual do pylint.
    """

    id: str
    titulo: str
    ano: int | None
    tipo: str
    doi: str
    citacoes: int
    veiculo_id: str
    veiculo: str
    classe: str
    editora: str
    autores: list[Registro]
    paises: set[str]
    instituicoes: set[str]
    fontes: set[str]
    obras_dk: set[str] = field(default_factory=set)
    por_ano: dict[int, int] = field(default_factory=dict)
    ids_extra: set[str] = field(default_factory=set)
    topico: str = ""
    area: str = ""
    coautoria: bool = False
    """Citação feita por coautor de Diego Kreutz, sem ele entre os autores."""

    @property
    def auto(self) -> bool:
        """Autocitação: Diego Kreutz é autor do trabalho citante."""
        return any(eh_diego(a) for a in self.autores)


def sobrenomes(c: Citante) -> set[str]:
    """Reúne os últimos nomes normalizados dos autores de um citante.

    Args:
        c: trabalho citante.

    Returns:
        O conjunto de sobrenomes.
    """
    chaves = (chave_nome(a.get("nome", "")) for a in c.autores)
    return {k.split()[-1] for k in chaves if k}


def _autor_oa(aut: Registro) -> Registro:
    """Converte uma autoria do OpenAlex no registro de autor usado aqui.

    Args:
        aut: item de `authorships` do OpenAlex.

    Returns:
        O registro do autor, com instituições e países.
    """
    dados = valor(aut, "author", {})
    insts = [i for i in valor(aut, "institutions", []) if i.get("id")]
    return {
        "id": sufixo(dados.get("id")),
        "nome": valor(dados, "display_name") or valor(aut, "raw_author_name"),
        "orcid": sufixo(dados.get("orcid")),
        "inst": [sufixo(i.get("id")) for i in insts],
        "paises": [c for c in valor(aut, "countries", []) if c],
        "inst_nomes": {sufixo(i.get("id")): i.get("display_name") for i in insts},
        "inst_paises": {sufixo(i.get("id")): i.get("country_code") for i in insts},
    }


def citante_oa(obra: Registro) -> Citante:
    """Converte um trabalho do OpenAlex em `Citante`.

    Args:
        obra: trabalho como veio da API do OpenAlex.

    Returns:
        O citante correspondente.
    """
    fonte = valor(valor(obra, "primary_location", {}), "source", None)
    veic = fonte or {}
    autores = [_autor_oa(aut) for aut in valor(obra, "authorships", [])]
    topico = valor(obra, "primary_topic", {})
    return Citante(
        id=sufixo(obra.get("id")),
        titulo=limpa(obra.get("title")),
        ano=obra.get("publication_year"),
        tipo=valor(obra, "type"),
        doi=sem_prefixo_doi(obra.get("doi")),
        citacoes=valor(obra, "cited_by_count", 0),
        veiculo_id=sufixo(veic.get("id")),
        veiculo=limpa(veic.get("display_name")),
        classe=classifica_veiculo(fonte, valor(obra, "type")),
        editora=limpa(veic.get("host_organization_name")),
        autores=autores,
        paises={p for a in autores for p in a["paises"]},
        instituicoes={i for a in autores for i in a["inst"]},
        fontes={"OpenAlex"},
        por_ano={
            c["year"]: c["cited_by_count"] for c in valor(obra, "counts_by_year", [])
        },
        topico=valor(topico, "display_name"),
        area=valor(valor(topico, "field", {}), "display_name"),
    )


def _fonte_s2(nome_venue: str, venue: Registro) -> Registro | None:
    """Monta o registro de veículo de um citante do Semantic Scholar.

    Args:
        nome_venue: nome limpo do veículo (vazio quando não há).
        venue: campo `publicationVenue` do Semantic Scholar.

    Returns:
        O registro do veículo, ou `None` sem nome de veículo.
    """
    if not nome_venue:
        return None
    tipo_venue = (venue.get("type") or "").lower()
    tipo = tipo_venue if tipo_venue in ("journal", "conference") else ""
    if "arxiv" in nome_venue.lower():
        tipo = "repository"
    return {"display_name": nome_venue, "type": tipo}


def citante_s2(obra: Registro) -> Citante:
    """Converte um citante do Semantic Scholar em `Citante` (sem instituições).

    Args:
        obra: citante como veio da API do Semantic Scholar.

    Returns:
        O citante correspondente, com ID prefixado por `S2:`.
    """
    venue = obra.get("publicationVenue") or {}
    nome_venue = limpa(venue.get("name") or obra.get("venue"))
    autores: list[Registro] = [
        {
            "id": "",
            "nome": valor(a, "name"),
            "orcid": "",
            "inst": [],
            "paises": [],
            "s2": valor(a, "authorId"),
        }
        for a in valor(obra, "authors", [])
    ]
    return Citante(
        id="S2:" + valor(obra, "paperId"),
        titulo=limpa(obra.get("title")),
        ano=obra.get("year"),
        tipo="",
        doi=valor(valor(obra, "externalIds", {}), "DOI").lower(),
        citacoes=valor(obra, "citationCount", 0),
        veiculo_id="S2V:" + chave_titulo(nome_venue) if nome_venue else "",
        veiculo=nome_venue,
        classe=classifica_veiculo(_fonte_s2(nome_venue, venue), ""),
        editora="",
        autores=autores,
        paises=set(),
        instituicoes=set(),
        fontes={"Semantic Scholar"},
    )


def _fonte_crossref(reg: Registro) -> Registro | None:
    """Monta o registro de veículo de um trabalho do Crossref.

    Args:
        reg: registro do Crossref, com `type` e `venue`.

    Returns:
        O registro do veículo, ou `None` sem nome de veículo.
    """
    if not reg.get("venue"):
        return None
    tipo = reg.get("type") or ""
    if "proceedings" in tipo:
        tipo_fonte = "conference"
    elif tipo == "journal-article":
        tipo_fonte = "journal"
    else:
        tipo_fonte = ""
    return {"display_name": reg.get("venue") or "", "type": tipo_fonte}


def citante_crossref(reg: Registro) -> Citante:
    """Converte um registro do Crossref em `Citante` (sem instituições).

    Args:
        reg: registro do Crossref já resumido pela coleta.

    Returns:
        O citante correspondente, com ID prefixado por `DOI:`.
    """
    venue = reg.get("venue")
    return Citante(
        id="DOI:" + reg["doi"],
        titulo=limpa(reg.get("title")),
        ano=reg.get("year"),
        tipo=reg.get("type") or "",
        doi=reg["doi"],
        citacoes=reg.get("citations") or 0,
        veiculo_id="CR:" + chave_titulo(venue or "") if venue else "",
        veiculo=limpa(venue),
        classe=classifica_veiculo(_fonte_crossref(reg), ""),
        editora=reg.get("publisher") or "",
        autores=[
            {"id": "", "nome": n, "orcid": "", "inst": [], "paises": []}
            for n in reg.get("authors") or []
        ],
        paises=set(),
        instituicoes=set(),
        fontes={"Crossref"},
    )
