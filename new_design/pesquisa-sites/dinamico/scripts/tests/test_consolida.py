"""Testes da consolidação do ranking."""

from __future__ import annotations

import csv
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import consolida as cs

CABECALHO = [*cs.CAMPOS_TEXTO, *cs.PESOS, "justificativa", "verificado_em"]


def _avaliacao(pasta: Path, nome: str, linhas: list[dict[str, str]]) -> None:
    """Grava um TSV de avaliação no formato dos lotes."""
    with (pasta / nome).open("w", encoding="utf-8", newline="") as arq:
        escritor = csv.DictWriter(arq, fieldnames=CABECALHO, delimiter="\t")
        escritor.writeheader()
        escritor.writerows(linhas)


def _site(url: str, base: str) -> dict[str, str]:
    """Monta uma linha de avaliação com todas as notas iguais a `base`."""
    linha = dict.fromkeys(CABECALHO, "")
    linha.update(dict.fromkeys(cs.PESOS, base), url=url, nome=url, lote="A")
    return linha


def test_pesos_somam_um() -> None:
    """Os pesos da rubrica somam exatamente 1."""
    assert sum(cs.PESOS.values()) == pytest.approx(1.0)


def test_nota_aceita_virgula_e_recusa_fora_da_escala() -> None:
    """Vírgula decimal é aceita; 11 é recusado."""
    assert cs.nota("7,5") == 7.5
    with pytest.raises(ValueError, match="fora da escala"):
        cs.nota("11")


def test_ranking_ordena_e_junta_peso(tmp_path: Path) -> None:
    """O ranking sai em ordem decrescente e traz o peso medido em KB."""
    _avaliacao(
        tmp_path,
        "avaliacao_A.tsv",
        [_site("https://a.org/", "6"), _site("https://b.org", "9"), _site("x", "z")],
    )
    with (tmp_path / "medicoes_A.csv").open("w", encoding="utf-8", newline="") as arq:
        arq.write(
            "url,http,bytes_html_js_css,bibliotecas\nhttps://b.org/,200,2048,D3\n"
        )
    linhas = cs.le_avaliacoes(tmp_path)
    assert [linha.campos["url"] for linha in linhas] == [
        "https://b.org",
        "https://a.org/",
    ]
    saida = tmp_path / "r.csv"
    cs.grava_ranking(linhas, cs.le_medicoes(tmp_path), saida)
    with saida.open(encoding="utf-8") as arq:
        rank = list(csv.DictReader(arq))
    assert rank[0]["nota_final"] == "9.00"
    assert rank[0]["kb_html_js_css"] == "2"
    assert rank[1]["kb_html_js_css"] == "não medido"


def test_grava_medicoes_vazias_e_cheias(tmp_path: Path) -> None:
    """Sem medições, o arquivo fica vazio; com medições, `lote` vem primeiro."""
    vazio = tmp_path / "v.csv"
    cs.grava_medicoes([], vazio)
    assert vazio.read_text(encoding="utf-8") == ""
    cheio = tmp_path / "c.csv"
    cs.grava_medicoes([{"url": "u", "http": "200", "lote": "B"}], cheio)
    assert cheio.read_text(encoding="utf-8").splitlines()[0] == "lote,url,http"


def test_main_recusa_pasta_inexistente(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Pasta de lotes ausente é erro com código 2, nunca ranking vazio."""
    argv = [
        "consolida",
        "--lotes",
        str(tmp_path / "nao_existe"),
        "--saida-ranking",
        str(tmp_path / "r.csv"),
        "--saida-medicoes",
        str(tmp_path / "m.csv"),
    ]
    monkeypatch.setattr(sys, "argv", argv)
    assert cs.main() == 2


def test_main_gera_arquivos(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """Com um lote válido, o `main` grava ranking e medições e devolve 0."""
    _avaliacao(tmp_path, "avaliacao_A.tsv", [_site("https://a.org/", "5")])
    argv = [
        "consolida",
        "--lotes",
        str(tmp_path),
        "--saida-ranking",
        str(tmp_path / "r.csv"),
        "--saida-medicoes",
        str(tmp_path / "m.csv"),
    ]
    monkeypatch.setattr(sys, "argv", argv)
    assert cs.main() == 0
    assert (tmp_path / "r.csv").exists()


@pytest.mark.parametrize(
    ("valor", "esperado"),
    [
        ("explicavel-interativo", "explicável interativo"),
        ("modo-3d-com-versao-simples", "modo 3D com versão simples"),
        ("outro (painel de medição)", "outro (painel de medição)"),
    ],
)
def test_rotulo_categoria(valor: str, esperado: str) -> None:
    """O identificador vira rótulo acentuado e a descrição entre parênteses fica."""
    assert cs.rotulo_categoria(valor) == esperado
