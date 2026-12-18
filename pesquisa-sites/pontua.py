"""Combina as análises dos agentes com as medições do curl e gera o ranking.

Lê `candidatos.tsv`, `medicoes.csv` e `analises/*.json`, calcula a nota de
desempenho a partir das medições, ajusta a responsividade pela presença de
`<meta name="viewport">` e do atributo `lang`, aplica os pesos da rubrica e
grava `ranking.csv` ordenado pela nota final.
"""

from __future__ import annotations

import argparse
import csv
import json
import logging
from dataclasses import dataclass
from pathlib import Path

PESOS: dict[str, float] = {
    "clareza": 0.20,
    "design": 0.20,
    "publicacoes": 0.15,
    "navegacao": 0.10,
    "desempenho": 0.10,
    "responsividade": 0.10,
    "personalidade": 0.10,
    "atualizacao": 0.05,
}
CRITERIOS_AGENTE = (
    "clareza",
    "design",
    "publicacoes",
    "navegacao",
    "responsividade",
    "personalidade",
    "atualizacao",
)
NOTA_BLOQUEIO = 3.0
TETO_SEM_VIEWPORT = 5.0
KB = 1024

log = logging.getLogger("pontua")


@dataclass(frozen=True)
class Medicao:
    """Medição de uma página feita com curl."""

    http: str
    bytes_html: int
    tempo_s: float
    viewport: bool
    lang: bool
    n_script: int
    n_css: int


def nota_desempenho(m: Medicao) -> float:
    """Calcula a nota de leveza (0 a 10) a partir da medição.

    Args:
        m: medição da página inicial.

    Returns:
        Nota de 1 a 10; páginas bloqueadas por desafio anti-robô recebem 3.
    """
    if m.http != "200":
        return NOTA_BLOQUEIO
    nota = 10.0
    nota -= 1.0 if m.bytes_html > 50 * KB else 0.0
    nota -= 2.0 if m.bytes_html > 150 * KB else 0.0
    nota -= 1.0 if m.n_script > 5 else 0.0
    nota -= 2.0 if m.n_script > 15 else 0.0
    nota -= 1.0 if m.n_css > 3 else 0.0
    nota -= 1.0 if m.tempo_s > 2.0 else 0.0
    nota -= 1.0 if m.tempo_s > 3.0 else 0.0
    return max(1.0, nota)


def ajusta_responsividade(nota: float, m: Medicao | None) -> float:
    """Limita a nota de responsividade conforme o HTML medido.

    Sem `viewport`, a página aparece reduzida no celular: teto de 5.
    Sem `lang`, leitores de tela não sabem o idioma: menos 0,5.

    Args:
        nota: nota dada pelo agente.
        m: medição da página, se existir.

    Returns:
        Nota ajustada, entre 0 e 10.
    """
    if m is None or m.http != "200":
        return nota
    if not m.viewport:
        nota = min(nota, TETO_SEM_VIEWPORT)
    if not m.lang:
        nota -= 0.5
    return max(0.0, nota)


def le_medicoes(caminho: Path) -> dict[str, Medicao]:
    """Lê `medicoes.csv` e devolve as medições por id."""
    with caminho.open(encoding="utf-8", newline="") as arq:
        return {
            lin["id"]: Medicao(
                http=lin["http"],
                bytes_html=int(lin["bytes_html"] or 0),
                tempo_s=float(lin["tempo_s"] or 0),
                viewport=lin["viewport"] == "sim",
                lang=lin["lang"] != "ausente",
                n_script=int(lin["n_script"] or 0),
                n_css=int(lin["n_css_externo"] or 0),
            )
            for lin in csv.DictReader(arq)
        }


def le_candidatos(caminho: Path) -> dict[str, dict[str, str]]:
    """Lê `candidatos.tsv` e devolve as linhas por id."""
    with caminho.open(encoding="utf-8", newline="") as arq:
        return {lin["id"]: lin for lin in csv.DictReader(arq, delimiter="\t")}


def le_analises(pasta: Path) -> list[dict[str, object]]:
    """Lê todos os JSON de análise da pasta, na ordem dos nomes."""
    analises: list[dict[str, object]] = []
    for arq in sorted(pasta.glob("*.json")):
        analises.extend(json.loads(arq.read_text(encoding="utf-8")))
    return analises


def linha_ranking(
    a: dict[str, object],
    cand: dict[str, str],
    med: Medicao | None,
) -> dict[str, object]:
    """Monta a linha do ranking de um site acessível com notas."""
    notas = dict(a["notas"])  # type: ignore[call-overload]
    notas["responsividade"] = ajusta_responsividade(float(notas["responsividade"]), med)
    notas["desempenho"] = nota_desempenho(med) if med else NOTA_BLOQUEIO
    final = sum(PESOS[c] * float(notas[c]) for c in PESOS)
    return {
        "id": a["id"],
        "nome": a["nome"],
        "area": cand.get("area", ""),
        "grupo": cand.get("grupo", ""),
        "instituicao": a.get("instituicao_cargo", ""),
        "url": a["url_visitada"],
        "arquetipo": a.get("arquetipo", ""),
        **{c: round(float(notas[c]), 1) for c in PESOS},
        "nota_final": round(final, 2),
    }


def gera_ranking(base: Path) -> list[dict[str, object]]:
    """Gera as linhas do ranking, ordenadas pela nota final."""
    candidatos = le_candidatos(base / "candidatos.tsv")
    medicoes = le_medicoes(base / "medicoes.csv")
    linhas = []
    for a in le_analises(base / "analises"):
        if not a.get("ranqueavel", a.get("acessivel")) or not a.get("notas"):
            log.info("Fora do ranking (não lido ao vivo): %s", a.get("id"))
            continue
        ident = str(a["id"])
        linhas.append(linha_ranking(a, candidatos.get(ident, {}), medicoes.get(ident)))
    linhas.sort(key=lambda lin: float(str(lin["nota_final"])), reverse=True)
    for pos, lin in enumerate(linhas, start=1):
        lin["posicao"] = pos
    return linhas


def main() -> int:
    """Ponto de entrada da linha de comando."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", type=Path, default=Path(__file__).parent)
    parser.add_argument("--saida", type=Path, default=Path("ranking.csv"))
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    linhas = gera_ranking(args.base)
    campos = ["posicao", "id", "nome", "area", "grupo", "instituicao", "url"]
    campos += ["arquetipo", *PESOS, "nota_final"]
    with (args.base / args.saida).open("w", encoding="utf-8", newline="") as arq:
        escritor = csv.DictWriter(arq, fieldnames=campos)
        escritor.writeheader()
        escritor.writerows(linhas)
    log.info("%d sites no ranking gravados em %s", len(linhas), args.saida)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
