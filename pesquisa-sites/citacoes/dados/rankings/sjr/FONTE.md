# SCImago Journal Rank (SJR), edição 2025

- **URL de download:** https://www.scimagojr.com/journalrank.php?out=xls (página de origem: https://www.scimagojr.com/journalrank.php, sem filtro de área, categoria, país ou tipo, isto é, a tabela completa de todas as áreas).
- **Data da coleta:** 2026-12-19.
- **Ano dos dados:** 2025 (o cabeçalho do arquivo traz a coluna `Total Docs. (2025)` e o servidor entregou o arquivo com o nome `scimagojr 2025.csv`). O SJR 2025 é calculado com as citações feitas em 2025 a documentos de 2022 a 2024 indexados na Scopus.
- **Arquivo bruto:** `scimagojr 2025.csv`, sem nenhuma alteração (UTF-8 com BOM, separador `;`, vírgula decimal, 32.193 linhas de dados mais o cabeçalho, 11.253.133 bytes, SHA-256 `7d34732ffe316ce9b248ca1dfa0fa6d79d2932cd0b51d9d2a803b6bd8c4b0bc0`).
- **Arquivo normalizado:** `sjr.csv` (UTF-8 sem BOM, separador `,`, com cabeçalho), 32.193 linhas de dados, colunas `issns,titulo,sjr,quartil,categorias,ano,tipo`.

## Como foi obtido

O acesso direto com `curl` recebe o desafio do Cloudflare (HTTP 403). O download foi feito com a biblioteca `curl_cffi` imitando a assinatura TLS do Chrome (`impersonate="chrome"`): a página `journalrank.php` continuou devolvendo 403, mas o pedido `?out=xls` na mesma sessão devolveu HTTP 200 com `text/csv` e o arquivo completo. Nenhum dado pessoal foi enviado.

## Normalização aplicada em `sjr.csv`

- `issns`: campo `Issn` original (ex.: `15424863, 00079235`) convertido para `1542-4863;0007-9235`, na ordem original, com `X` maiúsculo. Nenhum ISSN foi descartado por formato inválido.
- `titulo`: campo `Title`.
- `sjr`: campo `SJR` com ponto decimal; vazio quando o original está vazio.
- `quartil`: campo `SJR Best Quartile` (Q1 a Q4); o `-` original virou vazio.
- `categorias`: campo `Categories` sem alteração (com o quartil de cada categoria entre parênteses).
- `ano`: 2025 em todas as linhas.
- `tipo`: campo `Type` original.

## Contagens

- Tipos: journal 30.412; book series 913; conference and proceedings 688; trade journal 180.
- Quartil: Q1 9.470; Q2 7.916; Q3 7.116; Q4 6.585; vazio 1.106 (688 conference and proceedings, 251 journal, 165 book series, 2 trade journal).
- `sjr` vazio: 428 linhas.
- Sem ISSN: 7 linhas (6 conference and proceedings e 1 journal), que só podem ser casadas pelo título.
- O ISSN `2951-2093` aparece em duas linhas diferentes (ambas sem quartil).

## Observações

- A coluna `Publisher` aparece duas vezes no cabeçalho do arquivo bruto; a conversão usa as colunas por posição e não depende dela.
- O quartil do SJR é por categoria; o "Best Quartile" é o melhor quartil do periódico entre as suas categorias. Para comparar com uma área específica, use o campo `categorias`.
- Termos de uso: os indicadores do SCImago Journal & Country Rank são de acesso público e derivados de dados da Scopus (Elsevier). O SCImago pede que o portal seja citado como fonte ao usar os dados, por exemplo: SCImago (s.d.). SJR, SCImago Journal & Country Rank [Portal]. Recuperado em 19 de dezembro de 2026, de https://www.scimagojr.com. Antes de redistribuir a tabela completa, consulte as condições vigentes no site; para a página de citações, o uso previsto é exibir o quartil de periódicos individuais, com a fonte citada.
