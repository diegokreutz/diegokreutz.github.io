"""Testes da normalização de nomes de autores."""

from nomes import analisa_nome, chave_titulo, compativeis, eh_diego_kreutz


def test_bloco_de_iniciais_do_scholar_vira_iniciais_separadas() -> None:
    """O nome "JOM Chervinski" tem três iniciais e o sobrenome Chervinski."""
    nome = analisa_nome("JOM Chervinski")
    assert nome.prenomes == ("j", "o", "m")
    assert nome.sobrenome == "chervinski"
    assert nome.so_iniciais


def test_formato_sobrenome_virgula_prenome_e_invertido() -> None:
    """A forma "Fernandes, Rafael" equivale a "Rafael Fernandes"."""
    assert analisa_nome("Fernandes, Rafael") == analisa_nome("Rafael Fernandes")


def test_inicial_e_nao_some_como_particula() -> None:
    """A inicial "E" de "E Feitosa" não pode ser descartada como a partícula "e"."""
    nome = analisa_nome("E Feitosa")
    assert nome.prenomes == ("e",)
    assert compativeis(nome, analisa_nome("Eduardo Feitosa"))


def test_inicial_acentuada_casa_com_nome_completo() -> None:
    """A forma "É Amaral" casa com "ÉRICO AMARAL", escrito em maiúsculas."""
    assert compativeis(analisa_nome("É Amaral"), analisa_nome("ÉRICO AMARAL"))


def test_nome_todo_maiusculo_nao_vira_iniciais() -> None:
    """Em "RODRIGO MANSILHA", as palavras curtas não são tratadas como iniciais."""
    nome = analisa_nome("RODRIGO MANSILHA")
    assert nome.prenomes == ("rodrigo",)
    assert not nome.so_iniciais


def test_iniciais_divergentes_nao_casam() -> None:
    """A forma "HAM da Silva" não casa com "Henrique Fan da Silva" (A difere de F)."""
    assert not compativeis(
        analisa_nome("HAM da Silva"), analisa_nome("Henrique Fan da Silva")
    )


def test_inicial_seguida_de_nome_conta_como_abreviado() -> None:
    """A forma "R da Rosa Righi" é abreviada e casa com "Rodrigo da Rosa Righi"."""
    abreviado = analisa_nome("R da Rosa Righi")
    assert abreviado.so_iniciais
    assert compativeis(abreviado, analisa_nome("Rodrigo da Rosa Righi"))


def test_sufixo_junior_nao_vira_sobrenome() -> None:
    """Em "Lourenço Alves Pereira Júnior", o sobrenome considerado é Pereira."""
    assert analisa_nome("Lourenço Alves Pereira Júnior").sobrenome == "pereira"


def test_reconhece_variantes_de_diego_kreutz() -> None:
    """Reconhece "D Kreutz", "DL Kreutz", "Kreutz Diego" e o erro "D Kretuz"."""
    for nome in (
        "D Kreutz",
        "DL Kreutz",
        "Kreutz Diego",
        "D Kretuz",
        "Diego Luís Kreutz",
    ):
        assert eh_diego_kreutz(nome)
    assert not eh_diego_kreutz("Diego Caetano de Oliveira")


def test_chave_de_titulo_ignora_acentos_e_pontuacao() -> None:
    """Títulos com e sem acento e pontuação diferente geram a mesma chave."""
    assert chave_titulo("Introdução: Blockchains!") == chave_titulo(
        "Introducao Blockchains"
    )
