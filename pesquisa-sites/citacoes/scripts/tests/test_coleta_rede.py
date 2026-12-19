"""Testes de `busca` e `_curl` da coleta, sem rede e sem subprocesso real."""

from __future__ import annotations

import hashlib
import json
import subprocess
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

# os módulos ficam na pasta acima; o caminho entra antes dos imports
# pylint: disable=wrong-import-position,protected-access,redefined-outer-name
import coleta
import coleta_rede

URL = "https://api.openalex.org/works?filter=cites:W1&per-page=200"


@pytest.fixture
def rede(tmp_path, monkeypatch):
    """`busca` com cache e estado em pasta temporária, sem espera e `_curl` falso."""
    monkeypatch.setattr(coleta_rede, "CACHE", tmp_path / "cache")
    monkeypatch.setattr(coleta_rede, "ESTADO_HOSTS", tmp_path / "hosts.json")
    monkeypatch.setattr(coleta_rede, "HOSTS", ("h1", "h2"))
    monkeypatch.setattr(coleta_rede.random, "shuffle", lambda _lista: None)
    esperas: list[float] = []
    monkeypatch.setattr(coleta_rede.time, "sleep", esperas.append)
    respostas: list[tuple[int, str]] = []
    pedidos: list[str] = []

    def curl_falso(host: str, _url: str) -> tuple[int, str]:
        pedidos.append(host)
        return respostas.pop(0)

    monkeypatch.setattr(coleta_rede, "_curl", curl_falso)
    return {"respostas": respostas, "hosts": pedidos, "esperas": esperas}


def _estado(tmp_path: Path) -> dict[str, float]:
    return json.loads((tmp_path / "hosts.json").read_text(encoding="utf-8"))


def test_resposta_vai_para_o_cache_pelo_sha256_da_url(rede, tmp_path):
    """A resposta 200 fica em `cache/<serviço>/<sha256 da URL>.json` e é reusada."""
    rede["respostas"].append((200, '{"a": 1}'))
    assert coleta_rede.busca(URL, "s2") == {"a": 1}
    nome = hashlib.sha256(URL.encode()).hexdigest()
    arq = tmp_path / "cache" / "s2" / f"{nome}.json"
    assert json.loads(arq.read_text(encoding="utf-8")) == {"a": 1}
    assert coleta_rede.busca(URL, "s2") == {"a": 1}
    assert rede["hosts"] == ["h1"]


def test_404_grava_nulo_no_cache(rede, tmp_path):
    """O 404 é resposta definitiva: devolve `None` e não pede de novo."""
    rede["respostas"].append((404, "x"))
    assert coleta_rede.busca(URL) is None
    assert coleta_rede.busca(URL) is None
    assert len(rede["hosts"]) == 1
    assert len(list((tmp_path / "cache" / "oa").iterdir())) == 1


@pytest.mark.parametrize("codigo", [400, 401, 403])
def test_erro_definitivo_interrompe_sem_cache(rede, tmp_path, codigo):
    """Os códigos 400, 401 e 403 viram `RuntimeError` e nada é gravado."""
    rede["respostas"].append((codigo, "proibido"))
    with pytest.raises(RuntimeError, match=f"HTTP {codigo}"):
        coleta_rede.busca(URL)
    assert not (tmp_path / "cache").exists()


def test_cota_diaria_tira_o_host_do_rodizio_sem_contar_falha(rede, tmp_path):
    """O 429 de cota diária marca o host até `retryAfter` e passa ao próximo."""
    corpo = json.dumps({"error": "daily_budget", "retryAfter": 7200})
    rede["respostas"] += [(429, corpo), (200, "[1]")]
    assert coleta_rede.busca(URL) == [1]
    assert rede["hosts"] == ["h1", "h2"]
    assert rede["esperas"] == []
    assert "oa:h1" in _estado(tmp_path)


def test_falha_passageira_espera_com_recuo_exponencial(rede):
    """Os códigos 500 e 503 esperam 2 e 4 segundos antes de tentar de novo."""
    rede["respostas"] += [(500, ""), (503, ""), (200, "{}")]
    assert coleta_rede.busca(URL) == {}
    assert rede["esperas"] == [2, 4]


def test_host_sem_resposta_sai_do_rodizio_por_cinco_minutos(rede, tmp_path):
    """O código 0 (sem conexão) marca o host e a próxima tentativa usa outro."""
    rede["respostas"] += [(0, ""), (200, "{}")]
    assert coleta_rede.busca(URL) == {}
    assert rede["hosts"] == ["h1", "h2"]
    assert set(_estado(tmp_path)) == {"oa:h1"}


def test_codigo_inesperado_espera_cinco_segundos(rede):
    """Um código fora das listas conhecidas é registrado e espera 5 segundos."""
    rede["respostas"] += [(418, "bule"), (200, "{}")]
    assert coleta_rede.busca(URL) == {}
    assert rede["esperas"] == [5]


def test_json_invalido_repetido_esgota_as_tentativas(rede):
    """Corpo inválido em todas as tentativas termina em `SemCotaError`, sem esperar."""
    rede["respostas"] += [(200, "<html>")] * 3
    with pytest.raises(coleta_rede.SemCotaError, match="falhas seguidas"):
        coleta_rede.busca(URL, tentativas=3)
    assert rede["esperas"] == []


def test_sem_host_livre_levanta_sem_cota(rede):
    """Com todos os hosts sem cota, `busca` desiste sem pedir nada."""
    coleta_rede._estado_hosts({"oa:h1": 1e12, "oa:h2": 1e12})
    with pytest.raises(coleta_rede.SemCotaError, match="nenhum host"):
        coleta_rede.busca(URL)
    assert rede["hosts"] == []


def test_main_devolve_75_quando_falta_cota(monkeypatch):
    """`SemCotaError` dentro da tarefa vira o código de saída 75."""

    def sem_cota() -> None:
        raise coleta_rede.SemCotaError("teste")

    monkeypatch.setitem(coleta.TAREFAS, "scholar", sem_cota)
    assert coleta.main(["scholar"]) == 75


def _processo(rc: int, stdout: bytes, stderr: bytes = b""):
    def falso(*_args, **_kwargs):
        return subprocess.CompletedProcess([], rc, stdout, stderr)

    return falso


@pytest.mark.parametrize(
    ("rc", "stdout", "esperado"),
    [
        (0, b'{"a": 1}\n200', (200, '{"a": 1}')),
        (0, "Ação\n200".encode("latin-1"), (200, "Ação")),
        (28, b"\n000", (0, "")),
        (0, b"sem codigo", (0, "")),
        (255, b"lixo\n200", (0, "")),
    ],
)
def test_curl_le_codigo_e_corpo(monkeypatch, rc, stdout, esperado):
    """O `_curl` separa corpo e código; falha de conexão do `ssh` (255) vira 0."""
    monkeypatch.setattr(coleta_rede.subprocess, "run", _processo(rc, stdout, b"x"))
    assert coleta_rede._curl("h1", URL) == esperado


def test_curl_com_tempo_esgotado_devolve_zero(monkeypatch):
    """O tempo esgotado do `ssh` vira código 0 e corpo vazio."""

    def demora(*_args, **_kwargs):
        raise subprocess.TimeoutExpired("ssh", 150)

    monkeypatch.setattr(coleta_rede.subprocess, "run", demora)
    assert coleta_rede._curl("h1", URL) == (0, "")
