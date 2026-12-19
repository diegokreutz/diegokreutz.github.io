"""Consolida as citações aos trabalhos de Diego Kreutz.

Lê os dados brutos coletados por `coleta.py` e gera o catálogo completo
(trabalhos citantes, autores, instituições, países, cidades e veículos), as
métricas de impacto direto e indireto, o relatório em Markdown e os dados da
página do site (`citations/dados.js`).

O trabalho fica dividido em módulos ao lado deste: `modelo.py` (utilidades e
conversão dos registros), `carga.py` (leitura e deduplicação), `agregacao.py`,
`saidas.py` (totais, CSV e site) e `relatorio.py`.

Uso:
    python3 consolida.py            exige a coleta completa
    python3 consolida.py --parcial  usa o que já foi coletado
"""

from __future__ import annotations

import argparse
import json

from agregacao import agrega
from carga import carrega
from relatorio import gera_relatorio
from saidas import gera_csvs, gera_site, totais


def main(argv: list[str] | None = None) -> int:
    """Executa a consolidação e imprime os totais em JSON.

    Args:
        argv: argumentos da linha de comando (padrão: os do processo).

    Returns:
        O código de saída (0 em caso de sucesso).
    """
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--parcial", action="store_true", help="usa o que já foi coletado"
    )
    args = parser.parse_args(argv)
    d = carrega(args.parcial)
    ag = agrega(d)
    tot = totais(d, ag)
    gera_csvs(d, ag)
    gera_site(d, ag, tot)
    gera_relatorio(d, ag, tot)
    print(json.dumps(tot, ensure_ascii=False, indent=1))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
