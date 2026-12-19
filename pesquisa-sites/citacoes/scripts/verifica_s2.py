"""Confere no Crossref os citantes que só o Semantic Scholar liga a Diego Kreutz.

O Semantic Scholar tem ligações de citação erradas: numa amostra, só metade
dos citantes exclusivos dele trazia Diego Kreutz na lista de referências. Para
cada citante exclusivo com DOI, este script lê as referências depositadas no
Crossref e classifica o citante como:

- `confirmado`: alguma referência aponta para um trabalho de Diego Kreutz
  (DOI, título ou o sobrenome "Kreutz");
- `refutado`: há 5 ou mais referências depositadas e nenhuma aponta;
- `indeterminado`: sem DOI, sem referências suficientes ou sem resposta.

Uso:
    python3 verifica_s2.py
"""

from __future__ import annotations

import csv
import hashlib
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from http.client import HTTPException
from pathlib import Path

from modelo import chave_titulo

RAIZ = Path(__file__).resolve().parent.parent
BRUTOS = RAIZ / "dados" / "brutos"
CACHE = RAIZ / "dados" / "cache" / "crossref_refs"
SAIDA = BRUTOS / "s2_verificacao.json"
CROSSREF = "https://api.crossref.org/works/"
MIN_REFERENCIAS = 5
TAM_MIN_TITULO = 25


def grava_json(caminho: Path, dados: object) -> None:
    """Grava JSON de forma atômica."""
    caminho.parent.mkdir(parents=True, exist_ok=True)
    parte = caminho.with_name(caminho.name + ".part")
    parte.write_text(json.dumps(dados, ensure_ascii=False), encoding="utf-8")
    parte.replace(caminho)


def crossref(doi: str) -> dict | None:
    """Registro do Crossref para o DOI (com cache em disco); None se ausente."""
    arq = CACHE / (hashlib.sha256(doi.encode()).hexdigest() + ".json")
    if arq.exists():
        return json.loads(arq.read_text(encoding="utf-8"))
    url = CROSSREF + urllib.parse.quote(doi)
    pedido = urllib.request.Request(  # noqa: S310  # nosec B310
        url, headers={"User-Agent": "citacoes-pesquisa/1.0"}
    )
    for tentativa in range(4):
        try:
            # URL fixa em https (CROSSREF), nunca vinda de fora
            with urllib.request.urlopen(pedido, timeout=60) as resp:  # noqa: S310  # nosec B310
                dados = json.loads(resp.read().decode("utf-8")).get("message")
            grava_json(arq, dados)
            return dados
        except urllib.error.HTTPError as erro:
            if erro.code == 404:
                grava_json(arq, None)
                return None
            time.sleep(2**tentativa)
        except (OSError, HTTPException, json.JSONDecodeError):
            time.sleep(2**tentativa)
    return None


def marcas_diego() -> tuple[set[str], set[str]]:
    """DOIs e títulos normalizados dos trabalhos de Diego Kreutz."""
    obras = json.loads((BRUTOS / "obras_oa.json").read_text(encoding="utf-8"))
    dois = {(o.get("doi") or "").replace("https://doi.org/", "").lower() for o in obras}
    titulos = {chave_titulo(o.get("title") or "") for o in obras}
    return dois - {""}, {t for t in titulos if len(t) >= TAM_MIN_TITULO}


def cita_diego(ref: dict, dois: set[str], titulos: set[str]) -> bool:
    """Verdadeiro se a referência aponta para um trabalho de Diego Kreutz."""
    if (ref.get("DOI") or "").lower() in dois:
        return True
    texto = " ".join(
        str(ref.get(k) or "")
        for k in ("unstructured", "article-title", "author", "volume-title")
    )
    norm = chave_titulo(texto)
    return "kreutz" in norm.split() or any(t in norm for t in titulos)


def classifica(doi: str, dois: set[str], titulos: set[str]) -> tuple[str, int]:
    """Situação do citante e número de referências depositadas."""
    if not doi:
        return "indeterminado", 0
    reg = crossref(doi)
    refs = (reg or {}).get("reference") or []
    if any(cita_diego(r, dois, titulos) for r in refs):
        return "confirmado", len(refs)
    if len(refs) >= MIN_REFERENCIAS:
        return "refutado", len(refs)
    return "indeterminado", len(refs)


def main() -> int:
    """Classifica todos os citantes exclusivos do Semantic Scholar."""
    dois, titulos = marcas_diego()
    with (RAIZ / "citantes.csv").open(encoding="utf-8", newline="") as arq:
        linhas = [r for r in csv.DictReader(arq) if r["fontes"] == "Semantic Scholar"]
    anterior = json.loads(SAIDA.read_text(encoding="utf-8")) if SAIDA.exists() else {}
    resultado: dict[str, dict] = {}
    for n, r in enumerate(linhas, start=1):
        situacao, nrefs = classifica(r["doi"].lower(), dois, titulos)
        resultado[r["id"]] = {
            "situacao": situacao,
            "referencias": nrefs,
            "doi": r["doi"],
            "titulo": r["titulo"],
        }
        if n % 100 == 0:
            print(f"{n} de {len(linhas)}", file=sys.stderr, flush=True)
    # citantes já classificados em rodadas anteriores continuam valendo
    for chave, valor in anterior.items():
        resultado.setdefault(chave, valor)
    grava_json(SAIDA, resultado)
    contagem: dict[str, int] = {}
    for v in resultado.values():
        contagem[v["situacao"]] = contagem.get(v["situacao"], 0) + 1
    print(json.dumps(contagem, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
