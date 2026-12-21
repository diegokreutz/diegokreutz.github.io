# Fonte: ShanghaiRanking GRAS, Computer Science & Engineering

- Ranking: ShanghaiRanking, Global Ranking of Academic Subjects (GRAS).
- Área: Computer Science & Engineering, código `AS0210` (categoria `AS02`, Engineering).
- Edição: 2026 (a mais recente disponível na data da coleta; a lista de áreas da API informa as edições 2026, 2025, ..., 2017).
- Data da coleta: 2026-12-19.
- Página pública: https://www.shanghairanking.com/rankings/gras/2026/AS0210
- URL efetiva dos dados (API JSON usada pelo site): https://www.shanghairanking.com/api/pub/v1/gras/rank?version=2026&subj_code=AS0210
- Lista de áreas e códigos: https://www.shanghairanking.com/api/pub/v1/gras/subj?version=2025

## Arquivos

- `gras_AS0210_2026_bruto.json`: resposta original da API, sem alteração.
- `gras_cs.csv`: 500 linhas de dados mais o cabeçalho, colunas `posicao,posicao_texto,nome,pais,edicao`.

## Observações

- O código da área é `AS0210`, e não `RS0210`; por isso a URL com `RS0210` dava 404.
- A API devolve as 500 instituições de uma só vez (os parâmetros `page` e `limit` não mudam a resposta). A edição 2025 também tem 500 instituições.
- Posições 1 a 50 são individuais; a partir daí vêm em faixas: 51-75, 76-100, 101-150, 151-200, 201-300, 301-400 e 401-500. Em `posicao`, a faixa vira o seu limite inferior (ex.: 301-400 vira 301); `posicao_texto` guarda o texto original.
- `nome` é o campo `univNameEn` e `pais` é o campo `region`, como a fonte escreve, em inglês e sem acentos (ex.: "University of Sao Paulo").
- 44 países ou regiões; Brasil com 2 instituições (University of Campinas e University of Sao Paulo).
- O JSON bruto traz ainda a nota total (`score`, preenchida só nas posições 1 a 50), as notas por indicador (`indData`) e o código da instituição (`univCode`), não usados no CSV.
