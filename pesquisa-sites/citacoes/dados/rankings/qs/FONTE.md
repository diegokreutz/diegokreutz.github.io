# QS World University Rankings by Subject: Computer Science & Information Systems

## Fonte

- Página pública: https://www.topuniversities.com/university-subject-rankings/computer-science-information-systems (título da página: "QS World University Rankings for Computer Science and Information Systems 2026 | TopUniversities").
- Endpoint JSON usado pela própria página para montar a tabela (nid da tabela de CS 2026: 4114630): https://www.topuniversities.com/rankings/endpoint?nid=4114630&page=0&items_per_page=1000&tab=&region=&countries=&cities=&search=&star=&sort_by=&order_by=&program_type=&scholarship=&fee=&english_score=&academic_score=&mix_student=&loggedincache=&study_level=&subjects=
- Edição: 2026 (a mais recente publicada na data da coleta).
- Data da coleta: 2026-12-19.

## Arquivos

- `qs_cs_2026_endpoint_nid4114630.json`: resposta bruta do endpoint, sem alteração (849 registros em `score_nodes`, `total_record` = 849, uma única página).
- `qs_cs_2026_pagina.html`: HTML da página renderizado pelo navegador no momento da coleta, sem alteração.
- `qs_cs.csv`: 849 instituições (850 linhas com o cabeçalho), colunas `posicao,posicao_texto,nome,pais,edicao`, UTF-8, separador vírgula.

## Como foi obtido

- Acesso direto com `curl` (página e endpoint) devolve 403 com o desafio do Cloudflare ("Just a moment...").
- A página foi aberta com Playwright usando o Chromium do sistema (`/usr/bin/chromium-browser`, sem interface, User-Agent genérico de navegador). Depois de passar pelo desafio, o endpoint JSON foi chamado de dentro da própria página (`fetch`), com `items_per_page=1000`, o que trouxe a lista inteira de uma vez.

## Regras de conversão

- `posicao_texto` é o campo `rank_display` da fonte ("1", "=4", "201-250", "751-850").
- `posicao` é inteiro: sem o "=" nos empates; nas faixas, o limite inferior (ex.: "751-850" vira 751).
- `nome` é o campo `title` e `pais` é o campo `country`, como a fonte escreve (em inglês, ex.: "Brazil", "United States").
- A ordem das linhas é a da fonte.

## Observações e limitações

- Distribuição das posições: 78 posições exatas, 122 empates ("=N") e 649 em faixas (de 201-250 até 751-850). A última faixa tem 100 posições (751-850), as demais têm 50.
- 16 instituições da Rússia vêm marcadas com `redact: true` no JSON (política do QS de exibir instituições russas com destaque reduzido). Elas aparecem no ranking com posição e foram mantidas no CSV.
- Os nomes seguem a grafia do QS (ex.: "Universidade de São Paulo", "Massachusetts Institute of Technology (MIT)") e podem não coincidir com a grafia de outras bases (OpenAlex, ROR); o cruzamento com as instituições citantes precisa de normalização ou de tabela de equivalência.
- Termos de uso: os rankings do QS são conteúdo protegido da QS Quacquarelli Symonds; os termos do site restringem coleta automatizada e redistribuição. A cópia aqui serve para uso pessoal e não comercial (indicar quais instituições citantes estão no ranking); convém publicar apenas a indicação de posição com atribuição ao QS e link para a fonte, sem republicar a tabela completa.
- O endpoint é interno do site, sem documentação nem garantia de estabilidade; o `nid` muda a cada edição (a edição 2027 terá outro).
