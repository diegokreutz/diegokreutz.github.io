"""Relatório em Markdown das citações, com tabelas geradas a partir dos dados."""

from __future__ import annotations

from collections import Counter
from datetime import date
from pathlib import Path

from agregacao import Agregado
from carga import Dados
from modelo import RAIZ, SAIDA, Registro, grava, nome_pais
from saidas import mais_comum, paises_ordenados

NARRATIVA = RAIZ / "dados" / "narrativa.md"
METODOLOGIA = RAIZ / "dados" / "metodologia.md"

INDICADORES = (
    ("Trabalhos de Diego Kreutz no OpenAlex (registros)", "obras_dk"),
    ("Trabalhos distintos (versões agrupadas por título)", "obras_dk_grupos"),
    ("Trabalhos com ao menos uma citação", "obras_citadas"),
    ("Trabalhos citantes distintos", "citantes"),
    ("Trabalhos citantes sem autocitação", "citantes_sem_auto"),
    ("Autocitações (Diego Kreutz entre os autores)", "autocitacoes"),
    ("Citações vindas de coautores (sem Diego Kreutz)", "citacoes_coautores"),
    ("Pares (trabalho citante, trabalho citado)", "relacoes"),
    ("Citantes só no Semantic Scholar", "so_s2"),
    ("Autores citantes distintos", "autores"),
    ("Instituições citantes", "instituicoes"),
    ("Países", "paises"),
    ("Cidades", "cidades"),
    ("Veículos (conferências, periódicos e outros)", "veiculos"),
    ("Conferências", "conferencias"),
    ("Periódicos", "periodicos"),
    ("Citações indiretas (soma das citações dos citantes)", "indiretas_soma"),
    (
        "Citações indiretas sem autocitações de primeira geração",
        "indiretas_soma_sem_auto",
    ),
    (
        "Trabalhos distintos de segunda geração (sem obras de Diego Kreutz e sem "
        "citantes diretos)",
        "indiretas_distintas",
    ),
    (
        "Trabalhos distintos de segunda geração, contagem bruta",
        "indiretas_distintas_brutas",
    ),
    (
        "Registros excluídos (capas, índices, volumes inteiros, falsos positivos)",
        "registros_excluidos",
    ),
    (
        "Citantes do Semantic Scholar descartados (registro trocado)",
        "s2_descartados",
    ),
    (
        "Citantes só no Semantic Scholar sem confirmação (fora dos totais)",
        "s2_nao_confirmados",
    ),
    ("Índice h do conjunto de citantes", "h_citantes"),
    ("Citantes com 100 ou mais citações", "citantes_com_100"),
    ("Citantes com 1.000 ou mais citações", "citantes_com_1000"),
)
"""Rótulo e chave dos totais na tabela de números gerais."""


def fmt(n: int) -> str:
    """Formata um inteiro com ponto como separador de milhar.

    Args:
        n: número a formatar.

    Returns:
        O número formatado (ex.: `1.234`).
    """
    return f"{n:,}".replace(",", ".")


def _texto_opcional(caminho: Path) -> list[str]:
    """Lê um trecho de texto em Markdown, se o arquivo existir.

    Args:
        caminho: arquivo com o trecho.

    Returns:
        Uma linha com o trecho, ou nenhuma.
    """
    if not caminho.exists():
        return []
    return [caminho.read_text(encoding="utf-8").strip() + "\n"]


def secao_abertura() -> list[str]:
    """Título, data do levantamento e narrativa inicial.

    Returns:
        As linhas da seção.
    """
    hoje = date.today().strftime("%d/%m/%Y")
    return [
        "# Quem cita Diego Kreutz: catálogo, mapa e impacto das citações\n",
        f"Levantamento gerado em {hoje} a partir do OpenAlex, do Semantic Scholar, "
        "do OpenCitations (com metadados do Crossref) e do perfil do Google "
        "Scholar. Os arquivos CSV ao lado deste relatório "
        "trazem o catálogo completo.\n",
        *_texto_opcional(NARRATIVA),
    ]


def secao_numeros(tot: Registro) -> list[str]:
    """Tabela de números gerais.

    Args:
        tot: totais do levantamento.

    Returns:
        As linhas da seção.
    """
    itens = [(rotulo, tot[chave]) for rotulo, chave in INDICADORES]
    sch = tot["scholar"]
    if sch:
        itens.append(("Citações no Google Scholar (perfil)", sch.get("citacoes", 0)))
    return [
        "## Números gerais\n",
        "| Indicador | Valor |\n|---|---:|",
        *(f"| {t} | {fmt(v)} |" for t, v in itens),
        "",
    ]


def _linha_impacto(o: Registro) -> str:
    """Linha de uma obra na tabela de impacto por trabalho.

    Args:
        o: obra agregada.

    Returns:
        A linha da tabela.
    """
    return (
        f"| {o['titulo']} | {o['ano'] or ''} | {fmt(o['diretas'])} | "
        f"{fmt(o['diretas_sem_auto'])} | {fmt(o['indiretas'])} | "
        f"{fmt(o['indiretas_sem_auto'])} | {o['h_citantes']} | {o['paises']} | "
        f"{fmt(o['instituicoes'])} | {fmt(o['oc'])} | {fmt(o['s2'])} | "
        f"{fmt(o['scholar'])} |"
    )


def secao_impacto(ag: Agregado) -> list[str]:
    """Tabela de impacto por trabalho de Diego Kreutz.

    Args:
        ag: registros agregados.

    Returns:
        As linhas da seção.
    """
    return [
        "## Impacto por trabalho\n",
        "Citantes diretos: trabalhos distintos que citam a obra (OpenAlex, "
        "Semantic Scholar e OpenCitations, deduplicados). Indiretas: soma das "
        "citações recebidas "
        "por esses citantes. h dos citantes: índice h calculado sobre as citações "
        "dos citantes.\n",
        "| Trabalho | Ano | Diretas | Sem auto | Indiretas | Indiretas sem auto | "
        "h dos citantes | Países | Instituições | OpenCitations | "
        "Semantic Scholar | Google Scholar |\n"
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
        *(_linha_impacto(o) for o in ag.obras if o["diretas"]),
        "",
    ]


def secao_paises_instituicoes(ag: Agregado) -> list[str]:
    """Tabelas de países e das 100 primeiras instituições.

    Args:
        ag: registros agregados.

    Returns:
        As linhas das duas seções.
    """
    linhas = [
        "## Países\n",
        "| País | Trabalhos citantes | Sem autocitação | Autores | Instituições |\n"
        "|---|---:|---:|---:|---:|",
    ]
    linhas += [
        f"| {nome_pais(p['cc'])} | {fmt(len(p['trabalhos']))} | "
        f"{fmt(len(p['sem_auto']))} | {fmt(len(p['autores']))} | "
        f"{fmt(len(p['instituicoes']))} |"
        for p in paises_ordenados(ag)
    ]
    linhas += [
        "",
        "## Instituições (100 primeiras)\n",
        "| Instituição | Cidade | País | Trabalhos citantes | Sem autocitação | "
        "Autores |\n|---|---|---|---:|---:|---:|",
    ]
    insts = sorted(ag.instituicoes.values(), key=lambda i: -len(i["trabalhos"]))
    linhas += [
        f"| {i['nome']} | {i['cidade']} | {nome_pais(i['cc'])} | "
        f"{fmt(len(i['trabalhos']))} | {fmt(len(i['sem_auto']))} | "
        f"{fmt(len(i['autores']))} |"
        for i in insts[:100]
    ]
    linhas.append(
        f"\nLista completa ({fmt(len(ag.instituicoes))} instituições) em "
        "`instituicoes_citantes.csv`.\n"
    )
    return linhas


def secao_veiculos(ag: Agregado) -> list[str]:
    """Tabelas de conferências e periódicos, e resumo dos outros veículos.

    Args:
        ag: registros agregados.

    Returns:
        As linhas das seções.
    """
    linhas: list[str] = []
    for classe, titulo in (
        ("conferência", "Conferências"),
        ("periódico", "Periódicos"),
    ):
        vs = sorted(
            (v for v in ag.veiculos.values() if v["classe"] == classe),
            key=lambda v: (-len(v["trabalhos"]), v["nome"]),
        )
        linhas.append(f"## {titulo} onde os trabalhos foram citados ({fmt(len(vs))})\n")
        linhas.append("| Veículo | Editora | Trabalhos citantes |\n|---|---|---:|")
        linhas += [
            f"| {v['nome']} | {v['editora']} | {fmt(len(v['trabalhos']))} |" for v in vs
        ]
        linhas.append("")
    outros = Counter(
        v["classe"]
        for v in ag.veiculos.values()
        if v["classe"] not in ("conferência", "periódico")
    )
    if outros:
        resumo = "; ".join(f"{k}: {fmt(n)}" for k, n in outros.most_common())
        linhas.append(
            f"Outros veículos: {resumo}. Lista completa em `veiculos_citantes.csv`.\n"
        )
    return linhas


def _linha_autor(a: Registro, insts: dict[str, Registro]) -> str:
    """Linha de um autor na tabela dos autores que mais citam.

    Args:
        a: autor agregado.
        insts: instituições agregadas.

    Returns:
        A linha da tabela.
    """
    principal = mais_comum(a["inst"])
    pais = mais_comum(a["paises"])
    inst = insts.get(principal, {}).get("nome", "") if principal is not None else ""
    cc = nome_pais(pais) if pais is not None else ""
    return (
        f"| {a['nome']} | {len(a['trabalhos'])} | {len(a['obras_dk'])} | "
        f"{inst} | {cc} |"
    )


def secao_autores(ag: Agregado) -> list[str]:
    """Tabela dos 100 autores que mais citam.

    Args:
        ag: registros agregados.

    Returns:
        As linhas da seção.
    """
    auts = sorted(ag.autores.values(), key=lambda a: (-len(a["trabalhos"]), a["nome"]))
    return [
        "## Autores que mais citam (100 primeiros)\n",
        "| Autor | Trabalhos citantes | Obras de Diego Kreutz citadas | "
        "Instituição | País |\n|---|---:|---:|---|---|",
        *(_linha_autor(a, ag.instituicoes) for a in auts[:100]),
        f"\nLista completa ({fmt(len(ag.autores))} autores) em "
        "`autores_citantes.csv`.\n",
    ]


def secao_citantes(d: Dados) -> list[str]:
    """Tabelas dos citantes mais citados, dos citantes por ano e das áreas.

    Args:
        d: dados consolidados.

    Returns:
        As linhas das seções.
    """
    cits = d.citantes.values()
    top = sorted(cits, key=lambda c: -c.citacoes)[:50]
    anos = Counter(c.ano for c in cits if c.ano)
    areas = Counter(c.area for c in cits if c.area)
    return [
        "## Citantes mais citados (50 primeiros)\n",
        "| Trabalho citante | Ano | Veículo | Citações recebidas |\n"
        "|---|---:|---|---:|",
        *(
            f"| {c.titulo} | {c.ano or ''} | {c.veiculo} | {fmt(c.citacoes)} |"
            for c in top
        ),
        "",
        "## Citantes por ano\n",
        "| Ano | Trabalhos citantes |\n|---:|---:|",
        *(f"| {a} | {fmt(n)} |" for a, n in sorted(anos.items())),
        "",
        "## Áreas dos trabalhos citantes (classificação do OpenAlex)\n",
        "| Área | Trabalhos citantes |\n|---|---:|",
        *(f"| {a} | {fmt(n)} |" for a, n in areas.most_common(25)),
        "",
    ]


def secao_excluidos(d: Dados) -> list[str]:
    """Lista dos registros excluídos do catálogo, quando há algum.

    Args:
        d: dados consolidados.

    Returns:
        As linhas da seção (nenhuma, se nada foi excluído).
    """
    if not d.excluidos:
        return []
    return [
        "## Registros excluídos do catálogo\n",
        *(f"- `{k}`: {v}" for k, v in sorted(d.excluidos.items())),
        "",
    ]


def gera_relatorio(d: Dados, ag: Agregado, tot: Registro) -> None:
    """Grava o relatório em Markdown (`relatorio-citacoes.md`).

    Args:
        d: dados consolidados.
        ag: registros agregados.
        tot: totais do levantamento.
    """
    linhas = [
        *secao_abertura(),
        *secao_numeros(tot),
        *secao_impacto(ag),
        *secao_paises_instituicoes(ag),
        *secao_veiculos(ag),
        *secao_autores(ag),
        *secao_citantes(d),
        *secao_excluidos(d),
        *_texto_opcional(METODOLOGIA),
    ]
    grava(SAIDA / "relatorio-citacoes.md", "\n".join(linhas))
