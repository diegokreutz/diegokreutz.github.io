# Instruções comuns para os subagentes (pesquisa de páginas de pesquisa dinâmicas, interativas e 3D)

Contexto: um professor brasileiro de Ciência da Computação (redes, segurança, IA, educação em computação) tem um site acadêmico estático trilíngue (PT/EN/ES) no GitHub Pages e quer decidir se vale oferecer uma página ou versão OPCIONAL mais dinâmica, moderna, interativa ou 3D da sua pesquisa. Você vai encontrar, verificar e avaliar exemplos reais de sites de pesquisadores, laboratórios, grupos ou portfólios técnicos que apresentam pesquisa de forma dinâmica, interativa ou 3D. Data de hoje: 18 de dezembro de 2026.

## Regras inegociáveis

1. NÃO invente sites, URLs, nomes ou medições. Só entra no resultado um URL que você mesmo mediu com o script abaixo (HTTP 200) E leu com WebFetch (ou, se o WebFetch falhar, cujo HTML baixado com curl você inspecionou). Se não conseguiu verificar algo, escreva "não verificado".
2. Encontre candidatos com WebSearch (várias buscas, em inglês; também Hacker News, Awwwards, siteinspire, GitHub topics, listas "interactive research portfolio", páginas de laboratórios). Prefira sites acadêmicos reais (professores, doutorandos, laboratórios, grupos). Evite repetir URLs da lista "já cobertos por outros lotes" abaixo.
3. Meça TODOS os URLs candidatos com o medidor comum (ele baixa HTML, JS e CSS externos e detecta bibliotecas):
   `python3 -I /home/kreutz/pesquisa-sites/dinamico/scripts/mede_dinamico.py URL1 URL2 ... --saida /home/kreutz/pesquisa-sites/dinamico/lotes/medicoes_LOTE.csv`
   (troque LOTE pela sua letra). Os bytes são os transferidos (com gzip), sem imagens, fontes e vídeos. Se o site é uma SPA cujo conteúdo 3D vem de outro endereço (por exemplo um iframe ou um subcaminho), meça também esse endereço. Para conteúdo sem JavaScript, olhe o HTML bruto: se o texto da pesquisa está no HTML, o site funciona sem JS; se o HTML é só um esqueleto vazio, não funciona.
4. Use WebFetch para ler cada site: o que mostra, como a interatividade se relaciona com a pesquisa, se há versão simples, se há botão para alternar, se os dados parecem gerados automaticamente (BibTeX, ORCID, DBLP, Google Scholar, JSON, repositório no GitHub) ou editados à mão. Se houver repositório público do site no GitHub, olhe-o (README, package.json) para confirmar tecnologia e geração de dados; cite só o que viu.
5. Não use travessão (em dash, o caractere "—") em nenhum texto que você gravar. Use vírgula, dois-pontos, parênteses ou ponto. Escreva em português do Brasil com acentuação completa e correta.
6. Não quebre linhas dentro de um campo de texto.

## Rubrica (notas de 0 a 10, uma casa decimal permitida)

- `informativo`: a interatividade ajuda a entender a pesquisa (temas, relações, resultados, método)? 10 = a visualização revela algo que uma lista não revelaria; 0 = puro enfeite.
- `clareza`: dá para saber rapidamente quem é, o que pesquisa e onde estão as publicações?
- `estetica`: qualidade visual, coerência, tipografia.
- `desempenho`: peso e custo. Referência: HTML+JS+CSS transferidos até 150 KB = 9 a 10; até 500 KB = 7 a 8; até 1,5 MB = 5 a 6; até 3 MB = 3 a 4; acima = 0 a 2. Ajuste pelo que souber de imagens, modelos 3D e vídeos pesados.
- `acessibilidade`: `lang`, `alt`, conteúdo legível sem JS, alternativa simples, `prefers-reduced-motion`, navegação por teclado quando dá para julgar.
- `celular`: viewport, layout responsivo, 3D que degrada no celular. Se não deu para avaliar, dê nota pela evidência disponível e diga isso na justificativa.
- `manutencao`: 10 = dados gerados automaticamente de fonte única (BibTeX, JSON, ORCID); 0 = tudo editado à mão em código de visualização.
- `originalidade`.

## Saída (obrigatória)

Grave `/home/kreutz/pesquisa-sites/dinamico/lotes/avaliacao_LOTE.tsv` (separado por TAB, UTF-8, uma linha por site, com cabeçalho exatamente assim):

`lote	nome	tipo	instituicao	url	academico	categoria	o_que_faz	tecnologia_confirmada	sem_js	alternativa_simples	dados_automaticos	informativo	clareza	estetica	desempenho	acessibilidade	celular	manutencao	originalidade	justificativa	verificado_em`

- `tipo`: pessoal, laboratório, grupo, revista/explicável, portfólio não acadêmico.
- `academico`: sim ou não.
- `categoria`: uma de: grafo-de-conhecimento, coautoria, linha-do-tempo, globo-3d, cena-3d-webgl, scrollytelling, explicavel-interativo, terminal, modo-3d-com-versao-simples, mapa-de-pesquisa, outro (descreva).
- `o_que_faz`: 1 a 3 frases concretas sobre a interação.
- `tecnologia_confirmada`: o que o medidor detectou e o que você confirmou lendo o código ou o repositório.
- `sem_js`: funciona, parcial ou não.
- `alternativa_simples`: sim (descreva), não.
- `dados_automaticos`: sim, não ou não verificado (com a evidência).
- `justificativa`: 1 a 3 frases que expliquem as notas, inclusive pontos fortes e fracos.
- `verificado_em`: 2026-12-18.

Mínimo de sites verificados por lote: o indicado no seu pedido. Ao terminar, responda com um resumo curto (até 250 palavras): quantos sites entraram, quais candidatos foram descartados e por quê (offline, bloqueio, não existe), e as 2 ou 3 observações mais interessantes para a recomendação final (padrões bons, antipadrões, riscos).
