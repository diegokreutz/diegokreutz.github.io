"""Testes das regras de pontuação de `pontua.py`."""

import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pontua import (
    Medicao,
    ajusta_responsividade,
    gera_ranking,
    main,
    nota_desempenho,
)


def _med(**kw: object) -> Medicao:
    base: dict[str, object] = {
        "http": "200",
        "bytes_html": 5000,
        "tempo_s": 0.5,
        "viewport": True,
        "lang": True,
        "n_script": 0,
        "n_css": 1,
    }
    base.update(kw)
    return Medicao(**base)  # type: ignore[arg-type]


def test_pagina_leve_recebe_dez() -> None:
    """Uma página pequena, rápida e sem scripts recebe a nota máxima."""
    assert nota_desempenho(_med()) == 10.0


def test_pagina_pesada_e_lenta_perde_pontos() -> None:
    """HTML acima de 150 KB, 20 scripts, 5 CSS e 3,5 s somam todas as penalidades."""
    m = _med(bytes_html=200_000, n_script=20, n_css=5, tempo_s=3.5)
    assert nota_desempenho(m) == 1.0


def test_bloqueio_anti_robo_recebe_tres() -> None:
    """Resposta 403 de desafio anti-robô vale 3 em desempenho."""
    assert nota_desempenho(_med(http="403")) == 3.0


def test_sem_viewport_limita_responsividade() -> None:
    """Sem `viewport` a nota fica no teto de 5, e sem `lang` perde mais 0,5."""
    assert ajusta_responsividade(9.0, _med(viewport=False, lang=False)) == 4.5


def test_sem_medicao_mantem_nota() -> None:
    """Sem medição disponível, a nota do agente é mantida."""
    assert ajusta_responsividade(7.0, None) == 7.0


def _monta_base(base: Path) -> None:
    (base / "analises").mkdir()
    (base / "candidatos.tsv").write_text(
        "id\tnome\tarea\tgrupo\tinstituicao_presumida\turl\n"
        "c1\tA\tRedes\tredes-seg\tX\thttp://a\n"
        "c2\tB\tIA\tia\tY\thttp://b\n",
        encoding="utf-8",
    )
    cab = "id,nome,url,url_final,http,bytes_html,tempo_s,viewport,lang,og_image,"
    cab += "n_script,n_css_externo,gerador,data_medicao\n"
    (base / "medicoes.csv").write_text(
        cab + 'c1,"A",http://a,http://a,200,4000,0.4,sim,en,nao,0,1,"x",d\n',
        encoding="utf-8",
    )
    notas = dict.fromkeys(
        (
            "clareza",
            "design",
            "publicacoes",
            "navegacao",
            "responsividade",
            "personalidade",
            "atualizacao",
        ),
        8,
    )
    dados = [
        {
            "id": "c1",
            "nome": "A",
            "url_visitada": "http://a",
            "acessivel": True,
            "notas": notas,
        },
        {
            "id": "c2",
            "nome": "B",
            "url_visitada": "http://b",
            "acessivel": False,
            "notas": None,
        },
    ]
    (base / "analises" / "l.json").write_text(json.dumps(dados), encoding="utf-8")


def test_ranking_exclui_inacessivel_e_pondera(tmp_path: Path) -> None:
    """Só o site acessível entra, com nota final 8 x 0,9 + 10 x 0,1 = 8,2."""
    _monta_base(tmp_path)
    linhas = gera_ranking(tmp_path)
    assert [lin["id"] for lin in linhas] == ["c1"]
    assert linhas[0]["nota_final"] == 8.2
    assert linhas[0]["posicao"] == 1


def test_main_grava_csv(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """A linha de comando grava `ranking.csv` com cabeçalho e uma linha."""
    _monta_base(tmp_path)
    monkeypatch.setattr(sys, "argv", ["pontua", "--base", str(tmp_path)])
    assert main() == 0
    texto = (tmp_path / "ranking.csv").read_text(encoding="utf-8")
    assert texto.splitlines()[0].startswith("posicao,id,nome")
    assert len(texto.splitlines()) == 2
