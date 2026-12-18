"""Consolida publicações e coautores de Diego Kreutz a partir das fontes brutas.

Etapa `base`: lê OpenAlex, Google Scholar, ORCID e o site pessoal, deduplica
as publicações, agrupa as variantes de nome dos coautores e grava
`dados/publicacoes_base.json` e `dados/coautores_base.json`.
"""

from __future__ import annotations

import argparse
import difflib
import json
import re
from collections import Counter, defaultdict
from dataclasses import asdict, dataclass, field
from pathlib import Path

from fontes import (
    Autor,
    Registro,
    le_dblp,
    le_openalex,
    le_orcid,
    le_scholar,
    le_site,
)
from nomes import (
    NomeAnalisado,
    analisa_nome,
    chave_titulo,
    compativeis,
    eh_diego_kreutz,
)

RAIZ = Path(__file__).resolve().parent.parent
BRUTOS = RAIZ / "dados" / "brutos"
TIPOS_ARTEFATO = {"dataset", "software"}
TIPOS_PREPRINT = {"preprint", "dissertation", "report"}
LIMIAR_TITULO = 0.9
MIN_PREFIXO = 40
LIMIAR_VEICULO = 0.6
OBS_SEM_COAUTORIA = (
    "volume organizado ou apresentação: autores não contados como coautores"
)
OBS_SUSPEITO = (
    "registro suspeito no Google Scholar (sem veículo, coautores improváveis); "
    "não contado"
)


@dataclass
class Publicacao:
    """Publicação deduplicada, com as fontes que a confirmam."""

    titulo: str
    ano: int | None
    veiculo: str
    tipo: str
    doi: str
    url: str
    autores: list[Autor]
    fontes: list[str]
    coautoria: bool = True
    truncado: bool = False
    ids: list[str] = field(default_factory=list)
    obs: str = ""


def _parecidos(a: str, b: str) -> bool:
    """Compara dois títulos normalizados (iguais, quase iguais ou prefixo)."""
    if a == b:
        return True
    curto, longo = sorted((a, b), key=len)
    if len(curto) >= MIN_PREFIXO and longo.startswith(curto):
        return True
    return difflib.SequenceMatcher(None, a, b).ratio() >= LIMIAR_TITULO


def _eh_preprint(reg: Registro) -> bool:
    """Diz se o registro é versão não definitiva (preprint, Zenodo, arXiv)."""
    texto = f"{reg.tipo} {reg.veiculo}".lower()
    return reg.tipo in TIPOS_PREPRINT or any(
        marca in texto for marca in ("arxiv", "zenodo", "eprint", "figshare", "review")
    )


def _nova(reg: Registro) -> Publicacao:
    """Cria uma publicação a partir de um registro de fonte."""
    return Publicacao(
        titulo=reg.titulo,
        ano=reg.ano,
        veiculo=reg.veiculo,
        tipo=reg.tipo or "desconhecido",
        doi=reg.doi,
        url=reg.url,
        autores=list(reg.autores),
        fontes=[reg.fonte],
        truncado=reg.truncado,
        ids=[f"{reg.fonte}:{reg.id_fonte}"] if reg.id_fonte else [],
    )


def _acha(pubs: list[Publicacao], reg: Registro, permite_irma: bool) -> int | None:
    """Procura uma publicação já registrada com o mesmo título.

    Args:
        pubs: publicações já consolidadas.
        reg: registro a casar.
        permite_irma: se falso, duas versões revisadas por pares em veículos
            diferentes (conferência e revista) não são fundidas.

    Returns:
        Índice da publicação correspondente ou `None`.
    """
    chave = reg.chave
    melhor, melhor_r = None, 0.0
    for i, pub in enumerate(pubs):
        outra = chave_titulo(pub.titulo)
        if not _parecidos(chave, outra):
            continue
        if not permite_irma and pub.veiculo and reg.veiculo:
            mesma = difflib.SequenceMatcher(
                None, pub.veiculo.lower(), reg.veiculo.lower()
            ).ratio()
            if mesma < LIMIAR_VEICULO and pub.tipo not in TIPOS_PREPRINT:
                continue
        r = difflib.SequenceMatcher(None, chave, outra).ratio()
        if r > melhor_r:
            melhor, melhor_r = i, r
    return melhor


def _funde(pub: Publicacao, reg: Registro) -> None:
    """Acrescenta a fonte do registro e completa campos que faltam."""
    if reg.fonte not in pub.fontes:
        pub.fontes.append(reg.fonte)
    if reg.id_fonte:
        pub.ids.append(f"{reg.fonte}:{reg.id_fonte}")
    pub.doi = pub.doi or reg.doi
    pub.ano = pub.ano or reg.ano
    pub.veiculo = pub.veiculo or reg.veiculo
    if len(reg.autores) > len(pub.autores) and (
        reg.fonte != "Google Scholar" or pub.truncado
    ):
        pub.autores = list(reg.autores)
        pub.truncado = reg.truncado


def _incorpora(pubs: list[Publicacao], regs: list[Registro], irma: bool) -> None:
    """Acrescenta cada registro como publicação nova ou o funde à existente."""
    for reg in regs:
        idx = _acha(pubs, reg, permite_irma=irma)
        if idx is None:
            pubs.append(_nova(reg))
        else:
            _funde(pubs[idx], reg)


def _separa(
    registros: list[Registro],
) -> tuple[list[Registro], list[Registro], list[Registro]]:
    """Separa versões definitivas do OpenAlex, demais registros e artefatos."""
    definitivos, provisorios, artefatos = [], [], []
    for reg in registros:
        if reg.fonte != "OpenAlex":
            continue
        if reg.tipo in TIPOS_ARTEFATO:
            artefatos.append(reg)
        elif _eh_preprint(reg):
            provisorios.append(reg)
        else:
            definitivos.append(reg)
    provisorios += [r for r in registros if r.fonte != "OpenAlex"]
    return definitivos, provisorios, artefatos


def deduplica(registros: list[Registro]) -> tuple[list[Publicacao], list[dict]]:
    """Funde os registros das fontes em publicações únicas.

    Args:
        registros: registros de todas as fontes, OpenAlex primeiro.

    Returns:
        Publicações deduplicadas e a lista de registros descartados.
    """
    pubs: list[Publicacao] = []
    definitivos, provisorios, artefatos = _separa(registros)
    _incorpora(pubs, definitivos, irma=False)
    _incorpora(pubs, provisorios, irma=True)
    descartes = []
    for reg in artefatos:
        idx = _acha(pubs, reg, permite_irma=True)
        alvo = pubs[idx].titulo if idx is not None else ""
        descartes.append(
            {"titulo": reg.titulo, "tipo": reg.tipo, "motivo": "artefato", "de": alvo}
        )
    return pubs, descartes


def _casa(pub: Publicacao, trecho: str) -> bool:
    """Casa um trecho de título; com prefixo `=`, exige o título exato."""
    if trecho.startswith("="):
        return pub.titulo.lower() == trecho[1:].lower()
    return trecho.lower() in pub.titulo.lower()


def _absorve(alvo: Publicacao, pub: Publicacao) -> None:
    """Junta as fontes de `pub` em `alvo` e marca `pub` como fundida."""
    alvo.fontes = sorted(set(alvo.fontes) | set(pub.fontes))
    alvo.ids += pub.ids
    if alvo.truncado and len(pub.autores) > len(alvo.autores):
        alvo.autores, alvo.truncado = pub.autores, pub.truncado
    pub.obs = "fundida"


def _funde_manual(pubs: list[Publicacao], pares: list[list[str]]) -> None:
    """Funde pares revisados à mão: o segundo trecho entra no primeiro."""
    for trecho_a, trecho_b in pares:
        alvo = next((p for p in pubs if _casa(p, trecho_a)), None)
        if alvo is not None:
            for pub in [p for p in pubs if _casa(p, trecho_b) and p is not alvo]:
                _absorve(alvo, pub)


def _corrige_texto(pub: Publicacao, ajustes: dict) -> None:
    """Limpa prefixos e corrige erros de extração em títulos e veículos."""
    for padrao in ajustes.get("limpar_titulo", []):
        pub.titulo = re.sub(padrao, "", pub.titulo).strip()
    for errado, certo in ajustes.get("corrigir_texto", {}).items():
        pub.titulo = pub.titulo.replace(errado, certo)
        pub.veiculo = pub.veiculo.replace(errado, certo)


def _ajusta(pub: Publicacao, ajustes: dict) -> None:
    """Aplica a uma publicação as correções de título, autores, ano e marcas."""
    _corrige_texto(pub, ajustes)
    for trecho, nomes in ajustes.get("autores", {}).items():
        if _casa(pub, trecho):
            pub.autores = [Autor(nome=n) for n in nomes]
            pub.truncado = False
            pub.fontes = sorted({*pub.fontes, "Revisão manual"})
    for trecho, ano in ajustes.get("ano", {}).items():
        if _casa(pub, trecho):
            pub.ano = ano
    for chave, obs in (
        ("sem_coautoria", OBS_SEM_COAUTORIA),
        ("suspeitos", OBS_SUSPEITO),
    ):
        if any(_casa(pub, t) for t in ajustes.get(chave, [])):
            pub.coautoria, pub.obs = False, obs


def aplica_ajustes(pubs: list[Publicacao], ajustes: dict) -> list[Publicacao]:
    """Aplica as decisões manuais revisadas (arquivo `ajustes.json`).

    Args:
        pubs: publicações deduplicadas.
        ajustes: dicionário com `fundir` (pares de trechos de título),
            `excluir`, `sem_coautoria` e `suspeitos` (trechos de título),
            `corrigir_texto` (trocas de texto em títulos e veículos), `ano`
            (trecho para ano), `autores` (trecho para lista completa de
            autores) e `limpar_titulo` (expressões regulares).

    Returns:
        Publicações mantidas.
    """
    _funde_manual(pubs, ajustes.get("fundir", []))
    excluir = ajustes.get("excluir", [])
    mantidas = [
        p for p in pubs if p.obs != "fundida" and not any(_casa(p, t) for t in excluir)
    ]
    for pub in mantidas:
        _ajusta(pub, ajustes)
    return mantidas


@dataclass
class Ocorrencia:
    """Aparição de um coautor numa publicação."""

    pub: int
    autor: Autor
    analise: NomeAnalisado


class Uniao:
    """Estrutura union-find simples sobre índices de ocorrências."""

    def __init__(self, n: int) -> None:
        """Cria `n` conjuntos unitários."""
        self.pai = list(range(n))

    def raiz(self, i: int) -> int:
        """Devolve o representante do conjunto de `i`."""
        while self.pai[i] != i:
            self.pai[i] = self.pai[self.pai[i]]
            i = self.pai[i]
        return i

    def une(self, a: int, b: int) -> None:
        """Junta os conjuntos de `a` e `b`."""
        self.pai[self.raiz(a)] = self.raiz(b)


def _ocorrencias(pubs: list[Publicacao]) -> list[Ocorrencia]:
    """Lista as aparições de coautores (sem Diego Kreutz) em todas as publicações."""
    saida = []
    for i, pub in enumerate(pubs):
        if not pub.coautoria:
            continue
        for autor in pub.autores:
            if autor.nome and not eh_diego_kreutz(autor.nome):
                analise = analisa_nome(autor.nome)
                if analise.sobrenome:
                    saida.append(Ocorrencia(i, autor, analise))
    return saida


def _une_por_id_e_nome(ocs: list[Ocorrencia], uf: Uniao) -> None:
    """Une ocorrências com o mesmo ID do OpenAlex ou o mesmo nome por extenso."""
    por_id: dict[str, int] = {}
    por_nome: dict[tuple[str, str], int] = {}
    for i, oc in enumerate(ocs):
        if oc.autor.openalex:
            uf.une(i, por_id.setdefault(oc.autor.openalex, i))
        if not oc.analise.so_iniciais:
            k = (oc.analise.sobrenome, oc.analise.prenomes[0])
            uf.une(i, por_nome.setdefault(k, i))


def _anexa_abreviados(ocs: list[Ocorrencia], uf: Uniao) -> None:
    """Liga cada nome abreviado ao único grupo compatível, se houver um só."""
    completos: dict[str, list[int]] = defaultdict(list)
    for i, oc in enumerate(ocs):
        if not oc.analise.so_iniciais:
            completos[oc.analise.sobrenome].append(i)
    sozinhos: dict[tuple[str, str], int] = {}
    for i, oc in enumerate(ocs):
        if not oc.analise.so_iniciais:
            continue
        cands = {
            uf.raiz(j)
            for j in completos.get(oc.analise.sobrenome, [])
            if compativeis(oc.analise, ocs[j].analise)
        }
        if len(cands) == 1:
            uf.une(i, cands.pop())
        elif not cands:
            uf.une(i, sozinhos.setdefault(oc.analise.chave, i))


def agrupa(ocs: list[Ocorrencia], unir: list[list[str]]) -> list[list[Ocorrencia]]:
    """Agrupa as ocorrências que se referem à mesma pessoa.

    Junta por ID do OpenAlex, por (sobrenome, primeiro prenome) e, para nomes
    só com iniciais, pelo único grupo compatível. Pares de `unir` são
    juntados à força (revisão manual).

    Args:
        ocs: ocorrências de coautores.
        unir: pares de nomes revisados manualmente como a mesma pessoa.

    Returns:
        Lista de grupos de ocorrências.
    """
    uf = Uniao(len(ocs))
    _une_por_id_e_nome(ocs, uf)
    _anexa_abreviados(ocs, uf)
    indice: dict[str, int] = {}
    for i, oc in enumerate(ocs):
        indice.setdefault(oc.autor.nome, i)
    for nome_a, nome_b in unir:
        if nome_a in indice and nome_b in indice:
            uf.une(indice[nome_a], indice[nome_b])
    grupos: dict[int, list[Ocorrencia]] = defaultdict(list)
    for i, oc in enumerate(ocs):
        grupos[uf.raiz(i)].append(oc)
    return list(grupos.values())


def _nome_canonico(grupo: list[Ocorrencia]) -> str:
    """Escolhe a forma mais completa e frequente do nome no grupo."""
    contagem = Counter(o.autor.nome.strip() for o in grupo)

    def nota(nome: str) -> tuple[int, int, int]:
        analise = analisa_nome(nome)
        tem_acento = int(nome != nome.encode("ascii", "ignore").decode())
        return (
            int(not analise.so_iniciais),
            int("," not in nome),
            len(nome) + tem_acento,
        )

    return max(contagem, key=nota)


def _afiliacao_epoca(grupo: list[Ocorrencia], pubs: list[Publicacao]) -> list[str]:
    """Lista as instituições do coautor nas publicações conjuntas, com anos."""
    inst_anos: dict[str, list[int]] = defaultdict(list)
    for o in grupo:
        for inst in o.autor.instituicoes:
            inst_anos[inst].append(pubs[o.pub].ano or 0)
    saida = []
    for inst, anos in sorted(inst_anos.items(), key=lambda kv: -len(kv[1])):
        ini, fim = min(anos), max(anos)
        saida.append(f"{inst} ({ini}-{fim})" if ini != fim else f"{inst} ({ini})")
    return saida


def resume_coautor(grupo: list[Ocorrencia], pubs: list[Publicacao]) -> dict:
    """Monta o registro de um coautor a partir do grupo de ocorrências."""
    idx_pubs = sorted({o.pub for o in grupo})
    anos = [a for a in (pubs[i].ano for i in idx_pubs) if a]
    autores = [o.autor for o in grupo]
    return {
        "nome": _nome_canonico(grupo),
        "variantes": sorted({o.autor.nome.strip() for o in grupo}),
        "n_publicacoes": len(idx_pubs),
        "primeiro_ano": min(anos, default=None),
        "ultimo_ano": max(anos, default=None),
        "openalex": sorted(set(filter(None, (a.openalex for a in autores)))),
        "orcid": sorted(set(filter(None, (a.orcid for a in autores)))),
        "afiliacao_epoca": _afiliacao_epoca(grupo, pubs),
        "publicacoes": [
            f"{pubs[i].ano} | {pubs[i].titulo} | {pubs[i].veiculo}" for i in idx_pubs
        ],
        "indices_publicacoes": idx_pubs,
    }


def le_ajustes() -> dict:
    """Lê as decisões manuais de `dados/ajustes.json` (vazio se não existir)."""
    arq = RAIZ / "dados" / "ajustes.json"
    return json.loads(arq.read_text(encoding="utf-8")) if arq.exists() else {}


def monta() -> tuple[list[Publicacao], list[list[Ocorrencia]], list[dict]]:
    """Lê as fontes, deduplica as publicações e agrupa os coautores.

    Returns:
        Publicações ordenadas, grupos de ocorrências (um por coautor, na
        mesma ordem dos resumos) e registros descartados.
    """
    ajustes = le_ajustes()
    registros = (
        le_openalex(BRUTOS)
        + le_dblp(BRUTOS / "dblp_publicacoes.json")
        + le_site(RAIZ / "site-papers.html")
        + le_scholar(BRUTOS)
    )
    pubs, descartes = deduplica(registros)
    pubs = aplica_ajustes(pubs, ajustes)
    pubs.sort(key=lambda p: (-(p.ano or 0), p.titulo))
    for titulo, ano in le_orcid(BRUTOS / "orcid_works.json"):
        reg = Registro(titulo, ano, "", "", "", "", [], "ORCID")
        idx = _acha(pubs, reg, permite_irma=True)
        if idx is not None and "ORCID" not in pubs[idx].fontes:
            pubs[idx].fontes.append("ORCID")
    grupos = agrupa(_ocorrencias(pubs), ajustes.get("unir_nomes", []))
    grupos.sort(key=lambda g: (-len({o.pub for o in g}), _nome_canonico(g)))
    return pubs, grupos, descartes


def etapa_base() -> int:
    """Gera os arquivos-base de publicações e coautores."""
    pubs, grupos, descartes = monta()
    coautores = [resume_coautor(g, pubs) for g in grupos]
    saida = RAIZ / "dados"
    (saida / "publicacoes_base.json").write_text(
        json.dumps([asdict(p) for p in pubs], ensure_ascii=False, indent=1),
        encoding="utf-8",
    )
    (saida / "descartes.json").write_text(
        json.dumps(descartes, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    (saida / "coautores_base.json").write_text(
        json.dumps(coautores, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    print(f"publicações: {len(pubs)}; coautores: {len(coautores)}")
    return 0


def main() -> int:
    """Ponto de entrada da linha de comando."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("etapa", choices=["base"])
    parser.parse_args()
    return etapa_base()


if __name__ == "__main__":
    raise SystemExit(main())
