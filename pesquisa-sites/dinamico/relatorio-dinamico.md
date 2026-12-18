# Páginas de pesquisa dinâmicas, interativas e 3D: vale a pena para um site acadêmico pessoal?

Pesquisa realizada em 18 de dezembro de 2026, como continuação do estudo dos 101 sites pessoais de pesquisadores (`../relatorio.md`). Pergunta: o site estático e trilíngue (PT, EN, ES, GitHub Pages) de um professor de Ciência da Computação que pesquisa redes, segurança, IA e educação em computação deve oferecer uma página ou versão mais dinâmica, moderna ou 3D da pesquisa, opcional para o visitante?

## Resumo

- **Resposta curta: sim, vale, desde que seja uma camada opcional por cima da página estática, e não uma "versão 3D do site".** Nos 60 exemplos avaliados, o que separa os bons dos ruins não é a tecnologia: é se a interatividade revela algo que uma lista não revelaria (distribuição de temas, relações entre artigos, evolução no tempo, um mecanismo de rede funcionando) e se todo o conteúdo continua em HTML legível quando o JavaScript, a GPU ou a paciência do visitante faltam.
- **Os mais bem avaliados são leves e didáticos, não espetaculares.** Os primeiros lugares são o tutorial de A\* da Red Blob Games (33 KB), o MIT Visualization Group (97 KB), um artigo da Distill, o mapa de temas de Enzo Tartaglione (gerado do BibTeX todo dia por GitHub Actions), o "mapa de metrô" de Piyush Tiwary (gerado do BibTeX por plugin Jekyll), o mapa semântico de publicações de David Jurgens e o ensaio sobre GPS de Bartosz Ciechanowski (3D em WebGL escrito à mão, com 193 KB).
- **Os portfólios 3D famosos ficam no fim do ranking.** Bruno Simon, Henry Heffernan, Robin Payot, Messenger e Jesse Zhou são tecnicamente admiráveis, mas custam de 3 a 12 MB, escondem o conteúdo no canvas (Jesse Zhou chega a pôr o "sobre mim" dentro de uma textura) e nenhum oferece versão sem 3D. Servem como referência de limite, não de modelo.
- **O kapelinski.dev ficou em 11º lugar, com 7,12.** É o caso mais original entre os acadêmicos: um "arquipélago" em SVG em que cada ilha é um tema e cada cidade é uma publicação, mais um mapa do Brasil com um fio por publicação até o evento, tudo em JavaScript puro, sem biblioteca. Perde pontos por não mostrar nada sem JavaScript, por manter três arquivos de dados paralelos editados à mão e por cerca de 550 KB na primeira visita (código, fontes e logotipos).
- **Recomendação:** começar pelo conceito 1 (mapa de temas e publicações gerado do BibTeX, com SVG pré-calculado no build e menos de 80 KB extras), depois o conceito 3 (topologia de rede 3D explorável, carregada só por clique, com cerca de 300 KB), e tratar o conceito 2 (colaborações e alunos) como mapa 2D com globo opcional. Fonte única de dados, geração no build, verificação automática no CI, `prefers-reduced-motion`, economia de dados e botão explícito de "versão interativa".

## 1. Método

### 1.1 Coleta e verificação

- O kapelinski.dev foi analisado diretamente: HTML das três versões de idioma, os 16 scripts e a folha de estilo baixados com curl, leitura do código (`app.js`, 3.035 linhas) e medição de peso com compressão brotli, fontes e imagens. Os arquivos baixados estão em `kapelinski_baixado/`.
- Para os exemplos, seis subagentes trabalharam em paralelo, cada um com um recorte temático para não repetir sites: (A) grafos de publicações e coautoria; (B) laboratórios e grupos; (C) explicações exploráveis e scrollytelling; (D) portfólios 3D, terminais e modos alternativos de pesquisadores; (E) globos, mapas, linhas do tempo e visualizações de redes e segurança; (F) referências-limite de portfólio 3D, não acadêmicas. As instruções comuns estão em `instrucoes_subagentes.md`.
- Regra de entrada: o URL precisava responder HTTP 200 ao medidor e ter sido lido (WebFetch ou HTML bruto). Quando havia repositório público do site, ele foi consultado para confirmar tecnologia e geração de dados. Foram avaliados 63 registros; 3 eram duplicatas entre lotes (IODA e Internet Health Report nos lotes B e E, Henry Heffernan nos lotes D e F) e foram removidos (ficam em `duplicatas_removidas.tsv`). Resultado: **60 sites no ranking**, 40 acadêmicos e 20 não acadêmicos (laboratórios de pesquisa de empresas, como Google PAIR e IIJ, e autores independentes contam como não acadêmicos).
- Descartados por não estarem acessíveis ou por não terem o que se procurava (lista parcial, conforme os relatórios dos lotes): R2D3 (HTTP 522), senseable.mit.edu (sem resposta), is.mpg.de e radar.cloudflare.com (403), internetatlas.org (sem resposta), mapa de colaborações de Cardiff (desafio anti-robô), Dakota Murray e Michael Rowe (404), ifndefjosh.github.io (404), nasaspacecraft.com (domínio expirado), space-advisor.ca (410), spacecraftforall.com (fora do ar), interstellarlab.com (429), o mapa de palestras de dineshb.ucsd.edu (retirado pelo dono, por acessibilidade) e vários laboratórios sem nada dinâmico (Harvard VCG, Barabási Lab, MPI-INF, MPI-SWS, ETH CRL e CGL, Stanford HCI, CAIDA e RIPE Labs nas páginas principais).
- Não foi encontrado nenhum globo 3D de colaborações (globe.gl, cobe ou similar) em site acadêmico real. Isso é um dado: é um formato mais comum em modelos de portfólio do que em páginas de pesquisadores.

### 1.2 Medição

- Um medidor único (`scripts/mede_dinamico.py`, só biblioteca padrão do Python, 25 testes, aprovado no verificador de qualidade) baixa o HTML, os scripts externos e as folhas de estilo, e registra bytes transferidos com gzip, número de scripts, `lang`, `viewport`, `noscript`, imagens sem `alt`, presença de `prefers-reduced-motion` e bibliotecas reconhecidas por assinatura textual. Todos os 60 URLs do ranking foram remedidos de uma vez com a versão final do medidor, para que os números sejam comparáveis.
- **Limitações da medição:** (1) não entram imagens, fontes, vídeos, modelos 3D nem scripts carregados por `import()` dinâmico; quando importava, os agentes somaram esses recursos à parte com curl e anotaram na avaliação; (2) servidores que só comprimem com brotli podem aparecer com o tamanho descomprimido; (3) a detecção de bibliotecas é heurística e teve falsos positivos confirmados (three.js na Media Lab era um comentário; D3 e Squarespace no CSAIL; Squarespace e Webflow no IVIA e em Jafarov), por isso o CSV separa `bibliotecas_detectadas` (automático) de `tecnologia_confirmada` (lida no código ou no repositório); (4) nenhum site foi aberto em navegador real nem em celular: a nota de celular vem do `viewport`, do CSS e do código, e diz isso quando é o caso.

### 1.3 Rubrica

Notas de 0 a 10 em oito critérios, com nota final ponderada:

| Critério | Peso | O que mede |
|---|---|---|
| Valor informativo | 25% | A interatividade revela algo que uma lista não revelaria, ou é enfeite? |
| Clareza | 15% | Dá para saber depressa quem é, o que pesquisa e onde estão as publicações? |
| Acessibilidade e fallback | 15% | `lang`, `alt`, conteúdo sem JS, versão simples, `prefers-reduced-motion`, teclado |
| Estética | 10% | Qualidade visual, coerência, tipografia |
| Desempenho e peso | 10% | Até 150 KB = 9 a 10; até 500 KB = 7 a 8; até 1,5 MB = 5 a 6; até 3 MB = 3 a 4; acima, 0 a 2 |
| Celular | 10% | Layout responsivo e degradação do 3D em tela pequena |
| Manutenção | 10% | 10 = dados gerados de fonte única (BibTeX, JSON, ORCID); 0 = tudo à mão no código |
| Originalidade | 5% | Ideia própria ou tema pronto |

Os pesos favorecem de propósito o valor informativo, a clareza e a acessibilidade, porque o objetivo é um site acadêmico, não um prêmio de design. A originalidade pesa pouco: um site original e inútil não deve vencer um site comum e útil.

## 2. Estudo de caso: kapelinski.dev, página Pesquisa

### 2.1 O que é

Site pessoal de Cristhian Kapelinski, concluinte de Ciência da Computação na UNIPAMPA, engenheiro de software e pesquisador em IA e segurança (vínculos citados no site: F2IT, Poli-USP/LARC e RNP). Os dados declaram 20 artigos revisados por pares (12 como primeiro autor), um capítulo/minicurso e um preprint, organizados em 6 temas: privacidade e pseudonimização; medição de segurança em escala; LLMs para operações de segurança; sistemas e testbeds de segurança; IA em português do Brasil; software educacional. Os dados foram atualizados pela última vez em 4 de novembro de 2026.

### 2.2 Estrutura da página de pesquisa

1. **Topo:** título, quatro caixas de números com ícone (artigos, primeira autoria, prêmios, temas) e os controles: dois botões de vista (`aria-pressed`) e quatro filtros em `<select>` (autoria, tipo, evento, ano), com um contador em `aria-live` que mostra quantas das 22 publicações passam pelos filtros.
2. **Palco:** a vista ativa à esquerda e um painel lateral à direita.
   - **Vista "Mapa da pesquisa, por tema"** (padrão): um arquipélago em SVG, com o aviso "Esquema, não é geografia. Cada ilha é um tema e cada cidade, uma publicação." O tamanho da ilha cresce com a raiz do número de publicações; cada ilha tem um brasão com o pictograma do tema; as cidades ficam num anel em volta do brasão, com marcador diferente para primeira autoria, coautoria e prêmio; "estradas" ligam publicações do mesmo projeto. O contorno de cada ilha é gerado com ruído determinístico (semente fixa), e os rótulos das cidades são posicionados por um algoritmo que testa oito posições e escolhe a de menor sobreposição.
   - **Vista "Onde saiu, no mapa do Brasil"** (carregada só quando escolhida): mapa com relevo sombreado (Natural Earth, reprojetado em Albers e convertido em AVIF/WebP por script Python), estados do IBGE e um fio por publicação até a cidade do evento, com pilhas e medalhas.
   - **Painel lateral:** por padrão, a legenda (com os mesmos desenhos do mapa) e a lista de prêmios; ao escolher uma ilha, a lista daquele tema com contagens; ao escolher uma publicação, a ficha com título, evento, cidade, data, trilha, autoria, prêmio, resumo, links e o projeto de origem.
3. **Lista por tema:** um `<details>` aberto por tema, com cada publicação, evento, trilha, autoria e links. É a versão textual do mapa, na mesma página.
4. **Links profundos:** `#pub-<id>` abre a ficha da publicação; `#ev-<id>` abre a vista geográfica já filtrada pelo evento.

**Projetos** ficam numa página própria (`projetos.html` e `projeto.html?id=`), e cada ficha de publicação aponta para o projeto. **Linhas de pesquisa** são os 6 temas, cada um com uma frase de uma linha no arquivo de dados.

### 2.3 Tecnologia

- **JavaScript puro, sem framework e sem biblioteca de visualização.** Confirmado no código: o `app.js` define funções próprias `h()` (HTML) e `s()` (SVG) para criar elementos, e todo o desenho é SVG gerado à mão. Não há three.js, D3, GSAP, React nem Vite. O medidor também não detectou nenhuma biblioteca.
- 16 scripts clássicos carregados em sequência (sem `defer` nem módulos): os três arquivos de dados, o seletor de idioma, ícones, lugares, geometria do Brasil (IBGE) e dos vizinhos (Natural Earth), camada vetorial do atlas (rios, capitais, fronteiras), metadados do relevo, logotipos, ícones de temas e projetos e o `app.js`.
- Fontes do Google (Bitter e Encode Sans, variáveis) e uma folha de estilo própria de 119 KB descomprimidos.
- Hospedado atrás da Cloudflare, com brotli.

### 2.4 Peso medido

| Item | Descomprimido | Transferido |
|---|---|---|
| HTML (esqueleto) | 2,7 KB | 0,8 KB |
| CSS próprio | 119 KB | 26 KB |
| 16 scripts | cerca de 790 KB | 238 KB |
| **Subtotal HTML+CSS+JS** | **913 KB** | **265 KB (brotli)** |
| Fontes do Google (3 arquivos woff2, subconjunto latin) | | 112 KB |
| Logotipos PNG dos eventos (BRACIS 38,7 KB, SBSeg 37,2 KB, CBIE 36,8 KB, SBRC 30,5 KB, ERRC 16,7 KB, SBC 10,8 KB) | | cerca de 171 KB (estimativa: soma dos logotipos referenciados pela lista; não verificado em navegador quais carregam) |
| **Primeira visita, estimativa** | | **cerca de 550 KB** |
| Vista geográfica, sob demanda (relevo `geral.avif`) | | mais 196 KB (227 KB em WebP) |

Pontos de atenção: os três arquivos de dados (54,7 KB em PT, 51,4 KB em EN, 53,8 KB em ES, descomprimidos) são carregados em toda página, em qualquer idioma, embora só um seja usado; os logotipos de 120 px de altura em PNG pesam de 10 a 39 KB cada, quando em SVG ou WebP caberiam em poucos KB. A página inicial é mais pesada (cerca de 330 KB de JS comprimido), porque também carrega o mapa-múndi e os colaboradores.

### 2.5 Multilíngue

- Um único HTML serve os três idiomas: `?lang=en|pt|es` na URL, depois a escolha salva em `localStorage`, depois inglês como padrão. O seletor troca o idioma e recarrega a página; os links internos levam o `?lang=` junto.
- Textos de interface ficam em tabelas `[en, pt, es]` dentro do `app.js`; conteúdo fica nos três arquivos de dados paralelos, com a mesma estrutura.
- Problemas para busca e compartilhamento: o HTML entregue declara `lang="en"` nos três idiomas (o JS corrige depois); `canonical` e `og:url` apontam para a mesma `pesquisa.html` nas três versões; não há `hreflang`; título e descrição do HTML bruto estão só em inglês. Para um mecanismo de busca que não executa JS, só existe a versão inglesa, e vazia.

### 2.6 Acessibilidade

Bem feito, acima da média dos exemplos:

- Ilhas e cidades são `role="button"` com `tabindex="0"`, `aria-label` descritivo ("tema, n publicações"; "publicação, autoria, prêmio") e ativação por Enter e Espaço; Esc fecha o painel; o foco vai para o botão de voltar no celular.
- Botões de vista com `aria-pressed`; filtros com rótulo; contador e painel em `aria-live="polite"`; abas da página Sobre seguem o padrão ARIA (setas, Home, End).
- `prefers-reduced-motion` tratado no JS (com `matchMedia` e escuta de mudança) e no CSS (três regras `reduce`, uma `no-preference`); as animações do mapa da página inicial vão direto ao estado final.
- 30 regras de `:focus-visible` no CSS.

Problemas:

- **Sem JavaScript não há conteúdo nenhum**: o `<noscript>` diz "This site needs JavaScript" em três idiomas e aponta para o GitHub. Robôs e ferramentas que não executam JS (extração de texto, gerenciadores de referências, leitura offline, alguns buscadores) veem uma página vazia.
- O link "pular para o conteúdo" nasce vazio e só ganha texto pelo JS.
- O SVG do arquipélago é `role="img"` com elementos interativos dentro, combinação que alguns leitores de tela tratam mal (a lista por tema logo abaixo compensa).
- Interação por `pointerenter` (hover) com tratamento separado para toque: correto, mas o realce por hover não existe no celular.

### 2.7 Celular

O arquipélago é recalculado em coluna, em zigue-zague, quando a largura fica abaixo de 640 px (com `resize` e *debounce*), e o painel passa a receber foco abaixo de 900 px. A régua da trajetória (página Sobre) troca rótulos e esconde logotipos em tela estreita. Não testado em aparelho real.

### 2.8 Outras páginas, para contexto

- **Início:** scrollytelling com um mapa que "se desenha ao rolar", do Rio Grande do Sul às instituições pelo Brasil, com fios animados, réguas de tempo, mundo e colaboradores.
- **Produção** e **Projetos:** cartões com ícones de projeto e de tecnologias; cada projeto tem página própria por `?id=`.
- **Sobre:** foto, biografia curta com "ler mais", uma régua de tempo (Gantt) interativa da trajetória com mini-mapa dos vínculos, e abas de formação, comunidade e competências.
- O `sitemap.xml` lista 5 páginas.

### 2.9 O que copiar e o que evitar

**Copiar:** a metáfora visual coerente e explicada na própria tela ("esquema, não é geografia"); a lista textual completa na mesma página; o painel de detalhes que evita trocar de página; os filtros que agem ao mesmo tempo no mapa e na lista; os links profundos por publicação; o cuidado com teclado, ARIA e movimento reduzido; a carga sob demanda da vista geográfica; a disciplina de dados com fontes citadas e geometria gerada por script.

**Evitar:** página que só existe com JS; conteúdo triplicado em três arquivos editados à mão (cada nova publicação exige três edições consistentes); todos os idiomas carregados em toda página; `lang`, `canonical` e título do HTML sempre em inglês; logotipos PNG pesados; e comentários de bastidor publicados no JS (há notas internas de sigilo sobre um projeto e citações literais de pedidos de alteração), que qualquer visitante lê com "ver código-fonte".

## 3. Panorama dos 60 exemplos

### 3.1 Ranking

A tabela completa, com as oito notas, a tecnologia confirmada, a justificativa e o peso medido, está em `exemplos.csv`. As medições brutas de todos os URLs (inclusive os medidos e não avaliados) estão em `medicoes-dinamico.csv`. KB = HTML+JS+CSS transferidos na carga inicial, sem imagens, fontes, modelos 3D nem módulos carregados depois.

| # | Site | Formato | Acadêmico | Nota final | KB |
|---|---|---|---|---|---|
| 1 | [Red Blob Games: Introduction to A* (Amit Patel)](https://www.redblobgames.com/pathfinding/a-star/introduction.html) | explicável interativo | não | 8,12 | 33 |
| 2 | [MIT Visualization Group](https://vis.csail.mit.edu/) | mapa de pesquisa | sim | 8,00 | 97 |
| 3 | [Distill: Feature Visualization (Olah, Mordvintsev, Schubert)](https://distill.pub/2017/feature-visualization/) | explicável interativo | sim | 7,92 | 115 |
| 4 | [Enzo Tartaglione (Research Themes)](https://enzotarta.github.io/research.html) | mapa de pesquisa | sim | 7,90 | 211 |
| 5 | [Piyush Tiwary: Research Map (metrô de linhas de pesquisa e órbitas de coautores)](https://backpropagator.github.io/research-map/) | linha do tempo | sim | 7,78 | 995 |
| 6 | [David Jurgens (Publication Map)](https://jurgens.people.si.umich.edu/pubmap.html) | mapa de pesquisa | sim | 7,75 | 309 |
| 7 | [Bartosz Ciechanowski: GPS](https://ciechanow.ski/gps/) | explicável interativo | não | 7,75 | 194 |
| 8 | [TensorFlow Playground](https://playground.tensorflow.org/) | explicável interativo | não | 7,33 | 109 |
| 9 | [Xianghui Xin](https://phasheen.com/) | cena 3D (WebGL) | sim | 7,30 | 13 |
| 10 | [ETO Map of Science](https://sciencemap.eto.tech/) | mapa de pesquisa | sim | 7,23 | 25 |
| 11 | [Cristhian Kapelinski (kapelinski.dev, página Pesquisa)](https://kapelinski.dev/pesquisa?lang=en) | mapa de pesquisa | sim | 7,12 | 269 |
| 12 | [Polo Club of Data Science (site do laboratório)](https://poloclub.github.io/) | site de laboratório | sim | 7,05 | 340 |
| 13 | [NeRF: página de projeto (Mildenhall, Srinivasan, Tancik et al.)](https://www.matthewtancik.com/nerf) | página de projeto com vídeos | sim | 7,05 | 300 |
| 14 | [PAIR Explorables (índice)](https://pair.withgoogle.com/explorables/) | explicável interativo | não | 7,00 | 260 |
| 15 | [PAIR Explorable: What Have Language Models Learned? (Adam Pearce)](https://pair.withgoogle.com/explorables/fill-in-the-blank/) | explicável interativo | não | 7,00 | 334 |
| 16 | [Jay Alammar: The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/) | explicação ilustrada estática | não | 6,95 | 392 |
| 17 | [Seeing Theory](https://seeing-theory.brown.edu/) | explicável interativo | sim | 6,92 | 469 |
| 18 | [Transformer Explainer](https://poloclub.github.io/transformer-explainer/) | explicável interativo | sim | 6,90 | 3179 |
| 19 | [Lucas Plabst](https://lucasplabst.com/) | efeito em canvas | sim | 6,85 | 14 |
| 20 | [Censored Planet Dashboard](https://dashboard.censoredplanet.org/) | painel de medição | sim | 6,80 | 96 |
| 21 | [VISxAI 2026 (workshop)](https://visxai.io/) | vitrine de explicáveis | sim | 6,75 | 67 |
| 22 | [Bret Victor: Up and Down the Ladder of Abstraction](https://worrydream.com/LadderOfAbstraction/) | explicável interativo | não | 6,70 | 84 |
| 23 | [Fengjie Li](https://www.fengjieli.top/) | terminal | sim | 6,65 | 235 |
| 24 | [NASA's Eyes on Asteroids](https://eyes.nasa.gov/apps/asteroids/) | explicável interativo | não | 6,60 | 840 |
| 25 | [IODA: Internet Outage Detection and Analysis (dashboard)](https://ioda.inetintel.cc.gatech.edu/dashboard) | painel de medição | sim | 6,55 | 1227 |
| 26 | [Nicky Case: The Evolution of Trust](https://ncase.me/trust/) | explicável interativo | não | 6,53 | 182 |
| 27 | [Institut Pasteur, equipe Proteomics (grafo da equipe)](https://research.pasteur.fr/en/team/proteomics/) | grafo de conhecimento | sim | 6,45 | 337 |
| 28 | [NYU VIDA (Visualization, Imaging and Data Analysis Center)](https://vida.engineering.nyu.edu/) | 3D em página opcional | sim | 6,40 | 256 |
| 29 | [Wolf Honoré](https://whonore.github.io/) | terminal | sim | 6,38 | 6 |
| 30 | [EnduroSat Space Service](https://www.endurosat.com/space-service/) | scrollytelling | não | 6,35 | 1033 |
| 31 | [Yichen Lin](https://yil384.github.io/) | modo 3D com versão simples | sim | 6,20 | 89 |
| 32 | [Internet Health Report](https://www.ihr.live/) | painel de medição | não | 6,20 | 195 |
| 33 | [UW Interactive Data Lab](https://idl.uw.edu/) | site estático (referência) | sim | 6,00 | 238 |
| 34 | [100,000 Stars (Google Data Arts Team)](https://stars.chromeexperiments.com/) | explicável interativo | não | 5,92 | 278 |
| 35 | [CNN Explainer](https://poloclub.github.io/cnn-explainer/) | explicável interativo | sim | 5,90 | 1533 |
| 36 | [Explained Visually (Setosa)](https://setosa.io/ev/) | explicável interativo | não | 5,90 | 276 |
| 37 | [Xovee Xu (CANV, rede de coautoria)](https://www.xoveexu.com/project/canv.html) | coautoria | sim | 5,85 | 118 |
| 38 | [MIT Media Lab](https://www.media.mit.edu/) | grade de cartões animada | sim | 5,85 | 2531 |
| 39 | [Explorable Explanations (explorabl.es)](https://explorabl.es/) | diretório de explicáveis | não | 5,85 | 25 |
| 40 | [Abdul Jafarov](https://jafarov007.github.io/) | terminal | sim | 5,85 | 61 |
| 41 | [CAIDA AS Rank](https://asrank.caida.org/) | painel de medição | sim | 5,85 | 1050 |
| 42 | [Omar Adalat](https://omaradalat.com/) | terminal | sim | 5,75 | 115 |
| 43 | [MIT CSAIL](https://www.csail.mit.edu/) | modo 3D com versão simples | sim | 5,65 | 434 |
| 44 | [Kyle Cranmer (Collaboration map)](https://theoryandpractice.org/2016/12/collaboration-map/) | grafo de conhecimento | sim | 5,45 | 531 |
| 45 | [Samir Suweis (Publication and collaboration network)](https://suweis.github.io/publications/collab_network.html) | coautoria | sim | 5,40 | 84 |
| 46 | [Ben Bederson (Publications, Keshif)](https://www.cs.umd.edu/~bederson/papers/index.html) | navegador facetado | sim | 5,35 | 173 |
| 47 | [Vinitra Swamy](https://vinitra.github.io/) | área de trabalho simulada | sim | 5,25 | 278 |
| 48 | [IVIA Lab (Interactive Visualization and Intelligence Augmentation)](https://ivia.ethz.ch/) | navegador de publicações (SPA) | sim | 5,20 | 3536 |
| 49 | [Lusion (site do estúdio, v3)](https://lusion.co/) | cena 3D (WebGL) | não | 5,20 | 519 |
| 50 | [ResearchCollabViz (rede e mapa-múndi de colaborações via OpenAlex)](https://researchcollabviz-jr-luttringer-6f171cd9f8ec79240a39e39a01cf388.pages.unistra.fr) | rede e mapa de colaborações | sim | 5,10 | 6 |
| 51 | [Carleton faculty timeline (TimelineJS)](https://hhfinals.dgah.sites.carleton.edu/carl-profs/timeline/index.html) | linha do tempo | sim | 5,10 | 28 |
| 52 | [ECOSPHERE in the Global Arena (mapa de colaborações, estadias e campo)](https://www.uantwerpen.be/en/research-groups/ecosphere/worldmap/) | mapa de colaborações | sim | 4,95 | 32 |
| 53 | [Roberts Lab: Collaborators (rede de colaboração por coautoria)](https://faculty.washington.edu/sr320/collaborators.html) | coautoria | sim | 4,55 | 445 |
| 54 | [Bruno Simon (portfólio 2025, folio-2025)](https://bruno-simon.com/) | cena 3D (WebGL) | não | 4,42 | 1117 |
| 55 | [Henry Heffernan, Portfolio 2022](https://henryheffernan.com/) | cena 3D (WebGL) | não | 4,05 | 419 |
| 56 | [Sungsik Kong (árvore acadêmica)](https://sungsik-kong.github.io/photograph/academictree.html) | genealogia acadêmica | sim | 4,00 | <1 |
| 57 | [Robin Payot, Portfolio 2022](https://robinpayot.com/) | cena 3D (WebGL) | não | 3,78 | 542 |
| 58 | [Edge AI Lab Innsbruck: Talk map (academicpages)](https://edgeai-informatik.uibk.ac.at/talkmap.html) | mapa de palestras | sim | 3,38 | 580 |
| 59 | [Messenger (Abeto)](https://messenger.abeto.co/) | cena 3D (WebGL) | não | 3,28 | 502 |
| 60 | [Jesse's Ramen (Jesse Zhou)](https://www.jesse-zhou.com/) | cena 3D (WebGL) | não | 3,25 | 280 |

### 3.2 O que cada família ensina

**Mapas e grafos de temas e publicações (o formato mais próximo do que o professor precisa).**

- **Enzo Tartaglione** (Télécom Paris, 4º): grafo *force-directed* em D3 7.9 em que 105 artigos se ligam a 8 temas; clicar num tema isola o agrupamento, clicar num artigo abre o artigo, e logo abaixo há "Browse as list" com a lista completa em HTML. Um workflow diário do GitHub Actions gera o BibTeX a partir de uma planilha, atualiza citações e reconstrói o JSON do grafo; os temas vêm dos conceitos do OpenAlex com ajuste manual em `topics.yml`. É o melhor modelo de manutenção encontrado.
- **David Jurgens** (Michigan, 6º): 115 artigos posicionados por similaridade de conteúdo (UMAP), regiões coloridas por agrupamento com palavras-chave, controle de anos que esmaece o que está fora do intervalo, `prefers-reduced-motion` e ARIA. É a visualização que mais revela: mostra vizinhanças temáticas que nenhuma lista mostra. Fica numa página separada, sem conteúdo sem JS, com a lista na página inicial.
- **Piyush Tiwary** (IISc, 5º): "mapa de metrô" em que cada linha é um tema e cada estação um artigo ao longo dos anos, mais órbitas de coautores. Gerado do `papers.bib` por um plugin Jekyll (campo `research_areas`), com `noscript`, `role="img"`, `aria-label` e movimento reduzido. Peso alto (cerca de 1 MB) por causa da pilha do al-folio, não da visualização.
- **MIT Visualization Group** (2º): nenhuma visualização espetacular, só temas que viram filtros com endereço próprio, busca e um Markdown por artigo, em SvelteKit pré-renderizado; 97 KB e completo sem JS. Prova que "interativo" pode ser só filtro bem feito.
- **kapelinski.dev** (11º): a metáfora mais original, mas o custo de manutenção e a ausência de conteúdo sem JS pesam.
- **ETO Map of Science** (Georgetown, 10º): referência de "paisagem da pesquisa", com botões de modo mapa, lista e resumo: o padrão de alternância que vale copiar.
- Casos fracos: Suweis (iframe fixo de 850 por 700 px gerado pelo R), Bederson (dependente do Google jsapi e de planilha em formato legado), Sungsik Kong (página só com o gráfico, sem `lang`, sem título, dependente de um notebook do Observable).

**Coautoria, colaborações, mapas e linhas do tempo.**

- Redes de coautoria (Xovee Xu, Suweis, Roberts Lab, ResearchCollabViz) mostram quem trabalha com quem, mas raramente o quê. Valor informativo médio (notas de 2 a 6).
- Antipadrões graves apareceram aqui: no **Roberts Lab** o JSON da rede dá 404 e a página fica para sempre em "Loading collaborator data…"; no **Edge AI Lab Innsbruck** o mapa de palestras do tema academicpages foi publicado com os marcadores de exemplo do modelo ("London School of Testing"). Visualização gerada à parte, sem checagem no build, quebra em silêncio.
- Soluções de baixo código: Google My Maps (ECOSPHERE) e TimelineJS com planilha (Carleton) são fáceis de manter, mas prendem o conteúdo a serviços externos e não têm lista acessível.

**Explicações exploráveis.**

- São os campeões de valor informativo: Ciechanowski (GPS), Red Blob Games (A\*), Distill, TensorFlow Playground, Transformer Explainer, CNN Explainer, Nicky Case e os ensaios do PAIR.
- Os melhores deixam o texto inteiro no HTML e usam a interação como figura: Distill, Ciechanowski (com botão que pausa todas as animações) e Red Blob (33 KB, com `noscript`). Os piores, como página pessoal, ficam vazios sem JS (CNN Explainer, Evolution of Trust).
- Custo: o Transformer Explainer passa de 3 MB de código sem contar o modelo; o CNN Explainer, 1,5 MB. O Polo Club resolve isso com um site de laboratório estático e leve (340 KB, todas as 267 imagens com `alt`) que aponta para os demos pesados em subcaminhos próprios. É exatamente a arquitetura recomendada aqui.
- Para tradução, Nicky Case separa os textos do código (`words.html`), o que permitiu cerca de 30 traduções feitas por voluntários; Seeing Theory duplica o HTML por idioma, o que encarece a manutenção.

**Painéis de medição de redes e segurança.**

- IODA (Georgia Tech), Censored Planet (Michigan), CAIDA AS Rank e Internet Health Report: aqui a interatividade é a própria pesquisa (ver o apagão de um país em minutos, a dependência entre ASes). São ferramentas, não vitrines: explicam pouco o grupo e as publicações e nada mostram sem JS.
- Arquitetura a copiar: o **Censored Planet Dashboard** usa Observable Framework com os dados pré-agregados em JSON no build, cerca de 100 KB, filtros na URL. Arquitetura a evitar: o **AS Rank** carrega React em modo de desenvolvimento e Babel no navegador (cerca de 1 MB só para compilar JSX).

**Portfólios 3D, terminais e modos alternativos de pesquisadores.**

- **Yichen Lin** (UCSD, 31º): o melhor exemplo de 3D opcional bem engenheirado. Todo o CV está em HTML puro; um campus em voxels (three.js com WebGPU e reserva em WebGL2) fica atrás; a tecla R ou `?plain=1` ativa o "Reviewer mode", um CV calmo de uma coluna; o 3D cai para um pôster estático com `prefers-reduced-motion`, Save-Data, GPU por software ou `?world=0`. A nota é média porque a cena não ensina nada sobre a pesquisa.
- **Xianghui Xin** (SNU, 9º): o único em que o 3D é o dado da pesquisa (um *Gaussian splat* de uma folha de soja, que é o objeto de estudo). Custa cerca de 1,7 MB quando o 3D carrega, mas o carregamento é tardio e há imagem de reserva.
- **Lucas Plabst** (19º): nuvem de pontos animada em canvas, sem biblioteca, numa página de 14 KB; sob movimento reduzido desenha um quadro estático. Mostra que o efeito "moderno" sai quase de graça.
- Terminais (Fengjie Li, Jafarov, Adalat, Wolf Honoré, Vinitra Swamy): baratos, mas acrescentam quase nada de informação; Wolf Honoré faz o visual de console só com CSS e zero JS. O risco é a duplicação: Jafarov repete as publicações no HTML e no `main.js`; Vinitra Swamy mantém duas versões completas do site (a "desktop" e a "classic").
- Laboratórios com 3D: o panorama 360° do **MIT CSAIL** vira carrossel no celular, mas informa pouco; o *playground* 3D do **NYU VIDA** estava quebrado (o arquivo da nuvem de pontos dava 404).

**Referências-limite não acadêmicas.**

| Site | HTML+JS+CSS | Modelos, texturas e mídia (somados com curl pelo lote F) | Versão sem 3D |
|---|---|---|---|
| bruno-simon.com | 1,14 MB | 3,1 MB no núcleo 3D, mais 38 MB de áudio referenciado | não |
| jesse-zhou.com | 0,29 MB | 5,3 MB (o texto do "sobre mim" está dentro de texturas) | não |
| henryheffernan.com | 0,76 MB (com o site interno) | 3,2 MB, mais 8,3 MB de áudio e vídeo | parcial (o "sistema operacional" interno abre sozinho) |
| robinpayot.com | 0,56 MB | 0,6 MB, mais 10 MB de imagens de projetos | não |
| lusion.co | 0,53 MB | 4,1 MB ou mais | parcial (texto em HTML real, 3D de fundo sem botão para desligar) |
| messenger.abeto.co | 0,51 MB | 3,1 MB ou mais | não |
| EnduroSat Space Service | 1,05 MB | 3,6 MB | parcial (texto das etapas no HTML; respeita movimento reduzido, sem botão para desligar) |
| 100,000 Stars (Google) | 0,29 MB | 4,9 MB | não |
| NASA Eyes on Asteroids | 0,86 MB | 1 a 3,6 MB, mais o que carrega sob demanda | não (as tabelas existem fora do app) |

Lições: mesmo com JS enxuto, os recursos 3D somam em geral de 3 a 6 MB; só Henry Heffernan e EnduroSat respeitam movimento reduzido; o 3D só informa de verdade quando a cena é o dado (órbitas reais do JPL, catálogo de estrelas). O padrão aproveitável é o de Lusion e EnduroSat: texto em HTML, 3D como camada que ilustra.

## 4. Padrões que funcionam

1. **Conteúdo em HTML primeiro, interação como camada.** Distill, Ciechanowski, Red Blob, Enzo Tartaglione, Yichen Lin, Lusion, EnduroSat, Polo Club. A página faz sentido inteira sem JS; a visualização acrescenta.
2. **A visualização e a lista convivem na mesma página, ou há um botão de alternância.** Enzo ("Browse as list"), ETO (modos mapa, lista e resumo), kapelinski.dev (lista por tema logo abaixo), Yichen Lin (Reviewer mode).
3. **Dados de fonte única, gerados no build.** Enzo (planilha e BibTeX por GitHub Actions diário), Tiwary (plugin Jekyll lendo o `.bib`), MIT Vis (Markdown com frontmatter), Censored Planet (*data loaders* do Observable Framework), Xovee Xu (script que gera a página do DBLP), Pasteur (grafo gerado do mesmo cadastro das páginas).
4. **Demo pesado isolado em rota própria.** Polo Club, NYU VIDA, Omar Adalat (terminal em `/resources/terminal`), Vinitra Swamy (`/classic/`).
5. **Degradação explícita.** `prefers-reduced-motion`, Save-Data, detecção de GPU fraca, pôster estático (Yichen Lin, Xianghui Xin); panorama que vira carrossel no celular (CSAIL); botão que pausa todas as animações (Ciechanowski).
6. **Interação que revela estrutura.** Proximidade temática (Jurgens), distribuição e sobreposição de temas (Enzo, kapelinski.dev), evolução no tempo (Tiwary), mecanismo em funcionamento (A\*, GPS, Playground).

## 5. Antipadrões e riscos observados

1. **Página vazia sem JavaScript** (kapelinski.dev, CNN Explainer, Evolution of Trust, Henry Heffernan, IODA, IHR, IVIA). Afeta busca, citação, arquivamento, leitores de RSS e qualquer falha de rede no meio do carregamento.
2. **Conteúdo preso no canvas ou em textura** (Jesse Zhou, Robin Payot, Messenger). Ilegível para leitor de tela e busca; cada mudança exige regerar arte.
3. **Visualização que quebra em silêncio.** JSON 404 com "Loading…" eterno (Roberts Lab), modelo 3D 404 (NYU VIDA), dados de exemplo do tema publicados como reais (Edge AI Innsbruck), serviço extinto embutido (AddThis no blog de Kyle Cranmer), dependência de API legada (Google jsapi em Bederson). Toda visualização gerada precisa ser verificada no CI.
4. **Conteúdo duplicado à mão.** Três arquivos de dados paralelos (kapelinski.dev), duas versões completas do site (Vinitra Swamy), publicações no HTML e no JS do terminal (Jafarov), um HTML por idioma (Seeing Theory). Cada atualização vira três ou quatro edições, e elas divergem.
5. **Peso desproporcional ao valor.** Bundle de 3,6 MB para uma lista de 189 publicações (IVIA), 2,6 MB de JS numa capa institucional (Media Lab), React de desenvolvimento e Babel no navegador (AS Rank), bibliotecas "tudo em um" como `globe.gl` (526 KB comprimidos) e `3d-force-graph` (407 KB) quando o efeito cabe em 10 KB.
6. **Enfeite que parece pesquisa.** Cenas 3D, partículas e terminais que não dizem nada sobre o trabalho (campus em voxels, panorama do prédio, nuvem de pontos decorativa). Não é proibido, mas não deve ser a porta de entrada.
7. **Interação só por hover ou arrasto**, que some no celular (Enzo, Jurgens, CSAIL, Bret Victor).
8. **Multilíngue que só existe depois do JS**: um HTML com `lang`, título, `canonical` e `og:url` fixos para todos os idiomas (kapelinski.dev).
9. **Bastidor publicado**: comentários internos, notas de sigilo e mensagens de revisão dentro do JS público (kapelinski.dev).
10. **Rastreamento de terceiros** embutido por conveniência (Google My Maps, Google jsapi, fontes do Google), relevante para um site institucional brasileiro sob a LGPD.

## 6. Recomendação

### 6.1 Vale a pena?

**Sim, com escopo limitado e nesta ordem de prioridade.** Argumentos a favor, tirados da própria amostra:

- As visualizações com nota mais alta mostram algo que a lista de publicações não mostra (temas, vizinhanças, evolução, mecanismos), e isso é útil para três públicos do professor: candidatos a orientação (que querem ver em que temas entrar), colegas e avaliadores (que querem ver foco e continuidade) e alunos de graduação (que aprendem com explicações exploráveis de redes e segurança).
- Num site estático no GitHub Pages, as melhores soluções da amostra custam pouco: o mapa de Enzo tem 212 KB com jQuery legado, o de Jurgens 310 KB, Red Blob 33 KB, Ciechanowski 193 KB com 3D. Um grafo com `d3-force` e `d3-selection` custa menos de 10 KB de biblioteca.
- A pesquisa em redes e segurança tem objetos naturalmente espaciais (topologias, caminhos, ataques que atravessam uma rede), o que é um dos poucos casos em que o 3D pode ser o dado e não enfeite, como as órbitas do JPL ou o *splat* de Xianghui Xin.
- Fazer como camada opcional preserva tudo o que a pesquisa anterior identificou como essencial (frase clara, publicações com contexto, leveza, trilinguismo).

Argumentos contra, que definem os limites:

- Os sites 3D mais famosos são os piores como apresentação de pesquisa (cinco dos sete últimos lugares, entre as posições 54 e 60).
- Manutenção é o custo que mata esses projetos: metade dos antipadrões acima é dado desatualizado ou quebrado. Sem geração automática a partir da mesma fonte da página estática, não vale fazer.
- Para um site trilíngue, cada texto dentro da visualização triplica; por isso os rótulos devem sair dos mesmos arquivos de dados da versão estática.

**O que não fazer:** uma "versão 3D do site inteiro", uma capa 3D obrigatória, um terminal como porta de entrada ou uma visualização que substitua a lista de publicações.

### 6.2 Como oferecer como opcional

Arquitetura comum aos três conceitos:

1. **A página estática continua sendo a canônica.** `/pt/pesquisa/`, `/en/research/`, `/es/investigacion/` (ou a estrutura que o site já usa), com todo o conteúdo em HTML, `lang` correto, `hreflang` entre os três e `canonical` próprio de cada idioma.
2. **Aprimoramento progressivo no lugar.** O primeiro conceito entra na própria página como uma figura: o SVG é gerado no build e já vem no HTML (aparece sem JS, como imagem com legenda e links); o JS só acrescenta realce, filtros e painel.
3. **Botão explícito para o que é pesado.** "Ver versão interativa" / "View interactive version" / "Ver versión interactiva" como `<a>` para uma rota separada (por exemplo `/pt/pesquisa/explorar/`), que funciona com link direto e volta com um "Versão simples" sempre visível. O código pesado é carregado com `import()` só depois do clique ou nessa rota.
4. **Nunca carregar 3D automaticamente** se `matchMedia('(prefers-reduced-motion: reduce)').matches`, se `navigator.connection?.saveData` for verdadeiro, se não houver WebGL2, ou se o aparelho tiver pouca memória (`navigator.deviceMemory` menor que 4, onde existir). Nesses casos, mostrar um pôster estático com um botão "carregar mesmo assim".
5. **Respeitar a escolha**: guardar em `localStorage` e aceitar `?plain=1` (padrão de Yichen Lin).
6. **Botão de pausa** global para qualquer animação contínua (padrão de Ciechanowski), atendendo ao critério 2.2.2 da WCAG.
7. **Tudo hospedado no próprio site** (sem CDN de terceiros em produção, sem Google Fonts), com versões fixadas, para não depender de serviço externo nem enviar dados de visitantes a terceiros.

### 6.3 Três conceitos concretos

#### Conceito 1: Mapa de temas e publicações gerado do BibTeX (prioridade alta)

- **O que mostra:** temas de pesquisa (redes, segurança, IA, educação em computação e seus subtemas) como nós maiores e publicações como nós menores, ligadas aos temas que cobrem; publicações com mais de um tema ficam entre eles, o que mostra as pontes (por exemplo, IA aplicada a segurança, ou segurança no ensino). Um controle de anos esmaece o que está fora do intervalo (como em Jurgens); clicar num tema realça seus artigos e abre um painel com a frase do tema e a lista; clicar num artigo abre a ficha com resumo, PDF, DOI e BibTeX (como no kapelinski.dev). Variante opcional: "linhas de metrô" por tema ao longo dos anos (como em Tiwary), boa para mostrar continuidade de linhas de pesquisa.
- **Dados:** fonte única no `.bib` que o site já deveria ter, com um campo `keywords` ou `temas` controlado; um `temas.yml` com id, cor e nome e frase em PT, EN e ES. Um script Python no build (`bibtexparser` 2.1.0 ou `pybtex` 0.26.1) gera um JSON por idioma e **calcula o layout no próprio build** (simulação de forças rodada uma vez, com semente fixa), gravando o SVG pronto dentro do HTML estático.
- **Tecnologia no navegador:** SVG já pronto; JS próprio de 10 a 15 KB para realce, filtro, painel e teclado. Se quiser animação de forças ao vivo, `d3-force` 3.0.1 e `d3-selection` 3.0.1 (medidos em cerca de 3 KB e 4,5 KB comprimidos, mais as pequenas dependências do `d3-force`), carregados como módulo só quando a figura entra na tela. Não usar a biblioteca D3 inteira (93 KB comprimidos).
- **Orçamento:** até 80 KB extras na página (SVG inline mais JS mais JSON do idioma ativo).
- **Acessibilidade:** o SVG tem `<title>` e `<desc>` traduzidos, cada nó é link real (`<a>` dentro do SVG, focável e com texto), a lista completa por tema fica logo abaixo (como Enzo e kapelinski.dev), os filtros também filtram a lista, a cor nunca é o único código (forma ou pictograma por tema) e o contraste é verificado.
- **Sincronização trilíngue:** o mesmo script gera a lista estática de publicações das três versões e o mapa das três versões a partir do mesmo `.bib` e do mesmo `temas.yml`; títulos de artigo ficam no idioma original; nomes e frases dos temas vêm do YAML; não existe texto da visualização fora desses dois arquivos.

#### Conceito 2: Colaborações, orientandos e alcance (prioridade média, 2D primeiro)

- **O que mostra:** instituições de coautores e de egressos, eventos onde houve publicação e bancas ou visitas, com a sede do professor como origem dos arcos. Um seletor de camada (coautoria, orientandos, eventos) e de período. Ao clicar num ponto: instituição, pessoas (só as que autorizaram), publicações em comum.
- **Forma:** **mapa 2D por padrão** (o kapelinski.dev mostra que um mapa bem desenhado do Brasil e do mundo informa mais que um globo girando) e **globo 3D como alternativa opcional** por botão, para quem quiser.
- **Dados:** coautores e instituições extraídos automaticamente do OpenAlex ou do ORCID a partir dos DOIs do `.bib` (como faz o ResearchCollabViz da unistra), com um `pessoas.yml` editado à mão para orientandos, com consentimento explícito de cada pessoa e só nome, nível e ano (atenção à LGPD). Coordenadas das instituições resolvidas no build e gravadas no JSON, nunca consultadas pelo navegador.
- **Tecnologia:** mapa com `d3-geo` 3.1.2 (cerca de 14 KB comprimidos) e `topojson-client` 3.1.0 (cerca de 3 KB), sobre `world-atlas` 2.0.2 `countries-110m` (cerca de 38 KB comprimidos) ou, melhor, sobre um SVG já projetado no build (zero JS para desenhar). Globo opcional com `cobe` 2.2.1 (cerca de 8 KB comprimidos, WebGL leve). Evitar `globe.gl` 2.46.2, que custa 526 KB comprimidos.
- **Orçamento:** até 150 KB para o mapa 2D; mais 30 KB para o globo, só depois do clique.
- **Acessibilidade:** tabela de colaborações por país e instituição logo abaixo, que é a versão principal para leitor de tela; arcos animados desligados sob movimento reduzido; zoom por botões, não só por roda ou gesto.
- **Sincronização trilíngue:** nomes de países gerados por `Intl.DisplayNames` no build para PT, EN e ES; nomes de instituições no original; legendas no mesmo arquivo de rótulos do conceito 1.
- **Cautela:** na amostra, esse é o formato com mais quebras silenciosas (Roberts Lab, Edge AI Innsbruck) e menor valor informativo; vale fazer depois do conceito 1, e só com verificação no CI.

#### Conceito 3: Topologia de rede 3D explorável, ligada a artigos (prioridade média, rota própria)

- **O que mostra:** uma rede pequena (10 a 40 nós: hosts, switches, roteadores, controlador SDN, dispositivos IoT, atacante) em 3D, com uma narrativa em passos ao lado, no estilo de Ciechanowski e Red Blob: "1. tráfego normal", "2. o ataque começa", "3. o mecanismo proposto no artigo detecta", "4. mitigação". Cada passo realça nós e anima pacotes por um caminho; um botão "ver no artigo" leva à publicação. Pode haver uma cena por artigo ou por linha de pesquisa (por exemplo, detecção de intrusão, IoT, SDN). Também serve como material de aula, o que liga pesquisa e educação em computação, duas linhas do professor.
- **Por que 3D aqui:** camadas (física, controle, aplicação) empilhadas e caminhos de ataque que atravessam a rede são um dos raros casos em que a profundidade ajuda a ler; ainda assim, a mesma cena deve existir em 2D.
- **Dados:** a topologia exportada dos próprios experimentos (arquivos de topologia usados em emuladores como GNS3, Containerlab ou Mininet, ou um JSON simples de nós e enlaces), convertida no build para um JSON de cena, com os passos da narrativa num YAML trilíngue. Nada de modelo 3D artístico: geometria simples gerada por código (esferas, cubos, linhas), o que mantém o peso baixo e evita depender de arte.
- **Tecnologia:** three.js 0.187.0 importado como módulo (cerca de 195 KB comprimidos, somando `three.module.min.js` e `three.core.min.js`, medidos no jsDelivr), hospedado no próprio site, com `OrbitControls`; código próprio de 30 a 50 KB. Evitar `3d-force-graph` 1.81.0 (407 KB comprimidos). Versão 2D da mesma cena em SVG, gerada pelo mesmo JSON.
- **Orçamento:** até 300 KB, carregados só na rota `/explorar/` ou depois do clique; a página de pesquisa não paga nada.
- **Acessibilidade:** a narrativa em texto é o conteúdo principal e funciona sozinha; a cena tem botões de passo anterior e próximo, teclado (setas, Espaço para pausar), botão "versão 2D", pausa global e nenhuma rotação automática sob movimento reduzido; a cena 2D tem rótulos de texto reais.
- **Sincronização trilíngue:** a narrativa vem do YAML com campos `pt`, `en` e `es` e o mesmo script que gera o JSON da cena gera a versão 2D e o texto das três páginas.

### 6.4 Fonte única e verificação

Para que a versão dinâmica não vire um segundo site a manter:

1. **Fontes:** `publicacoes.bib` (com `temas`, `doi`, `pdf`, `projeto`), `temas.yml`, `pessoas.yml`, `topologias/*.json` e `rotulos.yml` (todos os textos de interface em PT, EN e ES).
2. **Um único gerador** (script Python executado pelo GitHub Actions a cada push e uma vez por semana) produz as páginas estáticas das três línguas, os JSON por idioma, os SVG pré-calculados e as cenas. Nada é editado à mão fora das fontes.
3. **Verificações no CI, que reprovam o build:** chave de tema ou de rótulo faltando em algum idioma; publicação sem tema; arquivo referenciado inexistente (o erro do Roberts Lab e do NYU VIDA); dados de exemplo ou de teste (o erro do Edge AI Innsbruck); peso acima do orçamento por página; HTML inválido; links quebrados; e um teste de fumaça em navegador sem tela que abre a rota interativa e confere que algum nó foi desenhado.
4. **Data de atualização** gerada automaticamente e exibida no rodapé da visualização.

## 7. Limitações

- Nenhuma página foi aberta em navegador real nem em celular; estética, celular e parte da acessibilidade foram julgados pelo HTML, CSS, código e repositórios. Em IVIA, IHR e IODA, estética e clareza foram julgadas pelo código, porque o leitor de páginas não trouxe conteúdo renderizado.
- Os pesos são da carga inicial de HTML, JS e CSS; imagens, fontes, vídeos e modelos 3D só foram somados quando o texto diz isso. Os pesos de ETO, IHR, ECOSPHERE, Carleton, Sungsik Kong, Yichen Lin e Xianghui Xin estão subestimados na tabela pelos motivos descritos na justificativa de cada um.
- As notas são julgamento qualitativo segundo a rubrica, dadas por seis avaliadores diferentes (um por lote) e por mim no caso do kapelinski.dev; os pesos da nota final privilegiam valor informativo, clareza e acessibilidade, e outro conjunto de pesos mudaria a ordem.
- A amostra privilegia exemplos encontráveis por busca e por listas conhecidas; não é estatisticamente representativa dos sites acadêmicos.
- As estimativas de peso dos conceitos usam as bibliotecas medidas em 18 de dezembro de 2026 no jsDelivr; o código próprio é estimativa, não medição.

## 8. Arquivos

- `relatorio-dinamico.md`: este relatório.
- `exemplos.csv`: ranking com as oito notas, a nota final, URL, categoria, o que faz, tecnologia confirmada, comportamento sem JS, alternativa simples, origem dos dados, peso medido, bibliotecas detectadas e justificativa.
- `medicoes-dinamico.csv`: todas as medições com curl (inclusive URLs medidos e não avaliados), com a coluna `lote` indicando a origem; `Z_remedicao` marca a remedição final dos 60 URLs do ranking.
- `lotes/`: avaliações e medições brutas de cada lote; `duplicatas_removidas.tsv`: as três linhas removidas por duplicidade.
- `scripts/mede_dinamico.py` e `scripts/consolida.py`, com testes em `scripts/tests/`.
- `kapelinski_baixado/`: cópia do HTML, CSS e JS do kapelinski.dev usada na análise.
- `instrucoes_subagentes.md`: instruções e rubrica entregues aos avaliadores.
