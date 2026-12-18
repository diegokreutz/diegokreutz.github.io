"""Leitura das fontes brutas de publicações de Diego Kreutz.

Cada função lê os arquivos baixados em `dados/brutos` e devolve registros
uniformes (`Registro`), com título, ano, veículo, tipo, DOI e autores.
"""

from __future__ import annotations

import html
import json
import re
from dataclasses import dataclass, field
from pathlib import Path

from nomes import chave_titulo


@dataclass
class Autor:
    """Autor de uma publicação, como aparece na fonte."""

    nome: str
    openalex: str = ""
    orcid: str = ""
    instituicoes: list[str] = field(default_factory=list)
    paises: list[str] = field(default_factory=list)


@dataclass
class Registro:
    """Publicação lida de uma fonte, antes da deduplicação."""

    titulo: str
    ano: int | None
    veiculo: str
    tipo: str
    doi: str
    url: str
    autores: list[Autor]
    fonte: str
    truncado: bool = False
    id_fonte: str = ""

    @property
    def chave(self) -> str:
        """Título normalizado, usado para casar registros entre fontes."""
        return chave_titulo(self.titulo)


def _limpa(texto: str) -> str:
    """Remove marcação HTML e espaços repetidos."""
    sem_tags = re.sub(r"<[^>]+>", " ", texto)
    return re.sub(r"\s+", " ", html.unescape(sem_tags)).strip()


def _sufixo(url: str | None) -> str:
    """Devolve a última parte de uma URL (ex.: o ID no fim de um link)."""
    return (url or "").rsplit("/", 1)[-1]


def _autor_openalex(autoria: dict) -> Autor:
    """Converte uma autoria do OpenAlex em `Autor`."""
    dados = autoria.get("author") or {}
    insts = [i.get("display_name") for i in autoria.get("institutions") or []]
    return Autor(
        nome=autoria.get("raw_author_name") or dados.get("display_name") or "",
        openalex=_sufixo(dados.get("id")),
        orcid=_sufixo(dados.get("orcid")),
        instituicoes=list(filter(None, insts)),
        paises=list(autoria.get("countries") or []),
    )


def _registro_openalex(obra: dict) -> Registro:
    """Converte um trabalho do OpenAlex em `Registro`."""
    local = obra.get("primary_location") or {}
    fonte = local.get("source") or {}
    return Registro(
        titulo=_limpa(obra.get("title") or ""),
        ano=obra.get("publication_year"),
        veiculo=fonte.get("display_name") or "",
        tipo=obra.get("type") or "",
        doi=(obra.get("doi") or "").replace("https://doi.org/", ""),
        url=local.get("landing_page_url") or obra.get("id", ""),
        autores=[_autor_openalex(a) for a in obra["authorships"]],
        fonte="OpenAlex",
        truncado=bool(obra.get("is_authors_truncated")),
        id_fonte=_sufixo(obra.get("id")),
    )


def le_openalex(pasta: Path) -> list[Registro]:
    """Lê as páginas `oa_works_*.json` do OpenAlex.

    Args:
        pasta: diretório com os arquivos brutos.

    Returns:
        Lista de registros, um por trabalho do OpenAlex.
    """
    registros: list[Registro] = []
    for arq in sorted(pasta.glob("oa_works_*.json")):
        dados = json.loads(arq.read_text(encoding="utf-8"))
        registros.extend(_registro_openalex(o) for o in dados.get("results", []))
    return registros


_LINHA_SCHOLAR = re.compile(
    r'citation_for_view=(?P<id>[^"]+)" class="gsc_a_at">(?P<tit>.*?)</a>'
    r'<div class="gs_gray">(?P<aut>.*?)</div><div class="gs_gray">(?P<ven>.*?)'
    r'</div>.*?class="gsc_a_y"><span[^>]*>(?P<ano>\d{4})?</span>',
    re.S,
)


def le_scholar(pasta: Path) -> list[Registro]:
    """Lê as páginas do perfil do Google Scholar (`scholar_*.html`).

    Args:
        pasta: diretório com os arquivos brutos.

    Returns:
        Lista de registros; autores abreviados, como o Scholar os mostra.
    """
    registros: list[Registro] = []
    for arq in sorted(pasta.glob("scholar_[0-9]*.html")):
        for m in _LINHA_SCHOLAR.finditer(arq.read_text(encoding="utf-8")):
            autores_txt = _limpa(m.group("aut"))
            nomes = [n.strip() for n in autores_txt.split(",") if n.strip()]
            veiculo = re.sub(r",\s*\d{4}$", "", _limpa(m.group("ven")))
            registros.append(
                Registro(
                    titulo=_limpa(m.group("tit")),
                    ano=int(m.group("ano")) if m.group("ano") else None,
                    veiculo=veiculo,
                    tipo="",
                    doi="",
                    url="https://scholar.google.com/citations?view_op=view_citation"
                    f"&user=JcL8biEAAAAJ&citation_for_view={m.group('id')}",
                    autores=[Autor(nome=n) for n in nomes if n != "..."],
                    fonte="Google Scholar",
                    truncado="..." in nomes,
                    id_fonte=m.group("id"),
                )
            )
    return registros


def le_site(arquivo: Path) -> list[Registro]:
    """Lê a página de publicações do site pessoal.

    Args:
        arquivo: caminho de `site-papers.html`.

    Returns:
        Lista de registros com os nomes completos dos autores.
    """
    texto = arquivo.read_text(encoding="utf-8")
    registros: list[Registro] = []
    for bloco in re.findall(r'<li class="pub">.*?</li>', texto, re.S):
        tit_m = re.search(r'class="pub__title"[^>]*>(.*?)</a>', bloco, re.S)
        aut_m = re.search(r'class="pub__authors">(.*?)</span>', bloco, re.S)
        ven_m = re.search(r'class="pub__venue"[^>]*>(.*?)</span>', bloco, re.S)
        if not (tit_m and aut_m and ven_m):
            continue
        titulo, autores = _limpa(tit_m.group(1)), _limpa(aut_m.group(1))
        veiculo = _limpa(ven_m.group(1))
        ano_m = re.search(r"(20\d\d)", veiculo)
        doi_m = re.search(r'href="https://doi\.org/([^"]+)"', bloco)
        registros.append(
            Registro(
                titulo=titulo,
                ano=int(ano_m.group(1)) if ano_m else None,
                veiculo=veiculo,
                tipo="preprint" if "review" in veiculo or "arXiv" in veiculo else "",
                doi=doi_m.group(1) if doi_m else "",
                url="",
                autores=[Autor(nome=n.strip()) for n in autores.split(",")],
                fonte="Site pessoal",
            )
        )
    return registros


def le_orcid(arquivo: Path) -> list[tuple[str, int | None]]:
    """Lê os títulos e anos públicos do ORCID.

    Args:
        arquivo: caminho de `orcid_works.json`.

    Returns:
        Lista de pares (título, ano).
    """
    dados = json.loads(arquivo.read_text(encoding="utf-8"))
    saida: list[tuple[str, int | None]] = []
    for grupo in dados.get("group", []):
        resumo = grupo["work-summary"][0]
        ano = ((resumo.get("publication-date") or {}).get("year") or {}).get("value")
        saida.append((resumo["title"]["title"]["value"], int(ano) if ano else None))
    return saida


TIPOS_DBLP = {
    "Article": "article",
    "Inproceedings": "conference",
    "Phdthesis": "dissertation",
}


def le_dblp(arquivo: Path) -> list[Registro]:
    """Lê as publicações do DBLP obtidas pelo endpoint SPARQL oficial.

    Os sufixos numéricos do DBLP para homônimos (ex.: "0001") são removidos
    dos nomes. Preprints do CoRR viram registros do tipo `preprint`.

    Args:
        arquivo: caminho de `dblp_publicacoes.json`.

    Returns:
        Lista de registros do DBLP (vazia se o arquivo não existir).
    """
    if not arquivo.exists():
        return []
    dados = json.loads(arquivo.read_text(encoding="utf-8"))
    registros = []
    for pub in dados.get("publicacoes", []):
        dois = pub.get("doi") or []
        corr = "corr" in pub.get("chave", "").lower()
        registros.append(
            Registro(
                titulo=_limpa(pub["titulo"]).rstrip("."),
                ano=pub.get("ano"),
                veiculo=pub.get("veiculo") or "",
                tipo="preprint" if corr else TIPOS_DBLP.get(pub.get("tipo", ""), ""),
                doi=dois[0].replace("https://doi.org/", "") if dois else "",
                url=pub.get("chave", ""),
                autores=[
                    Autor(nome=re.sub(r"\s+\d{4}$", "", n)) for n in pub["autores"]
                ],
                fonte="DBLP",
                id_fonte=pub.get("chave", "").rsplit("/rec/", 1)[-1],
            )
        )
    return registros
