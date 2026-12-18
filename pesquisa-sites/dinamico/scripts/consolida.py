"""Consolida as avaliações e medições dos lotes em `exemplos.csv` e medições.

Lê `lotes/avaliacao_*.tsv` (notas por critério dadas na visita) e
`lotes/medicoes_*.csv` (saída de `mede_dinamico.py`), calcula a nota final
ponderada, junta o peso medido de cada URL e grava o ranking.

Uso:
    python3 -I consolida.py --lotes ../lotes --saida-ranking ../exemplos.csv \
        --saida-medicoes ../medicoes-dinamico.csv
"""

from __future__ import annotations

import argparse
import csv
import logging
from dataclasses import dataclass
from pathlib import Path

log = logging.getLogger("consolida")

PESOS: dict[str, float] = {
    "informativo": 0.25,
    "clareza": 0.15,
    "acessibilidade": 0.15,
    "estetica": 0.10,
    "desempenho": 0.10,
    "celular": 0.10,
    "manutencao": 0.10,
    "originalidade": 0.05,
}
ROTULOS_CATEGORIA: dict[str, str] = {
    "grafo-de-conhecimento": "grafo de conhecimento",
    "coautoria": "coautoria",
    "linha-do-tempo": "linha do tempo",
    "globo-3d": "globo 3D",
    "cena-3d-webgl": "cena 3D (WebGL)",
    "scrollytelling": "scrollytelling",
    "explicavel-interativo": "explicável interativo",
    "terminal": "terminal",
    "modo-3d-com-versao-simples": "modo 3D com versão simples",
    "mapa-de-pesquisa": "mapa de pesquisa",
}
CAMPOS_TEXTO = [
    "lote",
    "nome",
    "tipo",
    "instituicao",
    "url",
    "academico",
    "categoria",
    "o_que_faz",
    "tecnologia_confirmada",
    "sem_js",
    "alternativa_simples",
    "dados_automaticos",
]


@dataclass
class Linha:
    """Avaliação de um site, já com a nota final calculada."""

    campos: dict[str, str]
    notas: dict[str, float]
    nota_final: float


def normaliza_url(url: str) -> str:
    """Normaliza o URL para casar avaliação e medição (sem barra final)."""
    return url.strip().split(" ")[0].rstrip("/").lower()


def rotulo_categoria(valor: str) -> str:
    """Troca o identificador da categoria (ex.: `cena-3d-webgl`) pelo rótulo legível.

    Args:
        valor: categoria como gravada pelo avaliador, com ou sem descrição.

    Returns:
        O rótulo em português, mantendo a descrição entre parênteses.
    """
    chave, separador, resto = valor.strip().partition(" (")
    return ROTULOS_CATEGORIA.get(chave, chave) + separador + resto


def nota(valor: str) -> float:
    """Converte uma nota textual (aceita vírgula decimal) em número de 0 a 10.

    Args:
        valor: texto da célula.

    Returns:
        A nota como `float`.

    Raises:
        ValueError: se o texto não for número ou estiver fora de 0 a 10.
    """
    numero = float(valor.strip().replace(",", "."))
    if not 0 <= numero <= 10:
        raise ValueError(f"nota fora da escala 0 a 10: {valor!r}")
    return numero


def nota_final(notas: dict[str, float]) -> float:
    """Calcula a média ponderada pelos `PESOS`, com duas casas."""
    return round(sum(notas[c] * p for c, p in PESOS.items()), 2)


def le_avaliacoes(pasta: Path) -> list[Linha]:
    """Lê todos os `avaliacao_*.tsv` e descarta linhas sem notas válidas.

    Args:
        pasta: pasta dos lotes.

    Returns:
        As linhas válidas, em ordem decrescente de nota final.
    """
    linhas: list[Linha] = []
    for arquivo in sorted(pasta.glob("avaliacao_*.tsv")):
        with arquivo.open(encoding="utf-8", newline="") as arq:
            for registro in csv.DictReader(arq, delimiter="\t"):
                try:
                    notas = {c: nota(registro[c]) for c in PESOS}
                except (KeyError, ValueError, AttributeError) as err:
                    log.warning("linha ignorada em %s: %s", arquivo.name, err)
                    continue
                linhas.append(Linha(dict(registro), notas, nota_final(notas)))
    linhas.sort(key=lambda linha: linha.nota_final, reverse=True)
    return linhas


def le_medicoes(pasta: Path) -> list[dict[str, str]]:
    """Lê todos os `medicoes_*.csv`, mantendo a última medição de cada URL."""
    por_url: dict[str, dict[str, str]] = {}
    for arquivo in sorted(pasta.glob("medicoes_*.csv")):
        with arquivo.open(encoding="utf-8", newline="") as arq:
            for registro in csv.DictReader(arq):
                registro["lote"] = arquivo.stem.removeprefix("medicoes_")
                por_url[normaliza_url(registro["url"])] = registro
    return list(por_url.values())


def grava_ranking(
    linhas: list[Linha], medicoes: list[dict[str, str]], saida: Path
) -> None:
    """Grava o ranking com notas, nota final e o peso medido de cada site."""
    peso = {normaliza_url(m["url"]): m for m in medicoes}
    cabecalho = [
        "posicao",
        *CAMPOS_TEXTO,
        *PESOS,
        "nota_final",
        "http",
        "kb_html_js_css",
        "bibliotecas_detectadas",
        "justificativa",
        "verificado_em",
    ]
    with saida.open("w", encoding="utf-8", newline="") as arq:
        escritor = csv.writer(arq)
        escritor.writerow(cabecalho)
        for pos, linha in enumerate(linhas, start=1):
            med = peso.get(normaliza_url(linha.campos.get("url", "")), {})
            kb = med.get("bytes_html_js_css", "")
            escritor.writerow(
                [
                    pos,
                    *(
                        rotulo_categoria(linha.campos.get(c, ""))
                        if c == "categoria"
                        else linha.campos.get(c, "")
                        for c in CAMPOS_TEXTO
                    ),
                    *(f"{linha.notas[c]:.1f}" for c in PESOS),
                    f"{linha.nota_final:.2f}",
                    med.get("http", "não medido"),
                    f"{int(kb) / 1024:.0f}" if kb.isdigit() else "não medido",
                    med.get("bibliotecas", ""),
                    linha.campos.get("justificativa", ""),
                    linha.campos.get("verificado_em", ""),
                ]
            )


def grava_medicoes(medicoes: list[dict[str, str]], saida: Path) -> None:
    """Grava todas as medições num único CSV, com a coluna `lote` primeiro."""
    if not medicoes:
        saida.write_text("", encoding="utf-8")
        return
    nomes = ["lote", *(k for k in medicoes[0] if k != "lote")]
    with saida.open("w", encoding="utf-8", newline="") as arq:
        escritor = csv.DictWriter(arq, fieldnames=nomes, extrasaction="ignore")
        escritor.writeheader()
        escritor.writerows(sorted(medicoes, key=lambda m: (m["lote"], m["url"])))


def main() -> int:
    """Lê os lotes e grava o ranking e as medições consolidadas."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--lotes", type=Path, required=True)
    parser.add_argument("--saida-ranking", type=Path, required=True)
    parser.add_argument("--saida-medicoes", type=Path, required=True)
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    if not args.lotes.is_dir():
        log.error("pasta de lotes inexistente: %s", args.lotes)
        return 2
    linhas = le_avaliacoes(args.lotes)
    medicoes = le_medicoes(args.lotes)
    grava_ranking(linhas, medicoes, args.saida_ranking)
    grava_medicoes(medicoes, args.saida_medicoes)
    log.info("%d sites no ranking, %d URLs medidos", len(linhas), len(medicoes))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
