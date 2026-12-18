"""Gera `relatorio-colaboradores.md` a partir dos dados finais.

As tabelas e os números saem de `colaboradores.json` e `publicacoes.csv`;
o texto analítico vem de `dados/relatorio_narrativa.md`, que usa marcadores
`{{nome}}` para os valores calculados.
"""

from __future__ import annotations

import csv
import json
import re
from collections import Counter
from collections.abc import Callable

from consolida import RAIZ

NARRATIVA = RAIZ / "dados" / "relatorio_narrativa.md"


def _cel(valor: object) -> str:
    """Prepara um valor para célula de tabela Markdown."""
    texto = "" if valor is None else str(valor)
    return texto.replace("|", "/").replace("\n", " ").strip()


def tabela(cabecalho: list[str], linhas: list[list[object]]) -> str:
    """Monta uma tabela Markdown."""
    saida = ["| " + " | ".join(cabecalho) + " |", "|" + "---|" * len(cabecalho)]
    saida += ["| " + " | ".join(_cel(v) for v in linha) + " |" for linha in linhas]
    return "\n".join(saida)


def _periodo(col: dict) -> str:
    """Formata o período de colaboração (primeiro e último ano)."""
    ini, fim = col["primeiro_ano"], col["ultimo_ano"]
    if not ini:
        return "sem ano"
    return str(ini) if ini == fim else f"{ini}-{fim}"


def _local(col: dict) -> str:
    """Formata cidade, estado e país."""
    partes = [col["cidade"], col["estado"], col["pais"]]
    return ", ".join(p for p in partes if p) or "não confirmado"


def _atual(col: dict) -> str:
    """Resume a afiliação atual ou a última conhecida, com o ano."""
    if col["situacao"] == "in memoriam":
        return "in memoriam"
    if col["confirmado"] and col["instituicao_atual"]:
        return col["instituicao_atual"]
    ultima = col["ultima_afiliacao_conhecida"] or "desconhecida"
    ano = col["ano_ultima_afiliacao"]
    return f"não confirmado (última: {ultima}{f', {ano}' if ano else ''})"


def tabela_coautores(cols: list[dict]) -> str:
    """Tabela de todos os coautores, por número de publicações conjuntas."""
    linhas = [
        [
            c["id"],
            c["nome"],
            c["n_publicacoes"],
            _periodo(c),
            _atual(c),
            _local(c) if c["confirmado"] else "",
            c["situacao"],
            c["confianca"],
        ]
        for c in cols
    ]
    cab = [
        "ID",
        "Coautor",
        "Publ.",
        "Período",
        "Afiliação atual",
        "Local atual",
        "Situação",
        "Confiança",
    ]
    return tabela(cab, linhas)


def _contagem(cols: list[dict], chave: Callable[[dict], str]) -> list[list[object]]:
    """Conta colaboradores e publicações conjuntas por uma chave."""
    pessoas: Counter[str] = Counter()
    publicacoes: Counter[str] = Counter()
    for col in cols:
        k = chave(col)
        pessoas[k] += 1
        publicacoes[k] += col["n_publicacoes"]
    return [[k, v, publicacoes[k]] for k, v in pessoas.most_common()]


def resumos(cols: list[dict]) -> dict[str, str]:
    """Tabelas de resumo por país, cidade, instituição e situação."""
    confirmados = [c for c in cols if c["confirmado"] and c["pais"]]
    cab = ["Colaboradores", "Publicações conjuntas"]
    return {
        "paises": tabela(["País", *cab], _contagem(confirmados, lambda c: c["pais"])),
        "cidades": tabela(
            ["Cidade", *cab],
            _contagem(
                confirmados,
                lambda c: (
                    f"{c['cidade']} ({c['estado']}, {c['pais']})"
                    if c["cidade"]
                    else f"cidade não identificada ({c['pais']})"
                ),
            ),
        ),
        "instituicoes": tabela(
            ["Instituição (sigla)", *cab],
            _contagem(
                [c for c in cols if c["confirmado"] and c["instituicao_sigla"]],
                lambda c: c["instituicao_sigla"],
            ),
        ),
        "situacao": tabela(
            ["Situação", *cab], _contagem(cols, lambda c: c["situacao"])
        ),
    }


def tabela_nao_confirmados(cols: list[dict]) -> str:
    """Lista dos coautores cuja afiliação atual não foi confirmada."""
    linhas = [
        [
            c["id"],
            c["nome"],
            c["n_publicacoes"],
            _periodo(c),
            c["ultima_afiliacao_conhecida"] or "desconhecida",
            c["ano_ultima_afiliacao"] or "",
            _local(c) if c["cidade"] else "",
            c["observacoes"],
        ]
        for c in cols
        if not c["confirmado"]
    ]
    cab = [
        "ID",
        "Coautor",
        "Publ.",
        "Período",
        "Última afiliação conhecida",
        "Ano",
        "Hipótese de local",
        "Observações",
    ]
    return tabela(cab, linhas)


def _classe(col: dict) -> str:
    """Rótulo de confirmação e confiança de um coautor."""
    estado = "confirmado" if col["confirmado"] else "não confirmado"
    return f"{estado}, confiança {col['confianca']}"


def tabelas_publicacoes(cols: list[dict], pubs: list[dict]) -> dict[str, str]:
    """Tabelas de tipos, fontes, décadas e confiança."""
    tipos = Counter(p["tipo"] for p in pubs)
    fontes = Counter(f for p in pubs for f in p["fontes"].split("; "))
    decadas = Counter(f"{p['ano'][:3]}0" if p["ano"] else "sem ano" for p in pubs)
    confianca = Counter(_classe(c) for c in cols)
    return {
        "tabela_tipos": tabela(
            ["Tipo", "Publicações"], [list(x) for x in tipos.most_common()]
        ),
        "tabela_fontes": tabela(
            ["Fonte", "Publicações em que aparece"],
            [list(x) for x in fontes.most_common()],
        ),
        "tabela_decadas": tabela(
            ["Década", "Publicações"], sorted(map(list, decadas.items()))
        ),
        "tabela_confianca": tabela(
            ["Classificação", "Coautores"], [list(x) for x in confianca.most_common()]
        ),
    }


def numeros(dados: dict, pubs: list[dict]) -> dict[str, str]:
    """Números gerais usados no texto, mais as tabelas de publicações."""
    t = dados["totais"]
    return {
        "n_publicacoes": str(t["publicacoes"]),
        "n_colaboradores": str(t["colaboradores"]),
        "n_confirmados": str(t["confirmados"]),
        "n_nao_confirmados": str(t["colaboradores"] - t["confirmados"]),
        "n_no_mapa": str(t["no_mapa"]),
        "n_cidades": str(t["cidades"]),
        "n_paises": str(t["paises"]),
        "n_so_scholar": str(sum(1 for p in pubs if p["fontes"] == "Google Scholar")),
        "n_sem_coautoria": str(sum(1 for p in pubs if p["coautoria_contada"] == "não")),
    } | tabelas_publicacoes(dados["colaboradores"], pubs)


def preenche(narrativa: str, valores: dict[str, str]) -> str:
    """Substitui marcadores `{{nome}}` da narrativa pelos valores calculados."""

    def troca(m: re.Match[str]) -> str:
        return valores[m.group(1)]

    return re.sub(r"\{\{(\w+)\}\}", troca, narrativa)


def main() -> int:
    """Gera o relatório final."""
    dados = json.loads((RAIZ / "colaboradores.json").read_text(encoding="utf-8"))
    with (RAIZ / "publicacoes.csv").open(encoding="utf-8") as arq:
        pubs = list(csv.DictReader(arq))
    cols = dados["colaboradores"]
    valores = numeros(dados, pubs) | resumos(cols)
    valores["tabela_coautores"] = tabela_coautores(cols)
    valores["tabela_nao_confirmados"] = tabela_nao_confirmados(cols)
    texto = preenche(NARRATIVA.read_text(encoding="utf-8"), valores)
    (RAIZ / "relatorio-colaboradores.md").write_text(texto, encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
