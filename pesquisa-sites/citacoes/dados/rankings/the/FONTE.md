# THE World University Rankings by subject: Computer Science (edição 2026)

## Fonte

- Página: https://www.timeshighereducation.com/world-university-rankings/2026/subject-ranking/computer-science
- JSON de dados (URL efetiva, indicada no campo `rankingsTableConfig.jsonUrl` da página): https://www.timeshighereducation.com/json/ranking_tables/computer_science_rankings/2026
- Edição: 2026 (a página marca 2026 como `latest`; edições disponíveis de 2017 a 2026).
- Data da coleta: 2026-12-19.

## Arquivos

- `computer_science_rankings_2026.json`: resposta do JSON acima, gravada sem alteração (1.104.745 bytes, SHA-256 `f24cc8321469ffd4c85e8d370f5541435832d600cd318cb89b030136c84ef349`). Chaves: `data` (1165 instituições), `subjects`, `locations` (84 países), `pillars`.
- `the_cs.csv`: UTF-8, vírgula, com cabeçalho `posicao,posicao_texto,nome,pais,edicao`. 1165 linhas de dados (sem contar o cabeçalho).

## Como foi obtido

- O site responde a clientes sem JavaScript (curl) com uma página de desafio anti-bot de cerca de 3 KB ("Client Challenge"), tanto na página quanto na URL do JSON.
- A página foi aberta com Playwright e o Chromium do sistema (headless). Depois do desafio, a página renderizada traz os dados no `__NEXT_DATA__` e informa o `jsonUrl`. O JSON foi baixado no mesmo contexto do navegador. A lista do `__NEXT_DATA__` é idêntica à do JSON (mesmos nomes e posições, na mesma ordem).
- O antigo arquivo estático `sites/default/files/the_data_rankings/computer_science_rankings_<ano>_..._<hash>.json` não aparece mais na página: o THE passou a servir os dados pela rota `/json/ranking_tables/<tipo>/<ano>`.

## Regras da conversão para CSV

- `posicao`: inteiro. Empates (`=13`) viram 13; faixas (`401–500`) viram o limite inferior (401); `1001+` vira 1001.
- `posicao_texto`: texto original do campo `rank`, com o traço de faixa (en dash) trocado por hífen comum (`401-500`). O sinal de empate (`=`) foi mantido.
- `nome` (campo `name`) e `pais` (campo `location`): como a fonte escreve, sem alteração. Alguns nomes contêm traço tipográfico e apóstrofo curvo da própria fonte (ex.: "Rutgers University–New Brunswick", "Sant’Anna School of Advanced Studies – Pisa").
- `edicao`: 2026.
- A ordem das linhas é a do JSON (campo `rank_order`).

## Observações

- Todas as 1165 entradas do JSON têm posição; não há instituições "reporter" (sem posição) neste arquivo, então nenhuma linha foi descartada.
- Faixas presentes: posições individuais até 100 (com empates), depois 101–125, 126–150, 151–175, 176–200, 201–250, 251–300, 301–400, 401–500, 501–600, 601–800, 801–1000 e 1001+ (164 instituições).
- 29 registros têm `disabled: true` no JSON (aparentemente perfil desativado no site); eles têm posição e foram mantidos.
- 27 instituições do Brasil (`pais` = "Brazil").
- Países mais frequentes: United States (130), China (86), United Kingdom (64).
