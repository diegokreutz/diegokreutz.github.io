# Colaboradores de Diego Kreutz: publicações e onde estão hoje

Levantamento de dezembro de 2026. Base para o mapa interativo de colaboradores do site pessoal de Diego Kreutz (UNIPAMPA, Alegrete, RS).

## Resumo

- **287 publicações** deduplicadas, de 2001 a 2026 (mais dois trabalhos em avaliação para 2027), reunindo Google Scholar, OpenAlex, DBLP, ORCID e a página de publicações do site.
- **281 coautores** distintos, depois de normalizar e agrupar as variantes de nome.
- **174 coautores com afiliação atual confirmada** e 107 não confirmados (com a última afiliação conhecida registrada).
- **185 coautores com coordenadas**, em 44 cidades de 10 países. Entre eles há alguns não confirmados com hipótese de local; o arquivo `colaboradores.json` traz os campos `confirmado` e `confianca` para que o mapa possa filtrá-los.
- O núcleo da rede está no Rio Grande do Sul (Alegrete, Porto Alegre, Santa Maria, São Leopoldo), com polos fortes em Manaus (UFAM), Uberlândia (UFU), Niterói (UFF), Natal (UFRN), Lisboa e Coimbra.

## Metodologia e fontes

As fontes foram consultadas nesta ordem e cruzadas entre si.

1. **Google Scholar** (perfil `JcL8biEAAAAJ`). A listagem paginada (`cstart` de 0 a 300, `pagesize=100`) funcionou e trouxe 309 itens. As páginas de detalhe de cada item foram bloqueadas logo no primeiro pedido; por isso, para os itens que só existem no Scholar, as listas de autores vêm da listagem, abreviadas e às vezes truncadas ("...").
2. **OpenAlex**, autores `A5088960174` e `A5085770334` (o segundo é um perfil duplicado com 7 obras). A paginação por cursor passou a exigir chave de API; como não se criou chave (ela exigiria enviar o e-mail do usuário), a lista foi obtida com paginação simples (`page=1` e `page=2`, 260 trabalhos no total). Também foram baixados os perfis dos 248 coautores com ID no OpenAlex.
3. **DBLP**. As páginas HTML, XML e BibTeX e a API de busca estão atrás de uma proteção anti-robô (Anubis), que não foi contornada. A lista de publicações (pid `72/10127`, 74 registros) foi obtida pelo endpoint SPARQL oficial do DBLP (`sparql.dblp.org`), um serviço público de consulta.
4. **ORCID** `0000-0003-0830-0238`: 10 grupos de obras públicas, todos já presentes nas demais fontes.
5. **Site pessoal** (`site-papers.html`): 14 trabalhos de 2026, com nomes completos dos autores, inclusive dois em avaliação (AINA 2027).

**Deduplicação.** Os títulos foram normalizados (sem acentos, sem pontuação) e comparados por similaridade (limiar 0,9 ou prefixo comum de 40 caracteres ou mais). Versões provisórias (preprint, arXiv, Zenodo, ePrint) foram fundidas à versão publicada. Versões revisadas por pares em veículos diferentes (por exemplo, artigo de evento e versão estendida em revista) foram mantidas como publicações distintas. Os 19 artefatos do Zenodo (datasets e software) que acompanham artigos foram descartados como publicações. As decisões manuais (fusões, exclusões, correções de títulos com acentos quebrados pela extração do Scholar e listas de autores completadas) estão registradas em `dados/ajustes.json`.

**Registros fora da contagem de coautoria.** Seis itens entram em `publicacoes.csv`, mas seus autores não contam como coautores: três volumes organizados ou textos de apresentação (Minicursos do XXIV SBSeg, com 26 autores de capítulos; anais do IV Seminário dos Grandes Desafios; "Apresentação e Organização" do SBSeg) e três registros suspeitos que só existem no Google Scholar ("Security-Enhanced Traffic Engineering Frameworks Against DDoS Attacks…", "Topology-Aware Traffic Engineering Using Graph Neural Networks…" e "The Impact of NFV and SDN Integration on Dynamic Resource Orchestration…"). Esses três não têm veículo, não aparecem no Crossref, no OpenAlex, no ORCID nem no DBLP, e listam coautores improváveis (nomes como "D Snowden" e "J Lawson" ao lado de autores muito citados de surveys de SDN). Tudo indica que são registros fabricados indexados pelo Scholar; vale conferir e, se for o caso, removê-los do perfil.

**Normalização de nomes.** Cada nome foi decomposto em prenomes (ou iniciais) e sobrenome, tratando o formato "Sobrenome, Prenome", blocos de iniciais do Scholar ("JOM Chervinski"), iniciais acentuadas, partículas (da, de, dos) e sufixos (Júnior, Neto, Filho). As ocorrências foram agrupadas pelo ID do OpenAlex, pelo par (sobrenome, primeiro prenome) e, para nomes abreviados, pelo único grupo com iniciais compatíveis (por exemplo, "HAM da Silva" não se une a "Henrique Fan da Silva"). Uniões confirmadas manualmente estão em `dados/ajustes.json` (por exemplo, Rodrigo Bisso Machado, que assina "Rodrigo Machado" e "Rodrigo Bisso" em versões do mesmo artigo). As variantes de Diego Kreutz ("D Kreutz", "DL Kreutz", "Kreutz Diego", "Diego Luís Kreutz" e o erro "D Kretuz") foram reconhecidas e excluídas da lista de coautores.

**Afiliação atual.** Doze agentes de pesquisa trabalharam em paralelo, em lotes de 26 coautores, com instrução de não confiar só no `last_known_institutions` do OpenAlex e de confirmar com fontes recentes: página institucional, site pessoal, ORCID público (inclusive a API de vínculos), publicações de 2025 e 2026, GitHub, documentos institucionais e resultados de busca que citam Lattes ou LinkedIn. Um agente adicional completou as listas de autores truncadas (seis de sete) a partir dos PDFs originais. A confiança é **alta** quando a fonte é oficial ou do próprio perfil, de 2025 ou 2026; **média** quando a fonte é indireta ou de 2023 e 2024; **baixa** quando é hipótese.

**Coordenadas.** Latitude e longitude aproximadas do centro da cidade, obtidas no Nominatim (OpenStreetMap), com cache em `dados/geocache.json`. Para alunos da UNIPAMPA, o ORCID costuma registrar Bagé (sede da reitoria); quando os trabalhos são do grupo de Alegrete, a cidade registrada é Alegrete, e isso está anotado em observações.

## Publicações

| Tipo | Publicações |
|---|---|
| artigo em evento | 192 |
| não informado | 38 |
| artigo em periódico | 32 |
| capítulo de livro | 7 |
| preprint | 6 |
| relatório técnico | 4 |
| livro | 4 |
| artigo de dados | 2 |
| editorial | 1 |
| dissertação ou tese | 1 |

| Fonte | Publicações em que aparece |
|---|---|
| Google Scholar | 275 |
| OpenAlex | 229 |
| DBLP | 64 |
| Site pessoal | 14 |
| Revisão manual | 6 |
| ORCID | 5 |

| Década | Publicações |
|---|---|
| 2000 | 19 |
| 2010 | 52 |
| 2020 | 186 |
| sem ano | 30 |

Das 287 publicações, 50 aparecem só no Google Scholar (sobretudo trabalhos dos anos 2000 em eventos regionais, relatórios técnicos e minicursos) e 6 não entram na contagem de coautoria (ver Metodologia). "Não informado" no tipo indica itens do Scholar sem veículo identificável.

## Coautores ordenados por publicações conjuntas

A coluna "Afiliação atual" mostra a instituição ou empresa confirmada. Para os não confirmados, mostra a última afiliação conhecida e o ano. A contagem de publicações considera as 287 publicações deduplicadas, exceto as seis fora da contagem de coautoria.

| Classificação | Coautores |
|---|---|
| confirmado, confiança alta | 116 |
| não confirmado, confiança baixa | 104 |
| confirmado, confiança média | 57 |
| não confirmado, confiança média | 3 |
| confirmado, confiança baixa | 1 |

| ID | Coautor | Publ. | Período | Afiliação atual | Local atual | Situação | Confiança |
|---|---|---|---|---|---|---|---|
| C001 | Rodrigo Brandão Mansilha | 73 | 2019-2026 | Universidade Federal do Pampa (UNIPAMPA), Campus Alegrete | Alegrete, RS, Brasil | academia | alta |
| C002 | Eduardo Luzeiro Feitosa | 43 | 2013-2026 | Universidade Federal do Amazonas (UFAM) | Manaus, AM, Brasil | academia | alta |
| C003 | Silvio Ereno Quincozes | 29 | 2020-2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | academia | alta |
| C004 | Vanderson da Silva Rocha | 25 | 2021-2026 | Secretaria de Estado da Fazenda do Amazonas (SEFAZ-AM) | Manaus, AM, Brasil | governo | alta |
| C005 | Joner de Mello Assolin | 24 | 2021-2026 | Universidade Federal do Pampa (UNIPAMPA), com vínculo de pós-graduação na Universidade Federal do Amazonas (UFAM) | Alegrete, RS, Brasil | academia | média |
| C006 | Cristhian Kapelinski | 23 | 2025-2026 | Universidade Federal do Pampa (UNIPAMPA); bolsista de pesquisa (CNPq) em cibersegurança no Instituto Tecnológico de Aeronáutica (ITA) | Alegrete, RS, Brasil | aluno | alta |
| C007 | Angelo Gaspar Diniz Nogueira | 21 | 2024-2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C008 | Hendrio Luis de Souza Bragança | 20 | 2023-2026 | Fundação Paulo Feitoza (FPFtech) | Manaus, AM, Brasil | indústria | alta |
| C009 | Vagner Ereno Quincozes | 19 | 2020-2026 | Universidade Federal Fluminense (UFF), em parceria de pesquisa Dell–UFF; também professor no Centro Universitário Serra dos Órgãos (UNIFESO) | Niterói, RJ, Brasil | academia | alta |
| C010 | Rodrigo da Rosa Righi | 18 | 2003-2026 | Universidade do Vale do Rio dos Sinos (UNISINOS) | São Leopoldo, RS, Brasil | academia | alta |
| C011 | Kayuã Oleques Paim | 16 | 2022-2026 | Universidade Federal do Rio Grande do Sul (UFRGS) | Porto Alegre, RS, Brasil | aluno | alta |
| C012 | João Otávio Massari Chervinski | 14 | 2018-2023 | não confirmado (última: Monash University e CSIRO Data61 (doutorado concluído em 2024), 2024) |  | indústria | média |
| C013 | Roben Castagna Lunardi | 14 | 2021-2026 | Instituto Federal de Educação, Ciência e Tecnologia do Rio Grande do Sul (IFRS) | Porto Alegre, RS, Brasil | academia | alta |
| C014 | Maurício Martinuzzi Fiorenza | 11 | 2019-2021 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), mestrado profissional (PPGES), 2021) |  | desconhecido | baixa |
| C015 | Beatriz Roland Machado | 10 | 2025-2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | alta |
| C016 | Gustavo Henrique Brasil Rodrigues | 10 | 2019-2022 | não confirmado (última: Combate à Fraude (CAF), 2021) |  | indústria | baixa |
| C017 | Roger Immich | 10 | 2006-2026 | Universidade Federal do Rio Grande do Norte (UFRN), Instituto Metrópole Digital (IMD) | Natal, RN, Brasil | academia | alta |
| C018 | Charles Christian Miers | 9 | 2020-2026 | Universidade do Estado de Santa Catarina (UDESC), Centro de Ciências Tecnológicas (CCT) | Joinville, SC, Brasil | academia | alta |
| C019 | Douglas Dyllon Jerônimo de Macedo | 9 | 2016-2021 | Universidade Federal de Santa Catarina (UFSC) | Florianópolis, SC, Brasil | academia | alta |
| C020 | Felipe H. Scherer | 9 | 2024-2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C021 | Felipe N. Dresch | 9 | 2024-2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C022 | Guilherme Siqueira | 9 | 2021-2025 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | desconhecido | média |
| C023 | Douglas Paim Lautert | 8 | 2025-2026 | Universidade Federal do Pampa (UNIPAMPA), Programa de Pós-Graduação em Engenharia de Software (PPGES), Campus Alegrete | Alegrete, RS, Brasil | aluno | alta |
| C024 | Giulliano Paz | 8 | 2019-2020 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), Mestrado Profissional em Engenharia de Software, 2020) |  | desconhecido | baixa |
| C025 | Isadora Garcia Ferrão | 8 | 2017-2026 | Université de Bretagne Occidentale (UBO) | Brest, Bretanha, França | academia | alta |
| C026 | Leandro Márcio Bertholdo | 8 | 2025-2026 | Universidade Federal do Rio Grande do Sul (UFRGS) | Porto Alegre, RS, Brasil | academia | alta |
| C027 | Leonardo de Jesus Bitzki | 8 | 2025-2026 | Universidade Federal do Rio Grande do Sul (UFRGS), Centro de Processamento de Dados (CPD) | Porto Alegre, RS, Brasil | academia | alta |
| C028 | Marcelo Pasin | 8 | 2003-2012 | Haute École Arc Ingénierie (HE-Arc), HES-SO University of Applied Sciences and Arts Western Switzerland | Neuchâtel, Neuchâtel, Suíça | academia | alta |
| C029 | Paulo Esteves-Veríssimo | 8 | 2012-2019 | não confirmado (última: King Abdullah University of Science and Technology (KAUST), diretor do Resilient Computing and Cybersecurity Center (RC3), 2026) |  | academia | baixa |
| C030 | Benhur de Oliveira Stein | 7 | 2003-2005 | não confirmado (última: Universidade Federal de Santa Maria (UFSM), professor, 2015) |  | academia | média |
| C031 | Fernando Manuel Valente Ramos | 7 | 2013-2019 | Instituto Superior Técnico, Universidade de Lisboa (IST/ULisboa) e INESC-ID | Lisboa, Lisboa, Portugal | academia | alta |
| C032 | Henrique Fan da Silva | 7 | 2025-2026 | Instituto Federal de Educação, Ciência e Tecnologia Farroupilha (IFFar) | Santa Maria, RS, Brasil | academia | alta |
| C033 | Jerônimo Menezes | 7 | 2024-2026 | Universidade Federal do Rio Grande do Sul (UFRGS) | Porto Alegre, RS, Brasil | academia | média |
| C034 | Lucas Vilanova Barcellos | 7 | 2021-2023 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), aluno de Engenharia de Computação, 2023) |  | desconhecido | baixa |
| C035 | Marcio Pohlmann | 7 | 2025-2026 | Universidade Federal do Rio Grande do Sul (UFRGS) | Porto Alegre, RS, Brasil | academia | alta |
| C036 | Rafael Fernandes da Silva | 7 | 2018-2020 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), aluno de graduação, 2020) |  | desconhecido | baixa |
| C037 | Tadeu Jenuário | 7 | 2019-2025 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2025) |  | desconhecido | baixa |
| C038 | Cláudio Schepke | 6 | 2024-2025 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | academia | alta |
| C039 | Dionatan Ricardo Schmidt | 6 | 2025-2026 | Universidade Federal do Pampa (UNIPAMPA), Campus Alegrete | Alegrete, RS, Brasil | academia | alta |
| C040 | Estevão Costa | 6 | 2021-2022 | não confirmado (última: Universidade Federal do Amazonas (UFAM), grupo ETSS/IComp, 2022) |  | desconhecido | baixa |
| C041 | Felipe Homrich Melchior | 6 | 2018-2021 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), aluno de graduação, 2021) |  | desconhecido | baixa |
| C042 | Hugo Gustavo Valin Oliveira da Cunha | 6 | 2013-2016 | Universidade Federal de Uberlândia (UFU), Faculdade de Computação (FACOM) | Uberlândia, MG, Brasil | academia | média |
| C043 | Jiangshan Yu | 6 | 2018-2023 | University of Sydney (USYD) | Sydney, Nova Gales do Sul, Austrália | academia | alta |
| C044 | Jonas Pontes | 6 | 2021-2023 | não confirmado (última: Universidade Federal do Amazonas (UFAM), Manaus, AM, 2022) |  | desconhecido | baixa |
| C045 | Juliano F. Kazienko | 6 | 2022-2026 | Universidade Federal de Santa Maria (UFSM) | Santa Maria, RS, Brasil | academia | alta |
| C046 | Lourenço Alves Pereira Júnior | 6 | 2024-2026 | Instituto Tecnológico de Aeronáutica (ITA), Divisão de Ciência da Computação | São José dos Campos, SP, Brasil | academia | alta |
| C047 | Luiz Felipe Laviola Leite | 6 | 2023-2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C048 | Nicolas Gustavo Neves Pinto | 6 | 2021-2024 | não confirmado (última: Universidade Federal do Amazonas (UFAM), bolsista do projeto Malware Hunter, 2024) |  | desconhecido | baixa |
| C049 | Oleksandr Malichevskyy | 6 | 2012-2016 | não confirmado (última: LaSIGE, Faculdade de Ciências da Universidade de Lisboa (FCUL), 2016) |  | desconhecido | baixa |
| C050 | Rodrigo Sanches Miani | 6 | 2024-2026 | Universidade Federal de Uberlândia (UFU) | Uberlândia, MG, Brasil | academia | alta |
| C051 | Weverton Luis da Costa Cordeiro | 6 | 2022-2025 | Universidade Federal do Rio Grande do Sul (UFRGS), Instituto de Informática | Porto Alegre, RS, Brasil | academia | alta |
| C052 | Anna Luiza Gomes da Silva | 5 | 2024-2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | alta |
| C053 | Douglas Rodrigues Fideles | 5 | 2024-2026 | Universidade Federal do Pampa (UNIPAMPA), Programa de Pós-Graduação em Engenharia de Software (PPGES) | Alegrete, RS, Brasil | aluno | alta |
| C054 | Fábio Paulo Basso | 5 | 2019-2024 | Universidade Federal do Pampa (UNIPAMPA), Campus Alegrete | Alegrete, RS, Brasil | academia | alta |
| C055 | Gefté Alcantara de Almeida | 5 | 2025-2026 | Universidade Federal do Pampa (UNIPAMPA) | Bagé, RS, Brasil | aluno | alta |
| C056 | Karina Casola | 5 | 2021-2023 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2023) |  | desconhecido | baixa |
| C057 | Matheus Martins Ciocca | 5 | 2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C058 | Tainá Soares | 5 | 2021-2022 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), Laboratório de Estudos Avançados em Computação (LEA), 2022) |  | desconhecido | baixa |
| C059 | Thiago Paim Escarrone | 5 | 2019-2025 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | desconhecido | média |
| C060 | Alex Sandre Pinheiro Severo | 4 | 2025 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2025) |  | desconhecido | baixa |
| C061 | Alysson Neves Bessani | 4 | 2012-2014 | Faculdade de Ciências da Universidade de Lisboa (FCUL), LASIGE | Lisboa, Lisboa, Portugal | academia | alta |
| C062 | António Casimiro | 4 | 2011-2013 | Faculdade de Ciências da Universidade de Lisboa (FCUL), LASIGE | Lisboa, Lisboa, Portugal | academia | alta |
| C063 | Avelino Francisco Zorzo | 4 | 2025-2026 | Pontifícia Universidade Católica do Rio Grande do Sul (PUCRS) | Porto Alegre, RS, Brasil | academia | alta |
| C064 | Bruno B. Neves | 4 | 2025-2026 | Pontifícia Universidade Católica do Rio Grande do Sul (PUCRS) | Porto Alegre, RS, Brasil | aluno | média |
| C065 | Cristiano André da Costa | 4 | 2014-2018 | Universidade do Vale do Rio dos Sinos (UNISINOS) | São Leopoldo, RS, Brasil | academia | alta |
| C066 | Daniel Chaves Temp | 4 | 2019-2020 | não confirmado (última: Instituto Federal Farroupilha (IFFar) e Universidade Federal do Pampa (UNIPAMPA), 2024) |  | desconhecido | baixa |
| C067 | Eduardo Souto | 4 | 2023 | Universidade Federal do Amazonas (UFAM), Instituto de Computação | Manaus, AM, Brasil | academia | alta |
| C068 | Elder de Macedo Rodrigues | 4 | 2019-2025 | Universidade Federal do Pampa (UNIPAMPA), Campus Alegrete | Alegrete, RS, Brasil | academia | alta |
| C069 | Francis Luis Santos Vargas | 4 | 2025-2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C070 | Gabriel Sousa Canto | 4 | 2024-2026 | Universidade Federal do Amazonas (UFAM) | Manaus, AM, Brasil | aluno | média |
| C071 | Lucas Ferreira Areias de Oliveira | 4 | 2024-2026 | Viasat, Inc. | Carlsbad, Califórnia, Estados Unidos | indústria | média |
| C072 | Luciano Vargas | 4 | 2021 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2021) |  | desconhecido | baixa |
| C073 | Maicon Bernardino | 4 | 2019-2023 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | academia | alta |
| C074 | Marcos Antonio Simplicio Junior | 4 | 2023-2026 | Universidade de São Paulo (USP), Escola Politécnica | São Paulo, SP, Brasil | academia | alta |
| C075 | Patric da Silva Ribeiro | 4 | 2010-2011 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), NTIC, analista de TI, 2010) |  | desconhecido | baixa |
| C076 | Renato Sayyed | 4 | 2021-2022 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), Alegrete, RS, 2022) |  | desconhecido | baixa |
| C077 | Rodrigo Bisso Machado | 4 | 2019-2020 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), LEA, 2020) |  | desconhecido | baixa |
| C078 | Sérgio Antônio Martini Bortolin Junior | 4 | 2011 | não confirmado (última: Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA, 2011) |  | desconhecido | baixa |
| C079 | Tiago Heinrich | 4 | 2025-2026 | Max Planck Institute for Informatics (MPI-INF) | Saarbrücken, Sarre, Alemanha | academia | alta |
| C080 | Alison Gonçalves Schemitt | 3 | 2025-2026 | Pontifícia Universidade Católica do Rio Grande do Sul (PUCRS) | Porto Alegre, RS, Brasil | aluno | alta |
| C081 | Andréa Schwertner Charão | 3 | 2009 | Universidade Federal de Santa Maria (UFSM) | Santa Maria, RS, Brasil | academia | alta |
| C082 | Daniel Welfer | 3 | 2016-2026 | Universidade Federal de Santa Maria (UFSM) | Santa Maria, RS, Brasil | academia | alta |
| C083 | Douglas Poerschke Rocha | 3 | 2012-2025 | DPR Consultoria em Tecnologia da Informação Ltda. | Brasil | indústria | média |
| C084 | Ewerton R. Andrade | 3 | 2021-2024 | Universidade Federal de Rondônia (UNIR); também SIDIA Instituto de Ciência e Tecnologia | Porto Velho, RO, Brasil | academia | alta |
| C085 | Emanuel C. Ferreira | 3 | 2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C086 | Fábio Natanael Kepler | 3 | 2019 | Unbabel | Lisboa, Lisboa, Portugal | indústria | média |
| C087 | Fábio R. da Silva | 3 | 2025-2026 | Universidade Federal do Pampa (UNIPAMPA), Programa de Pós-Graduação em Engenharia de Software (PPGES) | Alegrete, RS, Brasil | aluno | média |
| C088 | Guilherme Neri Bustamante Sá | 3 | 2018-2019 | Universidade Federal do Pampa (UNIPAMPA), Programa de Pós-Graduação em Engenharia de Software (PPGES) | Alegrete, RS, Brasil | aluno | média |
| C089 | Heiko Niedermayer | 3 | 2013-2014 | não confirmado (última: secunet Security Networks AG (Essen, Alemanha), 2020) |  | desconhecido | baixa |
| C090 | Laura C. Tschiedel | 3 | 2024-2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C091 | Luiza Paula Moreira Leão | 3 | 2022-2024 | não confirmado (última: Universidade Federal do Amazonas (UFAM), Manaus, AM, 2024) |  | desconhecido | baixa |
| C092 | Maurício El Uri | 3 | 2020-2023 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2023) |  | desconhecido | baixa |
| C093 | Márcia Cristina Cera | 3 | 2003 | in memoriam | não confirmado | in memoriam | alta |
| C094 | Rafael B. Torres | 3 | 2021-2025 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C095 | Rafael Nogueira | 3 | 2025-2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | alta |
| C096 | Rafael Zancan Frantz | 3 | 2021-2023 | Universidade Regional do Noroeste do Estado do Rio Grande do Sul (UNIJUÍ) | Ijuí, RS, Brasil | academia | alta |
| C097 | Tiago W. Morais | 3 | 2024-2025 | AECOM do Brasil | Belo Horizonte, MG, Brasil | indústria | média |
| C098 | Vinicius Facco Rodrigues | 3 | 2014-2015 | Dell Technologies | São Paulo, SP, Brasil | indústria | média |
| C099 | Vinicius Nunez | 3 | 2018-2020 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), aluno de graduação, 2020) |  | desconhecido | baixa |
| C100 | Émerson de Oliveira Rizzatti | 3 | sem ano | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), colaborador do NTIC, campus Alegrete, 2011) |  | desconhecido | baixa |
| C101 | Antônio Augusto Fröhlich | 2 | 2006 | Universidade Federal de Santa Catarina (UFSC) | Florianópolis, SC, Brasil | academia | alta |
| C102 | Aldri Luiz dos Santos | 2 | 2015-2024 | Universidade Federal de Minas Gerais (UFMG) | Belo Horizonte, MG, Brasil | academia | alta |
| C103 | Aline Lunkes | 2 | 2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C104 | Aline Vieira de Mello | 2 | 2022-2023 | Universidade Federal do Pampa (UNIPAMPA), Campus Alegrete | Alegrete, RS, Brasil | academia | alta |
| C105 | Anna Letycia | 2 | 2026 | Universidade Federal de Uberlândia (UFU) | Uberlândia, MG, Brasil | aluno | média |
| C106 | Ariel Góes de Castro | 2 | 2019-2020 | Universidade Estadual de Campinas (UNICAMP), FEEC/LCA | Campinas, SP, Brasil | aluno | alta |
| C107 | Brenda Medeiros Lopes | 2 | 2025 | não confirmado (última: UNIPAMPA, 2025) |  | aluno | baixa |
| C108 | Bruno Marcelo Soares Ferreira | 2 | 2021-2023 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2023) |  | desconhecido | baixa |
| C109 | Celso Nobre da Fonseca | 2 | 2025 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2025) |  | desconhecido | baixa |
| C110 | Cleverton Marlon Possani | 2 | 2004 | Fundação Getulio Vargas (FGV) | Brasil | academia | baixa |
| C111 | Diego E. G. Caetano de Oliveira | 2 | 2026 | não confirmado (última: desconhecida, 2026) |  | desconhecido | baixa |
| C112 | Débora Patrícia Ströher | 2 | 2021-2022 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), Alegrete, RS, 2022) |  | desconhecido | baixa |
| C113 | Elton Nicoletti Mathias | 2 | sem ano | não confirmado (última: INRIA e CNRS (Sophia Antipolis, França), Université Nice Sophia Antipolis, 2010) |  | desconhecido | baixa |
| C114 | Felipe Antunes Quirino | 2 | 2019-2020 | Universidade de São Paulo (USP), Instituto de Ciências Matemáticas e de Computação (ICMC) | São Carlos, SP, Brasil | aluno | média |
| C115 | Felipe Bedinotto Fava | 2 | 2024 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C116 | Francisco Germano Vogt | 2 | 2019-2020 | Universidade Estadual de Campinas (UNICAMP) | Campinas, SP, Brasil | aluno | alta |
| C117 | Glener Lanes Pizzolato | 2 | 2025 | não confirmado (última: UNIPAMPA, LEA (Alegrete), 2025) |  | aluno | baixa |
| C118 | Guilherme Linck | 2 | 2006 | não confirmado (última: Desconhecida (publicação de 2006 na revista HÍFEN, URCAMP), 2006) |  | desconhecido | baixa |
| C119 | Guilherme Piêgas Koslovski | 2 | 2023 | Universidade do Estado de Santa Catarina (UDESC), Centro de Ciências Tecnológicas (CCT) | Joinville, SC, Brasil | academia | alta |
| C120 | Guilherme Drumond Silveira | 2 | 2021-2022 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), aluno, 2022) |  | desconhecido | baixa |
| C121 | Ígor Ferrazza Capeletti | 2 | 2022 | Escola Técnica Estadual 25 de Julho (ETE 25 de Julho) | Ijuí, RS, Brasil | academia | média |
| C122 | Joni da Silva Fraga | 2 | 2013-2014 | não confirmado (última: Universidade Federal de Santa Catarina (UFSC), 2021) |  | academia | baixa |
| C123 | JCD Lima | 2 | 2005 | não confirmado (última: Provavelmente UFSM (região de Santa Maria), 2005, 2005) |  | desconhecido | baixa |
| C124 | João Pedro Ramires Esteves | 2 | 2025-2026 | Universidade Federal de Uberlândia (UFU) | Uberlândia, MG, Brasil | aluno | média |
| C125 | Kaio Rafael de Souza Barbosa | 2 | 2013-2014 | não confirmado (última: Universidade Federal do Amazonas (UFAM), Instituto de Computação, 2015) |  | desconhecido | baixa |
| C126 | Kim Mansilha Labrêa | 2 | sem ano | não confirmado (última: Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA, 2010) |  | desconhecido | baixa |
| C127 | LMR Arbiza | 2 | 2009 | não confirmado (última: desconhecida, 2009) |  | desconhecido | baixa |
| C128 | Lucas Mello Schnorr | 2 | 2004 | Universidade Federal do Rio Grande do Sul (UFRGS), Instituto de Informática | Porto Alegre, RS, Brasil | academia | alta |
| C129 | MV Neves | 2 | sem ano | não confirmado (última: desconhecida) |  | desconhecido | baixa |
| C130 | Milton Pedro Pagliuso Neto | 2 | 2026 | não confirmado (última: desconhecida, 2026) |  | desconhecido | baixa |
| C131 | PR Barbosa | 2 | 2007 | não confirmado (última: desconhecida, 2007) |  | desconhecido | baixa |
| C132 | Priya Narasimhan | 2 | 2012-2013 | Carnegie Mellon University (CMU) | Pittsburgh, Pensilvânia, Estados Unidos | academia | alta |
| C133 | Rafael Duarte Beltran | 2 | 2020-2022 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2022) |  | desconhecido | baixa |
| C134 | Rafael Nogueira Rodrigues | 2 | 2024 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), aluno, 2024) |  | aluno | baixa |
| C135 | Rajeev Gandhi | 2 | 2012-2013 | não confirmado (última: Carnegie Mellon University (CMU) / Nokia Bell Labs, 2017) |  | desconhecido | baixa |
| C136 | Ricardo Lazzari da Rosa | 2 | 2024-2025 | Universidade Federal do Pampa (UNIPAMPA) | Bagé, RS, Brasil | academia | alta |
| C137 | Rogério Correa Turchetti | 2 | 2012 | Universidade Federal de Santa Maria (UFSM), Colégio Técnico Industrial de Santa Maria (CTISM) | Santa Maria, RS, Brasil | academia | alta |
| C138 | Rui de Quadros Ribeiro | 2 | 2026 | Universidade Federal do Rio Grande do Sul (UFRGS) | Porto Alegre, RS, Brasil | academia | média |
| C139 | Sebastião Alves de Jesus Filho | 2 | 2026 | Universidade Federal de Uberlândia (UFU) | Uberlândia, MG, Brasil | aluno | média |
| C140 | Sávio Sabóia | 2 | 2022-2024 | não confirmado (última: Universidade Federal do Amazonas (UFAM), 2024) |  | desconhecido | baixa |
| C141 | T Scheid | 2 | sem ano | não confirmado (última: desconhecida) |  | desconhecido | baixa |
| C142 | Tuigg da Rosa Barcelos | 2 | 2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | alta |
| C143 | Victor Takashi Hayashi | 2 | 2026 | Universidade de São Paulo (USP), Escola Politécnica | São Paulo, SP, Brasil | academia | alta |
| C144 | Yang da Fontoura Rodrigues | 2 | 2024 | Universidade Federal do Pampa (UNIPAMPA), Campus Alegrete (AI Horizon Labs) | Alegrete, RS, Brasil | aluno | média |
| C145 | Érico Marcelo Hoff do Amaral | 2 | 2021-2024 | Universidade Federal do Pampa (UNIPAMPA) | Bagé, RS, Brasil | academia | alta |
| C146 | AM Zenun | 1 | 2006 | não confirmado (última: desconhecida, 2006) |  | desconhecido | baixa |
| C147 | AO Bortolás | 1 | 2004 | não confirmado (última: Desconhecida (Revista do CCEI, URCAMP, 2004), 2004) |  | desconhecido | baixa |
| C148 | AP Primão | 1 | 2010 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), aluno de graduação (presumido), 2010) |  | desconhecido | baixa |
| C149 | Adriana Charpe P. dos Santos | 1 | 2022 | não confirmado (última: Instituto Federal Farroupilha (IFFar) e UNIPAMPA, 2022) |  | desconhecido | baixa |
| C150 | Alan Miguel Dorr Schulze | 1 | 2023 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), aluno, 2023) |  | desconhecido | baixa |
| C151 | Alessandra De Benedictis | 1 | 2021 | Università degli Studi di Napoli Federico II | Nápoles, Campânia, Itália | academia | alta |
| C152 | Alessandro Bof de Oliveira | 1 | 2026 | Universidade Federal do Pampa (UNIPAMPA), campus Alegrete | Alegrete, RS, Brasil | academia | média |
| C153 | Alex Adair Vargas Cardoso | 1 | 2011 | não confirmado (última: Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA, 2010) |  | desconhecido | baixa |
| C154 | Alexandre Andrade | 1 | 2014 | não confirmado (última: GetNet (empresa de meios de pagamento), 2014, 2014) |  | aluno | baixa |
| C155 | Altair Olivo Santin | 1 | 2024 | Pontifícia Universidade Católica do Paraná (PUCPR) | Curitiba, PR, Brasil | academia | alta |
| C156 | Alvaro Santana Santos | 1 | 2026 | Universidade Federal de Uberlândia (UFU), Faculdade de Computação (FACOM) | Uberlândia, MG, Brasil | aluno | média |
| C157 | Amanda Fagundes Gobus Lopes | 1 | 2024 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), PPGES, 2024) |  | desconhecido | baixa |
| C158 | Amanda Meincke Melo | 1 | 2023 | Universidade Federal do Pampa (UNIPAMPA), Campus Alegrete | Alegrete, RS, Brasil | academia | alta |
| C159 | Amarílio Motta Floriano | 1 | 2011 | não confirmado (última: Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA, 2011) |  | desconhecido | baixa |
| C160 | André Ricardo Abed Grégio | 1 | 2024 | Universidade Federal do Paraná (UFPR), Departamento de Informática | Curitiba, PR, Brasil | academia | alta |
| C161 | Arthur Francisco Lorenzon | 1 | 2024 | Universidade Federal do Rio Grande do Sul (UFRGS), Instituto de Informática | Porto Alegre, RS, Brasil | academia | alta |
| C162 | Augusto José Venâncio Neto | 1 | 2026 | Universidade Federal do Rio Grande do Norte (UFRN), Departamento de Informática e Matemática Aplicada (DIMAp) | Natal, RN, Brasil | academia | média |
| C163 | Bruno Barreto | 1 | 2015 | não confirmado (última: Universidade Federal do Amazonas (UFAM), Manaus, AM, 2015) |  | desconhecido | baixa |
| C164 | Bruno Lopes Dalmazo | 1 | 2024 | Universidade Federal do Rio Grande (FURG) | Rio Grande, RS, Brasil | academia | média |
| C165 | Bruno Sousa | 1 | 2012 | Universidade de Coimbra (UC), Departamento de Engenharia Informática (DEI) | Coimbra, Coimbra, Portugal | academia | alta |
| C166 | C. Trois | 1 | 2005 | não confirmado (última: Provavelmente Universidade Federal de Santa Maria (UFSM), contexto do SIRC e do projeto PDSCE, 2005) |  | desconhecido | baixa |
| C167 | Carlos Becker Westphall | 1 | 2006 | Universidade Federal de Santa Catarina (UFSC), Departamento de Informática e Estatística | Florianópolis, SC, Brasil | academia | alta |
| C168 | Canofre Santos | 1 | sem ano | Universidade Federal do Pampa (UNIPAMPA), Campus Alegrete | Alegrete, RS, Brasil | academia | alta |
| C169 | Carlos Molina-Jiménez | 1 | 2022 | University of Cambridge, Department of Computer Science and Technology | Cambridge, Inglaterra, Reino Unido | academia | alta |
| C170 | Carlos Raniery Paula dos Santos | 1 | 2024 | Universidade Federal de Santa Maria (UFSM) | Santa Maria, RS, Brasil | academia | alta |
| C171 | Carlos Silva | 1 | 2012 | não confirmado (última: Portugal Telecom (PT Comunicações), parceira do projeto TRONE, 2012) |  | desconhecido | baixa |
| C172 | Carolina Tompsen Bandel | 1 | 2025 | não confirmado (última: Serviço Nacional de Aprendizagem Comercial (SENAC EAD), 2025) |  | desconhecido | baixa |
| C173 | Cátia Magalhães | 1 | 2018 | não confirmado (última: Universidade do Luxemburgo (SnT), hipótese, 2018) |  | desconhecido | baixa |
| C174 | Christian Esteve Rothenberg | 1 | 2014 | Universidade Estadual de Campinas (UNICAMP), Faculdade de Engenharia Elétrica e de Computação (FEEC) | Campinas, SP, Brasil | academia | alta |
| C175 | Clebio Dossa | 1 | 2018 | não confirmado (última: Universidade do Vale do Rio dos Sinos (UNISINOS), São Leopoldo, RS, 2018) |  | desconhecido | baixa |
| C176 | DR Soares | 1 | sem ano | não confirmado (última: desconhecida) |  | desconhecido | baixa |
| C177 | Dalvan Griebler | 1 | 2026 | Pontifícia Universidade Católica do Rio Grande do Sul (PUCRS), Escola Politécnica | Porto Alegre, RS, Brasil | academia | alta |
| C178 | Daniel Macêdo Batista | 1 | 2024 | Universidade de São Paulo (USP), Instituto de Matemática e Estatística (IME) | São Paulo, SP, Brasil | academia | alta |
| C179 | Deivid Rodrigues | 1 | 2019 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2019) |  | desconhecido | baixa |
| C180 | Dianne Scherly Varela de Medeiros | 1 | 2024 | Universidade Federal Fluminense (UFF) | Niterói, RJ, Brasil | academia | alta |
| C181 | Diogo M. F. Mattos | 1 | 2024 | Universidade Federal Fluminense (UFF) | Niterói, RJ, Brasil | academia | alta |
| C182 | Edelberto Franco Silva | 1 | 2024 | Universidade Federal de Juiz de Fora (UFJF), Departamento de Ciência da Computação | Juiz de Fora, MG, Brasil | academia | alta |
| C183 | Edward David Moreno Ordonez | 1 | 2018 | Universidade Federal de Sergipe (UFS), Departamento de Computação | São Cristóvão, SE, Brasil | academia | alta |
| C184 | Eliezer Camargo Flores | 1 | 2025 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2025) |  | aluno | baixa |
| C185 | FL da Silva | 1 | 2005 | não confirmado (última: desconhecida, 2005) |  | desconhecido | baixa |
| C186 | Fábio Andrade Botelho | 1 | 2013 | não confirmado (última: Universidade de Lisboa, LaSIGE (Laboratório de Sistemas Informáticos de Grande Escala), 2016) |  | desconhecido | baixa |
| C187 | Felipe Rabuske Costa | 1 | 2018 | SAP (SAP Labs Latin America) | São Leopoldo, RS, Brasil | indústria | média |
| C188 | Fernando Flora | 1 | 2019 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2019) |  | desconhecido | baixa |
| C189 | Filipe Araújo | 1 | 2012 | Universidade de Coimbra (UC), Departamento de Engenharia Informática | Coimbra, Coimbra, Portugal | academia | alta |
| C190 | Giovani Gracioli | 1 | sem ano | Universidade Federal de Santa Catarina (UFSC) | Florianópolis, SC, Brasil | academia | alta |
| C191 | GEO Sena | 1 | sem ano | não confirmado (última: Instituto Educacional Osvaldo Aranha (Alegrete, RS), segundo o título do trabalho) |  | desconhecido | baixa |
| C192 | GJ da Silva | 1 | sem ano | não confirmado (última: desconhecida) |  | desconhecido | baixa |
| C193 | Gustavo Zanini Kantorski | 1 | sem ano | Universidade Federal de Santa Maria (UFSM), Centro de Processamento de Dados (CPD) | Santa Maria, RS, Brasil | academia | média |
| C194 | Gabriel Machado Lunardi | 1 | 2022 | Universidade Federal de Santa Maria (UFSM), Campus Cachoeira do Sul | Cachoeira do Sul, RS, Brasil | academia | alta |
| C195 | Rodrigo Godinho | 1 | 2025 | não confirmado (última: desconhecida, 2025) |  | desconhecido | baixa |
| C196 | Guilherme Galante | 1 | 2026 | Universidade Estadual do Oeste do Paraná (UNIOESTE) | Cascavel, PR, Brasil | academia | alta |
| C197 | HAM da Silva | 1 | sem ano | não confirmado (última: Provavelmente região de Santa Maria, RS (por volta de 2005), 2005) |  | desconhecido | baixa |
| C198 | Hans-Ulrich Heiß | 1 | 2015 | não confirmado (última: Technische Universität Berlin (TU Berlin) e Aalborg University (Aalborg Centre for PBL), 2024) |  | desconhecido | baixa |
| C199 | Helder May Nunes da Silva Oliveira | 1 | 2026 | Universidade de São Paulo (USP), Instituto de Matemática e Estatística (IME), Departamento de Ciência da Computação | São Paulo, SP, Brasil | academia | alta |
| C200 | Henrique C. P. Horch | 1 | 2026 | Pontifícia Universidade Católica do Rio Grande do Sul (PUCRS) | Porto Alegre, RS, Brasil | aluno | média |
| C201 | Holger Kinkelin | 1 | 2014 | Technische Universität München (TUM), Chair of Network Architectures and Services | Garching bei München, Baviera, Alemanha | academia | alta |
| C202 | Iara Augustin | 1 | 2005 | não confirmado (última: Universidade Federal de Santa Maria (UFSM), 2020) |  | desconhecido | baixa |
| C203 | Igor Monteiro Moraes | 1 | 2024 | Universidade Federal Fluminense (UFF), Instituto de Computação | Niterói, RJ, Brasil | academia | alta |
| C204 | Jean Schmith | 1 | 2026 | Instituto SENAI de Inovação em Sistemas de Sensoriamento (ISI-SIM, SENAI-RS) e Universidade do Vale do Rio dos Sinos (UNISINOS) | São Leopoldo, RS, Brasil | indústria | alta |
| C205 | José Augusto Goulart | 1 | 2022 | Instituto Federal Farroupilha (IFFar) | Alegrete, RS, Brasil | academia | média |
| C206 | João Dinis | 1 | 2026 | Universidade do Vale do Rio dos Sinos (UNISINOS) | São Leopoldo, RS, Brasil | desconhecido | média |
| C207 | João Henrique Faes Battisti | 1 | 2023 | Universidade do Estado de Santa Catarina (UDESC) | Joinville, SC, Brasil | academia | média |
| C208 | Kalian Pereira Guerra | 1 | 2025 | não confirmado (última: Universidade Federal do Rio Grande do Sul (UFRGS), 2025) |  | desconhecido | baixa |
| C209 | Bráulio Lívio Dias Cavalcante Junior | 1 | 2018 | não confirmado (última: Universidade Federal de Sergipe (UFS), mestrado em Ciência da Computação, 2018) |  | desconhecido | baixa |
| C210 | Leonardo Dagnino Chiwiacowsky | 1 | 2014 | Universidade de Caxias do Sul (UCS) | Caxias do Sul, RS, Brasil | academia | alta |
| C211 | Leonardo Karling Sonco | 1 | 2024 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2024) |  | desconhecido | baixa |
| C212 | Lucas Antunes | 1 | 2019 | não confirmado (última: UNIPAMPA (Alegrete), 2019) |  | desconhecido | baixa |
| C213 | Lucas Ferreira Soares | 1 | 2024 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2024) |  | desconhecido | baixa |
| C214 | Lucas P. Siqueira | 1 | 2026 | Universidade Federal de Santa Maria (UFSM) | Santa Maria, RS, Brasil | aluno | média |
| C215 | Luiz Guilherme Fritsch | 1 | 2019 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2021) |  | desconhecido | baixa |
| C216 | Luís Fernando Alves da Silva | 1 | 2024 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C217 | Maher Alharby | 1 | 2026 | Taibah University | Medina, Província de Medina, Arábia Saudita | academia | alta |
| C218 | Marcelino Garcia | 1 | 2024 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), aluno, 2024) |  | aluno | baixa |
| C219 | Marco A. C. Rodegheri | 1 | 2026 | Pontifícia Universidade Católica do Rio Grande do Sul (PUCRS) | Porto Alegre, RS, Brasil | aluno | alta |
| C220 | Marco Antonio Marques | 1 | 2023 | Universidade de São Paulo (USP), Escola Politécnica | São Paulo, SP, Brasil | aluno | alta |
| C221 | Marília Curado | 1 | 2012 | Universidade de Coimbra (UC), Departamento de Engenharia Informática, CISUC | Coimbra, Coimbra, Portugal | academia | alta |
| C222 | Mário A. R. Dantas | 1 | 2018 | Universidade Federal de Juiz de Fora (UFJF), Departamento de Ciência da Computação | Juiz de Fora, MG, Brasil | academia | alta |
| C223 | Maurício Aronne Pillon | 1 | 2023 | Universidade do Estado de Santa Catarina (UDESC), Centro de Ciências Tecnológicas (CCT) | Joinville, SC, Brasil | academia | alta |
| C224 | Michael Martins | 1 | 2024 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2024) |  | desconhecido | baixa |
| C225 | Michele Nogueira Lima | 1 | 2024 | Universidade Federal de Minas Gerais (UFMG), Departamento de Ciência da Computação | Belo Horizonte, MG, Brasil | academia | alta |
| C226 | Michelle Silva Wangham | 1 | 2024 | Universidade do Vale do Itajaí (UNIVALI) | Itajaí, SC, Brasil | academia | alta |
| C227 | Muriel Figueredo Franco | 1 | 2025 | Universidade Federal de Ciências da Saúde de Porto Alegre (UFCSPA) | Porto Alegre, RS, Brasil | academia | alta |
| C228 | Murray Evangelista de Souza | 1 | 2026 | não confirmado (última: desconhecida, 2026) |  | desconhecido | baixa |
| C229 | Márcio Vinissius Fernandes Furtado | 1 | 2011 | não confirmado (última: Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA, 2011) |  | desconhecido | baixa |
| C230 | Mário C. Peixoto | 1 | 2024 | não confirmado (última: TIS Tech, 2024) |  | indústria | baixa |
| C231 | Natalia Castro Fernandes | 1 | 2024 | Universidade Federal Fluminense (UFF) | Niterói, RJ, Brasil | academia | alta |
| C232 | Nelio Alessandro Azevedo Cacho | 1 | 2026 | Universidade Federal do Rio Grande do Norte (UFRN) | Natal, RN, Brasil | academia | alta |
| C233 | Nykolas Fornaziero dos Santos | 1 | 2025 | Centro Universitário das Faculdades Associadas de Ensino (UNIFAE); Sempher Solutions | São João da Boa Vista, SP, Brasil | academia | média |
| C234 | Nícolas Naves R. Faria | 1 | 2024 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2024) |  | desconhecido | baixa |
| C235 | PC Júnior | 1 | sem ano | não confirmado (última: provavelmente UNIPAMPA, NTIC (por volta de 2010 e 2011)) |  | desconhecido | baixa |
| C236 | Philippe Olivier Alexandre Navaux | 1 | sem ano | Universidade Federal do Rio Grande do Sul (UFRGS), Instituto de Informática | Porto Alegre, RS, Brasil | academia | média |
| C237 | Pablo Viegas | 1 | 2020 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), Alegrete, RS, 2021) |  | desconhecido | baixa |
| C238 | Paulo Silas Severo de Souza | 1 | 2026 | Universidade Federal do Pampa (UNIPAMPA), campus Bagé | Bagé, RS, Brasil | academia | alta |
| C239 | Pedro de Moura Garcia | 1 | 2016 | não confirmado (última: Universidade Federal de Santa Maria (UFSM), 2018) |  | desconhecido | baixa |
| C240 | Pedro Henrique Lui | 1 | 2026 | Universidade Federal de Santa Maria (UFSM) | Santa Maria, RS, Brasil | aluno | alta |
| C241 | Pedro I. S. de Souza | 1 | 2026 | Universidade Federal do Rio Grande do Norte (UFRN) | Natal, RN, Brasil | desconhecido | média |
| C242 | Pedro Ramires da Silva Amalfi Costa | 1 | 2024 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | alta |
| C243 | Pietro Piva Vieira | 1 | 2024 | Universidade Federal do Pampa (UNIPAMPA), Programa de Pós-Graduação em Engenharia de Software (PPGES), AI Horizon Labs | Alegrete, RS, Brasil | aluno | alta |
| C244 | Priscila Schafhauzer | 1 | 2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | alta |
| C245 | R Souza | 1 | sem ano | não confirmado (última: desconhecida) |  | desconhecido | baixa |
| C246 | Régio Antônio Michelin | 1 | sem ano | não confirmado (última: não identificada com segurança (obras de 2022 em blockchain e IoT), 2022) |  | desconhecido | baixa |
| C247 | Raul Ceretta Nunes | 1 | 2004 | Universidade Federal de Santa Maria (UFSM), Departamento de Computação Aplicada | Santa Maria, RS, Brasil | academia | média |
| C248 | RF da Silva | 1 | sem ano | não confirmado (última: desconhecida) |  | desconhecido | baixa |
| C249 | RR Gonçalves | 1 | sem ano | não confirmado (última: desconhecida) |  | desconhecido | baixa |
| C250 | Rafael Dias Araújo | 1 | 2026 | Universidade Federal de Uberlândia (UFU), Faculdade de Computação (FACOM) | Uberlândia, MG, Brasil | academia | alta |
| C251 | Rafael Lopes Gomes | 1 | 2025 | Universidade Estadual do Ceará (UECE) | Fortaleza, CE, Brasil | academia | alta |
| C252 | Rafael Rodrigues Obelheiro | 1 | 2026 | Universidade do Estado de Santa Catarina (UDESC), Centro de Ciências Tecnológicas | Joinville, SC, Brasil | academia | alta |
| C253 | Ramon dos Reis Fontes | 1 | 2025 | Universidade Federal do Rio Grande do Norte (UFRN) | Natal, RN, Brasil | academia | alta |
| C254 | Raul Barbosa | 1 | 2012 | Universidade de Coimbra (UC), Departamento de Engenharia Informática, CISUC | Coimbra, Coimbra, Portugal | academia | alta |
| C255 | Rayol de Mendonça Neto | 1 | 2015 | Sidia Instituto de Ciência e Tecnologia (Sidia), Mobile Innovation Lab | Manaus, AM, Brasil | indústria | média |
| C256 | Rivaldo Fernandes de Albuquerque Pereira | 1 | 2025 | Universidade Federal do Rio Grande do Norte (UFRN), Instituto Metrópole Digital | Natal, RN, Brasil | academia | média |
| C257 | Roberto Rosa dos Santos | 1 | sem ano | Universidade Federal de Ciências da Saúde de Porto Alegre (UFCSPA) | Porto Alegre, RS, Brasil | academia | alta |
| C258 | Roberto Vasconcelos Melo | 1 | 2021 | não confirmado (última: Universidade Federal de Sergipe (UFS), 2021) |  | desconhecido | baixa |
| C259 | Rodnney C. Machado | 1 | 2026 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | alta |
| C260 | Rodrigo Barbosa | 1 | 2019 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2019) |  | desconhecido | baixa |
| C261 | Rolando Martins | 1 | 2013 | Universidade do Porto (U.Porto), Faculdade de Ciências | Porto, Porto, Portugal | academia | alta |
| C262 | Sabrina Carlé Winckler | 1 | 2019 | Universidade Federal do Rio Grande do Sul (UFRGS), Instituto de Informática | Porto Alegre, RS, Brasil | aluno | média |
| C263 | Samuel Neves | 1 | 2012 | Universidade de Coimbra (UC), Departamento de Engenharia Informática, CISUC | Coimbra, Coimbra, Portugal | academia | média |
| C264 | Sandro Oliveira | 1 | 2021 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), 2021) |  | desconhecido | baixa |
| C265 | Santiago Pereira | 1 | 2024 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), PPGES (mestrando), 2024) |  | desconhecido | baixa |
| C266 | Sherlon Almeida da Silva | 1 | 2019 | Universidade de São Paulo (USP), Instituto de Ciências Matemáticas e de Computação (ICMC) | São Carlos, SP, Brasil | aluno | média |
| C267 | Siamak Azodolmolky | 1 | 2014 | não confirmado (última: Gesellschaft für wissenschaftliche Datenverarbeitung mbH Göttingen (GWDG), 2014) |  | desconhecido | baixa |
| C268 | Sidnei Barbieri | 1 | 2026 | Instituto Tecnológico de Aeronáutica (ITA) | São José dos Campos, SP, Brasil | academia | média |
| C269 | Smruti Padhy | 1 | 2011 | Texas Advanced Computing Center (TACC), The University of Texas at Austin | Austin, Texas, Estados Unidos | academia | alta |
| C270 | Soila Pertet Kavulya | 1 | 2013 | não confirmado (última: Carnegie Mellon University (doutorado concluído em 2013), 2013) |  | indústria | baixa |
| C271 | Steve Uhlig | 1 | 2014 | Queen Mary University of London (QMUL) | Londres, Inglaterra, Reino Unido | academia | alta |
| C272 | T. Fiorezze | 1 | 2003 | não confirmado (última: desconhecida, 2003) |  | desconhecido | baixa |
| C273 | Tiago Antônio Rizzetti | 1 | 2005 | Universidade Federal de Santa Maria (UFSM), Colégio Técnico Industrial de Santa Maria (CTISM) | Santa Maria, RS, Brasil | academia | alta |
| C274 | TFBM Ribeiro | 1 | sem ano | não confirmado (última: desconhecida) |  | desconhecido | baixa |
| C275 | Vinícius Fülber-Garcia | 1 | 2026 | Universidade Federal do Paraná (UFPR), Departamento de Informática | Curitiba, PR, Brasil | academia | alta |
| C276 | Vinicius Nunes Pereira Lopes | 1 | 2025 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C277 | Vitor Emanuel Batista | 1 | 2023 | não confirmado (última: Universidade do Estado de Santa Catarina (UDESC), PPGCAP, 2025) |  | aluno | média |
| C278 | Vitor Gabriel Balsanello | 1 | 2025 | Universidade Federal do Pampa (UNIPAMPA) | Alegrete, RS, Brasil | aluno | média |
| C279 | Washington L. M. F. Junior | 1 | 2022 | não confirmado (última: Universidade Federal do Pampa (UNIPAMPA), Alegrete, RS, 2022) |  | desconhecido | baixa |
| C280 | Xiwei Xu | 1 | 2023 | CSIRO Data61 | Sydney, Nova Gales do Sul, Austrália | academia | média |
| C281 | Yusef Mahatma Henchenski Gidrão | 1 | 2011 | não confirmado (última: Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA, 2011) |  | desconhecido | baixa |

## Onde estão hoje

As tabelas abaixo consideram apenas os coautores com afiliação atual confirmada.

### Por país

| País | Colaboradores | Publicações conjuntas |
|---|---|---|
| Brasil | 150 | 701 |
| Portugal | 10 | 24 |
| Estados Unidos | 3 | 7 |
| Austrália | 2 | 7 |
| Alemanha | 2 | 5 |
| Reino Unido | 2 | 2 |
| França | 1 | 8 |
| Suíça | 1 | 8 |
| Itália | 1 | 1 |
| Arábia Saudita | 1 | 1 |

### Por cidade

"Cidade não identificada" reúne quem trabalha em empresa sem cidade pública de trabalho (por exemplo, consultoria própria ou atuação remota).

| Cidade | Colaboradores | Publicações conjuntas |
|---|---|---|
| Alegrete (RS, Brasil) | 43 | 309 |
| Porto Alegre (RS, Brasil) | 20 | 89 |
| Santa Maria (RS, Brasil) | 11 | 27 |
| Uberlândia (MG, Brasil) | 7 | 20 |
| Manaus (AM, Brasil) | 6 | 97 |
| Natal (RN, Brasil) | 6 | 15 |
| São Paulo (SP, Brasil) | 6 | 12 |
| Niterói (RJ, Brasil) | 5 | 23 |
| São Leopoldo (RS, Brasil) | 5 | 25 |
| Joinville (SC, Brasil) | 5 | 14 |
| Coimbra (Coimbra, Portugal) | 5 | 5 |
| Florianópolis (SC, Brasil) | 4 | 13 |
| Lisboa (Lisboa, Portugal) | 4 | 18 |
| Bagé (RS, Brasil) | 4 | 10 |
| Belo Horizonte (MG, Brasil) | 3 | 6 |
| Campinas (SP, Brasil) | 3 | 5 |
| Curitiba (PR, Brasil) | 3 | 3 |
| Sydney (Nova Gales do Sul, Austrália) | 2 | 7 |
| São José dos Campos (SP, Brasil) | 2 | 7 |
| cidade não identificada (Brasil) | 2 | 5 |
| Ijuí (RS, Brasil) | 2 | 5 |
| São Carlos (SP, Brasil) | 2 | 3 |
| Juiz de Fora (MG, Brasil) | 2 | 2 |
| Brest (Bretanha, França) | 1 | 8 |
| Neuchâtel (Neuchâtel, Suíça) | 1 | 8 |
| Carlsbad (Califórnia, Estados Unidos) | 1 | 4 |
| Saarbrücken (Sarre, Alemanha) | 1 | 4 |
| Porto Velho (RO, Brasil) | 1 | 3 |
| Pittsburgh (Pensilvânia, Estados Unidos) | 1 | 2 |
| Nápoles (Campânia, Itália) | 1 | 1 |
| Rio Grande (RS, Brasil) | 1 | 1 |
| Cambridge (Inglaterra, Reino Unido) | 1 | 1 |
| São Cristóvão (SE, Brasil) | 1 | 1 |
| Cachoeira do Sul (RS, Brasil) | 1 | 1 |
| Cascavel (PR, Brasil) | 1 | 1 |
| Garching bei München (Baviera, Alemanha) | 1 | 1 |
| Caxias do Sul (RS, Brasil) | 1 | 1 |
| Medina (Província de Medina, Arábia Saudita) | 1 | 1 |
| Itajaí (SC, Brasil) | 1 | 1 |
| São João da Boa Vista (SP, Brasil) | 1 | 1 |
| Fortaleza (CE, Brasil) | 1 | 1 |
| Porto (Porto, Portugal) | 1 | 1 |
| Austin (Texas, Estados Unidos) | 1 | 1 |
| Londres (Inglaterra, Reino Unido) | 1 | 1 |

### Por instituição

| Instituição (sigla) | Colaboradores | Publicações conjuntas |
|---|---|---|
| UNIPAMPA | 46 | 318 |
| UFRGS | 11 | 59 |
| UFSM | 11 | 21 |
| UFU | 7 | 20 |
| USP | 7 | 12 |
| UFRN | 6 | 15 |
| PUCRS | 6 | 14 |
| UFF | 5 | 23 |
| UDESC | 5 | 14 |
| UC | 5 | 5 |
| UNISINOS | 4 | 24 |
| UFSC | 4 | 13 |
| UFAM | 3 | 51 |
| UNICAMP | 3 | 5 |
| IFFar | 2 | 8 |
| ITA | 2 | 7 |
| FCUL | 2 | 8 |
| UFMG | 2 | 3 |
| UFPR | 2 | 2 |
| UFJF | 2 | 2 |
| UFCSPA | 2 | 2 |
| SEFAZ-AM | 1 | 25 |
| FPFtech | 1 | 20 |
| IFRS | 1 | 14 |
| UBO | 1 | 8 |
| HE-Arc | 1 | 8 |
| IST/ULisboa | 1 | 7 |
| USYD | 1 | 6 |
| Viasat | 1 | 4 |
| MPI-INF | 1 | 4 |
| DPR Consultoria em Tecnologia da Informação Ltda. | 1 | 3 |
| UNIR | 1 | 3 |
| Unbabel | 1 | 3 |
| Universidade Regional do Noroeste do Estado do Rio Grande do Sul (UNIJUÍ) | 1 | 3 |
| AECOM do Brasil | 1 | 3 |
| Dell Technologies | 1 | 3 |
| FGV | 1 | 2 |
| Escola Técnica Estadual 25 de Julho (ETE 25 de Julho) | 1 | 2 |
| CMU | 1 | 2 |
| Università degli Studi di Napoli Federico II | 1 | 1 |
| PUCPR | 1 | 1 |
| FURG | 1 | 1 |
| University of Cambridge | 1 | 1 |
| UFS | 1 | 1 |
| SAP (SAP Labs Latin America) | 1 | 1 |
| UNIOESTE | 1 | 1 |
| TUM | 1 | 1 |
| UCS | 1 | 1 |
| Taibah University | 1 | 1 |
| UNIVALI | 1 | 1 |
| UNIFAE | 1 | 1 |
| UECE | 1 | 1 |
| Sidia | 1 | 1 |
| Universidade do Porto (U.Porto) | 1 | 1 |
| TACC | 1 | 1 |
| QMUL | 1 | 1 |
| CSIRO Data61 | 1 | 1 |

### Por situação (todos os coautores)

| Situação | Colaboradores | Publicações conjuntas |
|---|---|---|
| academia | 115 | 511 |
| desconhecido | 97 | 226 |
| aluno | 54 | 200 |
| indústria | 13 | 65 |
| governo | 1 | 25 |
| in memoriam | 1 | 3 |

## Mudanças notáveis

**Para o exterior.**

- Isadora Garcia Ferrão: ex-aluna de graduação da UNIPAMPA, doutorou-se na USP (São Carlos) e hoje está na Université de Bretagne Occidentale, em Brest (França).
- João Otávio Massari Chervinski: ex-aluno da UNIPAMPA, concluiu o doutorado na Monash University (Melbourne) em 2024; o GitHub indica "Research Engineer" na Austrália, sem empregador identificado (não confirmado).
- Francisco Germano Vogt: ex-aluno da UNIPAMPA, doutorando na UNICAMP, com período de pesquisador visitante na University of Amsterdam.
- Tiago Heinrich: doutor pela UFPR, hoje pós-doutorando no Max Planck Institute for Informatics, em Saarbrücken (Alemanha).
- Marcelo Pasin: ex-professor da UFSM, passou pela Universidade de Lisboa e hoje está na HE-Arc, em Neuchâtel (Suíça).
- Fábio Natanael Kepler: ex-professor da UNIPAMPA (Alegrete), hoje na Unbabel, em Lisboa (indústria).
- Jiangshan Yu: saiu da Monash University para a University of Sydney (2023).
- Fernando M. V. Ramos: mudou da FCUL/LASIGE para o IST e o INESC-ID, ainda em Lisboa.
- Smruti Padhy: do LaSIGE (Lisboa) para o Texas Advanced Computing Center, em Austin (EUA).
- Paulo Esteves-Veríssimo: a página da KAUST o lista como ex-integrante, e as obras de 2026 apontam a Universidade de Lisboa (hipótese, não confirmada).

**Ex-alunos da UNIPAMPA na pós-graduação de outras universidades.**

- Kayuã Oleques Paim: doutorando na UFRGS.
- Ariel Góes de Castro: doutorando na UNICAMP.
- Felipe Antunes Quirino: ICMC-USP, em São Carlos.
- Sherlon Almeida da Silva: USP (São Carlos), com estágio de pesquisa na NYU em 2024.
- Vagner Ereno Quincozes: da UNIPAMPA para a UFF (Niterói).
- Sabrina Carlé Winckler: mestranda na UFRGS (identificação provável).

**Para a indústria e o governo.**

- Lucas Ferreira Areias de Oliveira: Viasat.
- Douglas Poerschke Rocha: empresa própria de consultoria (DPR).
- Felipe Rabuske Costa: ex-mestrando da UNISINOS, hoje na SAP Labs, em São Leopoldo.
- Vinicius Facco Rodrigues: Dell Technologies.
- Hendrio Bragança: FPFtech, em Manaus.
- Rayol de Mendonça Neto: Sidia, em Manaus.
- Tiago W. Morais: AECOM do Brasil.
- Vanderson da Silva Rocha: deixou o cargo de analista da UFAM em 2024 e foi para a SEFAZ-AM, sem deixar de publicar com o grupo.

**Mudanças entre universidades e institutos.**

- Silvio Ereno Quincozes: ex-doutorando da UFF, hoje professor da UNIPAMPA em Alegrete.
- Gabriel Machado Lunardi: da UNIPAMPA Alegrete para a UFSM, em Cachoeira do Sul (2023).
- Arthur Francisco Lorenzon: da UNIPAMPA Alegrete para a UFRGS.
- Aldri Luiz dos Santos: da UFPR para a UFMG.
- Hugo Cunha: da UFAM para a UFU.
- Roger Immich: hoje na UFRN.
- Leonardo Chiwiacowsky: da UNISINOS para a UCS.
- Giovani Gracioli: de aluno da UFSM a professor da UFSC.
- Lucas Mello Schnorr: da época da UFSM a professor da UFRGS.
- Henrique Fan da Silva: do CPQD (Campinas) para o IF Farroupilha, em Santa Maria.
- José Augusto Goulart: da UNIPAMPA para o IF Farroupilha.
- Ígor Ferrazza Capeletti: ex-aluno da UNIPAMPA, hoje professor da Escola Técnica Estadual 25 de Julho, em Ijuí.

**In memoriam.** Márcia Cristina Cera, coautora dos trabalhos de 2003 sobre programação paralela, faleceu; a UNIPAMPA prestou-lhe homenagem póstuma em 2017. Ela não aparece no mapa de localização atual.

## Coautores não confirmados

Para cada um, a tabela traz a última afiliação conhecida, o ano e, quando houver, a hipótese de local (com confiança baixa). Muitos são ex-alunos de graduação sem presença pública posterior, ou coautores de trabalhos dos anos 2000 identificados só por iniciais no Google Scholar.

| ID | Coautor | Publ. | Período | Última afiliação conhecida | Ano | Hipótese de local | Observações |
|---|---|---|---|---|---|---|---|
| C012 | João Otávio Massari Chervinski | 14 | 2018-2023 | Monash University e CSIRO Data61 (doutorado concluído em 2024) | 2024 |  | Ex-aluno da UNIPAMPA; doutorado (PhD) na Monash University, Melbourne, com tese de 2024 sobre comunicação entre blockchains. Hoje é Research Engineer na Austrália; empresa e cidade não confirmadas (LinkedIn: linkedin.com/in/joaochervinski). |
| C014 | Maurício Martinuzzi Fiorenza | 11 | 2019-2021 | Universidade Federal do Pampa (UNIPAMPA), mestrado profissional (PPGES) | 2021 |  | Nenhuma evidência de afiliação posterior a 2021 encontrada. O OpenAlex também associa um trabalho de 2019 à UDESC. |
| C016 | Gustavo Henrique Brasil Rodrigues | 10 | 2019-2022 | Combate à Fraude (CAF) | 2021 | Venâncio Aires, RS, Brasil | Registro do ORCID não tem data de atualização visível; o OpenAlex atribui uma obra de 2025 à Universidade Federal de Alagoas (UFAL), possivelmente atribuição errada ou homônimo. Cidade de Venâncio Aires informada no ORCID (provavelmente trabalho remoto). Não foi possível checar o LinkedIn. |
| C024 | Giulliano Paz | 8 | 2019-2020 | Universidade Federal do Pampa (UNIPAMPA), Mestrado Profissional em Engenharia de Software | 2020 |  | Nenhuma evidência pública posterior a 2020 encontrada; nome completo não confirmado. |
| C029 | Paulo Esteves-Veríssimo | 8 | 2012-2019 | King Abdullah University of Science and Technology (KAUST), diretor do Resilient Computing and Cybersecurity Center (RC3) | 2026 | Lisboa, Lisboa, Portugal | Foi para a KAUST (Thuwal, Arábia Saudita) em novembro de 2020 como diretor do RC3; a página da KAUST agora o marca como ex-professor e as obras de 2026 indicam provável retorno à ULisboa/LASIGE, sem anúncio oficial encontrado. |
| C030 | Benhur de Oliveira Stein | 7 | 2003-2005 | Universidade Federal de Santa Maria (UFSM), professor | 2015 | Santa Maria, RS, Brasil | Não foi possível confirmar se segue ativo ou se aposentou; doutor pela Université Joseph Fourier (1999). |
| C034 | Lucas Vilanova Barcellos | 7 | 2021-2023 | Universidade Federal do Pampa (UNIPAMPA), aluno de Engenharia de Computação | 2023 |  | Não foi encontrada evidência pública da situação atual; buscas pelo nome retornam homônimos (jogador de futebol, advogado). |
| C036 | Rafael Fernandes da Silva | 7 | 2018-2020 | Universidade Federal do Pampa (UNIPAMPA), aluno de graduação | 2020 |  | Nome completo identificado pelo TCC. O perfil do OpenAlex com o mesmo nome traz um artigo de 2026 sobre hanseníase sem afiliação, provavelmente de homônimo. O perfil 'R. L. Fernandes' (Unesp) é outra pessoa. |
| C037 | Tadeu Jenuário | 7 | 2019-2025 | Universidade Federal do Pampa (UNIPAMPA) | 2025 |  | Nome completo não encontrado; buscas pelo nome só retornaram homônimos. Pode ter concluído o curso; situação atual não confirmada. |
| C040 | Estevão Costa | 6 | 2021-2022 | Universidade Federal do Amazonas (UFAM), grupo ETSS/IComp | 2022 |  | Nome completo não confirmado; nenhum perfil profissional identificado com segurança (há vários homônimos). |
| C041 | Felipe Homrich Melchior | 6 | 2018-2021 | Universidade Federal do Pampa (UNIPAMPA), aluno de graduação | 2021 |  | Ex-aluno de graduação da UNIPAMPA; nenhuma publicação nem perfil público após 2021 encontrado. |
| C044 | Jonas Pontes | 6 | 2021-2023 | Universidade Federal do Amazonas (UFAM), Manaus, AM | 2022 |  | O OpenAlex atribui o artigo de 2023 ao Nello Carrara Institute of Applied Physics (Itália), o que parece erro de desambiguação de instituição. Situação atual não confirmada. |
| C048 | Nicolas Gustavo Neves Pinto | 6 | 2021-2024 | Universidade Federal do Amazonas (UFAM), bolsista do projeto Malware Hunter | 2024 |  | Nome completo provável (convênio do projeto Malware Hunter na UFAM), não confirmado; as formas "Nicolas Neves", "Nicolas Gustavo" e "Nicolas Pinto" foram unidas por aparecerem nos mesmos trabalhos do grupo. O perfil OpenAlex A5064147123 mistura homônimos. Paradeiro atual desconhecido. |
| C049 | Oleksandr Malichevskyy | 6 | 2012-2016 | LaSIGE, Faculdade de Ciências da Universidade de Lisboa (FCUL) | 2016 |  | Sem rastro público após 2016; provavelmente seguiu para a indústria, mas não foi possível confirmar. |
| C056 | Karina Casola | 5 | 2021-2023 | Universidade Federal do Pampa (UNIPAMPA) | 2023 |  | Sem rastro público posterior a 2023 encontrado. Existe no OpenAlex uma "Karina Casola Fernandes", possivelmente a mesma pessoa. |
| C058 | Tainá Soares | 5 | 2021-2022 | Universidade Federal do Pampa (UNIPAMPA), Laboratório de Estudos Avançados em Computação (LEA) | 2022 |  | O perfil OpenAlex tem um registro de 2026 sem afiliação sobre dinâmica molecular de complexos de Cu(II), provavelmente homônimo. Nome completo não confirmado. |
| C060 | Alex Sandre Pinheiro Severo | 4 | 2025 | Universidade Federal do Pampa (UNIPAMPA) | 2025 |  | Sem página pessoal, ORCID ou perfil localizados; buscas só retornaram homônimos. Não se sabe se era aluno ou servidor. |
| C066 | Daniel Chaves Temp | 4 | 2019-2020 | Instituto Federal Farroupilha (IFFar) e Universidade Federal do Pampa (UNIPAMPA) | 2024 |  | Publicou com o grupo de computação em borda da UNIPAMPA até 2024 (provavelmente pós-graduação). Campus do IFFar e cargo atual não confirmados; ORCID sem vínculos empregatícios. |
| C072 | Luciano Vargas | 4 | 2021 | Universidade Federal do Pampa (UNIPAMPA) | 2021 |  | Nome completo não confirmado. O OpenAlex associa a ele uma obra de 2009 sobre recreação em Belo Horizonte, provavelmente de homônimo. |
| C075 | Patric da Silva Ribeiro | 4 | 2010-2011 | Universidade Federal do Pampa (UNIPAMPA), NTIC, analista de TI | 2010 |  | Nome completo identificado pelo manual do SLO. Não foi possível verificar se continua na UNIPAMPA. |
| C076 | Renato Sayyed | 4 | 2021-2022 | Universidade Federal do Pampa (UNIPAMPA), Alegrete, RS | 2022 |  | Nenhuma presença pública encontrada além dos artigos. |
| C077 | Rodrigo Bisso Machado | 4 | 2019-2020 | Universidade Federal do Pampa (UNIPAMPA), LEA | 2020 |  | Nome completo confirmado pelo OpenAlex (Rodrigo Bisso Machado). Assina como "Rodrigo Machado" na versão de 2019 (ERRC) e como "Rodrigo Bisso" na versão estendida de 2020 (REABTIC) do mesmo artigo; as duas formas foram unidas. Paradeiro atual não confirmado. |
| C078 | Sérgio Antônio Martini Bortolin Junior | 4 | 2011 | Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA | 2011 |  | Nome completo confirmado nos PDFs do anexo V do PDTIC 2011 (o Google Scholar o havia fundido com Patric da Silva Ribeiro como "SAMBJ Ribeiro"). Paradeiro atual não pesquisado (cota de buscas esgotada). |
| C089 | Heiko Niedermayer | 3 | 2013-2014 | secunet Security Networks AG (Essen, Alemanha) | 2020 |  | Provável passagem para a indústria (secunet) por volta de 2020; situação atual não confirmada. |
| C091 | Luiza Paula Moreira Leão | 3 | 2022-2024 | Universidade Federal do Amazonas (UFAM), Manaus, AM | 2024 |  | ORCID sem vínculos empregatícios; situação atual não confirmada. |
| C092 | Maurício El Uri | 3 | 2020-2023 | Universidade Federal do Pampa (UNIPAMPA) | 2023 |  | ORCID sem empregos públicos. Hipótese não verificada: servidor ou aluno ligado a sistemas institucionais da UNIPAMPA (PDFWebSigner, e-certsDS). |
| C099 | Vinicius Nunez | 3 | 2018-2020 | Universidade Federal do Pampa (UNIPAMPA), aluno de graduação | 2020 |  | Sem rastros públicos após 2020; nome completo não confirmado. |
| C100 | Émerson de Oliveira Rizzatti | 3 | sem ano | Universidade Federal do Pampa (UNIPAMPA), colaborador do NTIC, campus Alegrete | 2011 |  | Grafia do prenome (Émerson ou Emerson) a conferir; nenhuma evidência atual encontrada. |
| C107 | Brenda Medeiros Lopes | 2 | 2025 | UNIPAMPA | 2025 | Alegrete, RS, Brasil | Situação em dezembro de 2026 não verificada (busca na web esgotada); pode ter concluído o curso. |
| C108 | Bruno Marcelo Soares Ferreira | 2 | 2021-2023 | Universidade Federal do Pampa (UNIPAMPA) | 2023 |  | O ORCID 0000-0003-3555-9122 associado na entrada é de outra pessoa (Bruno Gonsalves Ferreira, medicina, USP). Situação atual não encontrada. |
| C109 | Celso Nobre da Fonseca | 2 | 2025 | Universidade Federal do Pampa (UNIPAMPA) | 2025 |  | ORCID sem vínculos públicos; tem trabalhos anteriores em modelagem ARIMA e mercado acionário com modelos baseados em agentes (UNIPAMPA, 2023). Não foi possível confirmar se é docente, técnico ou estudante. |
| C111 | Diego E. G. Caetano de Oliveira | 2 | 2026 | desconhecida | 2026 |  | Sem perfil no OpenAlex nem ORCID. Possivelmente ligado ao grupo de Diego Kreutz na UNIPAMPA, mas não confirmado. |
| C112 | Débora Patrícia Ströher | 2 | 2021-2022 | Universidade Federal do Pampa (UNIPAMPA), Alegrete, RS | 2022 |  | Situação atual não confirmada. |
| C113 | Elton Nicoletti Mathias | 2 | sem ano | INRIA e CNRS (Sophia Antipolis, França), Université Nice Sophia Antipolis | 2010 |  | Identificação por iniciais (EN Mathias) e tema (instalação de software em aglomerados); nome do meio Nicoletti provável, não confirmado. Situação atual desconhecida. |
| C117 | Glener Lanes Pizzolato | 2 | 2025 | UNIPAMPA, LEA (Alegrete) | 2025 | Alegrete, RS, Brasil | Trabalhos em computação paralela (OpenMP/OpenACC) desde 2022; situação atual não verificada (busca na web esgotada). |
| C118 | Guilherme Linck | 2 | 2006 | Desconhecida (publicação de 2006 na revista HÍFEN, URCAMP) | 2006 |  | Apenas publicações antigas; sem identificação segura. |
| C120 | Guilherme Drumond Silveira | 2 | 2021-2022 | Universidade Federal do Pampa (UNIPAMPA), aluno | 2022 |  | O perfil do OpenAlex inclui um texto de 2025 sobre letramento digital sem afiliação, que pode ser de homônimo. Destino atual não encontrado. |
| C122 | Joni da Silva Fraga | 2 | 2013-2014 | Universidade Federal de Santa Catarina (UFSC) | 2021 | Florianópolis, SC, Brasil | Pesquisador sênior; não foi possível confirmar se segue ativo, aposentado ou como professor voluntário. |
| C123 | JCD Lima | 2 | 2005 | Provavelmente UFSM (região de Santa Maria), 2005 | 2005 | Santa Maria, RS, Brasil | Hipótese: João Carlos Damasceno Lima, professor da UFSM em Santa Maria; não confirmada por busca. Coautor também de 'Análise de Desempenho de um SGBD para Aglomerado de Computadores' com HAM da Silva. |
| C125 | Kaio Rafael de Souza Barbosa | 2 | 2013-2014 | Universidade Federal do Amazonas (UFAM), Instituto de Computação | 2015 |  | Nome completo é hipótese (o ORCID mostra apenas 'Kaio Barbosa'; a forma 'Kaio R. S. Barbosa' aparece nos artigos). Nenhuma informação após 2015. |
| C126 | Kim Mansilha Labrêa | 2 | sem ano | Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA | 2010 |  | Nome completo identificado pelo anexo V do PDTIC da UNIPAMPA. Nenhuma informação atual encontrada; a cota de buscas na web acabou antes da verificação. |
| C127 | LMR Arbiza | 2 | 2009 | desconhecida | 2009 |  | Nome completo não identificado; sem registro no OpenAlex. Buscas pelo sobrenome Arbiza não retornaram resultados. |
| C129 | MV Neves | 2 | sem ano | desconhecida |  |  | Hipótese não verificada: Marcelo Veiga Neves (hoje professor da PUCRS, Porto Alegre), que pesquisou aglomerados na mesma época; tratar como homônimo possível até confirmação. |
| C130 | Milton Pedro Pagliuso Neto | 2 | 2026 | desconhecida | 2026 |  | Afiliação não encontrada; a cota de buscas esgotou antes de uma busca específica. |
| C131 | PR Barbosa | 2 | 2007 | desconhecida | 2007 |  | Nome completo não identificado; a busca pelo título do artigo não trouxe a lista de autores. |
| C133 | Rafael Duarte Beltran | 2 | 2020-2022 | Universidade Federal do Pampa (UNIPAMPA) | 2022 |  | Sem rastro público posterior a 2022 encontrado. |
| C134 | Rafael Nogueira Rodrigues | 2 | 2024 | Universidade Federal do Pampa (UNIPAMPA), aluno | 2024 | Alegrete, RS, Brasil | Sem evidência de 2025 ou 2026; pode já ter concluído o curso. |
| C135 | Rajeev Gandhi | 2 | 2012-2013 | Carnegie Mellon University (CMU) / Nokia Bell Labs | 2017 |  | Sem evidência posterior a 2017; não foi possível verificar se continua na CMU (Pittsburgh, PA, EUA). |
| C140 | Sávio Sabóia | 2 | 2022-2024 | Universidade Federal do Amazonas (UFAM) | 2024 |  | Nome completo não identificado; situação atual desconhecida. |
| C141 | T Scheid | 2 | sem ano | desconhecida |  |  | Nome completo não identificado; a busca pelo título não retornou a lista de autores. |
| C146 | AM Zenun | 1 | 2006 | desconhecida | 2006 |  | Nome completo não identificado; sem registro no OpenAlex e sem resultados na busca. |
| C147 | AO Bortolás | 1 | 2004 | Desconhecida (Revista do CCEI, URCAMP, 2004) | 2004 |  | Só iniciais; identidade não confirmada. |
| C148 | AP Primão | 1 | 2010 | Universidade Federal do Pampa (UNIPAMPA), aluno de graduação (presumido) | 2010 |  | Nome completo não identificado (só iniciais AP Primão). |
| C149 | Adriana Charpe P. dos Santos | 1 | 2022 | Instituto Federal Farroupilha (IFFar) e UNIPAMPA | 2022 |  | Hipótese: servidora do IFFar que cursou pós-graduação na UNIPAMPA; não confirmado. |
| C150 | Alan Miguel Dorr Schulze | 1 | 2023 | Universidade Federal do Pampa (UNIPAMPA), aluno | 2023 |  | Destino atual não encontrado. |
| C153 | Alex Adair Vargas Cardoso | 1 | 2011 | Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA | 2010 |  | Nome completo identificado pelo anexo V do PDTIC da UNIPAMPA. Nenhuma informação atual encontrada; a cota de buscas na web acabou antes da verificação. |
| C154 | Alexandre Andrade | 1 | 2014 | GetNet (empresa de meios de pagamento), 2014 | 2014 | São Leopoldo, RS, Brasil | O ORCID 0000-0001-7804-794X associado pelo OpenAlex pertence a um homônimo da Universidade Estadual do Tocantins (Palmas) e foi descartado. A ligação com o pesquisador atual da UNISINOS é plausível (mesmo grupo de Righi), mas não confirmada. |
| C157 | Amanda Fagundes Gobus Lopes | 1 | 2024 | Universidade Federal do Pampa (UNIPAMPA), PPGES | 2024 |  | Nenhuma fonte após 2024 localizada. |
| C159 | Amarílio Motta Floriano | 1 | 2011 | Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA | 2011 |  | Nome completo identificado pelo documento do PDTIC 2011. Nenhuma informação posterior encontrada. |
| C163 | Bruno Barreto | 1 | 2015 | Universidade Federal do Amazonas (UFAM), Manaus, AM | 2015 |  | Nome comum; sem desambiguação possível com o material disponível. |
| C166 | C. Trois | 1 | 2005 | Provavelmente Universidade Federal de Santa Maria (UFSM), contexto do SIRC e do projeto PDSCE | 2005 |  | Nome completo não identificado; limite de buscas atingido antes de pesquisar esta pessoa. |
| C171 | Carlos Silva | 1 | 2012 | Portugal Telecom (PT Comunicações), parceira do projeto TRONE | 2012 |  | Nome muito comum; o ORCID 0000-0003-2428-4880 da entrada é de outra pessoa (Universidade Federal do Ceará). Afiliação atual não identificada. |
| C172 | Carolina Tompsen Bandel | 1 | 2025 | Serviço Nacional de Aprendizagem Comercial (SENAC EAD) | 2025 | São Paulo, SP, Brasil | Não se sabe se é estudante (EAD) ou profissional do Senac; cidade é a sede do Senac SP, não a residência. |
| C173 | Cátia Magalhães | 1 | 2018 | Universidade do Luxemburgo (SnT), hipótese | 2018 |  | Afiliação na época não verificada; situação atual desconhecida. |
| C175 | Clebio Dossa | 1 | 2018 | Universidade do Vale do Rio dos Sinos (UNISINOS), São Leopoldo, RS | 2018 |  | Situação atual não confirmada. |
| C176 | DR Soares | 1 | sem ano | desconhecida |  |  | Identidade não confirmada. |
| C179 | Deivid Rodrigues | 1 | 2019 | Universidade Federal do Pampa (UNIPAMPA) | 2019 |  | Nome completo não identificado; homônimos no OpenAlex (Deivid C. Rodrigues, Deivid Ribeiro Rodrigues/UFRGS) não têm ligação comprovada. |
| C184 | Eliezer Camargo Flores | 1 | 2025 | Universidade Federal do Pampa (UNIPAMPA) | 2025 | Alegrete, RS, Brasil | Situação atual não verificada em fonte própria; campus Alegrete presumido. O perfil do OpenAlex agrega um texto de 2012 sobre estresse acadêmico que deve ser de homônimo. |
| C185 | FL da Silva | 1 | 2005 | desconhecida | 2005 |  | Só iniciais; nome completo e identidade não confirmados. |
| C186 | Fábio Andrade Botelho | 1 | 2013 | Universidade de Lisboa, LaSIGE (Laboratório de Sistemas Informáticos de Grande Escala) | 2016 |  | Trabalhou no controlador SDN tolerante a falhas (SMaRtLight); destino posterior a 2016 desconhecido, provavelmente indústria. |
| C188 | Fernando Flora | 1 | 2019 | Universidade Federal do Pampa (UNIPAMPA) | 2019 |  | O perfil OpenAlex inclui um artigo médico de 2023 (Luanda Medical Center), certamente homônimo. |
| C191 | GEO Sena | 1 | sem ano | Instituto Educacional Osvaldo Aranha (Alegrete, RS), segundo o título do trabalho |  |  | Só iniciais; identidade não confirmada. |
| C192 | GJ da Silva | 1 | sem ano | desconhecida |  |  | Nome completo não identificado (só iniciais GJ da Silva). |
| C195 | Rodrigo Godinho | 1 | 2025 | desconhecida | 2025 |  | O nome aparece invertido no OpenAlex ("Godinho Rodrigo"); o nome provável é Rodrigo Godinho. Identidade e afiliação não confirmadas. |
| C197 | HAM da Silva | 1 | sem ano | Provavelmente região de Santa Maria, RS (por volta de 2005) | 2005 |  | Não foi possível identificar o nome completo; coautor do mesmo trabalho de JCD Lima. |
| C198 | Hans-Ulrich Heiß | 1 | 2015 | Technische Universität Berlin (TU Berlin) e Aalborg University (Aalborg Centre for PBL) | 2024 |  | Professor de Kommunikations- und Betriebssysteme na TU Berlin; possivelmente já emérito, com atuação em educação em engenharia junto a Aalborg (Dinamarca). Situação atual não verificada (limite de buscas). |
| C202 | Iara Augustin | 1 | 2005 | Universidade Federal de Santa Maria (UFSM) | 2020 | Santa Maria, RS, Brasil | Identificação de 'I Augustin' como Iara Augustin é inferida (projeto PDSCE da UFSM). Sem publicações desde 2020; pode estar aposentada. |
| C208 | Kalian Pereira Guerra | 1 | 2025 | Universidade Federal do Rio Grande do Sul (UFRGS) | 2025 | Porto Alegre, RS, Brasil | Sem perfil público localizado (ORCID, Lattes ou LinkedIn). |
| C209 | Bráulio Lívio Dias Cavalcante Junior | 1 | 2018 | Universidade Federal de Sergipe (UFS), mestrado em Ciência da Computação | 2018 |  | Nome completo identificado pela dissertação correspondente ao artigo do ISCC 2018; paradeiro atual não encontrado. |
| C211 | Leonardo Karling Sonco | 1 | 2024 | Universidade Federal do Pampa (UNIPAMPA) | 2024 |  | Nenhuma fonte após 2024 localizada. |
| C212 | Lucas Antunes | 1 | 2019 | UNIPAMPA (Alegrete) | 2019 |  | O OpenAlex funde este autor com 'Lucas Gambogi Antunes' (ORCID 0000-0002-9546-7724), que publica em medicina em Minas Gerais; é quase certamente um homônimo, por isso o ORCID não foi adotado. Nome completo não confirmado. |
| C213 | Lucas Ferreira Soares | 1 | 2024 | Universidade Federal do Pampa (UNIPAMPA) | 2024 |  | Situação atual não identificada. |
| C215 | Luiz Guilherme Fritsch | 1 | 2019 | Universidade Federal do Pampa (UNIPAMPA) | 2021 |  | Provável egresso da UNIPAMPA; destino atual não identificado. |
| C218 | Marcelino Garcia | 1 | 2024 | Universidade Federal do Pampa (UNIPAMPA), aluno | 2024 |  | Sem evidência de 2025 ou 2026; campus e nível não confirmados. |
| C224 | Michael Martins | 1 | 2024 | Universidade Federal do Pampa (UNIPAMPA) | 2024 |  | Nome comum; sem perfil identificável após 2024. |
| C228 | Murray Evangelista de Souza | 1 | 2026 | desconhecida | 2026 |  | Afiliação não encontrada em nenhuma fonte acessada. |
| C229 | Márcio Vinissius Fernandes Furtado | 1 | 2011 | Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA | 2011 |  | Não pesquisado na web (cota de buscas esgotada); só a afiliação da época é conhecida. |
| C230 | Mário C. Peixoto | 1 | 2024 | TIS Tech | 2024 |  | Nome completo e localização da empresa não identificados. |
| C234 | Nícolas Naves R. Faria | 1 | 2024 | Universidade Federal do Pampa (UNIPAMPA) | 2024 |  | Sobrenome do meio abreviado (R.) não identificado. |
| C235 | PC Júnior | 1 | sem ano | provavelmente UNIPAMPA, NTIC (por volta de 2010 e 2011) |  |  | Identidade não confirmada. |
| C237 | Pablo Viegas | 1 | 2020 | Universidade Federal do Pampa (UNIPAMPA), Alegrete, RS | 2021 |  | Situação atual não confirmada. |
| C239 | Pedro de Moura Garcia | 1 | 2016 | Universidade Federal de Santa Maria (UFSM) | 2018 |  | Ex-aluno da UNIPAMPA (Bagé) que seguiu para a UFSM em 2018; situação atual não encontrada. |
| C245 | R Souza | 1 | sem ano | desconhecida |  |  | Nome completo não identificado (só R Souza). |
| C246 | Régio Antônio Michelin | 1 | sem ano | não identificada com segurança (obras de 2022 em blockchain e IoT) | 2022 |  | 'RA Michelin' associado ao minicurso 'Introdução a Blockchain'; acentuação do nome e afiliação atual a confirmar. |
| C248 | RF da Silva | 1 | sem ano | desconhecida |  |  | Só iniciais; nome completo não identificado. |
| C249 | RR Gonçalves | 1 | sem ano | desconhecida |  |  | Identidade não confirmada. |
| C258 | Roberto Vasconcelos Melo | 1 | 2021 | Universidade Federal de Sergipe (UFS) | 2021 |  | Situação atual desconhecida. |
| C260 | Rodrigo Barbosa | 1 | 2019 | Universidade Federal do Pampa (UNIPAMPA) | 2019 |  | O OpenAlex funde este autor com Rodrigo Nacif Barbosa (ORCID 0000-0002-2675-608X, médico da Unimed Belo Horizonte), o que parece homônimo; não usar esse ORCID sem confirmação. |
| C264 | Sandro Oliveira | 1 | 2021 | Universidade Federal do Pampa (UNIPAMPA) | 2021 |  | O perfil OpenAlex A5044974166 (Universidade Federal do Pará) parece ser homônimo. Situação atual não identificada. |
| C265 | Santiago Pereira | 1 | 2024 | Universidade Federal do Pampa (UNIPAMPA), PPGES (mestrando) | 2024 |  | Possivelmente reside em Bagé (cidade do vínculo no ORCID). Nome completo não confirmado. |
| C267 | Siamak Azodolmolky | 1 | 2014 | Gesellschaft für wissenschaftliche Datenverarbeitung mbH Göttingen (GWDG) | 2014 |  | Aparentemente deixou a pesquisa acadêmica após 2014; destino atual não verificado. |
| C270 | Soila Pertet Kavulya | 1 | 2013 | Carnegie Mellon University (doutorado concluído em 2013) | 2013 |  | Publica também como Soila P. Kavulya. Queniana, graduada pela University of Nairobi. Cidade na Intel não identificada; país presumido pela sede. |
| C272 | T. Fiorezze | 1 | 2003 | desconhecida | 2003 |  | Nome completo e afiliação não identificados. |
| C274 | TFBM Ribeiro | 1 | sem ano | desconhecida |  |  | Nome completo não identificado; sem registro no OpenAlex. Ano zero indica ano desconhecido. |
| C277 | Vitor Emanuel Batista | 1 | 2023 | Universidade do Estado de Santa Catarina (UDESC), PPGCAP | 2025 | Joinville, SC, Brasil | Pode ter concluído o mestrado depois de 2025; situação em 2026 não confirmada. |
| C279 | Washington L. M. F. Junior | 1 | 2022 | Universidade Federal do Pampa (UNIPAMPA), Alegrete, RS | 2022 |  | Nome completo por extenso não identificado. |
| C281 | Yusef Mahatma Henchenski Gidrão | 1 | 2011 | Núcleo de Tecnologia da Informação e Comunicação (NTIC) da UNIPAMPA | 2011 |  | Não pesquisado na web (cota de buscas esgotada); só a afiliação da época é conhecida. |

## Limitações

- **Cotas de busca esgotadas.** A cota de buscas na web da sessão (200 buscas, compartilhada entre os agentes) esgotou-se no meio dos lotes, e a cota diária gratuita do OpenAlex também acabou. Depois disso, os agentes usaram só o ORCID, o GitHub e páginas acessadas diretamente. Parte dos não confirmados, sobretudo ex-alunos com nomes comuns, provavelmente se resolve numa segunda rodada com cotas renovadas.
- **Lattes e LinkedIn** não foram consultados diretamente (o Lattes bloqueia acesso automatizado e o LinkedIn exige login); só entraram resultados de busca que os citavam.
- **Google Scholar.** As páginas de detalhe foram bloqueadas; nomes só com iniciais dos anos 2000 continuam sem identificação. Uma lista de autores (relatório técnico SecFuNet, 2014) segue incompleta.
- **Homônimos.** O OpenAlex mistura homônimos em vários perfis e atribuiu ORCIDs errados (Ramon Fontes, Rodrigo Machado, Bruno Ferreira, Carlos Silva, Alexandre Andrade, Xiwei Xu, Lucas Antunes); esses ORCIDs foram descartados. Ainda assim, identificações marcadas como "inferidas" ou "hipótese" nas observações devem ser conferidas por quem conhece as pessoas.
- **Nomes inferidos.** Algumas expansões de iniciais (por exemplo, "GZ" para Gustavo Zanini Kantorski e "RA" para Régio Antônio Michelin) e alguns sobrenomes foram inferidos pelo contexto e estão registrados como tais nas observações.
- **Cidade de trabalho remoto.** Para empresas, quando a cidade de trabalho não aparece, registrou-se a sede (por exemplo, Viasat em Carlsbad, EUA), com aviso nas observações.
- **Ano de 2027.** Dois trabalhos em avaliação (AINA 2027) foram registrados como 2026, ano da submissão.

## Arquivos e como regenerar

- `publicacoes.csv`: uma linha por publicação deduplicada (título, ano, veículo, tipo, DOI ou URL, autores com nomes canônicos separados por ponto e vírgula, fontes e observações).
- `colaboradores.csv`: uma linha por coautor, com todos os campos (variantes, IDs, afiliação da época e atual, local, coordenadas, situação, evidência, confiança e publicações conjuntas).
- `colaboradores.json`: os mesmos dados, mais `autor_central` (Alegrete), `totais`, `cidades` (um marcador por cidade, com coordenadas, contagens e a lista de colaboradores) e `paises`, prontos para desenhar o mapa.
- `dados/`: fontes brutas, ajustes manuais (`ajustes.json`), entradas e saídas dos lotes de pesquisa e cache de geocodificação.
- `scripts/`: `consolida.py base` (fontes para publicações e coautores), `finaliza.py` (junção com a pesquisa, geocodificação e entregáveis) e `relatorio.py` (este relatório).
