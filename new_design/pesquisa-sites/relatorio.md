# Os melhores sites pessoais de pesquisadores: análise de estilo e ranqueamento

Pesquisa realizada em 18 de dezembro de 2026. Objetivo: reunir referências concretas para a reformulação do site acadêmico pessoal de um professor brasileiro de Ciência da Computação (redes, segurança, IA e educação em computação), com versões em português, inglês e espanhol.

## Resumo

- Foram pré-selecionados 113 candidatos (100 da lista inicial e 13 acrescentados durante a coleta: URLs alternativos e nomes de redes e segurança da Europa e da China). Todos os 113 URLs foram medidos com curl, e 110 sites foram visitados e analisados em detalhe (página inicial e 1 ou 2 páginas internas).
- 101 sites foram confirmados acessíveis ao vivo em dezembro de 2026 e entraram no ranqueamento. Outros 9 foram excluídos porque a página pessoal não pôde ser lida ao vivo (bloqueio anti-robô, servidor fora do ar ou erro 504); 3 URLs eram apenas páginas vazias de hospedagem ou redirecionamentos, e foram substituídos pelo endereço atual do mesmo pesquisador.
- Os cinco primeiros: Hari Balakrishnan (MIT, redes), Amy J. Ko (University of Washington, HCI e educação em computação), Jon Barron (Google DeepMind, visão computacional), Michael Bernstein (Stanford, HCI) e Frank Chimero (designer).
- O que separa os melhores dos demais não é beleza nem tecnologia: é uma frase que diz o que a pessoa pesquisa, publicações apresentadas com contexto (miniatura, uma frase, links), sinais de atualização e cuidado básico com celular e acessibilidade. No Top 40, 92% das páginas declaram `<meta name="viewport">`; entre as demais, só 41%.
- Apenas 2 dos 101 sites ranqueados são multilíngues (Yoshua Bengio, inglês e francês; Katerina Argyraki, francês e inglês). Um site trilíngue bem feito já é, por si só, um diferencial raro.

## 1. Metodologia

### 1.1 Descoberta de candidatos

Os candidatos vieram de três fontes: (a) buscas na web por listas e discussões sobre sites acadêmicos (guias universitários, artigos da Elsevier e da Nature Index, threads do Hacker News e do MetaFilter, listas curadas no GitHub, a lista de páginas pessoais interessantes de Andy Matuschak, repositórios dos templates Jon Barron, al-folio, academicpages e Hugo Blox); (b) nomes conhecidos por sites exemplares sugeridos no pedido; (c) pesquisadores de referência em redes e segurança de instituições da lista (MIT, Stanford, Berkeley, CMU, Princeton, ETH, EPFL, Oxford, Cambridge, Max Planck, Tsinghua e outras). A lista completa está em `candidatos.tsv`.

Não foi possível localizar, nas buscas, uma thread específica de Reddit, Twitter/X ou Bluesky que ranqueasse sites acadêmicos; as discussões encontradas estão listadas na seção de fontes. Nenhum dos pesquisadores renomados visitados usa o tema al-folio ou o Hugo Blox (Wowchemy) em sua forma reconhecível; o template acadêmico mais presente é o de Jon Barron (o próprio site dele e o de Chelsea Finn), seguido de Minimal Mistakes (Simon Peyton Jones) e Hugo Academic (Boaz Barak).

### 1.2 Visita e medição

Cada URL foi medido com curl (script `mede.sh`) a partir de uma única máquina, numa rodada em 18/12/2026, seguindo redirecionamentos HTTP e um eventual meta refresh. Para cada página inicial foram registrados: código HTTP, URL final, tamanho do HTML em bytes, tempo total de resposta, presença de `<meta name="viewport">`, atributo `lang`, `og:image`, número de elementos `<script>`, número de folhas de estilo externas e o gerador (meta generator ou indícios de Jekyll, Hugo, WordPress, Squarespace, Google Sites, Drupal, Next.js; na ausência de indício, "provável HTML manual"). Os dados estão em `medicoes.csv`.

Em seguida, oito agentes de análise trabalharam em paralelo, cada um com um lote de 12 a 14 sites, seguindo a mesma instrução escrita (`instrucoes_agentes.md`): visitar a página inicial e 1 ou 2 páginas internas, baixar o CSS para identificar as fontes, confirmar instituição e cargo pelo próprio site, registrar a data mais recente perceptível e preencher uma ficha padronizada (arquétipo, tipografia, paleta, foto, seções, apresentação das publicações, navegação, responsividade, idiomas, densidade, personalidade, diferenciais, o que funciona, o que não funciona, o que copiar) com notas de 0 a 10. As fichas estão em `analises/`.

Regra de inclusão: só entra no ranking o site pessoal lido ao vivo em dezembro de 2026. Análises feitas apenas por cópia do Internet Archive, por perfil institucional substituto ou por código-fonte foram registradas, mas não ranqueadas.

### 1.3 Rubrica

| Critério | Peso | Como foi avaliado |
|---|---:|---|
| Clareza e hierarquia da informação | 20% | Quem é, o que pesquisa e como contatar, em poucos segundos. |
| Design visual e tipografia | 20% | Legibilidade, medida da linha, contraste, coerência, espaço em branco. |
| Apresentação das publicações e da pesquisa | 15% | Organização, selecionadas, links para PDF, código e slides, miniaturas, temas. |
| Navegação e estrutura | 10% | Menus, profundidade, páginas internas, links quebrados percebidos. |
| Desempenho e leveza | 10% | Calculado só a partir das medições (fórmula abaixo). |
| Responsividade e acessibilidade | 10% | Nota do analista, ajustada pelas medições (regra abaixo). |
| Personalidade e memorabilidade | 10% | Voz própria, diferenciais, algo que se lembra depois. |
| Atualização e completude | 5% | Datas recentes, informação completa. |

Nota de desempenho (script `pontua.py`): parte de 10 e perde 1 ponto se o HTML passa de 50 KB e mais 2 se passa de 150 KB; 1 ponto com mais de 5 scripts e mais 2 com mais de 15; 1 ponto com mais de 3 folhas de estilo externas; 1 ponto com resposta acima de 2 s e mais 1 acima de 3 s; mínimo 1. Páginas que respondem com desafio anti-robô recebem 3. Ajuste de responsividade: sem `<meta name="viewport">` a nota fica limitada a 5 (a página aparece miniaturizada no celular); sem atributo `lang` perde 0,5 ponto (leitores de tela não sabem o idioma). A nota final é a média ponderada. Todas as notas por critério estão em `ranking.csv`.

### 1.4 Limitações

- A medição de leveza considera o HTML da página inicial, não o peso total com imagens, fontes e scripts externos; uma página pequena em HTML pode carregar imagens grandes.
- Os tempos vêm de uma única rodada e de uma única máquina; servem para comparação grosseira, não como métrica de desempenho real.
- As notas qualitativas foram dadas por oito analistas com a mesma instrução e a mesma calibração escrita, mas sempre há alguma variação entre avaliadores. Diferenças de 0,1 a 0,2 ponto na nota final não devem ser lidas como diferença real de qualidade.
- Instituição e cargo foram registrados conforme o próprio site em dezembro de 2026; quando o site não informa, a tabela diz "não informado no site".
- A lista inclui, como pedido, nomes de fora da academia formal (Frank Chimero, Gwern, Amit Patel, Bartosz Ciechanowski, Nicky Case, Andy Matuschak) por serem referências de design pessoal; eles competem no mesmo ranking, mas a lição que oferecem a um professor é pontual (ver as análises).

## 2. Top 40 geral

| Pos. | Nome | Área | Instituição (conforme o site) | URL | Arquétipo | Nota final |
|---:|---|---|---|---|---|---:|
| 1 | Hari Balakrishnan | Redes | MIT | <https://people.csail.mit.edu/hari/> | acadêmico clássico | 8,72 |
| 2 | Amy J. Ko | HCI e educação em computação | University of Washington | <https://faculty.washington.edu/ajko/> | interativo/explorável | 8,58 |
| 3 | Jon Barron | Visão computacional | Google DeepMind | <https://jonbarron.info/> | acadêmico clássico | 8,50 |
| 4 | Michael Bernstein | HCI | Stanford | <https://hci.stanford.edu/msb/> | acadêmico clássico | 8,50 |
| 5 | Frank Chimero | Design | Studio Frank (independente) | <https://frankchimero.com/> | portfólio visual | 8,50 |
| 6 | Nicholas Carlini | Segurança de aprendizado de máquina | Anthropic | <https://nicholas.carlini.com/> | acadêmico clássico | 8,43 |
| 7 | Amit Patel (Red Blob Games) | Explicações interativas (jogos) | independente (Red Blob Games) | <https://www.redblobgames.com/> | interativo/explorável | 8,40 |
| 8 | Andy Pavlo | Bancos de dados | Carnegie Mellon | <https://www.cs.cmu.edu/~pavlo/> | acadêmico clássico | 8,38 |
| 9 | Benjamin Pierce | Linguagens de programação | University of Pennsylvania | <https://www.cis.upenn.edu/~bcpierce/> | acadêmico clássico | 8,30 |
| 10 | Arvind Narayanan | Privacidade e IA | Princeton | <https://www.cs.princeton.edu/~arvindn/> | acadêmico clássico | 8,28 |
| 11 | Phillip Isola | Visão computacional e aprendizado de máquina | MIT | <https://web.mit.edu/phillipi/> | acadêmico clássico | 8,28 |
| 12 | Gwern Branwen | Ensaios (IA, estatística) | independente | <https://gwern.net/> | blog/ensaios | 8,22 |
| 13 | Jeff Huang | HCI | Brown | <https://jeffhuang.com/> | acadêmico clássico | 8,15 |
| 14 | Kieran Healy | Sociologia | Duke | <https://kieranhealy.org/> | blog/ensaios | 8,10 |
| 15 | Simon Peyton Jones | Linguagens de programação | Epic Games | <https://simon.peytonjones.org/> | template | 8,05 |
| 16 | Michael Nielsen | Ciência aberta e física | não informado no site | <https://michaelnotebook.com/> | blog/ensaios | 8,05 |
| 17 | Nick McKeown | Redes | Stanford (emérito) | <http://yuba.stanford.edu/~nickm/> | acadêmico clássico | 8,03 |
| 18 | Andy Matuschak | Ferramentas para pensamento | independente | <https://andymatuschak.org/> | portfólio visual | 7,80 |
| 19 | Martin Kleppmann | Sistemas distribuídos | Cambridge | <https://martin.kleppmann.com/> | acadêmico clássico | 7,67 |
| 20 | Bartosz Ciechanowski | Ensaios interativos | independente | <https://ciechanow.ski/> | interativo/explorável | 7,60 |
| 21 | Franziska Roesner | Segurança e privacidade | University of Washington | <https://www.franziroesner.com/> | acadêmico clássico | 7,55 |
| 22 | Shriram Krishnamurthi | Linguagens de programação e educação | Brown | <https://cs.brown.edu/people/sk/> | acadêmico clássico | 7,55 |
| 23 | Steven Strogatz | Matemática | Cornell (link no site) | <https://stevenstrogatz.com/> | template | 7,53 |
| 24 | Andrej Karpathy | IA | não informado no site | <https://karpathy.ai/> | portfólio visual | 7,50 |
| 25 | Sasha Rush | Processamento de linguagem natural | não informado no site (ex-Cornell) | <https://rush-nlp.com/> | acadêmico clássico | 7,45 |
| 26 | Bruce Schneier | Segurança | Harvard Kennedy School e Munk School (Toronto) | <https://www.schneier.com/> | blog/ensaios | 7,40 |
| 27 | Stephen Wolfram | Física e computação | Wolfram Research | <https://www.stephenwolfram.com/> | institucional | 7,38 |
| 28 | Sebastian Raschka | Aprendizado de máquina | independente | <https://sebastianraschka.com/> | blog/ensaios | 7,35 |
| 29 | Yoshua Bengio | IA | Université de Montréal, Mila e LawZero | <https://yoshuabengio.org/en> | institucional | 7,30 |
| 30 | Geoffrey Hinton | IA | University of Toronto (emérito) | <https://www.cs.toronto.edu/~hinton/> | acadêmico clássico | 7,28 |
| 31 | Jeff Erickson | Algoritmos | University of Illinois Urbana-Champaign | <https://jeffe.cs.illinois.edu/> | acadêmico clássico | 7,23 |
| 32 | Raj Chetty | Economia | Harvard | <https://www.rajchetty.com/> | template | 7,23 |
| 33 | Mihir Bellare | Criptografia | UC San Diego | <https://cseweb.ucsd.edu/~mihir/> | template | 7,20 |
| 34 | Lilian Weng | IA | não informado no site | <https://lilianweng.github.io/> | blog/ensaios | 7,15 |
| 35 | Bret Victor | HCI | Dynamicland | <https://worrydream.com/> | portfólio visual | 7,10 |
| 36 | Erik Demaine | Algoritmos | MIT | <https://erikdemaine.org/> | portfólio visual | 6,98 |
| 37 | Remzi Arpaci-Dusseau | Sistemas operacionais | University of Wisconsin-Madison | <https://pages.cs.wisc.edu/~remzi/> | acadêmico clássico | 6,90 |
| 38 | Nicky Case | Explicações interativas | independente | <https://ncase.me/> | portfólio visual | 6,85 |
| 39 | James Mickens | Sistemas e segurança | Harvard | <https://mickens.seas.harvard.edu/> | template | 6,83 |
| 40 | Sean Carroll | Física | Johns Hopkins | <https://www.preposterousuniverse.com/> | template | 6,80 |

## 3. Análise dos 40 primeiros

**1. Hari Balakrishnan (MIT).** É o site acadêmico mais bem resolvido da amostra: em segundos se sabe quem é, o que faz agora e onde clicar, com HTML e CSS próprios, modo escuro e largura de linha limitada a 70 caracteres. A tipografia combina títulos serifados (Iowan Old Style, Palatino) com corpo sem serifa do sistema, e a página de publicações alterna entre visão cronológica e por tema, com filtros, selos de prêmio e links PDF e ACM em cada item. Pesam contra uma biografia longa em terceira pessoa no topo e seções de empresas e honrarias maiores que o necessário. O que copiar: a página de publicações com alternância entre ano e tema, prêmios marcados e links em cada artigo.

**2. Amy J. Ko (University of Washington).** A grande ideia é apresentar a pesquisa como "descobertas": frases de resultado, com período e número de artigos que as sustentam, que se expandem para os trabalhos. A página de publicações tem mais de 200 itens com miniatura extraída do PDF, busca e coautores ligados ao laboratório, e o site informa a data de atualização do próprio dia. O menu é longo e o cabeçalho carrega cargos demais. Para um professor que também pesquisa educação em computação, é a referência mais próxima: copiar o formato de descobertas na página inicial.

**3. Jon Barron (Google DeepMind).** É a origem do template mais copiado da academia: uma página única, com bio e foto à esquerda e, abaixo, cada artigo como uma linha com miniatura (às vezes animada), links e uma frase que explica a contribuição; os artigos mais importantes ganham fundo amarelo-claro. É leve (cerca de 32 KB de HTML e um único script). Falta navegação por tema, a página é muito longa e, por ter sido tão copiado, o visual já não diferencia o autor. O que copiar: a frase-resumo e a miniatura por artigo, com os selecionados destacados por cor.

**4. Michael Bernstein (Stanford).** Tem a lista de publicações mais rica visualmente: cartões com miniatura, prêmios e o rosto dos alunos coautores ao lado de cada artigo, além de índice por ano na página completa. O texto de abertura comunica a agenda de pesquisa em uma frase, e a paleta usa o vermelho de Stanford com sobriedade. Falta navegação explícita (ensino, grupo e contato ficam no rodapé) e as miniaturas não têm texto alternativo. O que copiar: mostrar os alunos coautores em cada publicação, o que valoriza o grupo e ajuda no recrutamento.

**5. Frank Chimero (designer).** Não é acadêmico, mas é a melhor lição de tipografia e hierarquia da amostra: poucas seções-âncora numa página só, serifas de alta qualidade (Martina Plantijn e Signifier) e muito espaço em branco. O livro em destaque, com leitura gratuita online, mostra como dar protagonismo a uma obra. Algumas listas (imprensa, entrevistas) param em 2015 e 2019. O que copiar: a disciplina de poucas seções e a tipografia serifada cuidadosa, não a estrutura de portfólio.

**6. Nicholas Carlini (Anthropic, segurança de aprendizado de máquina).** Página escrita à mão, leve (cerca de 9 KB e um script), com Lora no corpo, entrelinha generosa e notas laterais. O diferencial é a prosa: os trabalhos selecionados são explicados em linguagem acessível, com o vídeo da palestra e um parágrafo sobre por que o resultado importa; a página de artigos tem índice por ano e links para arXiv, PDF, GitHub e YouTube. A seção de trabalhos recentes é longa e mistura anos sem datas no título. É o melhor modelo de segurança para quem quer voz própria.

**7. Amit Patel, Red Blob Games.** Referência mundial em explicações interativas, aqui organizadas por verbos (aprender, brincar, refletir), com miniaturas e uma frase de abertura que diz exatamente o que o site faz. A medida da linha é controlada (cerca de 66 caracteres) e a combinação de títulos serifados com corpo sem serifa é exemplar. Faltam datas visíveis nos tutoriais e o site não pretende ser acadêmico. O que copiar: transformar um ou dois conceitos das próprias aulas de redes ou segurança em explicações interativas, destacadas com miniatura.

**8. Andy Pavlo (Carnegie Mellon, bancos de dados).** Prova que humor e rigor convivem: a voz é inconfundível, e mesmo assim a informação acadêmica está toda lá. A página de artigos tem miniatura da primeira página, botões DOI, CODE e PDF e links para DBLP e Google Scholar; a tipografia combina DM Serif Display e DM Sans. O aviso no topo sobre orientação é honesto, mas já estava defasado em dezembro de 2026, e as miniaturas não têm texto alternativo. O que copiar: o aviso curto sobre disponibilidade para orientar, mantido com data.

**9. Benjamin Pierce (University of Pennsylvania, linguagens de programação).** HTML próprio, sem scripts, com variáveis CSS, modo escuro automático e títulos serifados sobre corpo sem serifa. Uma frase diz o que pesquisa, o destaque do momento vem logo abaixo, e as publicações estão organizadas em cerca de 20 tópicos, com seção de recentes, lista cronológica e BibTeX por entrada. O rodapé mostra "Updated November 21, 2026". A página inicial acumula listas longas (comitês, disciplinas antigas). O que copiar: a data de atualização no rodapé e o destaque do momento logo abaixo da apresentação.

**10. Arvind Narayanan (Princeton, privacidade e impactos sociais da IA).** A página abre com uma frase-síntese ("I study AI and its societal impact") e conta a trajetória por programas de pesquisa, do atual para o antigo, cada um com parágrafo e vídeo. As publicações têm etiquetas de tipo, marca de revisão por pares e destaques. Falta foto e o visual é genérico; os vídeos incorporados pesam. O que copiar: organizar a página inicial em três ou quatro linhas de pesquisa, cada uma com um parágrafo, o resultado principal e um "ver mais".

**11. Phillip Isola (MIT, visão e aprendizado de máquina).** Equilibra leveza visual e conteúdo: as linhas de pesquisa são apresentadas como perguntas abertas, expansíveis, e cada artigo em destaque tem miniatura, links e um parágrafo que o conecta a trabalhos anteriores. A fonte Helvetica de peso 300 em cinza pode cansar e tem contraste baixo, e a página inicial lista todo o grupo. O que copiar: pesquisa como duas ou três grandes perguntas e uma frase de contexto para cada artigo destacado.

**12. Gwern Branwen (ensaios sobre IA e estatística).** É a referência mundial em tipografia web e em ferramentas de leitura: notas laterais, prévias de links ao passar o mouse, transclusões, modo escuro, capitulares decorativas e uma página que documenta o próprio design. O conteúdo é vasto e organizado por tema, com changelog público. Para quem chega procurando "quem é e o que fez", a densidade intimida. O que copiar: prévias de links e notas laterais em páginas de projetos, e a data de atualização em cada página.

**13. Jeff Huang (Brown, HCI).** Site escrito à mão, sem scripts, coerente com o ensaio do autor sobre páginas feitas para durar. Em segundos se sabe quem é e o que pesquisa; os artigos têm PDF hospedado no próprio site, link do projeto ou do código e prêmios destacados. Os recursos públicos que ele mantém (como a lista de Best Paper Awards) trazem tráfego e fazem do site uma referência. A página é longa e o visual é o padrão do Bootstrap. O que copiar: PDFs próprios com links estáveis e um recurso útil para a comunidade.

**14. Kieran Healy (Duke, sociologia).** Junta perfil acadêmico e voz pessoal numa página com tipografia de autor (Valkyrie, de Matthew Butterick), seis obras selecionadas e os textos recentes do blog, lado a lado. As publicações são organizadas por tipo, com resumo e PDF, e há até uma categoria de "artigos aposentados". Falta foto e uma frase de pesquisa na abertura, e o bloqueio de zoom é um deslize de acessibilidade. O que copiar: obras selecionadas e textos recentes na mesma página inicial.

**15. Simon Peyton Jones (Epic Games, linguagens funcionais).** Melhor exemplo de template bem usado (Jekyll com Minimal Mistakes): navegação exemplar, página inicial enxuta e publicações por ano com links para vídeo e slides. O valor está no conteúdo para a comunidade, como os guias clássicos de como escrever um artigo e dar uma palestra. O visual é o padrão do tema e a pesquisa atual é descrita em poucas linhas. O que copiar: publicar guias práticos para alunos (escrita, apresentação, projeto) no próprio site.

**16. Michael Nielsen (caderno em michaelnotebook.com).** O domínio antigo, michaelnielsen.org, hoje exibe a página padrão da hospedagem; o trabalho vive no caderno gerado com Pandoc, sóbrio, serifado e com textos alternativos exemplares. A seleção de trabalhos recentes aparece em cartões com miniatura, e uma página de projetos traz a lista completa com datas e uma linha do tempo visual. Quem chega sem contexto não descobre vínculo nem contato direto. O que copiar: seleção curada com miniaturas mais uma lista cronológica completa; e a lição de manter o domínio antigo apontando para o novo.

**17. Nick McKeown (Stanford, emérito, redes).** Página limpa, com retrato sobre imagem do campus, vermelho de Stanford e creme como fundo. A página de artigos é organizada por tema (mais citados, redes programáveis, SDN, verificação de redes, data center, controle de congestionamento), com botões de PDF, resumo e BibTeX expansíveis. A biografia é longa demais para a inicial, a fonte declarada (Source Sans Pro) não é carregada e o resumo exibido para o artigo do OpenFlow parece trocado. O que copiar, sobretudo para redes: publicações por tema com "mais citados" no topo.

**18. Andy Matuschak (pesquisador independente).** Comunica uma visão de pesquisa forte em uma frase e organiza o trabalho como perguntas e ensaios, com tipografia própria (Spartan MB e Alegreya Sans SC) e paleta rosada muito reconhecível. Não serve como site acadêmico formal: não há lista de publicações, CV nem datas claras. O que copiar: abrir com uma frase-missão e apresentar projetos como perguntas de pesquisa com um subtítulo cada.

**19. Martin Kleppmann (Cambridge, sistemas distribuídos).** Uma página só responde quem é, o que escreveu e onde vai falar, com datas explícitas, palestras futuras e a separação entre posts recentes e "clássicos que continuam populares". A tipografia serifada lembra um livro. Falta `<meta name="viewport">`, o que miniaturiza a página no celular, e a foto não tem texto alternativo. O que copiar: lista de palestras com data, inclusive as futuras, e o destaque para os textos antigos mais lidos.

**20. Bartosz Ciechanowski (ensaios interativos).** Padrão ouro de explicação interativa: simulações 3D manipuláveis no meio do texto, coluna legível e tipografia limpa. Não há página sobre o autor, a inicial abre um artigo gigante (cerca de 41 KB só de HTML) e o último artigo é de dezembro de 2024. O que copiar: converter uma figura-chave de um artigo ou de uma disciplina numa pequena demonstração no navegador.

**21. Franziska Roesner (University of Washington, segurança e privacidade).** Clareza máxima: nome, cargo, laboratório, interesses atuais em lista curta e uma chamada explícita e datada para doutorado, com "Last updated December 2026" visível. A fonte serifada Spectral e o roxo da UW dão identidade sóbria. Falta `<meta name="viewport">`, e as publicações são uma lista simples por ano, sem destaques nem links de código. O que copiar: o parágrafo datado dizendo se está aceitando orientandos, em quais temas e como proceder.

**22. Shriram Krishnamurthi (Brown, linguagens e educação em computação).** A seção "My Focus" é um modelo de como explicar uma agenda de pesquisa em poucas frases encadeadas, sem jargão. As publicações estão por ano e por tópico, cada artigo com página própria, e o site é gerado com Pollen (Racket). O visual é o padrão do Bootstrap, com blocos em tons pastel, e os parágrafos da inicial são longos. O que copiar: a agenda de pesquisa escrita como visão, não como lista de áreas.

**23. Steven Strogatz (Cornell, matemática aplicada).** O melhor uso de Squarespace da amostra: PT Serif, fotografia profissional e um bloco de destaques com um item para pesquisa, comunicação e ensino. A página de pesquisa por tema, com parágrafo explicativo e PDFs, é exemplar. Perde em leveza (54 scripts na página inicial) e tem seções datadas que envelhecem à vista ("Recent Activities" parado em 2022). O que copiar: o bloco de destaques com um item recente por pilar (pesquisa, ensino, extensão).

**24. Andrej Karpathy (independente, IA).** A página única tem a linha do tempo da carreira como espinha dorsal, com cartões de imagem para palestras, cursos e projetos, e dá destaque ao ensino. É muito leve. O parágrafo de humor no topo ocupa espaço nobre, as imagens não têm texto alternativo e o vínculo atual não é dito com clareza. O que copiar: a trajetória contada como linha do tempo curta em primeira pessoa, com ensino em evidência.

**25. Sasha Rush (aprendizado de máquina e NLP).** Página semântica e leve (menos de 3 KB de HTML, sem scripts), com uma vitrine de cerca de 17 trabalhos selecionados com miniatura, misturando artigos, software e material didático. Não deixa claros o vínculo atual nem os temas em andamento, e a vitrine em tabela prejudica a acessibilidade. O que copiar: vitrine curta de 10 a 15 trabalhos, incluindo ferramentas e materiais de ensino, logo abaixo de uma bio de três linhas.

**26. Bruce Schneier (Harvard Kennedy School, segurança).** O site de segurança mais vivo da amostra: post novo no próprio dia da visita, newsletter e menu maduro que separa blog, ensaios, livros, palestras e a seção acadêmica (artigos por data e por assunto, páginas dos algoritmos criptográficos). A página inicial é só blog, quem procura o pesquisador precisa clicar em "Academic", e há bloqueio de zoom. O que copiar: separar no menu os tipos de produção, cada um com sua página.

**27. Stephen Wolfram (Wolfram Research).** Visual coerente e profissional, com capas de livros na inicial e publicações filtráveis por cerca de 25 temas e por "recentes e populares". Mistura site pessoal e corporativo, espalha conteúdo por subdomínios e não mostra datas na inicial. O que copiar: o filtro de publicações por tema.

**28. Sebastian Raschka (independente, aprendizado de máquina).** Marca pessoal coerente (livros, newsletter, cursos) e atualização diária, com um caminho claro para iniciantes ("Start Here", "Best Articles") e boa acessibilidade. Como site acadêmico, a pesquisa fica escondida no menu "More", e o menu tem itens demais. O que copiar: um bloco "Comece por aqui" com os melhores textos e materiais para quem chega pela primeira vez.

**29. Yoshua Bengio (Université de Montréal, Mila e LawZero).** É um dos dois únicos sites multilíngues ranqueados (inglês e francês, com seletor visível), feito em Drupal 11, com retrato grande e notícias frequentes. Parece site de assessoria: banner de cookies, terceira pessoa e produção acadêmica escondida, sem lista organizada de publicações. O que copiar: a troca de idioma visível no menu e o conteúdo completo em cada idioma.

**30. Geoffrey Hinton (University of Toronto, emérito).** Redesenho recente em Bootstrap 5 com Inter, blocos de seção e encaminhamento explícito para cada público: imprensa, convites de palestra e alunos (com aviso de que não aceita mais orientandos). O topo fala do livro, não de quem ele é, e os rótulos do filtro de publicações por tema estão incompletos. O que copiar: seções separadas por público, cada uma com instruções objetivas.

**31. Jeff Erickson (University of Illinois Urbana-Champaign, algoritmos).** Une pesquisa, ensino e material aberto numa página curta e com voz própria: retrato desenhado pelo filho, livro-texto gratuito em destaque, histórico de disciplinas por semestre e publicações com marca de novidade, asterisco para coautores alunos e versão por assunto, incluindo artigos de educação em computação. O visual é básico e alguns itens "a aparecer" de 2025 não foram atualizados. O que copiar: disciplinas por semestre com link para cada curso e material didático aberto na inicial.

**32. Raj Chetty (Harvard, economia).** Cargo, tema e contato aparecem de imediato; cada artigo vem com manuscrito, slides, dados e página do projeto, e a inicial destaca três trabalhos com miniatura. O tema comercial de WordPress é genérico e pesado (59 scripts e dezenas de folhas de estilo na inicial), e não há datas visíveis. O que copiar: para cada artigo, manuscrito, slides e dados ou código lado a lado.

**33. Mihir Bellare (UC San Diego, criptografia).** Página enxuta (modelo Editorial da HTML5 UP) em que cada artigo leva ao vídeo da palestra do aluno coautor, um gesto elegante de crédito. Mas há restos do modelo não personalizados ("© Untitled"), bloqueio de zoom e publicações paradas em 2024. O que copiar: ligar cada artigo ao vídeo da apresentação, creditando quem apresentou.

**34. Lilian Weng (ensaios técnicos de IA).** Blog em Hugo, leve e confortável, com busca, tags, tempo de leitura e revisões de literatura que viraram referência. Não diz quem ela é, onde trabalha nem o que pesquisa; não há bio nem publicações. O que copiar: uma série de textos didáticos longos, datados e etiquetados, como vitrine de autoridade (útil para quem ensina IA).

**35. Bret Victor (Dynamicland).** Identidade visual inesquecível (fundo azul-marinho, Avenir, ilustrações) e obra contada em fases, cada uma com um lema. A fonte de 13 px e o contraste baixo prejudicam a leitura, e não há cargo, contato nem lista de artigos. O que copiar: organizar a trajetória em fases com um título para cada, em vez de uma lista sem narrativa.

**36. Erik Demaine (MIT, algoritmos).** A vitrine visual, com pilhas de imagens que alternam algoritmos, origami e arte, comunica a amplitude do trabalho em segundos, e cada seção informa a data de atualização. Mas o visual é dos anos 2000, sem `<meta name="viewport">`, e os artigos estão numa página única de cerca de 450 KB, sem filtros nem miniaturas. O que copiar: uma imagem marcante por projeto ou disciplina e a data de atualização por seção.

**37. Remzi Arpaci-Dusseau (University of Wisconsin-Madison, sistemas operacionais).** Foto de fundo em tela cheia (ele dando aula), destaque para o livro gratuito OSTEP e descrições informais de uma frase por artigo recente. Há um texto provisório esquecido na inicial ("Test Quote, Test Author"), um link "News?" com interrogação e lista de publicações curta e sem datas. O que copiar: uma frase simples, que um aluno de graduação entenda, para cada artigo recente.

**38. Nicky Case (explicações interativas).** Voz e ilustrações inesquecíveis, com a produção agrupada pelo que o visitante quer fazer (jogar, ler, assistir). Não há datas nem sinais de atualização, e as imagens não têm texto alternativo. O que copiar: agrupar materiais de ensino e divulgação por modo de uso (ler, assistir, experimentar).

**39. James Mickens (Harvard, sistemas e segurança).** O site mais engraçado da amostra: humor coerente até nos textos alternativos e uma seção "Wisdom" com palestras e ensaios satíricos, sobre a plataforma institucional de Harvard (o que garante manutenção e acessibilidade). A inicial não diz de forma direta o que ele pesquisa nem como contatá-lo. O que copiar: uma seção de palestras e divulgação que mostre a voz do professor, separada da lista formal de artigos.

**40. Sean Carroll (Johns Hopkins, física).** A página "Annotated Publications" transforma a lista de artigos numa narrativa por tema, com texto explicativo para cada linha de pesquisa, e o podcast mantém o site atualizado. A inicial privilegia mídia e livros, há um shortcode quebrado no calendário e três fontes decorativas competem entre si. O que copiar: um parágrafo explicando cada linha de pesquisa antes da respectiva lista de artigos.

## 4. Rankings por arquétipo

Os arquétipos seguem a classificação das fichas. Cada lista mostra a posição no ranking geral e a nota final.

### 4.1 Acadêmico clássico de uma página (o arquétipo dominante no topo)

1. Hari Balakrishnan (1º, 8,72)
2. Jon Barron (3º, 8,50)
3. Michael Bernstein (4º, 8,50)
4. Nicholas Carlini (6º, 8,43)
5. Andy Pavlo (8º, 8,38)

### 4.2 Melhor minimalista (texto puro, pouco ou nenhum CSS)

1. Terence Tao (51º, 6,30): página da UCLA que remete a um banco de artigos pesquisável e ao blog, atualizado em dezembro de 2026; conteúdo excelente, forma mínima.
2. Steven Bellovin (56º, 6,15): inicial curta e honesta, com o aviso de aposentadoria em destaque e publicações por tema; sem `viewport` e sem resumo da pesquisa.
3. Percy Liang (62º, 5,98): clareza alta e voz própria, visual de HTML simples.

Leitura importante: o minimalismo puro, sem CSS nem `viewport`, perde para o minimalismo cuidado. Os sites que parecem minimalistas e estão no topo (Carlini, Barron, Rush, Pierce) têm poucos elementos, mas tipografia, medida de linha e responsividade trabalhadas; por isso foram classificados como acadêmicos clássicos.

### 4.3 Melhor template

1. Simon Peyton Jones (15º, 8,05): Jekyll com Minimal Mistakes.
2. Steven Strogatz (23º, 7,53): Squarespace.
3. Raj Chetty (32º, 7,23): WordPress com tema Enfold.
4. Mihir Bellare (33º, 7,20): HTML5 UP Editorial.
5. Chelsea Finn (46º, 6,58): template Jon Barron.

Observação: Kieran Healy (14º) usa Hugo com o tema "even", mas tão personalizado que foi classificado como blog. O próprio site de Jon Barron (3º) é a origem do template homônimo. Boaz Barak (52º) usa Hugo Academic, precursor do Hugo Blox.

### 4.4 Melhor portfólio visual

1. Frank Chimero (5º, 8,50)
2. Andy Matuschak (18º, 7,80)
3. Andrej Karpathy (24º, 7,50)
4. Bret Victor (35º, 7,10)
5. Erik Demaine (36º, 6,98)

### 4.5 Melhor blog ou ensaios

1. Gwern Branwen (12º, 8,22)
2. Kieran Healy (14º, 8,10)
3. Michael Nielsen, caderno (16º, 8,05)
4. Bruce Schneier (26º, 7,40)
5. Sebastian Raschka (28º, 7,35)

### 4.6 Melhor interativo ou explorável

1. Amy J. Ko (2º, 8,58): interativo no sentido acadêmico (descobertas expansíveis, busca e miniaturas nas publicações).
2. Amit Patel, Red Blob Games (7º, 8,40)
3. Bartosz Ciechanowski (20º, 7,60)

### 4.7 Melhor institucional

1. Stephen Wolfram (27º, 7,38)
2. Yoshua Bengio (29º, 7,30)
3. Anja Feldmann (54º, 6,20), perfil no Max Planck Institute for Informatics.

## 5. Top 10 de redes e segurança

| Pos. no grupo | Pos. geral | Nome | Área | Nota final |
|---:|---:|---|---|---:|
| 1 | 1 | Hari Balakrishnan (MIT) | Redes | 8,72 |
| 2 | 6 | Nicholas Carlini (Anthropic) | Segurança de aprendizado de máquina | 8,43 |
| 3 | 10 | Arvind Narayanan (Princeton) | Privacidade e IA | 8,28 |
| 4 | 17 | Nick McKeown (Stanford) | Redes | 8,03 |
| 5 | 21 | Franziska Roesner (University of Washington) | Segurança e privacidade | 7,55 |
| 6 | 26 | Bruce Schneier (Harvard Kennedy School) | Segurança | 7,40 |
| 7 | 33 | Mihir Bellare (UC San Diego) | Criptografia | 7,20 |
| 8 | 41 | Tadayoshi Kohno (Georgetown, conforme o site) | Segurança | 6,78 |
| 9 | 42 | Ari Juels (Cornell Tech) | Segurança e criptografia | 6,78 |
| 10 | 45 | Keith Winstein (Stanford) | Redes | 6,60 |

Comentário: a área de redes e segurança tem nomes enormes com sites muito fracos. Jennifer Rexford (81º), Dan Boneh (82º), Stefan Savage (87º), Vern Paxson (96º) e Matt Blaze (85º) mantêm páginas em HTML antigo, sem `viewport`, com publicações em listas sem contexto. Ross Anderson (72º) tem conteúdo riquíssimo e personalidade, mas o visual é antigo. Na Europa, Laurent Vanbever (75º, ETH), Jon Crowcroft (95º, Cambridge), Anja Feldmann (54º, Max Planck) e Katerina Argyraki (93º, EPFL) dependem de páginas institucionais ou de HTML simples. Três sites pessoais importantes de redes e segurança não puderam ser lidos ao vivo (Scott Shenker, Matthew Green e Mark Handley), e o domínio pessoal de Nick Feamster exibe hoje a página padrão da hospedagem. Resultado prático: um professor brasileiro de redes e segurança com um site do nível dos dez primeiros do ranking geral estaria, visualmente, acima de quase todos os líderes da própria área.

## 6. Padrões recorrentes nos melhores sites

1. **Uma frase de pesquisa no topo.** Os melhores dizem em uma linha o que estudam ("I study AI and its societal impact", em Narayanan; a frase de abertura de Bernstein; a "My Focus" de Krishnamurthi). Quem não faz isso (Healy, Weng, Mickens, Ciechanowski) perde pontos de clareza mesmo com design excelente.
2. **Publicações com contexto, não só citação.** Miniatura, uma frase de contribuição e links (PDF, DOI, código, slides, vídeo) aparecem em Barron, Bernstein, Isola, Pavlo, Ko e Rush. Os selecionados ficam em destaque (cor de fundo, seção própria ou "mais citados").
3. **Duas formas de navegar as publicações.** Balakrishnan, Pierce, McKeown, Krishnamurthi, Erickson, Wolfram e Carroll oferecem visão por tema além da cronológica. A visão por tema conta uma história; a cronológica prova produtividade.
4. **Sinais explícitos de atualização.** "Last updated" no rodapé (Pierce, Roesner, Ko, Demaine), palestras futuras com data (Kleppmann) e notícias datadas. No Top 40, a maioria tem conteúdo de 2026 visível.
5. **HTML leve e escrito à mão (ou gerador estático).** 27 dos 40 primeiros não mostram indício de CMS; a mediana do HTML no Top 40 é de cerca de 9 KB, com 3 scripts, e nenhum passa de 50 KB de HTML. Os sites em CMS comercial que entraram (Strogatz, Chetty, Carroll, Mickens) pagam em leveza.
6. **Responsividade básica feita.** 92% do Top 40 declara `<meta name="viewport">` e 78% declara `lang`, contra 41% e 36% no restante.
7. **Tipografia com intenção.** A combinação título serifado e corpo sem serifa (Balakrishnan, Pierce, Red Blob Games, Pavlo) ou corpo serifado para leitura longa (Carlini, Kleppmann, Roesner, Healy, Gwern, Nielsen), sempre com medida de linha limitada (60 a 70 caracteres).
8. **Encaminhamento por público.** Avisos para candidatos a orientação (Pavlo, Roesner, Hinton, Ko), imprensa e convites (Hinton), alunos de disciplinas (Erickson).
9. **Valorização do grupo.** Rostos dos alunos coautores (Bernstein), vídeo do aluno que apresentou (Bellare), asterisco para coautores alunos (Erickson).
10. **Um diferencial de conteúdo que gera tráfego.** Guias de pesquisa (Peyton Jones), listas e dados úteis (Huang), livros abertos (Erickson, Arpaci-Dusseau, Krishnamurthi), explicações interativas (Red Blob Games, Ciechanowski).
11. **Foto presente, mas não decisiva.** 75% dos sites têm foto, tanto no Top 40 quanto no restante; a foto ajuda, mas não substitui a frase de pesquisa.

## 7. Antipadrões observados

1. **Sem `<meta name="viewport">`.** 39 dos 101 sites ranqueados; a página aparece miniaturizada no celular (Kleppmann, Roesner e Demaine perderam posições só por isso).
2. **Sem atributo `lang`.** 48 dos 101; leitores de tela leem com a pronúncia errada. Para um site trilíngue, é obrigatório em cada página.
3. **Domínio pessoal caducado ou vazio.** `feamster.com` e `michaelnielsen.org` exibem a página padrão "almost here" da hospedagem; links antigos em artigos e currículos levam ao vazio.
4. **Dependência de servidor institucional.** Os sites de John Ousterhout e Christopher Manning (servidores da Stanford), Mark Handley (UCL) e Adrian Sampson (Cornell, erro 504) estavam fora do ar no dia da visita.
5. **Desafio anti-robô na página pessoal.** Matthew Green, Mark Guzdial e Avi Wigderson ficam atrás de um desafio do Cloudflare; Scott Shenker e Bernhard Schölkopf recebem 403. Isso esconde o site de buscadores, arquivos e ferramentas de citação.
6. **Restos de template e textos provisórios.** "Test Quote, Test Author" (Arpaci-Dusseau), "© Untitled" (Bellare), shortcode cru `[ecs-list-events]` (Carroll).
7. **Avisos e eventos vencidos.** Eventos de 2020 anunciados como próximos (Wadler), aviso de setembro de 2026 ainda no topo (Pavlo), "Recent Activities" de 2022 (Strogatz), publicações de Matt Might paradas em 2017.
8. **Não dizer quem é.** Lilian Weng, Bartosz Ciechanowski e James Mickens não dizem na inicial o que pesquisam, onde trabalham ou como contatá-los.
9. **Lista de publicações sem forma.** Páginas gigantes sem filtro (cerca de 450 KB em Demaine), blocos de texto sem PDFs próprios (Kohno no Google Sites), publicações só em PDF de CV.
10. **Bloqueio de zoom e imagens sem texto alternativo.** `user-scalable=no` em Schneier, Healy e Bellare; miniaturas ou fotos sem `alt` em Bernstein, Pavlo, Karpathy e Winstein (42 imagens sem texto alternativo).
11. **E-mail em imagem e HTML exportado do Word.** Ari Juels publica o e-mail como imagem; a página de Ion Stoica é HTML exportado do Word em UTF-16.
12. **CMS pesado para pouco conteúdo.** A inicial de Raj Chetty tem 59 scripts e a de Strogatz, 54, para páginas que seriam estáticas.
13. **Conteúdo trocado ou desalinhado.** Resumo de outro artigo exibido sob o OpenFlow (McKeown); cargo desatualizado em relação à página do grupo (Vanbever).

## 8. Quinze recomendações para um site acadêmico pessoal trilíngue (PT, EN, ES)

1. **Estrutura de URLs por idioma, com o mesmo caminho nos três.** Use `/pt/`, `/en/` e `/es/` (por exemplo, `/pt/publicacoes/`, `/en/publications/`, `/es/publicaciones/`), com `<html lang="pt-BR">`, `lang="en"` e `lang="es"` em cada página, e links `<link rel="alternate" hreflang="...">` entre as três versões e um `x-default`.
2. **Seletor de idioma visível no topo, com o nome do idioma na própria língua** ("Português", "English", "Español"), sem bandeiras, levando à mesma página no outro idioma (como em Bengio, mas sem esconder a pesquisa).
3. **Gerador estático com internacionalização nativa e um só arquivo de dados.** Hugo ou Eleventy, com bio, resumo de pesquisa e chamadas traduzidos à mão em três arquivos, e as publicações geradas de um único arquivo BibTeX (ou JSON) compartilhado; os títulos dos artigos ficam no idioma original. Sem CMS, sem banco de dados e com HTML abaixo de 50 KB e no máximo 3 scripts na inicial.
4. **Frase de pesquisa no topo, em cada idioma.** Uma linha que diga o que você estuda em redes, segurança, IA e educação em computação, seguida de três a quatro linhas de pesquisa com um parágrafo cada (modelo Narayanan e Krishnamurthi).
5. **Descobertas, não só áreas.** Para cada linha, duas ou três frases de resultado que se expandem para os artigos que as sustentam (modelo Amy J. Ko).
6. **Publicações selecionadas com miniatura e frase de contribuição** na inicial (5 a 8 itens, modelo Barron e Isola), e uma página completa com alternância entre visão por tema e por ano, filtros, prêmios marcados e botões PDF, DOI, código, slides e vídeo em cada item (modelo Balakrishnan e McKeown).
7. **Identificadores e bases brasileiras e internacionais lado a lado.** Links para Lattes, ORCID, Google Scholar, DBLP e, se houver, Scopus, no cabeçalho ou na página de contato.
8. **Página "Orientação" datada, nos três idiomas.** Diga se está aceitando alunos neste ciclo (IC, mestrado, doutorado), em quais temas, como se candidatar e o que enviar (modelo Roesner e Pavlo), com a data da última revisão.
9. **Seções por público.** Alunos das disciplinas, candidatos à orientação, imprensa e convites para palestras, cada um com instruções objetivas (modelo Hinton).
10. **Ensino como vitrine.** Disciplinas por semestre com link para cada curso e materiais abertos em destaque (modelo Erickson); como o tema inclui educação em computação, publique também os artigos dessa linha na mesma lista.
11. **Uma ou duas explicações interativas** de conceitos de redes ou segurança (por exemplo, controle de congestionamento ou um ataque clássico), feitas para as aulas e destacadas com miniatura na inicial (modelo Red Blob Games e Ciechanowski).
12. **Valorize o grupo.** Página do grupo com fotos dos membros atuais e o destino de cada ex-aluno (como Juels e Percy Liang), asterisco ou foto dos alunos coautores nas publicações (Erickson, Bernstein) e vídeo da apresentação do aluno quando houver (Bellare).
13. **Tipografia e acessibilidade como requisito.** Título serifado e corpo sem serifa (ou corpo serifado para textos longos), coluna de 60 a 70 caracteres, contraste AA, modo escuro por `prefers-color-scheme`, `<meta name="viewport">` sem bloquear o zoom, texto alternativo em toda foto e miniatura, e-mail em texto (com proteção simples contra robôs, nunca como imagem).
14. **Sinais de atualização e manutenção.** "Atualizado em" no rodapé de cada página, notícias datadas (no máximo cinco na inicial), remoção automática de avisos vencidos e um calendário semestral de revisão; nada de textos provisórios.
15. **Domínio próprio e hospedagem resiliente.** Domínio pessoal com renovação automática, site estático em hospedagem que não exija desafio anti-robô para leitura (GitHub Pages, Cloudflare Pages sem modo de desafio, ou servidor da universidade com espelho), página institucional apontando para ele, `og:image` e metadados para compartilhamento, e redirecionamentos permanentes sempre que um endereço mudar.

## 9. Candidatos visitados que não entraram no Top 40

- Tadayoshi Kohno (<https://sites.google.com/view/yoshi-kohno>): 41º lugar, nota 6,78. O visual é o padrão do Google Sites, sem identidade tipográfica, e a lista de publicações é um bloco de texto sem destaques nem PDFs próprios.
- Ari Juels (<https://www.arijuels.com/>): 42º lugar, nota 6,78. Tema genérico já datado, e-mail em imagem e menu de ensino entupido de disciplinas antigas.
- Chris Olah (<https://colah.github.io/>): 43º lugar, nota 6,73. Sem datas nem bio na página inicial, parece abandonado; quem ele é só aparece na página About.
- Matt Might (<https://matt.might.net/>): 44º lugar, nota 6,62. Lista de publicações parada em 2017, desalinhada com a atuação atual em medicina de precisão; visual sem cuidado.
- Keith Winstein (<https://cs.stanford.edu/~keithw/>): 45º lugar, nota 6,60. Largura fixa e ausência de menu tornam a página difícil no celular e cansativa de percorrer; não há hierarquia visual além dos títulos.
- Chelsea Finn (<https://ai.stanford.edu/~cbfinn/>): 46º lugar, nota 6,58. Sem publicações nem notícias próprias, o visitante precisa sair do site para ver a pesquisa.
- Lance Fortnow (<https://lance.fortnow.com/>): 47º lugar, nota 6,53. Cartões genéricos com emojis lembram modelo pronto; 'Recent Publications' com itens de 2022 e 2024 e lista completa num subdomínio antigo enfraquecem a parte acadêmica.
- Nick Feamster (<http://people.cs.uchicago.edu/~feamster/>): 48º lugar, nota 6,42. O certificado TLS inválido no https, o menu e as publicações dependentes de JavaScript e o visual genérico de Bootstrap prejudicam acesso e memorabilidade.
- John Baez (<https://math.ucr.edu/home/baez/>): 49º lugar, nota 6,40. Visual cru de HTML sem estilo, com linha longa demais em monitores largos e acervo heterogêneo.
- Bryan Ford (<https://bford.info/>): 50º lugar, nota 6,35. Visual dos anos 1990 com tags font e cor de fundo datada; e-mail em imagem e ausência de resumo da pesquisa na lista de artigos.
- Terence Tao (<https://www.math.ucla.edu/~tao/>): 51º lugar, nota 6,30. A página institucional é um documento do Google Docs exportado, com links redirecionados e listas de links antigos que poluem a leitura.
- Boaz Barak (<https://www.boazbarak.org/>): 52º lugar, nota 6,25. Página inicial longa demais e publicações espalhadas em três lugares, uma delas praticamente vazia; rodapé de 2021 passa impressão de abandono.
- Hadley Wickham (<https://hadley.nz/>): 53º lugar, nota 6,20. Não mostra pacotes, palestras, artigos nem novidades; para um acadêmico, faltaria toda a produção.
- Anja Feldmann (<https://www.mpi-inf.mpg.de/departments/inet/people/anja-feldmann>): 54º lugar, nota 6,20. Não há visão da agenda de pesquisa nem destaques; os resumos inteiros tornam a página extensa e difícil de percorrer.
- Mor Harchol-Balter (<https://www.cs.cmu.edu/~harchol/>): 55º lugar, nota 6,15. Visual de tabela dos anos 1990, sem viewport e sem tipografia cuidada.
- Steven Bellovin (<https://www.cs.columbia.edu/~smb/>): 56º lugar, nota 6,15. Visual datado e sem hierarquia; não há resumo do que ele pesquisa na página inicial.
- Kaiming He (<https://people.csail.mit.edu/kaiming/>): 57º lugar, nota 6,10. Layout fixo de tabela, sem viewport, e contador de visitas dos anos 2000; nenhuma imagem ou miniatura que ajude a varrer a lista.
- Alexei Efros (<https://people.eecs.berkeley.edu/~efros/>): 58º lugar, nota 6,10. Estética e estrutura de 2005: tabela fixa, GIFs, sem responsividade; página extensa demais sem resumo de temas.
- Zico Kolter (<https://zicokolter.com/>): 59º lugar, nota 6,10. Publicações paradas em 2024 e título ainda com cargo antigo; template genérico sem identidade.
- Jeffrey Heer (<https://homes.cs.washington.edu/~jheer/>): 60º lugar, nota 6,10. Layout fixo de 960 px sem viewport e destaques parados em 2019 fazem o site parecer abandonado.
- Tim Roughgarden (<https://timroughgarden.org/>): 61º lugar, nota 6,08. HTML de era antiga, sem viewport e com tabela de layout; visual sem hierarquia além de `<h2>` e listas, e a foto domina a tela.
- Percy Liang (<https://cs.stanford.edu/~pliang/>): 62º lugar, nota 5,98. Design inexistente e sem responsividade; a página de artigos foi praticamente abandonada em favor do Scholar.
- Ronald Rivest (<https://people.csail.mit.edu/rivest/>): 63º lugar, nota 5,95. Sem nenhum cuidado visual ou de responsividade; parece uma página dos anos 1990.
- Edward Tufte (<https://www.edwardtufte.com/>): 64º lugar, nota 5,93. É uma vitrine comercial: não há pesquisa, artigos ou ensino, e o visual genérico contrasta com a reputação de design do autor.
- Adrian Perrig (<https://netsec.ethz.ch/people/aperrig/>): 65º lugar, nota 5,90. Não há bio, foto de destaque, resumo da pesquisa nem seleção de trabalhos; parece uma ficha de banco de dados.
- Jim Kurose (<https://www-net.cs.umass.edu//personnel/kurose.html>): 66º lugar, nota 5,88. Publicações terceirizadas para uma página de grupo desatualizada (2022) e com visual dos anos 1990; nada na inicial resume a pesquisa atual.
- Philip Guo (<https://pg.ucsd.edu/>): 67º lugar, nota 5,85. Visual cru, sem responsividade nem navegação interna; uma única página com toda a produção fica pesada.
- Ben Recht (<https://www.argmin.net/>): 68º lugar, nota 5,75. Como site acadêmico falha: não diz cargo, pesquisa nem publicações sem passar por outro site; depende de plataforma de terceiros.
- Scott Aaronson (<https://www.scottaaronson.com/>): 69º lugar, nota 5,75. Sem nenhum design nem responsividade, e o aviso em caixa alta domina o topo.
- Ben Shneiderman (<https://www.cs.umd.edu/users/ben/>): 70º lugar, nota 5,73. Visual datado e não responsivo, conteúdo parado desde 2022 e página inicial que parece um currículo de honrarias.
- Michael Wooldridge (<https://www.cs.ox.ac.uk/people/michael.wooldridge/>): 71º lugar, nota 5,68. A lista de publicações está parada em 2022 e fora do padrão visual; nada da pesquisa atual aparece com destaque.
- Ross Anderson (<https://www.cl.cam.ac.uk/archive/rja14/>): 72º lugar, nota 5,65. Excesso de texto e links sem hierarquia visual; a página está congelada desde 2024.
- Leslie Lamport (<https://lamport.azurewebsites.net/>): 73º lugar, nota 5,62. Visual de 1995, sem suporte a celular, e a inicial nada diz sobre a área de pesquisa a quem não o conhece.
- Philip Wadler (<https://homepages.inf.ed.ac.uk/wadler/>): 74º lugar, nota 5,55. Seção de próximos eventos parada em 2020 e vagas de doutorado já preenchidas no topo passam impressão de abandono; visual e estrutura muito datados.
- Laurent Vanbever (<https://vanbever.eu/>): 75º lugar, nota 5,55. Está desatualizado (cargo antigo, CV de 2021) e não é responsivo; toda a substância está em outro site.
- Daniel J. Bernstein (<https://cr.yp.to/>): 76º lugar, nota 5,53. A raiz não diz quem é a pessoa, o que pesquisa nem onde trabalha; a lista alfabética de artigos não ajuda o leitor novo.
- Donald Knuth (<https://www-cs-faculty.stanford.edu/~knuth/>): 77º lugar, nota 5,53. Visual de 1995, sem responsividade nem acessibilidade, e nada sobre pesquisa na página inicial.
- Andrew Gelman (<https://sites.stat.columbia.edu/gelman/>): 78º lugar, nota 5,45. Sem nenhum design, não é legível em celular e exibe marcações LaTeX cruas nas publicações.
- Fei-Fei Li (<https://profiles.stanford.edu/fei-fei-li>): 79º lugar, nota 5,40. Não há curadoria: publicações vêm de base de dados sem destaque e sem links úteis; a página pessoal antiga, ainda no ar, transmite abandono.
- Eugene Wei (<https://www.eugenewei.com/>): 80º lugar, nota 5,40. Parado desde 2023 neste endereço, sem apresentação do autor na página inicial e com visual genérico de Squarespace.
- Jennifer Rexford (<https://www.cs.princeton.edu/~jrex/>): 81º lugar, nota 5,38. Visual de navegador cru, sem viewport nem hierarquia; o histórico de disciplinas no topo empurra a pesquisa para baixo.
- Dan Boneh (<https://crypto.stanford.edu/~dabo/>): 82º lugar, nota 5,38. Publicações sem atualização desde 2018 e Comic Sans nos títulos; a lista de semestres sufoca a página.
- Yann LeCun (<http://yann.lecun.com/>): 83º lugar, nota 5,38. Visual e código de 1998, sem responsividade; publicações com PDF só até 2014 e páginas internas abandonadas.
- Paul Graham (<https://paulgraham.com/>): 84º lugar, nota 5,35. Acessibilidade e responsividade praticamente nulas, menu em imagem e nenhuma informação clara sobre o autor na página inicial.
- Matt Blaze (<https://www.mattblaze.org/>): 85º lugar, nota 5,33. Não diz o que ele pesquisa, e a lista de artigos está congelada desde 2006.
- Patrick Collison (<https://patrickcollison.com/>): 86º lugar, nota 5,30. Página inicial vazia, sem uma frase sequer sobre quem é o autor, e layout fixo ruim em celular.
- Stefan Savage (<https://cseweb.ucsd.edu/~savage/>): 87º lugar, nota 5,28. Não há frase alguma explicando o que ele pesquisa; contato e lista de artigos não bastam para apresentar o pesquisador.
- Stuart Russell (<https://people.eecs.berkeley.edu/~russell/>): 88º lugar, nota 5,28. Visual de 1996 sem CSS, sem responsividade e com link de Zoom exposto na página inicial; nenhuma hierarquia entre os trabalhos.
- Eddie Kohler (<https://www.read.seas.harvard.edu/~kohler/>): 89º lugar, nota 5,25. Publicações paradas em 2016 e excesso de links de disciplinas antigas na inicial; não há resumo da pesquisa atual.
- Dawn Song (<https://dawnsong.io/>): 90º lugar, nota 5,25. Visual cru e não responsivo; a página de publicações própria está abandonada desde 2017.
- Dan Luu (<https://danluu.com/>): 91º lugar, nota 5,23. Quem chega não sabe quem é o autor, o que faz nem como contatá-lo; inviável como modelo de site acadêmico.
- Jun Zhu (<http://ml.cs.tsinghua.edu.cn/~jun/index.shtml>): 92º lugar, nota 5,23. Visual de 2005 com tabelas de largura fixa, sem responsividade, e notícias paradas desde 2024 com serviços de 2021.
- Katerina Argyraki (<https://people.epfl.ch/katerina.argyraki>): 93º lugar, nota 5,17. Não é um site pessoal: sem publicações, sem identidade, com afiliações administrativas repetidas ocupando o topo.
- Butler Lampson (<https://www.bwlampson.site/>): 94º lugar, nota 5,10. HTML gerado pelo Word, visual antigo e sem suporte a celular; parece abandonado desde cerca de 2020.
- Jon Crowcroft (<https://www.cl.cam.ac.uk/~jac22/>): 95º lugar, nota 5,08. Quem não conhece o autor se perde: não há hierarquia, a lista de publicações é quase inexistente e a leitura é cansativa.
- Vern Paxson (<https://www.icir.org/vern/>): 96º lugar, nota 4,88. Sem design, sem viewport e com lista de artigos desatualizada em relação à atividade recente.
- Michael I. Jordan (<https://people.eecs.berkeley.edu/~jordan/>): 97º lugar, nota 4,83. Não diz o que ele pesquisa; a página é um muro de prêmios, sem menu e sem responsividade.
- Ion Stoica (<https://people.eecs.berkeley.edu/~istoica/>): 98º lugar, nota 4,75. HTML de Word em UTF-16, sem viewport e sem lista de publicações própria; tudo depende do Google Scholar.
- Mark Guzdial (<https://computinged.wordpress.com/>): 99º lugar, nota 4,67. Como página acadêmica falha: não diz em segundos quem é o autor e a página de artigos está visualmente quebrada.
- Sergey Levine (<https://people.eecs.berkeley.edu/~svlevine/>): 100º lugar, nota 4,65. Parece parada desde 2021; o aviso a candidatos ocupa o topo e o e-mail em imagem atrapalha o contato.
- Timothy Gowers (<https://gowers.wordpress.com/>): 101º lugar, nota 4,38. Não apresenta o autor na inicial, não lista publicações e não liga a uma página institucional; como site acadêmico, é incompleto.
- Scott Shenker (<https://people.eecs.berkeley.edu/~shenker/>): não ranqueado; página pessoal bloqueada (403 do servidor do EECS); só o perfil institucional abriu.
- Matthew Green (<https://isi.jhu.edu/~mgreen/>): não ranqueado; página acadêmica atrás de desafio Cloudflare; só o blog e o perfil do departamento abriram.
- Mark Handley (<http://www0.cs.ucl.ac.uk/staff/M.Handley/>): não ranqueado; servidor da UCL sem resposta em dezembro de 2026; análise feita só pela cópia do Internet Archive.
- John Ousterhout (<https://web.stanford.edu/~ouster/>): não ranqueado; o servidor web.stanford.edu reiniciou todas as conexões em dezembro de 2026 (https e http, a partir de três máquinas diferentes); só os perfis institucionais da Stanford abriram, e eles não representam o site pessoal.
- Christopher Manning (<https://nlp.stanford.edu/~manning/>): não ranqueado; nlp.stanford.edu inacessível em dezembro de 2026; análise feita só pela cópia do Internet Archive.
- Bernhard Schölkopf (<https://is.mpg.de/~bs>): não ranqueado; is.mpg.de devolveu 403 em dezembro de 2026; análise feita só pela cópia do Internet Archive.
- Mark Guzdial (<https://guzdial.engin.umich.edu/>): não ranqueado; página institucional atrás de desafio Cloudflare; o blog Computing Ed Research foi avaliado em linha própria (acima).
- Adrian Sampson (<https://www.cs.cornell.edu/~asampson/>): não ranqueado; site devolveu 504 em dezembro de 2026; análise feita só pelo código-fonte no GitHub.
- Avi Wigderson (<https://www.math.ias.edu/avi/>): não ranqueado; página atrás de desafio Cloudflare; análise feita só pela cópia do Internet Archive.
- Nick Feamster (<https://feamster.com/>): o domínio pessoal exibe hoje a página padrão da DreamHost ("feamster.com is almost here!"); o site foi avaliado pela página no departamento (ver acima).
- Michael Nielsen (<https://michaelnielsen.org/>): o domínio exibe hoje a página padrão da DreamHost; o site foi avaliado pelo caderno atual, michaelnotebook.com (ver Top 40).
- Tadayoshi Kohno (<https://homes.cs.washington.edu/~yoshi/>): a página da UW é apenas um redirecionamento por meta refresh para o Google Sites, avaliado na linha própria acima.

## 10. Fontes consultadas

Listas, guias e discussões encontrados nas buscas (usados para descobrir candidatos e critérios; nem todos foram lidos na íntegra):

- Townsend Center for the Humanities (UC Berkeley), "Personal Academic Webpages: How-To's and Tips for a Better Site": <https://townsendcenter.berkeley.edu/blog/personal-academic-webpages-how-tos-and-tips-better-site>
- Elsevier Connect, "Creating a simple and effective academic personal website": <https://elsevier.com/connect/creating-a-simple-and-effective-academic-personal-website>
- Nature Index, "Build your own academic website": <https://www.nature.com/nature-index/news/build-your-own-academic-website-for-scientists-researchers-phd>
- LSE, "How do you create a good personal website?": <https://info.lse.ac.uk/staff/services/engagement-and-impact/open-research/personal-websites>
- Auburn University Libraries, guia sobre sites acadêmicos: <https://libguides.auburn.edu/ImpactChallenge/websites>
- University of Chicago, "Making a Professional Website: A Brief Guide for Academics": <https://math.uchicago.edu/~chonoles/miscellany/making-a-website>
- University of Arizona, "How to Build a Professional Academic Website": <https://sites.arizona.edu/math-postdoc-program/how-to-build-a-professional-academic-website>
- FounderJar, "26 Great Personal Academic Website Examples": <https://www.founderjar.com/?p=140424>
- "Winners of the Best Personal Academic Websites Contest 2025" (página de origem não verificada): <https://colleges4us-com.pages.dev/blog/winners-of-the-best-personal-academic-websites-contest-2025>
- "Personal Websites for Academics": <https://hv.netlify.app/personal-websites-for-academics>
- Bastian Rieck, "Why every academic should have a personal website": <https://bastian.rieck.me/blog/2019/personal_website/> e "In Defence of the Boring Web": <https://bastian.rieck.me/blog/2022/boring/>
- Edward Benson, "Unintentional Hipster Faculty": <https://edwardbenson.com/2013/06/unintentional-hipster-faculty>
- Crítica de design de um site acadêmico: <https://evoniuk.github.io/posts/websitedesign.html>
- Adrian Sampson, sobre montar o site acadêmico com Jekyll: <https://cs.cornell.edu/~asampson/blog/jekyll.html>
- The Chronicle of Higher Education, "The wildest faculty web pages": <https://www.chronicle.com/blogs/tweed/the-wildest-faculty-web-pages>
- MetaFilter, "Professors with interesting, quirky websites?": <https://ask.metafilter.com/268755/Professors-with-interesting-quirky-websites>
- Hacker News, "Ask HN: Well Designed Personal Websites?": <https://news.ycombinator.com/item?id=4134930>
- Hacker News, discussão sobre construir página pessoal do zero: <https://news.ycombinator.com/item?id=33017056>
- HN Personal Websites (diretório): <https://hnpwd.github.io>
- Andy Matuschak, "List of people with particularly interesting personal web pages": <https://notes.andymatuschak.org/zVJEfiUSS8qKYEnyrXgvuKj>
- awesome-personalsites (lista curada no GitHub): <https://www.github.com/kohzy/awesome-personalsites>
- Michael Nielsen, nota sobre sites pessoais como ferramentas de pensamento: <https://michaelnotebook.com/wn/website_enhance.html>
- Gwern, "Design of This Website": <https://gwern.net/design>
- Julia Evans, blogroll: <https://jvns.ca/blogroll>
- Healeycodes, "Personal Websites and Internet Writing": <https://healeycodes.com/personal-websites-and-internet-writing/>

Templates e ferramentas:

- Jon Barron, código do site: <https://github.com/jonbarron/website>
- al-folio: <https://github.com/alshedivat/al-folio>
- academicpages: <https://github.com/academicpages/academicpages.github.io>
- Hugo Blox (antigo Wowchemy): <https://hugoblox.com/blog/easily-make-academic-website>

## 11. Arquivos entregues

- `relatorio.md`: este relatório.
- `ranking.csv`: os 101 sites ranqueados, com as oito notas por critério e a nota final.
- `medicoes.csv`: as 113 medições com curl.
- Arquivos de apoio: `candidatos.tsv` (pré-seleção), `analises/lote1.json` a `lote8.json` (fichas completas de cada site), `mede.sh` (medição), `pontua.py` e `tests/test_pontua.py` (pontuação e testes), `instrucoes_agentes.md` (protocolo de análise) e `html/` (HTML da página inicial de cada site, como baixado em 18/12/2026).
