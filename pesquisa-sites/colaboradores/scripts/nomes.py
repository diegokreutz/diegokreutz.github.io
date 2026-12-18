"""Normalização de títulos e de nomes de autores.

Os nomes chegam em formatos diferentes conforme a fonte: completos no
OpenAlex e no site ("Cristhian Kapelinski"), abreviados no Google Scholar
("C Kapelinski", "JOM Chervinski", "R da Rosa Righi"). As funções daqui
reduzem cada forma a um sobrenome e a uma lista de prenomes ou iniciais,
para que as variantes possam ser agrupadas.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass

PARTICULAS = {"da", "de", "do", "dos", "das", "e", "van", "von", "der", "del", "di"}
SUFIXOS = {"jr", "junior", "neto", "filho", "sobrinho"}
MAX_INICIAIS = 4


def sem_acentos(texto: str) -> str:
    """Remove acentos e devolve texto em minúsculas."""
    decomposto = unicodedata.normalize("NFKD", texto)
    return decomposto.encode("ascii", "ignore").decode().lower()


def chave_titulo(titulo: str) -> str:
    """Normaliza um título para comparação entre fontes."""
    return re.sub(r"[^a-z0-9]+", " ", sem_acentos(titulo)).strip()


@dataclass(frozen=True)
class NomeAnalisado:
    """Nome decomposto em prenomes (ou iniciais) e sobrenome."""

    prenomes: tuple[str, ...]
    sobrenome: str
    so_iniciais: bool

    @property
    def inicial(self) -> str:
        """Primeira letra do primeiro prenome."""
        return self.prenomes[0][0] if self.prenomes and self.prenomes[0] else ""

    @property
    def chave(self) -> tuple[str, str]:
        """Par (sobrenome, inicial) usado para agrupar variantes."""
        return (self.sobrenome, self.inicial)


def _tokens(nome: str) -> list[str]:
    """Quebra o nome em tokens sem acento, expandindo blocos de iniciais.

    "JOM Chervinski" vira ["j", "o", "m", "chervinski"]; nomes inteiros em
    maiúsculas ("RODRIGO MANSILHA") não são tratados como iniciais.
    """
    if "," in nome:
        sobrenome, _, prenomes = nome.partition(",")
        nome = f"{prenomes} {sobrenome}"
    tudo_maiusculo = nome.isupper()
    tokens: list[str] = []
    for tok in re.sub(r"[.]", " ", nome).split():
        tokens.extend(_tokens_de(tok, tudo_maiusculo))
    return tokens


def _tokens_de(tok: str, tudo_maiusculo: bool) -> list[str]:
    """Converte uma palavra do nome em tokens (iniciais ou palavras sem partícula)."""
    limpo = sem_acentos(tok)
    eh_bloco = tok.isupper() and tok.isalpha() and len(tok) <= MAX_INICIAIS
    if eh_bloco and (not tudo_maiusculo or len(tok) == 1):
        return list(limpo)
    return [t for t in re.split(r"[^a-z]+", limpo) if t and t not in PARTICULAS]


def analisa_nome(nome: str) -> NomeAnalisado:
    """Decompõe um nome em prenomes e sobrenome.

    Args:
        nome: nome como aparece na fonte.

    Returns:
        Estrutura com prenomes, sobrenome e a indicação de abreviação.
    """
    tokens = _tokens(nome)
    if not tokens:
        return NomeAnalisado((), "", so_iniciais=True)
    while len(tokens) > 1 and tokens[-1] in SUFIXOS:
        tokens.pop()
    prenomes = tuple(tokens[:-1])
    abreviado = not prenomes or len(prenomes[0]) == 1
    return NomeAnalisado(prenomes, tokens[-1], so_iniciais=abreviado)


def compativeis(abreviado: NomeAnalisado, completo: NomeAnalisado) -> bool:
    """Diz se uma forma abreviada pode ser a mesma pessoa de um nome completo.

    Exige o mesmo sobrenome e iniciais coincidentes na parte comum:
    "HAM da Silva" não casa com "Henrique Fan da Silva" (A difere de F).
    """
    if abreviado.sobrenome != completo.sobrenome or not abreviado.prenomes:
        return False
    ini_a = [p[0] for p in abreviado.prenomes]
    ini_c = [p[0] for p in completo.prenomes]
    comum = min(len(ini_a), len(ini_c))
    return comum > 0 and ini_a[:comum] == ini_c[:comum]


def eh_diego_kreutz(nome: str) -> bool:
    """Reconhece as variantes do nome do próprio Diego Kreutz."""
    tokens = set(re.split(r"[^a-z]+", sem_acentos(nome)))
    return bool(tokens & {"kreutz", "kretuz"})
