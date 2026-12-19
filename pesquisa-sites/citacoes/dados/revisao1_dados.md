# Revisão 1 dos dados do levantamento de citações

Data: 18/12/2026.

## Base da conferência

Os números abaixo vêm de uma cópia congelada de `dados/brutos/` (61 arquivos do Semantic Scholar, contra 48 quando a revisão começou) consolidada com o próprio `consolida.py --parcial` numa pasta separada, para não mexer nas saídas do projeto. Por isso os totais diferem um pouco do `citacoes.json` atual do projeto (7.383 citantes na cópia, 7.378 no projeto; 129 e 125 autocitações). Nenhum arquivo do projeto foi alterado além deste relatório. As consultas externas foram poucas: 16 DOIs no Crossref para estimar falsos positivos do OpenAlex.

Os totais foram recalculados por um script independente (lê os brutos e refaz a fusão das três fontes, a deduplicação, a autocitação e as somas). Todos os 23 indicadores de `totais` batem, exceto quatro diferenças pequenas que são explicadas por defeitos descritos abaixo (2 citantes a mais no recálculo, 1 relação, 3 autores, 1 instituição). A aritmética está certa; os problemas estão nas regras de fusão, de filtragem e de atribuição.

## Problemas, em ordem de gravidade

### 1. (Alta) Citantes falsos do Semantic Scholar em ANCHOR

O DOI de ANCHOR (`W2963097227`, 10.1145/3301305) resolve no Semantic Scholar para um registro com título "ANCHOR" e 64 citações, quase todas de outros trabalhos com a palavra "anchor" ou sem relação nenhuma ("The Platforms of Podcasting", "Review of Wave Energy Converter and Design of Mooring System", "Mask DINO", "Strategic nutritional enhancement in Rabi Pulses"). Só 6 das 64 coincidem com citantes do OpenAlex ou do OpenCitations. As outras 58 entram no catálogo como "só Semantic Scholar".

Impacto: ANCHOR aparece com 83 citantes diretos, 1.798 indiretas e h dos citantes 17; sem os 58 falsos, são 25 diretos, 395 indiretas e h 10. No total geral, `so_s2` cai de 173 para 115, `citantes` de 7.383 para 7.325, `indiretas_soma` perde 1.403, o h global cai de 195 para 194 e os citantes com 100 ou mais citações caem de 427 para 424. Os 58 também acrescentam autores e veículos ao catálogo (inclusive "Journal of Business and Social Review in Emerging Economies").

Correção sugerida em `consolida.py` (bloco do Semantic Scholar): antes de aceitar os citantes de uma obra, medir a sobreposição com o que o OpenAlex e o OpenCitations já trazem; se a obra tem 10 ou mais citantes no S2 e menos de 30% deles coincidem, descartar os citantes exclusivos do S2 daquela obra e registrar o caso. Em `coleta.py::_s2_id`, conferir que o título devolvido pelo S2 bate com o título da obra (`chave_titulo` igual ou razão de semelhança acima de 0,9) antes de aceitar o `paperId` obtido pelo DOI.

```python
conhecidos = {c.doi for c in citantes.values() if g in c.obras_dk and c.doi} | {chave_titulo(c.titulo) for c in citantes.values() if g in c.obras_dk}
casam = sum(1 for b in lista if ((b.get("externalIds") or {}).get("DOI") or "").lower() in conhecidos or chave_titulo(b.get("title")) in conhecidos)
so_s2_confiavel = len(lista) < 10 or casam / len(lista) >= 0.3
```

### 2. (Alta) Citações indiretas infladas pela autocitação do survey

O survey (`W2040340473`, 6.438 citações no OpenAlex) cita cinco outros trabalhos de Diego Kreutz e por isso entra como citante deles. Com isso, as 6.438 citações do survey passam a contar como "indiretas" desses trabalhos. No `impacto_obras.csv`: `W2067297165` (Identity Providers-as-a-Service) tem 6.481 indiretas, das quais 6.478 (100%) vêm de autocitações; `W1993639090` 6.502 de 6.720 (97%); `W56784544` 6.476 de 7.218 (90%); `W1984609181` 6.476 de 9.413 (69%); `W2067551786` 6.586 de 43.603 (15%). Somando todas as obras, 33.520 das 253.737 indiretas por obra (13%) vêm de autocitações. Não existe coluna sem autocitação por obra.

A contagem distinta de segunda geração (`indiretas_distintas` = 117.522) tem o mesmo vício: os lotes incluem 79 trabalhos de Diego que aparecem como citantes, entre eles o survey (lote 2). Resultado: a segunda geração contém 102 trabalhos do próprio Diego e 6.913 trabalhos que já são citantes diretos (todos os 6.401 citantes de obras de Diego presentes nos lotes caem aí). Excluindo obras de Diego e citantes de primeira geração, a contagem distinta fica em 110.600 (6% a menos). A soma geral já tem a versão sem autocitação (203.833), mas a distinta não.

Correções sugeridas:

- `coleta.py::tarefa_planeja`: não colocar nos lotes as obras de Diego nem os citantes com autor em `AUTORES_DK` (gerar também um lote separado com os autocitantes, se quiser as duas medidas).
- `consolida.py::carrega`: `segunda -= ids_obras_dk | ids_de_todos_os_citantes` (incluindo `ids_extra`), publicando as duas medidas com nomes claros.
- `consolida.py::agrega`: acrescentar em cada obra `"indiretas_sem_auto": sum(c.citacoes for c in lista if not c.auto)` e `"h_citantes_sem_auto"`, e usar essas colunas no relatório e no site.

### 3. (Média-alta) Contagens do Google Scholar por obra erradas

Em `agrega`, `sch = {chave_titulo(i["titulo"]): i["citacoes"] ...}` sobrescreve itens com o mesmo título. O perfil tem 14 títulos repetidos (o Scholar costuma ter uma versão com citações e outra com 0), e em 10 deles o valor que fica é o menor. Exemplos: "Analyzing the Performance of the Inter-Blockchain Communication Protocol" sai com 0 em vez de 45; "Assessing the Impact of Post-Quantum Digital Signature Algorithms on Blockchains" com 0 em vez de 29; MalDataGen e "Exploiting Latent Space Discontinuities" com 0 em vez de 5. São 100 citações do Scholar perdidas na coluna `google_scholar`.

Além disso, 32 itens do Scholar com 151 citações não casam com nenhuma obra. Parte é defeito de leitura em `coleta.py::tarefa_scholar`: títulos com entidades HTML (`Monero&#8217;s`, `cyber&#8211;physical`) e com texto corrompido por dupla decodificação ("Introdução Ã s tecnologias", "SoluÃ § Ã£ o"). Outra parte são trabalhos de Diego que não estão no OpenAlex: "Sec-mon: An architecture for monitoring and controlling security service level agreements" (2006, 10 citações), "Trustworthy and resilient authentication service architectures" (2014, 9), "Architecture components for resilient networks" (2013, 9), "O vigia dos vigias: um serviço radius resiliente" (2012, 8), "Defining metrics to Sec-SLA agreements" (2007, 6), "Arquitetura e administração de aglomerados" (2003, 6).

Correções sugeridas: em `agrega`, acumular com `sch[k] = max(sch.get(k, 0), i["citacoes"])` (ou somar, se as versões forem de fato distintas); em `tarefa_scholar`, aplicar `html.unescape` ao título e decodificar a página como UTF-8 sem cair para latin-1 (se precisar, `texto.encode("latin-1").decode("utf-8")` para reparar). Listar à parte os itens do Scholar sem obra correspondente, porque indicam lacunas do OpenAlex na lista de obras.

### 4. (Média) Semantic Scholar: registro errado do survey e casamento por título vazio

O DOI do survey resolve no Semantic Scholar para um registro com só 53 citações (o S2 mantém o trabalho em mais de um registro). A coluna `semantic_scholar` do survey fica em 53, e a taxa de confirmação dos citantes do OpenAlex pelo S2 nessa obra é de 1%. Não é falta de dados do OpenAlex, é escolha do registro errado. Correção em `coleta.py::_s2_id`: consultar também a busca por título e o identificador arXiv, e ficar com o candidato de título igual que tiver mais citações.

Em `consolida.py`, `por_titulo` é montado com `chave_titulo(c.titulo)` sem exigir tamanho mínimo. Títulos em alfabetos não latinos viram chave vazia, e qualquer citante do S2 com título em coreano, chinês ou russo casa com o primeiro citante de chave vazia. Casos reais: o S2 "소프트웨어 정의 네트워킹" (2018) foi fundido com o japonês "ブロックチェーン間の相互運用性..." (`W7163790336`, 2025), e "软件定义网络（SDN）研究进展" (2015) com o russo "Павлов А.В. Средство определения..." (`W2516459709`). Perdem-se 2 citantes e 1 relação, e as obras citadas se misturam. Correção:

```python
por_titulo = {k: c for c in citantes.values() if len(k := chave_titulo(c.titulo)) >= 20}
...
k = chave_titulo(novo.titulo)
alvo = alvo or (por_titulo.get(k) if len(k) >= 20 else None)
```

### 5. (Média) Deduplicação dos citantes: fusões indevidas e duplicatas que sobram

A fusão final é só por título normalizado com 20 ou mais caracteres. Isso junta trabalhos diferentes com títulos genéricos. Fusões indevidas encontradas (autores sem nenhum sobrenome em comum): `W2945210188` + `W2593318768` ("Software Defined Networking", Eissa e Bozed 2019 contra Robertazzi 2017); `W2890728045` + `W2904937981` ("Software-Defined Network Security", Demirpolat contra Dawoud); `W2890766267` + `W4394721379` ("Software-Defined Networks", Rischke 2018 contra Amanowicz 2024); `W4394698969` + `W7161175008` ("Toward Automated Attack Discovery in SDN Controllers...", Yuan 2024 contra Johar 2026); `W7219353418` + `W7222835586`; `W4409729289` + `W4409729217`. São cerca de 6 citantes a menos do que deveria, e o registro que sobra fica com autores e instituições de um só deles.

Na direção contrária, sobram duplicatas que o título exato não pega (ligadura perdida, "A novel" contra "Novel", sufixo "(Full Version)", caixa e hífen): `W2184188941` e o S2 `bde2a204...` (Inter-flow consistency); `W4394832493` ("Dened") e o S2 `a376acc8...`; `W4311057306` e o S2 `db12e41b...`; `W4200123991` e o S2 `bfb39695...` ("(GNH)"); `W3012328682` e o S2 `0189b8f5...`; `W2063243432` e `W2053650297` (Byzantine-Resilient Secure SDN); `W2981785382` e `W2964030920` ("(Full Version)"); `W3043546341` e `W3025518094` (AdamMC); `W2276150882` e `W1899037986`; `W7199326499`, `W7210028453` e `W4409729289` ("Current directions of development..."); além das versões de trabalhos do próprio Diego (o S2 `3a84a402...` e `W4283216105`; `W4205116838` e `W4283215071`; `W3164308386` e `W4287828339`). São de 15 a 20 registros a mais, cerca de 0,25% dos citantes. Não há DOI repetido entre os citantes finais.

Correção sugerida: trocar a fusão por união por DOI e por título (com a chave robusta do item 6), aceitando a fusão por título só quando houver ao menos um sobrenome de autor em comum ou, sem autores, quando os anos diferirem em no máximo 2; e acrescentar uma passada de títulos quase iguais (razão de semelhança de 0,95 ou mais, ou um título prefixo do outro com mais de 40 caracteres) com a mesma exigência de sobrenome em comum.

### 6. (Média) Agrupamento das obras de Diego

Não encontrei homônimos: conferi à mão os casos que pareciam fora da linha de pesquisa (detecção da fóvea no SIBGRAPI 2016, gestão de recursos em sistemas embarcados de 2006, AICCSA 2014, elasticidade em HPC, compressão de sinais clínicos de 2026, livro UniHacker), e em todos a afiliação declarada é de Diego (UNIPAMPA, UFSC, LaSIGE, SnT). Há, porém, um terceiro perfil de Diego no OpenAlex, `A5169398124` ("Diego Kreutz", sem ORCID), que aparece como autor do citante `W7252540833` (Minicursos do SBSeg 2026). Obras ligadas só a esse perfil não entram em `obras_oa.json`.

O agrupamento por título exato tem uma falha concreta: títulos com "ı́" (i sem ponto seguido de acento agudo, como sai do PDF da REABTIC) perdem a letra na normalização. "Empı́rico" vira "emp rico" e "Estatı́sticas" vira "estat sticas", e três pares não se juntam: `W4206335477` + `W4283216105`, `W4206263062` + `W4283209481`, `W4205116838` + `W4283215071`. Com a chave corrigida, `obras_dk_grupos` passa de 255 para 252. Como as versões da revista têm 0 citações no OpenAlex, as contagens por obra não mudam, mas o catálogo e o site mostram essas versões como trabalhos separados e duas delas aparecem como "citantes" (autocitações duplicadas).

Outros pares são a mesma obra em outra forma e pedem decisão (regra de sufixo ou tabela manual): versão estendida na REABTIC com o mesmo título e o sufixo "(versão estendida)" (`W3165227688` + `W3033968584`: 27 e 3 citantes, união 29; `W3164308386` + `W4287828339`); cópia no Zenodo (`W2897714903` + `W4394040601`, "... - Dkreutz Data"); artigo da Cutter com e sem o prefixo "Software-Defined Networks:" (`W2903214568` + `W2262588981`); tradução do mesmo artigo de 2012 (`W1589614238` + `W2334362560`: 2 e 4 citantes, união 6). Os artefatos no Zenodo com "(research artifact)" e os pares SBSeg/arXiv de 2026 estão separados corretamente se a intenção for contar só o artigo.

Correção sugerida em `chave_titulo` (os dois scripts):

```python
def chave_titulo(titulo: str) -> str:
    t = html.unescape(re.sub(r"<[^>]+>", " ", titulo or "")).replace("\u0131", "i")
    t = re.sub(r"\((vers[aã]o estendida|extended version|full version)\)\s*$", "", t, flags=re.I)
    sem = unicodedata.normalize("NFKD", t)
    sem = "".join(c for c in sem if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", " ", sem).strip()
```

E um arquivo `dados/grupos_manuais.json` (pares de IDs a juntar) lido em `carrega`, para traduções e cópias com título diferente. Acrescentar `A5169398124` em `AUTORES_DK` nos dois scripts, depois de conferir o perfil.

### 7. (Média) Registros que não são trabalhos citantes

Entre os citantes finais há 5 registros `paratext` sem título (`W4245533080`, `W4409273521`, `W4414848923`, `W7125710725`, `W7165113808`), 4 `paratext` intitulados "Bibliography" ou "References" (`W4248931644`, `W4311657469`, `W4242244913`, `W4241619252`), 1 `peer-review` ("Peer Review Report For: ...", `W4416639955`) e o `paratext` "CYBERWARFARE: INTELLIGENCE, DEFENSE AND OFFENSIVE SECURITY" (`W4399382301`, de 2024, citando um trabalho de 2025). Há também cerca de 14 registros de volume inteiro (anais, minicursos e proceedings como livro) que repetem as citações dos capítulos ou artigos que contêm: por exemplo "Anais do IV Colóquio em Blockchain e Web Descentralizada (CBlockchain 2026)" (`W7172383886`), que soma com o próprio artigo `W7172406922`; "Anais Estendidos do XLIV SBRC" (`W7164921242`, 5 obras); "Minicursos do SBSeg 2026" (`W7252540833`, 9 obras); "Proceedings" (`W7159805083`); "Proceedings of ICWMC 2016" (`W3198416416`). E um falso positivo vindo de um volume agregado: "Osteopathic treatment of temporomandibular joint dysfunction" (DOI 10.61929/viti.mnpk.4.2026) citando o trabalho de criptografia pós-quântica. São cerca de 25 registros, quase todos com 0 citações, mas inflam `citantes`, `relacoes` e os veículos.

Correção sugerida em `carrega`, logo após montar cada `Citante`: descartar `tipo in {"paratext", "peer-review", "erratum", "retraction"}` e títulos vazios ou na lista (`front matter`, `back matter`, `index`, `table of contents`, `bibliography`, `references`, `editorial board`, `untitled`); marcar (e não contar nos totais) registros `book` cujo título começa com "Anais", "Proceedings", "Minicursos" ou "Actas", e contar quantos foram descartados em `totais`.

### 8. (Média) Autocitação, Diego entre os autores citantes e citação por coautor

A autocitação está correta nos dados atuais: os 129 marcados têm "Kreutz" entre os autores, nenhum citante com Diego entre os autores ficou sem marca (o único "Kreutz" não marcado é Márcio Kreutz, UFRN, corretamente), e os 126 citantes que são obras de Diego estão todos marcados. A regra por nome, porém, é frágil: só aceita "diego kreutz", "diego luis kreutz", "d kreutz" e "diego l kreutz". "D. L. Kreutz" (forma usada pelo próprio OpenAlex em 2006), "Kreutz, D." e "Kreutz Diego" não seriam reconhecidos se viessem sem ID (do S2 ou do Crossref).

O problema visível é outro: Diego aparece três vezes em `autores_citantes.csv` e no site, porque `agrega` só pula autores cujo ID está em `AUTORES_DK`: "Diego Kreutz" sem ID (8 trabalhos), `A5169398124` "Diego Kreutz" (1 trabalho, 9 obras) e "Diego Luis Kreutz" sem ID (1). O mesmo vale para a contagem `autores` de cada obra.

A citação por coautor usa só os IDs do OpenAlex da lista de colaboradores. Ficam de fora 54 coautores sem ID e todos os citantes do S2 e do Crossref (que não têm ID de autor). Comparando nomes e variantes da lista de colaboradores com os autores dos citantes não marcados, aparecem mais 20 citações de coautores (por exemplo Altair Olivo Santin em 3, Amanda Meincke Melo em 3, Ramon dos Reis Fontes em 2, Rodrigo da Rosa Righi em 2 trabalhos do S2, Alysson Bessani e Fernando Ramos em capítulos do S2). `citacoes_coautores` passaria de 168 para cerca de 188 (+12%).

Correção sugerida: uma única função para "é Diego", usada em `Citante.auto` e em `agrega` (no laço de autores e na contagem por obra):

```python
ORCID_DK = "0000-0003-0830-0238"
AUTORES_DK = {"A5088960174", "A5085770334", "A5169398124"}
def eh_diego(a: dict) -> bool:
    n = chave_nome(a.get("nome", "")).split()
    return a.get("id") in AUTORES_DK or ORCID_DK in (a.get("orcid") or "") or ("kreutz" in n and (n[0] in ("d", "diego") or n[-1] in ("d", "diego")))
```

Para coautores, carregar também os nomes e as variantes de `colaboradores.json` (normalizados com `chave_nome`) e marcar `coautoria` quando o ID ou o nome bater.

### 9. (Média-baixa) Classificação e duplicação de veículos

A classe do veículo é a do primeiro citante que o registra (`setdefault` em `agrega`), e citantes do tipo `dissertation` impõem "tese ou dissertação" ao veículo. Resultado: 23 repositórios com artigos e anais aparecem como "tese ou dissertação", entre eles HAL (9 dissertações, 9 artigos de evento, 6 relatórios, 4 preprints), UPCommons, Ghent University Academic Bibliography e LA Referencia. Correção: a classe do veículo deve vir só da fonte (`classifica_veiculo(fonte, "")`), e o tipo "tese ou dissertação" deve ser atributo do citante, não do veículo.

Na amostra de 60 veículos (15 de cada faixa: 20 primeiros, 21 a 200, 201 a 800 e o resto) a classificação está certa em 53. Erros: "Proceedings of Telecommunication Universities" e "Proceedings of the Technical University of Sofia" são periódicos e saem como conferência; "EAI/Springer Innovations in Communication and Computing" é série de livros e sai como conferência (está em `SERIE_DE_ANAIS`); "bioRxiv" (via S2) sai como periódico; "Open Repository and Bibliography (University of Luxembourg)" sai como tese. Fora da amostra, todos os 12 veículos que o OpenAlex registra como periódico e que viram conferência pelo nome foram conferidos: os anais da SBC, "Materials Today: Proceedings", LIPIcs e EPTCS estão certos como conferência; "Journal of The Colloquium for Information Systems Security Education" é periódico. Os anais da SBC, as séries LNCS, CCIS e LNNS e a Procedia Computer Science estão como conferência, o que é razoável.

Duplicatas de veículo: os do S2 ganham ID próprio (`S2V:`) e não se juntam aos do OpenAlex. Há 17 pares com o mesmo nome normalizado (por exemplo "IEEE Communications Surveys & Tutorials" com 90 e "IEEE Communications Surveys and Tutorials" com 1; "Security and Communication Networks", "China Communications", "Energies", "Sustainability", "NDSS"), "arXiv" (125) e "arXiv.org" (6), e 4 abreviações do S2 ("Comput. Networks", "Secur. Commun. Networks", "Int. J. Distributed Sens. Networks", "Ad Hoc Sens. Wirel. Networks"). O impacto é pequeno (cerca de 25 veículos a mais e 40 trabalhos no veículo errado), mas aparece nas listas.

Correção: ao converter um citante do S2, procurar o veículo do OpenAlex pelo nome normalizado (com "&" trocado por "and") ou pelo ISSN de `publicationVenue.issn`; manter um pequeno dicionário de abreviações; tratar "arxiv" em qualquer grafia como o mesmo repositório; colocar "Proceedings of (the )?(Telecommunication Universities|Technical University)" e nomes começando com "Journal" na regra de periódico antes de `PALAVRAS_EVENTO`; tirar "eai/springer innovations" de `SERIE_DE_ANAIS`. Também vale dizer no relatório que `conferencias` e `periodicos` em `totais` contam veículos, não trabalhos (2.652 trabalhos em conferências e 3.212 em periódicos).

### 10. (Baixa) Instituições, cidades e países

Consistentes: 127 países em `totais`, em `paises_citantes.csv`, em `citacoes.json` e em `citations/dados.js` (cujos `totais` são idênticos aos do `citacoes.json`); nenhum código inválido ou sem nome em português; as contagens por país do CSV batem com o recálculo; todas as 3.254 instituições têm cidade e coordenadas. Pontos a corrigir:

- 594 citantes (8,0%) não têm nenhuma afiliação nem país: 412 vêm do OpenAlex sem afiliação reconhecida e 182 vêm só do S2, do OpenCitations ou do Crossref. Outros 155 têm país mas nenhuma instituição. Ao todo, 749 citantes (10,1%) não aparecem no mapa de instituições.
- O Camboja (KH) não tem centro no `dados.js` (`lat` nulo), porque nenhuma instituição do país tem coordenadas; o mapa não o mostra. Usar um centroide do país como reserva.
- Cidades duplicadas com grafias diferentes, porque a chave é o nome: Duhok e Dihok (IQ, 0,1 km), Sonīpat e Sonipat (IN), Cergy-Pontoise e Cergy, Évry-Courcouronnes e Évry, Jilin City e Jilin, Santiago de Cali e Cali, Belval e Belvaux (LU). Usar `geo.geonames_city_id` como chave da cidade.
- O laço de autores em `agrega` pula Diego antes de registrar as instituições, mas `c.instituicoes` e `c.paises` incluem as dele; nas autocitações o Brasil ganha 115 trabalhos, Portugal 9, Luxemburgo 8 e a Austrália 7. Convém publicar os países também sem autocitação.
- A instituição `I23906160` entra ou não conforme a ordem de fusão das versões (o recálculo independente dá 3.253): quando duas versões se fundem, as afiliações de uma delas são descartadas se a outra já tiver alguma. Juntar as duas em vez de substituir.

### 11. (Baixa) Completude, anos e confirmação dos citantes do OpenAlex

Não há truncamento na coleta do OpenAlex: os arquivos de citantes somam 7.843 pares para 8.202 citações declaradas (`cited_by_count`), e as diferenças (survey 6.139 contra 6.438; HotSDN 808 contra 842) são do próprio OpenAlex, cujo filtro `cites:` devolve menos que a contagem. Nenhum arquivo tem ID repetido.

Anos: 6 pares com citante anterior à obra, todos explicáveis por versão anterior (ANCHOR tinha preprint em 2017; `W7116973647` é de Diego) ou pelo volume `W4399382301` do item 7; 9 citantes sem ano; `W7252479148` com ano 2027; e um laço, `W4403757841`, que aparece citando a si mesmo.

Confirmação por outra fonte: nas 142 obras com DOI, o OpenCitations confirma 60,6% dos pares do OpenAlex; nas 40 obras que têm também o S2, 66,4% são confirmados por ao menos uma fonte. A taxa por obra varia muito: 86% em HotSDN e em "On the Feasibility...", 64% no survey, 0% em "Assessing the Impact of Post-Quantum..." (33 citantes, nenhum no OpenCitations, porque são quase todos de 2026) e em "Software-Defined Networks: On The Road..." (DOI do Zenodo, fora do índice). A falta de confirmação vem quase toda de cobertura: 703 citantes não têm DOI (teses, repositórios) e muitos DOIs da SBC não depositam referências. Numa amostra de 16 pares não confirmados com DOI, 5 tinham referências depositadas no Crossref e os 5 citam de fato a obra (3 pelo DOI, 2 pelo texto da referência); os outros 11 não têm referências depositadas ou o DOI não é do Crossref. Não há sinal de taxa relevante de falsos positivos do OpenAlex fora dos casos do item 7.

### 12. (Baixa) Lotes de citações indiretas

Os 113 lotes têm 5.640 IDs distintos e todos têm arquivo. Nenhum lote ficou abaixo do esperado (em todos, o número de trabalhos distintos é pelo menos 90% das citações do citante mais citado do lote e no máximo a soma das citações do lote). Nenhum lote passou de 10 mil resultados: o maior é o lote 2 (o do survey), com soma de 11.087 citações mas 9.021 trabalhos distintos, abaixo do limite; o lote 4 tem 8.894. Ficam de fora da contagem distinta os 124 citantes só do S2 com citações (2.742 citações, das quais 1.403 dos falsos de ANCHOR), o que é coerente com a fonte, mas deve constar da metodologia.

Riscos no código da coleta que não se manifestaram nestes dados: `oa_paginas` para em silêncio quando `busca` devolve `None` (um 404 em cache encerra a paginação sem erro), e `_cita_algum`, ao dividir um citante por ano, usa `<2020`, `2020-2022` e `>2022`, que deixa de fora trabalhos sem ano (há 60 deles nos lotes atuais). Sugestão: em `oa_paginas`, levantar erro se `len(resultados) < total` ao terminar; na divisão por ano, acrescentar `publication_year:null` ou comparar a soma das partes com o total.

## Resumo do impacto nos números principais

| Indicador | Valor atual (cópia) | Valor corrigido estimado | Causa |
|---|---:|---:|---|
| Citantes | 7.383 | cerca de 7.300 | itens 1, 4, 5 e 7 |
| Só Semantic Scholar | 173 | 115 | item 1 |
| Citações de coautores | 168 | cerca de 188 | item 8 |
| Indiretas (soma) | 210.726 | 209.323 | item 1 |
| Segunda geração distinta | 117.522 | 110.600 sem obras de Diego e sem citantes diretos | item 2 |
| ANCHOR: diretos, indiretas, h | 83, 1.798, 17 | 25, 395, 10 | item 1 |
| W2067297165: indiretas | 6.481 | 3 sem autocitação | item 2 |
| Obras distintas | 255 | 252 (chave corrigida), menos com tabela manual | item 6 |
| Google Scholar por obra | 10 obras erradas | 100 citações recuperadas | item 3 |
