"""Testes das regras de normalização, classificação e deduplicação da consolidação."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

# os módulos ficam na pasta acima; o caminho entra antes dos imports
# pylint: disable=wrong-import-position
import agregacao
import carga
import relatorio
import saidas
from agregacao import de_coautor
from carga import confiabilidade_s2, deduplica, mesmo_trabalho
from consolida import main
from modelo import (
    Citante,
    chave_titulo,
    citante_crossref,
    citante_s2,
    classifica_veiculo,
    eh_diego,
    indice_h,
    nome_pais,
    sobrenomes,
)
from relatorio import fmt


def _citante(cid: str, titulo: str, nomes: list[str], **campos: Any) -> Citante:
    """Cria um citante mínimo com os autores pelo nome.

    Em `campos` podem vir `ano` (padrão 2020), `doi` e `classe` (padrão periódico).
    """
    return Citante(
        id=cid,
        titulo=titulo,
        ano=campos.get("ano", 2020),
        tipo="",
        doi=campos.get("doi", ""),
        citacoes=0,
        veiculo_id="",
        veiculo="",
        classe=campos.get("classe", "periódico"),
        editora="",
        autores=[{"id": "", "nome": n} for n in nomes],
        paises=set(),
        instituicoes=set(),
        fontes={"OpenAlex"},
        obras_dk={cid},
    )


ARQUIVOS_SAIDA = (
    "citantes.csv",
    "autores_citantes.csv",
    "instituicoes_citantes.csv",
    "paises_citantes.csv",
    "veiculos_citantes.csv",
    "impacto_obras.csv",
    "citacoes.json",
    "relatorio-citacoes.md",
)
TITULO = "Software-Defined Networking: A Comprehensive Survey"


# ---------------------------------------------------------------- chave_titulo
def test_chave_titulo_tira_acentos_pontuacao_e_maiusculas() -> None:
    """Acentos, pontuação e maiúsculas somem; `&` vira "and"."""
    assert chave_titulo("Redes &amp; Segurança: Um Estudo!") == (
        "redes and seguranca um estudo"
    )


def test_chave_titulo_troca_letras_sem_decomposicao() -> None:
    """Letras como `ł`, `ø` e `ß` viram a forma latina simples."""
    assert chave_titulo("\u0141\u00f3d\u017a Stra\u00dfe \u00d8re") == (
        "lodz strasse ore"
    )


def test_chave_titulo_de_texto_vazio() -> None:
    """Título vazio ou nulo dá chave vazia."""
    assert chave_titulo("") == ""
    assert chave_titulo(None) == ""  # type: ignore[arg-type]


# ---------------------------------------------------------------- eh_diego
@pytest.mark.parametrize(
    "autor",
    [
        {"id": "A5088960174", "nome": "Outro Nome"},
        {"orcid": "0000-0003-0830-0238", "nome": ""},
        {"nome": "Diego Kreutz"},
        {"nome": "D. Kreutz"},
        {"nome": "Kreutz, Diego"},
        {"nome": "Diego Luis Kreutz"},
    ],
)
def test_eh_diego_reconhece_id_orcid_e_variantes_do_nome(autor: dict) -> None:
    """O autor é reconhecido pelo ID do OpenAlex, pelo ORCID ou pelo nome."""
    assert eh_diego(autor)


@pytest.mark.parametrize(
    "nome", ["Kreutz", "Maria Kreutz", "Diego Silva", "Kreutz, Maria", ""]
)
def test_eh_diego_rejeita_homonimos_parciais(nome: str) -> None:
    """Outro Kreutz, outro Diego ou nome incompleto não contam."""
    assert not eh_diego({"nome": nome})


# ---------------------------------------------------------------- classifica_veiculo
@pytest.mark.parametrize(
    ("fonte", "tipo_obra", "esperado"),
    [
        (
            {"type": "journal", "display_name": "X"},
            "dissertation",
            "tese ou dissertação",
        ),
        (None, "article", "sem veículo"),
        (
            {"type": "repository", "display_name": "Zenodo"},
            "",
            "repositório ou preprint",
        ),
        (
            {"type": "", "display_name": "arXiv (Cornell)"},
            "",
            "repositório ou preprint",
        ),
        (
            {"type": "journal", "display_name": "Proceedings of the IEEE"},
            "",
            "periódico",
        ),
        (
            {"type": "journal", "display_name": "Proceedings of SBRC"},
            "",
            "conferência",
        ),
        (
            {"type": "book series", "display_name": "Lecture Notes in Networks"},
            "",
            "conferência",
        ),
        ({"type": "journal", "display_name": "Computer Networks"}, "", "periódico"),
        ({"type": "book series", "display_name": "Studies"}, "", "livro ou série"),
        ({"type": "", "display_name": "IEEE Access"}, "", "periódico"),
        ({"type": "", "display_name": "Algo Diferente"}, "", "outro"),
    ],
)
def test_classifica_veiculo(fonte: dict | None, tipo_obra: str, esperado: str) -> None:
    """Cada combinação de tipo e nome cai na classe esperada."""
    assert classifica_veiculo(fonte, tipo_obra) == esperado


def test_citante_s2_trata_arxiv_como_repositorio() -> None:
    """No Semantic Scholar, veículo com "arXiv" no nome é repositório."""
    c = citante_s2({"paperId": "abc", "title": "T", "venue": "ArXiv", "authors": []})
    assert c.classe == "repositório ou preprint"
    assert c.veiculo_id == "S2V:arxiv"


def test_citante_crossref_usa_tipo_do_registro() -> None:
    """Registro do Crossref em anais vira conferência; sem veículo, "sem veículo"."""
    base = {"doi": "10.1/x", "title": "T", "authors": ["Ana Lima"]}
    anais = citante_crossref({**base, "type": "proceedings-article", "venue": "V"})
    assert anais.classe == "conferência"
    assert citante_crossref({**base, "type": "journal-article"}).classe == "sem veículo"


# ---------------------------------------------------------------- indice_h
@pytest.mark.parametrize(
    ("valores", "esperado"),
    [
        ([], 0),
        ([0, 0], 0),
        ([1], 1),
        ([10, 8, 5, 4, 3], 4),
        ([25, 8, 5, 3, 3], 3),
        ([100] * 3, 3),
    ],
)
def test_indice_h(valores: list[int], esperado: int) -> None:
    """O índice h é o maior h com h trabalhos de ao menos h citações."""
    assert indice_h(valores) == esperado


# ---------------------------------------------------------------- deduplicação
def test_sobrenomes_ignora_autor_sem_nome() -> None:
    """Os sobrenomes saem normalizados, sem contar autor de nome vazio."""
    c = _citante("W1", TITULO, ["Ana Müller", "", "Bruno Souza"])
    assert sobrenomes(c) == {"muller", "souza"}


def test_mesmo_titulo_com_sobrenome_em_comum_e_fundido() -> None:
    """Preprint e versão publicada com um autor em comum viram um só citante."""
    pub = _citante("W1", TITULO, ["Ana Lima", "Bruno Souza"], ano=2015)
    pre = _citante("S2:p", TITULO, ["B. Souza"], ano=2012, classe="outro")
    unicos, duplicados = deduplica({"S2:p": pre, "W1": pub})
    assert duplicados == 1
    assert list(unicos) == ["W1"]
    assert unicos["W1"].ids_extra == {"S2:p"}
    assert unicos["W1"].obras_dk == {"W1", "S2:p"}


def test_mesmo_titulo_de_autores_diferentes_e_anos_distantes_fica_separado() -> None:
    """Mesmo título, autores distintos e anos distantes: trabalhos distintos."""
    a = _citante("W1", TITULO, ["Ana Lima"], ano=2015)
    b = _citante("W2", TITULO, ["Carlos Pereira"], ano=2020)
    assert not mesmo_trabalho(a, b)
    unicos, duplicados = deduplica({"W1": a, "W2": b})
    assert duplicados == 0
    assert set(unicos) == {"W1", "W2"}


def test_anos_proximos_sem_sobrenome_comum_nao_fundem() -> None:
    """Mesmo título, anos próximos, autores diferentes: trabalhos distintos."""
    a = _citante("W1", TITULO, ["Ana Lima"], ano=2019)
    b = _citante("W2", TITULO, ["Carlos Pereira"], ano=2020)
    assert not mesmo_trabalho(a, b)


def test_sem_autores_exige_mesmo_ano() -> None:
    """Sem autores num dos lados, só funde com o mesmo ano."""
    a = _citante("W1", TITULO, ["Ana Lima"], ano=2019)
    assert mesmo_trabalho(a, _citante("W2", TITULO, [], ano=2019))
    assert not mesmo_trabalho(a, _citante("W3", TITULO, [], ano=2020))


def test_quase_iguais_fundem_com_sobrenome_comum() -> None:
    """Prefixo PREPRINT, ligadura e plural não separam o mesmo trabalho."""
    a = _citante("W1", "Towards Software-Defined Traffic Engineering", ["Ana Lima"])
    b = _citante(
        "S2:x", "PREPRINT Toward Software-Deﬁned Traﬃc Engineering", ["A. Lima"]
    )
    unicos, duplicados = deduplica({"W1": a, "S2:x": b})
    assert duplicados == 1
    assert list(unicos) == ["W1"]


def test_quase_iguais_com_dois_diferentes_nao_fundem() -> None:
    """Artigo de conferência e versão em periódico (DOIs distintos) ficam separados."""
    a = _citante("W1", "Towards Software-Defined Traffic Engineering", ["Ana Lima"])
    a.doi = "10.1/conf"
    b = _citante("W2", "Toward Software-Defined Traffic Engineering", ["Ana Lima"])
    b.doi = "10.1/jour"
    _, duplicados = deduplica({"W1": a, "W2": b})
    assert duplicados == 0


def test_coautor_por_nome_exige_nome_do_meio_compativel() -> None:
    """Sobrenome comum sem nome do meio, ou nome do meio divergente, não basta."""
    nomes = {"luis silva": [["fernando", "alves"]], "fabio silva": [["r"]]}
    assert not de_coautor({"nome": "Luis Silva"}, set(), nomes)
    assert not de_coautor({"nome": "Fábio André Cardoso da Silva"}, set(), nomes)
    assert de_coautor({"nome": "Luís F. Alves da Silva"}, set(), nomes)
    assert not de_coautor(
        {"nome": "Sérgio Marques Júnior"}, set(), {"sergio bortolin": [[]]}
    )


def test_mesmo_doi_funde_mesmo_com_titulos_diferentes() -> None:
    """Dois registros com o mesmo DOI são fundidos, qualquer que seja o título."""
    a = _citante("W1", TITULO, ["Ana Lima"], doi="10.1/ABC")
    b = _citante("W2", "Outro titulo bem diferente do primeiro", [], doi="10.1/abc")
    unicos, duplicados = deduplica({"W1": a, "W2": b})
    assert duplicados == 1
    assert list(unicos) == ["W1"]


def test_titulo_curto_nao_casa_pelo_titulo() -> None:
    """Títulos curtos (chave com menos de 20 letras) não servem para casar."""
    a = _citante("W1", "Editorial", ["Ana Lima"])
    b = _citante("W2", "Editorial", ["Ana Lima"])
    unicos, duplicados = deduplica({"W1": a, "W2": b})
    assert duplicados == 0
    assert set(unicos) == {"W1", "W2"}


# ---------------------------------------------------------------- outros
def test_confiabilidade_s2_descarta_lista_com_poucos_casados() -> None:
    """Com 10 ou mais citantes no S2 e menos de 30% casados, a lista é rejeitada."""
    novo = _citante("S2:x", TITULO, [])
    conhecido = _citante("W1", TITULO, [])
    ruins = [(novo, conhecido)] * 2 + [(novo, None)] * 8
    boas = [(novo, conhecido)] * 3 + [(novo, None)] * 7
    assert confiabilidade_s2(ruins) == (False, 2)
    assert confiabilidade_s2(boas) == (True, 3)
    assert confiabilidade_s2([(novo, None)] * 9) == (True, 0)


def test_nome_pais_em_portugues_e_codigo_desconhecido() -> None:
    """O código vira o nome em português; código desconhecido fica como veio."""
    assert nome_pais("br") == "Brasil"
    assert nome_pais("DE") == "Alemanha"
    assert nome_pais("ZZ") == "ZZ"
    assert nome_pais("") == ""


def test_fmt_usa_ponto_como_separador_de_milhar() -> None:
    """Números do relatório usam ponto como separador de milhar."""
    assert fmt(1234567) == "1.234.567"
    assert fmt(12) == "12"


# ---------------------------------------------------------------- ponta a ponta
def _obra_oa(wid: str, titulo: str, citacoes: int, autores: list[tuple]) -> dict:
    """Monta um trabalho no formato da API do OpenAlex."""
    return {
        "id": f"https://openalex.org/{wid}",
        "title": titulo,
        "publication_year": 2021,
        "type": "article",
        "doi": f"https://doi.org/10.1/{wid.lower()}",
        "cited_by_count": citacoes,
        "primary_location": {
            "source": {
                "id": "https://openalex.org/S1",
                "display_name": "Computer Networks",
                "type": "journal",
                "host_organization_name": "Elsevier",
            }
        },
        "authorships": [
            {
                "author": {"id": f"https://openalex.org/{aid}", "display_name": nome},
                "institutions": [
                    {
                        "id": f"https://openalex.org/{iid}",
                        "display_name": f"Universidade {iid}",
                        "country_code": cc,
                    }
                ],
                "countries": [cc],
            }
            for aid, nome, iid, cc in autores
        ],
        "counts_by_year": [{"year": 2022, "cited_by_count": citacoes}],
        "primary_topic": {
            "display_name": "Redes",
            "field": {"display_name": "Computer Science"},
        },
    }


def _grava(caminho: Path, dados: object) -> None:
    """Grava um JSON de teste, criando as pastas."""
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(json.dumps(dados), encoding="utf-8")


@pytest.fixture(name="projeto")
def _projeto(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Cria um projeto mínimo e aponta os caminhos dos módulos para ele."""
    brutos = tmp_path / "dados" / "brutos"
    dk = ("A5088960174", "Diego Kreutz", "I1", "BR")
    _grava(
        brutos / "obras_oa.json",
        [
            _obra_oa("W1", "A Survey of Software Defined Networking", 3, [dk]),
            _obra_oa("W2", "A Survey of Software Defined Networking", 1, [dk]),
            _obra_oa("W3", "Trabalho sem citacoes ainda registradas", 0, [dk]),
        ],
    )
    _grava(
        brutos / "citantes" / "W1.json",
        [
            _obra_oa(
                "W10",
                "Citante portugues sobre redes",
                50,
                [
                    ("A1", "Ana M. Lima", "I2", "PT"),
                ],
            ),
            _obra_oa("W11", "Autocitacao sobre redes definidas", 5, [dk]),
            _obra_oa("W12", "Front matter", 0, [("A2", "Bruno Souza", "I2", "PT")]),
        ],
    )
    _grava(brutos / "citantes" / "W2.json", [])
    _grava(
        brutos / "oc" / "W1.json",
        [
            {"openalex": "W10", "doi": "10.1/w10"},
            {"openalex": "W20", "doi": "10.1/w20"},
            {"openalex": "", "doi": "10.9/cr"},
            {"openalex": "", "doi": "10.9/nada"},
        ],
    )
    _grava(
        brutos / "oc_meta.json",
        {
            "openalex": [
                _obra_oa(
                    "W20",
                    "Citante so no OpenCitations",
                    2,
                    [
                        ("A3", "Carla Mendes", "I3", "US"),
                    ],
                )
            ],
            "crossref": [
                {
                    "doi": "10.9/cr",
                    "title": "Citante do Crossref em anais",
                    "year": 2019,
                    "type": "proceedings-article",
                    "venue": "Anais do SBRC",
                    "authors": ["Davi Rocha"],
                }
            ],
        },
    )
    _grava(
        brutos / "s2" / "W1.json",
        {
            "citantes": [
                {"paperId": "p1", "title": "Citante portugues sobre redes"},
                {
                    "paperId": "p2",
                    "title": "Citante exclusivo do Semantic Scholar",
                    "venue": "arXiv",
                    "year": 2023,
                    "citationCount": 1,
                    "authors": [{"name": "Eva Prado", "authorId": "9"}],
                },
                {"paperId": "p3", "title": ""},
            ]
        },
    )
    _grava(
        brutos / "instituicoes.json",
        {
            "I2": {
                "display_name": "Universidade de Lisboa",
                "type": "education",
                "country_code": "PT",
                "geo": {"city": "Lisboa", "latitude": 38.7, "longitude": -9.1},
            }
        },
    )
    _grava(
        brutos / "scholar_perfil.json",
        {
            "resumo": {"citacoes": 10},
            "itens": [
                {"titulo": "A Survey of Software Defined Networking", "citacoes": 7}
            ],
        },
    )
    _grava(brutos / "lotes_indiretas.json", [["W10"], ["W20"]])
    _grava(brutos / "indiretas" / "0000.json", [["W99", 1], ["W10", 1]])
    _grava(tmp_path / "dados" / "exclusoes.json", {"ids": {"W20": "teste"}})
    (tmp_path / "dados" / "metodologia.md").write_text("## Método\n", encoding="utf-8")
    colab = tmp_path / "colaboradores.json"
    _grava(colab, {"colaboradores": [{"nome": "Ana Maria Lima", "openalex": []}]})

    monkeypatch.setattr(carga, "BRUTOS", brutos)
    monkeypatch.setattr(carga, "EXCLUSOES", tmp_path / "dados" / "exclusoes.json")
    monkeypatch.setattr(carga, "COLAB", colab)
    monkeypatch.setattr(saidas, "SAIDA", tmp_path)
    monkeypatch.setattr(saidas, "SITE", tmp_path / "site")
    monkeypatch.setattr(saidas, "RAIZ", tmp_path)
    monkeypatch.setattr(relatorio, "SAIDA", tmp_path)
    monkeypatch.setattr(relatorio, "NARRATIVA", tmp_path / "dados" / "narrativa.md")
    monkeypatch.setattr(relatorio, "METODOLOGIA", tmp_path / "dados" / "metodologia.md")
    monkeypatch.setattr(agregacao, "VEICULO_POR_NOME", {})
    return tmp_path


@pytest.fixture(name="totais")
def _totais(projeto: Path, capsys: pytest.CaptureFixture[str]) -> dict[str, Any]:
    """Roda a consolidação no projeto mínimo e devolve os totais impressos."""
    assert projeto.exists()
    assert main(["--parcial"]) == 0
    return json.loads(capsys.readouterr().out)


def test_totais_contam_fontes_exclusoes_e_autocitacoes(totais: dict[str, Any]) -> None:
    """Os totais refletem a junção das fontes, as exclusões e as autocitações."""
    assert totais["obras_dk"] == 3
    assert totais["obras_dk_grupos"] == 2
    # W10 (OpenAlex), W11 (autocitação), Crossref e S2 exclusivo; W12 e W20 saem
    assert totais["citantes"] == 4
    assert totais["autocitacoes"] == 1
    assert totais["citacoes_coautores"] == 1
    assert totais["registros_excluidos"] == 2
    assert totais["so_s2"] == 1


def test_totais_de_segunda_geracao(totais: dict[str, Any]) -> None:
    """Citantes diretos não contam na segunda geração; lotes faltantes aparecem."""
    assert totais["indiretas_distintas"] == 1
    assert totais["indiretas_distintas_brutas"] == 2
    assert totais["lotes_indiretas"] == [1, 2]


@pytest.mark.parametrize("nome", ARQUIVOS_SAIDA)
def test_todas_as_saidas_sao_gravadas(
    projeto: Path, totais: dict[str, Any], nome: str
) -> None:
    """Cada arquivo do catálogo é gravado na pasta de saída."""
    assert totais
    assert (projeto / nome).exists()


def test_site_e_relatorio_tem_o_conteudo_esperado(
    projeto: Path, totais: dict[str, Any]
) -> None:
    """A página recebe o objeto `window.CITACOES` e o relatório traz as seções."""
    site = (projeto / "site" / "dados.js").read_text(encoding="utf-8")
    assert site.startswith("/* Gerado por")
    assert f'"citantes":{totais["citantes"]}' in site
    rel = (projeto / "relatorio-citacoes.md").read_text(encoding="utf-8")
    assert "| Portugal | 1 | 1 | 1 |" in rel
    assert "## Registros excluídos do catálogo" in rel
    assert rel.endswith("## Método\n")


def test_coleta_incompleta_sem_parcial_interrompe(projeto: Path) -> None:
    """Sem `--parcial`, faltar citantes de uma obra citada interrompe a execução."""
    (projeto / "dados" / "brutos" / "citantes" / "W2.json").unlink()
    with pytest.raises(SystemExit, match="faltam citantes de 1 obras"):
        main([])
