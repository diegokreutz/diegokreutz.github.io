# Colaboradores de Diego Kreutz: publicações e onde estão hoje

Levantamento de dezembro de 2026. Base para o mapa interativo de colaboradores do site pessoal de Diego Kreutz (UNIPAMPA, Alegrete, RS).

## Resumo

- **{{n_publicacoes}} publicações** deduplicadas, de 2001 a 2026 (mais dois trabalhos em avaliação para 2027), reunindo Google Scholar, OpenAlex, DBLP, ORCID e a página de publicações do site.
- **{{n_colaboradores}} coautores** distintos, depois de normalizar e agrupar as variantes de nome.
- **{{n_confirmados}} coautores com afiliação atual confirmada** e {{n_nao_confirmados}} não confirmados (com a última afiliação conhecida registrada).
- **{{n_no_mapa}} coautores com coordenadas**, em {{n_cidades}} cidades de {{n_paises}} países. Entre eles há alguns não confirmados com hipótese de local; o arquivo `colaboradores.json` traz os campos `confirmado` e `confianca` para que o mapa possa filtrá-los.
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

{{tabela_tipos}}

{{tabela_fontes}}

{{tabela_decadas}}

Das {{n_publicacoes}} publicações, {{n_so_scholar}} aparecem só no Google Scholar (sobretudo trabalhos dos anos 2000 em eventos regionais, relatórios técnicos e minicursos) e {{n_sem_coautoria}} não entram na contagem de coautoria (ver Metodologia). "Não informado" no tipo indica itens do Scholar sem veículo identificável.

## Coautores ordenados por publicações conjuntas

A coluna "Afiliação atual" mostra a instituição ou empresa confirmada. Para os não confirmados, mostra a última afiliação conhecida e o ano. A contagem de publicações considera as {{n_publicacoes}} publicações deduplicadas, exceto as seis fora da contagem de coautoria.

{{tabela_confianca}}

{{tabela_coautores}}

## Onde estão hoje

As tabelas abaixo consideram apenas os coautores com afiliação atual confirmada.

### Por país

{{paises}}

### Por cidade

"Cidade não identificada" reúne quem trabalha em empresa sem cidade pública de trabalho (por exemplo, consultoria própria ou atuação remota).

{{cidades}}

### Por instituição

{{instituicoes}}

### Por situação (todos os coautores)

{{situacao}}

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

{{tabela_nao_confirmados}}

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
