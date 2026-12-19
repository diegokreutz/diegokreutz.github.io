"""Coleta das citações aos trabalhos de Diego Kreutz.

Cada subcomando é uma tarefa idempotente da fila: confere se a saída já
existe, grava em arquivo temporário e renomeia no fim. As consultas ao
OpenAlex e ao Semantic Scholar passam pelos hosts liberados (via ssh), porque
cada IP tem a própria cota diária gratuita do OpenAlex. Quando nenhum host tem
cota ou rede, a tarefa sai com 75 (causa externa, não conta tentativa).

Uso:
    python3 coleta.py obras
    python3 coleta.py citantes W123
    python3 coleta.py instituicoes
    python3 coleta.py s2 W123
    python3 coleta.py scholar
    python3 coleta.py planeja
    python3 coleta.py indiretas 0007
"""

from __future__ import annotations

import sys
from collections.abc import Callable

from coleta_base import SAIDA_TEMPORARIA, log
from coleta_rede import SemCotaError
from coleta_s2 import tarefa_s2, tarefa_s2_reforco, tarefa_scholar
from coleta_tarefas import (
    tarefa_citantes,
    tarefa_indiretas,
    tarefa_instituicoes,
    tarefa_obras,
    tarefa_oc,
    tarefa_ocmeta,
    tarefa_planeja,
)

TAREFAS: dict[str, Callable[..., None]] = {
    "obras": tarefa_obras,
    "citantes": tarefa_citantes,
    "instituicoes": tarefa_instituicoes,
    "s2": tarefa_s2,
    "scholar": tarefa_scholar,
    "planeja": tarefa_planeja,
    "oc": tarefa_oc,
    "s2reforco": tarefa_s2_reforco,
    "ocmeta": tarefa_ocmeta,
    "indiretas": tarefa_indiretas,
}


def main(argv: list[str] | None = None) -> int:
    """Despacha o subcomando.

    Args:
        argv: Subcomando e argumentos (padrão: `sys.argv[1:]`).

    Returns:
        0 em sucesso, 2 para uso errado e 75 quando falta cota ou rede.
    """
    argv = sys.argv[1:] if argv is None else argv
    if not argv or argv[0] not in TAREFAS:
        print(__doc__)
        return 2
    try:
        TAREFAS[argv[0]](*argv[1:])
    except SemCotaError as erro:
        log(f"adiado: {erro}")
        return SAIDA_TEMPORARIA
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
