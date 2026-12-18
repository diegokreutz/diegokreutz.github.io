Tarefa: levantar TODAS as publicações passadas do professor Diego Kreutz (UNIPAMPA, Brasil; redes, SDN, segurança, IA, educação em computação) e identificar ONDE ESTÃO HOJE (dezembro de 2026) todos os seus coautores. O resultado alimentará um futuro mapa interativo de colaboradores (cidade, instituição, país, coordenadas) no site pessoal dele, no estilo de https://kapelinski.dev/?lang=en#colaboradores.

Fontes, nesta ordem, cruzando entre elas:
1. Google Scholar: https://scholar.google.com/citations?user=JcL8biEAAAAJ&hl=en (tente com curl paginando com &cstart=0&pagesize=100; se bloquear, registre e siga com as demais fontes).
2. OpenAlex API (sem chave; use o parâmetro mailto genérico não identificável ou nenhum): autores https://api.openalex.org/authors/A5088960174 e https://api.openalex.org/authors/A5085770334 ; trabalhos com filter=author.id:A5088960174|A5085770334, per-page=200, paginando com cursor. Cuidado com duplicatas (preprint e versão publicada) e com homônimos.
3. DBLP: https://dblp.org/search/author/api?q=Diego+Kreutz&format=json e o XML/BibTeX da página do autor.
4. ORCID público, se encontrar o identificador.
5. A página local de publicações do site dele, copiada em /home/kreutz/pesquisa-sites/colaboradores/site-papers.html.

Para cada publicação: título, ano, veículo, tipo, DOI/URL, lista de coautores normalizada. Deduplique e normalize nomes de coautores (acentos, abreviações, variantes como "D. Kreutz"). Para cada coautor: nome canônico, variantes, número de publicações em conjunto, primeiro e último ano, IDs (OpenAlex, DBLP, ORCID quando houver), afiliação na época das publicações conjuntas e AFILIAÇÃO ATUAL. Para a afiliação atual, não confie só no OpenAlex (last_known_institutions pode estar desatualizado): confirme com fontes recentes (página institucional, site pessoal, Lattes via busca, LinkedIn via busca, publicações de 2025 e 2026, ORCID) usando WebSearch e WebFetch. Registre: instituição ou empresa atual, cargo quando visível, cidade, estado/província, país, latitude e longitude aproximadas da cidade, situação (academia, indústria, ainda aluno, desconhecido), fonte da evidência (URL) e confiança (alta, média, baixa). Se não conseguir confirmar, diga "não confirmado" e informe a última afiliação conhecida com o ano. Nunca invente.

Use subagentes (Agent) em paralelo para pesquisar lotes de coautores. Seja exaustivo: todos os coautores, não só os frequentes.

Entregáveis em /home/kreutz/pesquisa-sites/colaboradores/:
- publicacoes.csv (uma linha por publicação deduplicada, com coautores separados por ponto e vírgula e fonte).
- colaboradores.csv e colaboradores.json (uma entrada por coautor com todos os campos acima; o JSON deve servir diretamente para desenhar um mapa: agrupe também por cidade com coordenadas).
- relatorio-colaboradores.md em português do Brasil impecável (acentuação completa): metodologia e fontes, quantas publicações e coautores, tabela dos coautores ordenada por número de publicações conjuntas com afiliação atual e confiança, resumo por país, cidade e instituição (onde estão hoje), mudanças notáveis (ex-alunos que foram para indústria ou outras universidades, exterior), lista dos não confirmados, e limitações.

Regras de escrita: NUNCA use travessão (em dash) em nenhum texto; use vírgula, dois-pontos, parênteses ou ponto. Não quebre linhas manualmente dentro de parágrafos ou itens de lista. Grafe o nome do professor sempre como "Diego Kreutz".
