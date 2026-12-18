"""Configuração dos testes: torna os módulos de `scripts/` importáveis."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
