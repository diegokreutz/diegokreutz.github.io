# Revisão 3 dos dados do levantamento de citações

Data: 18/12/2026.

## Base da conferência

As saídas do projeto foram regeneradas durante esta revisão (às 23h48, já com o código dividido em `carga.py`, `agregacao.py`, `modelo.py`, `saidas.py` e `relatorio.py`). Os números pedidos para conferência (7.900 citantes, 127 autocitações etc.) são os da geração anterior; a versão atual tem 7.898 citantes, 125 autocitações, 8.526 pares, 18.825 autores, 149 obras citadas, 2.262 veículos, 960 conferências e 27 registros excluídos. A diferença vem quase toda da remoção dos laços de citação (obra que aparece citando a si mesma), que eu tinha encontrado na versão anterior e que a versão atual já corrige. Tudo o que segue se refere à versão das 23h48, salvo indicação.

Os totais foram recalculados por um script próprio, que lê `dados/brutos/` e refaz a fusão das três fontes, as exclusões, a deduplicação, a remoção de laços, a autocitação e as somas, sem importar nada dos scripts do projeto. Os CSVs, o `citacoes.json`, o `citations/dados.js` e a narrativa foram conferidos entre si por um segundo script. Nenhum arquivo do projeto foi alterado além deste relatório. Consultas externas: 166 DOIs no Crossref (listas de referências), nenhuma ao OpenAlex.

## 1. Situação de cada problema da revisão 1

| Item da revisão 1 | Situação | Evidência atual |
|---|---|---|
| 1. Citantes falsos do S2 em ANCHOR | Corrigido | 58 descartados (`s2_descartados`); ANCHOR com 23 diretos, 395 indiretas, h 10. Nenhuma outra obra tem perfil de registro trocado (fora ANCHOR, a maior fração de exclusivos do S2 numa obra com 10 ou mais citantes é 44%, em "On The Road To The Softwarization", 8 de 18). |
| 2. Indiretas infladas pela autocitação do survey | Corrigido | Colunas `indiretas_sem_autocitacao` e `h_dos_citantes_sem_autocitacao` existem; W2067297165 com 6.481 e 3 sem autocitação. Contagem distinta de segunda geração exclui obras de Diego e citantes diretos: 110.614 (bruta 117.522). Os lotes ainda incluem os autocitantes, de modo que a segunda geração alcançada só por autocitações continua contada (efeito pequeno, não mensurável com os brutos, que não dizem qual membro do lote é citado). |
| 3. Contagens do Google Scholar por obra | Parcial | O máximo entre versões foi adotado (IBC 45, pós-quântico 29, MalDataGen 5). Continuam 82 itens do Scholar sem obra correspondente (130 citações), entre eles dois com texto corrompido: "Introdução Ã s tecnologias dos blockchains e das criptomoedas" (13 citações; a obra W2991507403 sai com Google Scholar 0) e "S3AS: uma SoluÃ § Ã£ o..." (4; W3203108888 sai com 0). A lista dos itens sem obra não é publicada. |
| 4. Registro errado do survey no S2 e chave vazia | Corrigido | Survey com 4.165 no S2; casamento por título exige 20 ou mais caracteres; os títulos coreano e chinês ficaram como registros próprios. |
| 5. Fusões indevidas e duplicatas | Parcial | Das 6 fusões indevidas, 4 deixaram de ocorrer; 2 continuam (W2890728045 com W2904937981; W7219353418 com W7222835586), aceitas pela regra "anos próximos". A passada de títulos quase iguais não foi implementada: todas as 12 duplicatas listadas continuam no catálogo (ver seção 2.4). |
| 6. Agrupamento das obras de Diego | Parcial | A chave com "ı" foi corrigida (252 grupos) e `A5169398124` entrou em `AUTORES_DK`. Não houve agrupamento manual: versão estendida da REABTIC (W3165227688 e W3033968584; W3164308386 e W4287828339), cópia no Zenodo (W2897714903 e W4394040601), Cutter (W2903214568 e W2262588981) e tradução (W1589614238 e W2334362560) continuam como obras separadas. |
| 7. Registros que não são trabalhos | Parcial | 26 registros saem por regra e 1 por exclusão manual. Continuam no catálogo os dois casos citados nominalmente na revisão 1 ("Proceedings", W7159805083; "Proceedings of ICWMC 2016", W3198416416) e cerca de 30 outros volumes (seção 2.3). |
| 8. Autocitação, Diego entre os autores, coautoria | Corrigido, com ressalva | `eh_diego` única; nenhum Diego em `autores_citantes.csv`; coautoria por nome implementada (214), mas com falsos positivos (seção 2.5). |
| 9. Classe e duplicação de veículos | Parcial | Classe por maioria; HAL, UPCommons, Ghent e LA Referencia como repositório; arXiv unificado (161); EAI/Springer Innovations como livro ou série; bioRxiv como repositório. Continuam errados: "Proceedings of Telecommunication Universities" e "Proceedings of the Technical University of Sofia" (conferência, são periódicos), "Journal of The Colloquium for Information Systems Security Education" (conferência) e "Open Repository and Bibliography (University of Luxembourg)" (tese). Restam 3 abreviações do S2 sem unificar ("Comput. Networks", 3 trabalhos; "Secur. Commun. Networks"; "Int. J. Distributed Sens. Networks") e "˜The œinternational Arab journal of information technology" separado de S100666833. |
| 10. Instituições, cidades e países | Parcial | Duhok/Dihok, Jilin e Cali foram unidas (chave por geonames). Continuam separadas Cergy-Pontoise e Cergy, Évry-Courcouronnes e Évry, Belval e Belvaux, Sonīpat e Sonipat, além de Goyang-si, Kayseri e Porto Alegre com dois pontos a menos de 10 km. O Camboja (KH) continua sem centro no `dados.js`. Países sem autocitação não são publicados. |
| 11. Anos e laços | Parcial | Os laços foram removidos (5 pares, inclusive o do survey, que aparecia citando a si mesmo via o registro do DOI no S2 e somava as próprias 6.438 citações às suas indiretas). Continuam W7252479148 com ano 2027 e 60 citantes sem ano (55 deles só do S2). |
| 12. Lotes de indiretas | Sem mudança | `oa_paginas` ainda encerra em silêncio quando `busca` devolve `None`, e a divisão por ano em `_cita_algum` ainda deixa de fora `publication_year` nulo. A metodologia não diz que os 711 citantes só do S2 ficam fora da contagem distinta. |

## 2. Problemas restantes, em ordem de gravidade

### 2.1 (Alta) Citantes só do Semantic Scholar: metade dos verificáveis não cita Diego Kreutz

Os 711 citantes exclusivos do S2 vêm quase todos do survey (606) e de HotSDN (61). Na amostra de 40 (seção 4), o tema e o ano são plausíveis em 38, mas a verificação externa muda o quadro. Consultei no Crossref a lista de referências de 110 exclusivos do S2 com DOI (sorteados) e, como controle, de 40 citantes que o OpenAlex e o S2 confirmam e o OpenCitations não. Entre os que têm 5 ou mais referências depositadas, o controle cita Diego em 18 de 19 (95%); os exclusivos do S2 citam em só 18 de 36 (50%; intervalo de confiança de 95% aproximado entre 33% e 67%). Conferi à mão dois casos negativos com listas completas: "An autonomous and efficient controller-based routing scheme..." (10.1016/j.comcom.2017.02.001, 34 referências, nenhuma de Diego) e "Comparison of Routing Algorithms with Static and Dynamic Link Cost in SDN" (10.1109/ccnc.2019.8651815, 37 referências, nenhuma); a versão desse último no OpenAlex (W2980285097, outro DOI) é que cita o survey, e o S2 parece transferir a ligação entre versões ou registros fundidos.

Além dos vínculos falsos, há duplicatas e lixo. Uma busca por título semelhante (razão de 0,88 ou mais, ou um título contido no outro) com sobrenome em comum encontra 77 exclusivos do S2 com par provável; descontados cerca de 10 falsos alarmes (relatórios CyberShip diferentes, SDOANs e SDONs, teses e artigos distintos), sobram cerca de 65 duplicatas, das quais cerca de 55 são o mesmo trabalho com título levemente diferente (ligadura "ﬁ", "Toward" e "Towards", "5 G" e "5G", prefixos como "Title :", "PREPRINT", "Chapter # :", "Aalborg Universitet", "Delft University of Technology A survey..."), e 7 pares são duplicatas internas do próprio S2 (os dois "DETECTION OF DDOS ATTACK(S) USING HYBRID...", os dois "A Manifesto for Future Generation Cloud Computing", os dois de Zec, os dois "Path Verification in Software-Defined", os dois Netphony, "Age-minimal Multicast..." e "Graph Attention Reinforcement Learning for Age-Optimal Multicast..."). Taxa de duplicata estimada: 8% a 9% dos 711 (na amostra de 40, 4 a 6, ou 10% a 15%). Registros que não são trabalhos ou têm metadados inutilizáveis: anúncios de vaga ("2018-00434-PhD Position", 3 registros), "turnitin unesa1", "We are IntechOpen, the world's leading publisher..." (2), títulos que são nome de periódico ("Future Generation Computer Systems", 2; "Journal of Network and Computer Applications"; "Telematics and Informatics Reports"), "UvA-DARE (Digital" (3), "Repository ISTITUZIONALE" (2), ": A", "On t FlowM", "This paper is included in the Proceedings of the ... USENIX Symposium" (5) e cerca de 14 volumes de anais (seção 2.3); ao todo, cerca de 40 registros (5% a 6%).

Impacto: o teto do efeito é pequeno nos totais de alcance e grande na contagem de citantes. Se todos os exclusivos do S2 saíssem, os citantes cairiam de 7.898 para 7.187, as indiretas de 213.220 para 207.994, o h de 195 para 193 e os citantes com 100 ou mais citações de 430 para 421 (os com mil ou mais continuam 17). A estimativa central (50% de vínculos falsos, mais duplicatas e lixo) dá de 300 a 400 citantes a menos, isto é, entre 7.500 e 7.600 citantes, h 194 ou 193.

Correção sugerida: tratar os exclusivos do S2 como "não confirmados" até haver prova. Em `coleta.py`, pedir também `contexts,isInfluential` no endpoint de citações do S2 e aceitar exclusivo só com contexto não vazio; para os que têm DOI, conferir a lista de referências no Crossref (DOI da obra, arXiv 1406.0440, sobrenome "Kreutz" ou início do título) e gravar o resultado em `dados/brutos/s2_confirmacao.json`. Em `carga.py`, entrar com os confirmados e publicar os demais numa coluna ou arquivo à parte, com o total de não confirmados em `totais`. Na chave de título, usar NFKD (ver 2.4) e aplicar a passada de quase iguais também aos exclusivos do S2 entre si.

### 2.2 (Média-alta) Narrativa: afirmações que os dados não sustentam ou que misturam bases

- "UNIPAMPA (110 trabalhos, em boa parte de alunos e colegas)": 87 dos 110 trabalhos (79%) são autocitações, com Diego Kreutz entre os autores; sem autocitação, a UNIPAMPA tem 23 trabalhos, e só 2 deles sem coautor de Diego. A UNIPAMPA lidera por causa da autocitação. Sugestão: publicar a lista de instituições também sem autocitação e reescrever a frase (por exemplo, "a UNIPAMPA aparece em 110 trabalhos, 87 deles com Diego Kreutz entre os autores").
- "Assessing the Impact of Post-Quantum ... (2025) tem 32": o trabalho tem 34 citantes diretos e 32 sem autocitação. Na mesma frase, "Analyzing the Performance..." aparece com 40, que é o total (39 sem autocitação). Usar a mesma base nas duas (34 e 40, ou 32 e 39).
- HotSDN "com 898 citantes e 37.003 citações indiretas": 37.003 é o valor sem autocitação (com autocitação, 43.589), mas a frase não diz isso, ao contrário da do survey ("175.176 citações (sem autocitações)"). Explicitar.
- "Brasil (609)": inclui 110 autocitações; sem elas, 499 (o Brasil continua em 4º). Como Diego tem afiliação brasileira, a contagem por país sem autocitação é a mais honesta para "quem cita".
- "78% dos citantes são de Ciência da Computação e 9% de Engenharia": as porcentagens são sobre todos os 7.898, mas 719 não têm área; sobre os classificados, são 86% e 10%. Dizer a base.
- "214 têm um coautor dele": inclui cerca de 10 falsos positivos (seção 2.5).
- A metodologia diz que o registro principal do survey no S2 "tem 4.146" citações; os dados têm 4.165.

### 2.3 (Média) Volumes inteiros e outros registros que não são trabalhos citantes

As 27 exclusões atuais estão certas: conferi uma a uma (capas e "Bibliography"/"References" do tipo `paratext`, o parecer "Peer Review Report", os volumes "Anais", "Minicursos" e "Proceedings of the ...", o falso positivo de osteopatia e os dois laços). Nenhuma deveria voltar. A regra, porém, só pega títulos que começam com "anais", "minicursos", "actas", "atas" ou "proceedings of the" seguido de número ou de conference, symposium ou workshop. Ficam de fora, entre outros:

- Volumes com "Proceedings" em outra posição: "Proceedings" (W7159805083), "Proceedings of ICWMC 2016" (W3198416416), "Proceedings of International Conference on Current Research Trends 2025" (W7208805688), "ICIMP 2016 Proceedings" (S2:89920ba3...), "INTELLI 2018 Proceedings" (S2:e3545526...), "Proceedings and Report of the 9th UbuntuNet Alliance Annual Conference" (S2:6900d23d...), "Innovation and Technological Advances for Sustainability: Proceedings of the International Conf..." (W4404325583).
- Volumes de anais e coletâneas de eventos: "Current directions of development of information and communication technologies and control tools" (W4409729289, W7199326499, W7210028453; o primeiro já absorveu um quarto registro, W4409729217), "Communication Papers of the 2019 FedCSIS" (W4254403118), "Position Papers of the 2014 FedCSIS" (S2:60a1e43a..., conta 5 obras de Diego), "22nd Conference on Optical Network Design and Modelling (ONDM 18)" (W7236545717), "XoveTIC 2019" (W4248245900), "ПРОБЛЕМИ ІНФОРМАТИЗАЦІЇ: Тези доповідей..." (W7233920347), "IX International Scientific and Practical Conference «...»" (W4416422546, 2 obras), "Lomonosov Readings" (W4409167434), "XVIII International Congress of Electronics, Control and Telecommunications" (W7224979811), "Volumen Completo" (W7217065892), "Sixth International Conference on Emerging trends in Engineering and Technology (ICETET'16)" (S2:1f14dfd0...), "The 8th International Conference on Emerging Ubiquitous Systems and Pervasive Networks (EUSPN)" (S2:02a218c0...).
- Volumes de série de anais (título no formato "Nome: Nth International Conference, SIGLA ano, cidade"): W3088723440 (BROADNETS), W2625588031 (AIMS 2017, 17 citações), W7154486749 (TACAS), e no S2 S2:a0d70b42..., S2:67942349..., S2:0c2875cb..., S2:f166cfe8..., S2:c526583c..., S2:356a630f..., S2:4c1beb91..., S2:0b796876....
- Minicursos com outro início: "Tópicos em Gerenciamento de Dados e Informações: Minicursos do SBBD 2026" (W7221702765) e "Tópicos em Gerenciamento de Dados" (W7240140517).
- Título que é um DOI: "https://doi.org/10.52058/66-2026" (W7135029607).
- Retiradas duplicadas: "WITHDRAWN: An improved mechanism for flow rule installation in In-band SDN" (W2952222109) é cópia retirada de W2921889471; "WITHDRAWN: GRUFNet..." (DOI:10.21203/rs.3.rs-7145467/v2). Há ainda 10 artigos "RETRACTED" (por exemplo W3004383981, W2794596241); são citações que existiram, mas convém marcá-los.
- O lixo do S2 listado em 2.1 (anúncios de vaga, "turnitin", "We are IntechOpen" e afins).

São cerca de 35 volumes e 15 registros de lixo do S2, quase todos com poucas citações; o efeito nos totais é de 40 a 50 citantes e algumas dezenas de pares e veículos. Correção sugerida: ampliar `TITULO_NAO_TRABALHO` para casar "proceedings" em qualquer posição quando o tipo é `book` ou vazio, títulos no padrão `r":\s*\d+(st|nd|rd|th)\s+(eai\s+)?international (conference|workshop|symposium)"`, `r"\bminicursos\b"` em qualquer posição, `r"^(withdrawn|retracted)\b"` (o segundo só como marca), `r"^https?://"`, e uma lista de títulos de lixo do S2 (`phd position`, `turnitin`, `we are intechopen`, `this paper is included in the proceedings`, `repository istituzionale`, `uva dare`, títulos iguais a nome de periódico). Incluir em `exclusoes.json` os IDs acima que a regra não pegar.

### 2.4 (Média) Deduplicação: ligaduras, quase iguais e fusões por "anos próximos"

A chave de título usa `unicodedata.normalize("NFD", ...)`, que não decompõe ligaduras tipográficas: "Deﬁned" vira "de ned" e "Traﬃc" vira "tra c". 21 títulos de exclusivos do S2 têm ligadura (26 no catálogo). Só a troca de NFD por NFKD já juntaria 5 pares exatos (citantes 7.898 para 7.893, pares 8.526 para 8.521, autores 18.825 para 18.808, indiretas 213.220 para 213.174), por exemplo S2:b7edeebf... com W3136712301 (Belalis, "Enabling Defensive Deception...") e S2:3c9cd871... com W3112439064.

Fora isso, a passada de títulos quase iguais pedida na revisão 1 não existe, e sobram cerca de 55 duplicatas envolvendo exclusivos do S2 (2.1) e cerca de 12 entre registros do OpenAlex: W2063243432 e W2053650297 (Byzantine-Resilient Secure SDN, 2014), W2276150882 e W1899037986 (ANÁLISE DE EFICIÊNCIA..., 2015), W1970596730 e W2952606066 (SmartPacket, preprint e artigo), W2981785382 e W2964030920 ("(Full Version)"), W3043546341 e W3025518094 (AdamMC), W4281762256 e W4281947033 (P4DB, "Extended Technical Report"), W2921889471 e W2952222109 (cópia retirada), W7199326499, W7210028453 e W4409729289 (volumes iguais), além das versões de trabalhos de Diego (W4287828339 e W3164308386). A taxa total de duplicatas é de cerca de 0,85% dos citantes (cerca de 67). Os pares artigo de conferência e versão estendida em periódico (por exemplo W2594922150 e W2460981414) são trabalhos distintos com DOIs distintos e podem ficar separados, desde que a regra seja dita na metodologia.

Na direção oposta, a regra `not s_a or not s_b or s_a & s_b or anos_perto` (em `carga.py`, linha 452) aceita fusão por título igual quando os anos diferem em até 1, mesmo sem nenhum sobrenome em comum, e aceita sempre quando um dos lados não tem autores. Fusões indevidas atuais: W2890728045 (Demirpolat e outros, 2018) com W2904937981 (Dawoud e outros, 2017), capítulos diferentes com o título "Software-Defined Network Security"; W7219353418 (Tashkentov) com W7222835586 (Chowdhuryan), dois registros de 2019 de periódicos diferentes; e W4409729289 com W4409729217, sem autores. Retirando a cláusula de anos, os citantes sobem 2 e os países passam de 127 para 128 (o país de um dos registros some na fusão atual).

Correção sugerida: chave com NFKD; fusão por título só com sobrenome em comum, ou, quando um dos lados não tem autores, só com o mesmo ano e o mesmo veículo; uma segunda passada com razão de semelhança de 0,92 ou mais (ou um título contido no outro com 30 ou mais caracteres, depois de remover prefixos como "title:", "preprint", "chapter #:", "illustrated technical paper", nomes de universidade e sufixos "(full version)", "(extended technical report)", "[version N; peer review...]") exigindo sobrenome em comum. Ao fundir, unir as afiliações em vez de trocar as de um registro pelas do outro.

### 2.5 (Média-baixa) Coautoria por nome com falsos positivos

A citação por coautor (214) junta 168 casos por ID do OpenAlex e 46 só por nome, comparando o primeiro e o último nome. A comparação erra com nomes comuns e sufixos: "Luis Silva" (A5100681786, 3 trabalhos) casado com "Luís Fernando Alves da Silva"; "Carlos Jimenez" com "Carlos Molina-Jiménez"; "Sérgio Marques Júnior" com "Sérgio Antônio Martini Bortolin Junior"; "Rafael da Fonte Lopes da Silva" com "Rafael Fernandes da Silva"; "Fábio André Cardoso da Silva" com "Fábio R. da Silva"; "Lucas B. Oliveira" com "Lucas Ferreira Areias de Oliveira"; "Carlos Santos" com "Carlos Raniery Paula dos Santos"; "Pedro de Souza" com "Pedro I. S. de Souza". São de 10 a 12 falsos positivos; o valor correto fica perto de 202 a 204. Os casos com nome completo (Christian Esteve Rothenberg, Fernando M. V. Ramos, Altair Olivo Santin, Amanda Meincke Melo, Rodrigo da Rosa Righi, Ramon dos Reis Fontes) estão certos.

Correção sugerida: quando o autor citante tem ID do OpenAlex que não está na lista do colaborador, só aceitar o nome se todos os nomes intermediários forem compatíveis (iniciais iguais); nunca usar como último nome "junior", "júnior", "neto", "filho", "sobrinho"; e, para sobrenomes muito frequentes (Silva, Santos, Souza, Oliveira, Pereira, Costa, Wang, Li, Zhang), exigir o nome completo.

### 2.6 (Baixa) Veículos

Pendências: as quatro classes erradas e as três abreviações listadas na tabela da seção 1, a grafia corrompida da The International Arab Journal of Information Technology (vinda do S2) e o par "International Journal of Engineering & Technology" (S4210200385, 5 trabalhos) e "International Journal of Engineering and Technology" (S2764657047, 1), que pode ser o mesmo periódico (conferir ISSN). "Wireless Networks" e "Wireless networks", e "Internet of Things" e "Internet of things", são de fato um periódico e uma série de livros cada, e estão certos. Há também um risco latente: `chave_veiculo` devolve chave vazia para nomes em alfabetos não latinos, e `VEICULO_POR_NOME[""]` aponta para o primeiro desses veículos do OpenAlex; hoje nenhum citante do S2 ou do Crossref tem veículo nesses alfabetos, mas qualquer um que vier será atribuído ao veículo errado. Exigir chave com 3 ou mais caracteres antes de usar o dicionário.

### 2.7 (Baixa) Obras de Diego: versões e Scholar

Os pares de versões listados na seção 1 (item 6) continuam separados, o que faz, por exemplo, a cópia no Zenodo do KISS (W4394040601) e a versão estendida da REABTIC aparecerem como obras à parte, e os citantes de "Vazamentos de Dados" se dividirem entre W3165227688 (26) e W3033968584. Oito citantes são obras de Diego registradas com outro ID (S2 ou DOI), por exemplo PixGuard-Sim (S2:0ac5cfc4..., que é a obra W7222257174) e DroidAutoML (S2:7310fc87..., obra W4295681908); estão marcados como autocitação, mas aparecem com dados incompletos. Correção: `dados/grupos_manuais.json` com os pares; no Scholar, reparar mojibake com `texto.encode("latin-1").decode("utf-8")` quando houver "Ã" seguido de espaço ou símbolo, e publicar a lista dos 82 itens sem obra (há trabalhos de Diego fora do OpenAlex, como "Sec-mon" de 2006, com 10 citações, e "The KISS principle in software-defined networking: an architecture for keeping it simple and secure", com 13).

### 2.8 (Baixa) Geografia e afiliação de Diego

O Camboja continua sem centro (usar centroide do país como reserva). As cidades duplicadas restantes são as da seção 1; unir por nome normalizado e país quando a distância for menor que 15 km. Há uma inconsistência entre arquivos: a coluna `instituicoes` de `citantes.csv` inclui a afiliação do próprio Diego nas autocitações (a UNIPAMPA aparece em 127 linhas), enquanto `instituicoes_citantes.csv` a exclui (110); já os países incluem o país de Diego (Brasil 609, e 606 contando só os outros autores). Escolher uma regra única e publicar também as contagens sem autocitação.

### 2.9 (Baixa) Outros

W7252479148 com ano 2027 (anais do ICDCN de janeiro de 2027; manter, mas não deixar entrar em gráficos por ano sem nota); 60 citantes sem ano; os riscos de coleta do item 12 da revisão 1; e a metodologia deveria dizer que os exclusivos do S2 não entram na contagem distinta de segunda geração.

## 3. Recálculo independente dos totais

O recálculo a partir dos brutos reproduz exatamente todos os totais da versão atual. A aritmética está certa; as divergências são de regra (seção 2), não de conta.

| Indicador | Pedido (geração anterior) | Atual (23h48) | Recálculo | Observação |
|---|---:|---:|---:|---|
| Citantes | 7.900 | 7.898 | 7.898 | 2 a menos pela remoção de laços |
| Sem autocitação | 7.773 | 7.773 | 7.773 | |
| Autocitações | 127 | 125 | 125 | |
| Por coautor | 214 | 214 | 214 | cerca de 10 falsos positivos |
| Pares | 8.531 | 8.526 | 8.526 | 5 laços removidos |
| Autores | 18.827 | 18.825 | 18.825 | 2.852 sem ID; 557 deles com nome completo idêntico a um autor com ID |
| Instituições | 3.253 | 3.253 | 3.253 | |
| Países | 127 | 127 | 127 | 128 sem a fusão por anos |
| Cidades | 1.643 | 1.643 | 1.643 | cerca de 7 pares duplicados |
| Conferências | 961 | 960 | conferido no CSV | contam veículos, não trabalhos |
| Periódicos | 952 | 952 | conferido no CSV | |
| Indiretas (soma) | 213.220 | 213.220 | 213.220 | |
| Indiretas sem autocitação | 206.327 | 206.327 | 206.327 | |
| Segunda geração distinta | 110.614 | 110.614 | 110.614 | bruta 117.522 |
| Índice h | 195 | 195 | 195 | 193 sem os exclusivos do S2 |
| Citantes com 100+ | 430 | 430 | 430 | 421 sem os exclusivos do S2 |
| Citantes com 1000+ | 17 | 17 | 17 | |
| Obras citadas | 151 | 149 | 149 | |
| Exclusivos do S2 | 711 | 711 | 711 | |

Países do topo (China 1.139, Estados Unidos 886, Índia 788, Brasil 609, Reino Unido 389, França 328, Alemanha 322, Espanha 286, Itália 263, Canadá 254), instituições do topo (UNIPAMPA 110, BUPT 105, UNICAMP 78, CNRS 73, UPC 71, CAS 59, Tsinghua 51, Carleton 50, UFRGS 49, empatada com Northeastern 49), veículos, série anual (930 em 2018, 560 em 2025, 755 em 2026, mínimo de 477 em 2023), survey (6.703 citantes, 175.176 indiretas sem autocitação, h 177, 127 países, 2.971 instituições), 1.113 sem país e áreas (Ciência da Computação 6.182, Engenharia 732) batem com a narrativa atual, com as ressalvas de base da seção 2.2. `citacoes.json` e `citations/dados.js` têm `totais` idênticos e o mesmo número de registros em cada lista.

## 4. Amostra de 40 citantes exclusivos do Semantic Scholar

Amostra estratificada: um de cada uma de 14 obras menores, 8 de HotSDN e 18 do survey (semente fixa). Nenhum tem ano anterior à obra citada.

| # | ID | Ano | Título (início) | Obra citada | Avaliação |
|---:|---|---:|---|---|---|
| 1 | S2:243312d0 | 2026 | Evaluating Post-Quantum and Hybrid Signatures for Blockchains | Pós-quântico | plausível |
| 2 | S2:0013ace9 | 2026 | AnonShield: Scalable On-Premise Pseudonymization... | AnonLFI 2.0 | duplicata de W7164905155 |
| 3 | S2:c4faad17 | 2026 | Fully Quantum Latent Diffusion for Synthetic Malware Records | MalDataGen | plausível |
| 4 | S2:0ac5cfc4 | 2026 | PixGuard-Sim: A Deadline-Aware Testbed... | Pix Fraud | plausível, autocitação; é a obra W7222257174 |
| 5 | S2:be04dd41 | 2025 | Analyzing potential collaboration methods for digital twin teams... | Cross-Chain Messaging | plausível |
| 6 | S2:6df1c36a | 2025 | Better Call Graphs: A New Dataset... | MH-100K | plausível |
| 7 | S2:053de47c | 2025 | Evaluating Out-of-Distribution Robustness in Graph-Based Android Malware... | MH-1M | plausível |
| 8 | S2:172488a4 | 2025 | MH-1M: A 1.34 Million-Sample Comprehensive... (arXiv) | ADBuilder | plausível, autocitação; versão arXiv de W7117715315 |
| 9 | S2:680230a8 | 2023 | Automatic Robotic Arm Calibration for the Integrity Test of Voting Machines | Urnas Eletrônicas | plausível |
| 10 | S2:c4b22fc9 | 2023 | SGXonerated: Finding (and Partially Fixing)... | Monero | duplicata de W4387857479 |
| 11 | S2:7310fc87 | 2022 | DroidAutoML: uma Ferramenta de AutoML... | QuickAutoML | plausível, autocitação; é a obra W4295681908 |
| 12 | S2:649fd546 | 2021 | Análise do impacto de viés nos conjuntos de dados... | Malwares Android | plausível |
| 13 | S2:52a57c4f | 2021 | Identifica ISP: Autenticação Mútua... | Auth4App | plausível |
| 14 | S2:b50e3ffa | 2021 | Permissões Android para Detecção de Malwares | Malwares Android | plausível |
| 15 | S2:35450d9c | 2018 | 소프트웨어 정의 네트워킹 | HotSDN | plausível |
| 16 | S2:8f89be22 | 2015 | Can Security Be Built Intrinsically into SDN | HotSDN | plausível |
| 17 | S2:64eb8b12 | 2015 | Model-driven networking: A novel approach for SDN... | HotSDN | não confirmado: 16 referências no Crossref, nenhuma de Diego |
| 18 | S2:926afefb | 2016 | A Secure Network Coding Based on Broadcast Encryption in SDN | HotSDN | plausível |
| 19 | S2:faeb279f | 2017 | Dual-layer SDN Model for Deploying and Securing Network Forensic | HotSDN | plausível |
| 20 | S2:b723daa4 | 2020 | On detection and prevention of zero-day attack... | HotSDN | plausível |
| 21 | S2:12de6733 | 2018 | Self-healing in Operating Systems | HotSDN | duvidoso (tema distante) |
| 22 | S2:d0195eff | 2020 | A Survey On Load Balancing in Software Defined Networks | HotSDN | plausível |
| 23 | S2:7264c146 | 2024 | Age-minimal Multicast by Graph Attention Reinforcement Learning | Survey | duplicata interna do S2 (S2:9a02cef5) |
| 24 | S2:04879903 | 2020 | On the Design of Efﬁcient and Secure Hierarchic Architecture... | Survey | provável versão de W3132074610 |
| 25 | S2:c823ba9d | 2015 | Nr. 0202-0005 Packet Scheduling Algorithms for a Software-Defined Manufacturing... | Survey | plausível (relatório) |
| 26 | S2:3b55988c | 2019 | On Sketch : Spoofed DDoS attack defense... | Survey | duplicata de W2974275633 (título truncado) |
| 27 | S2:df4f62fe | 2018 | A Scalable Traffic Engineering Method in an SDN-based Data Center... | Survey | plausível |
| 28 | S2:62fa7670 | 2016 | IOT IN THE INDUSTRY: EXPLOITING THE INTERNET CAPABILITIES | Survey | plausível |
| 29 | S2:5a901391 | 2018 | Modeling and Verifying TopoGuard in OpenFlow-Based SDN | Survey | plausível |
| 30 | S2:3a5b4b8a | 2016 | Converged Heterogeneous Advanced 5 G Cloud-RAN Architecture... | Survey | plausível |
| 31 | S2:6800af2f | 2015 | Virtual Data Center Embedding: A Survey | Survey | plausível |
| 32 | S2:28388220 | 2017 | Prospects of Software-Deﬁned Networking in Industrial Operations | Survey | plausível |
| 33 | S2:1f04a1a2 | 2017 | Analysis of Traffic Signals on a Software-Defined Network... | Survey | plausível (tese; o artigo W2912905125 é outro registro) |
| 34 | S2:35f3f0c2 | sem ano | Generalized (cid:1) Network (cid:1) Temperature... | Survey | metadados corrompidos |
| 35 | S2:1601f864 | 2017 | Wireless Cellular Technologies and Convergence | Survey | plausível |
| 36 | S2:e7137032 | 2019 | Seamless Handover In High Performance Enterprise Ieee 802.11 Networks... | Survey | plausível |
| 37 | S2:837089b7 | 2018 | Wireless Communications and Mobile Computing Green Internet of Things... | Survey | lixo (chamada de número especial; autor "L. Guest") |
| 38 | S2:342cfa1a | 2025 | Quantum-Safe integration of TLS in SDN networks | Survey | provável versão de W4410540793 |
| 39 | S2:27551210 | 2018 | CyberShip Project ... Work Package 3 & 4 Report | Survey | plausível |
| 40 | S2:2683c581 | 2019 | A Low-Cost and Resilient Flow Monitoring Framework in SDN | Survey | plausível |

Resumo da amostra: 4 duplicatas claras e 2 prováveis (10% a 15%), 1 lixo e 1 com metadados corrompidos (2,5% a 5%), 1 tema duvidoso, 1 vínculo refutado pelo Crossref. A amostra por tema subestima o problema principal, que só aparece na conferência das referências (2.1).

## 5. Diego Kreutz entre os autores citantes

Conferido: nenhuma variante do nome aparece em `autores_citantes.csv` nem na lista de autores do `dados.js`. Os únicos "Kreutz" listados são Márcio Kreutz (UFRN, A5016321740) e Rafael Rudolfo Kreutz (UERGS, A5091556475), que são outras pessoas. Nos citantes, as formas "Diego Luis Kreutz" (115), "Diego Kreutz" (11) e "Kreutz Diego" (1) estão todas marcadas como autocitação, e nenhum citante marcado como autocitação deixa de ter Diego entre os autores.

## 6. Resumo do impacto estimado nos números principais

| Indicador | Atual | Estimativa corrigida | Causa |
|---|---:|---:|---|
| Citantes | 7.898 | 7.450 a 7.550 | 2.1, 2.3 e 2.4 |
| Exclusivos do S2 | 711 | 300 a 400 confirmáveis | 2.1 |
| Índice h dos citantes | 195 | 193 ou 194 | 2.1 |
| Citantes com 100+ | 430 | 421 a 426 | 2.1 |
| Indiretas (soma) | 213.220 | cerca de 210.000 | 2.1 e 2.3 |
| Citações por coautor | 214 | cerca de 203 | 2.5 |
| Países | 127 | 128 | 2.4 |
| UNIPAMPA sem autocitação | 110 | 23 | 2.2 |
| Brasil sem autocitação | 609 | 499 | 2.2 |
