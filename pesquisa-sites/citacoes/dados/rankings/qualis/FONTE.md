# Qualis CAPES: periódicos e eventos da Computação

Data da coleta: 2026-12-19.

## Quadriênio

O Qualis do quadriênio 2021-2024 já está oficialmente publicado na Plataforma Sucupira, tanto para periódicos ("Classificações de Periódicos Quadriênio 2021-2024") quanto para eventos da Computação ("Classificação de trabalho em anais 2025", que é a lista da avaliação quadrienal 2025, referente a 2021-2024). Por isso os arquivos principais (`qualis_periodicos.csv` e `qualis_eventos.csv`) usam 2021-2024. Os arquivos do quadriênio anterior, 2017-2020, foram gravados à parte (`qualis_periodicos_2017-2020.csv` e `qualis_eventos_2017-2020.csv`), com as mesmas colunas, para uso como alternativa (por exemplo, para veículos ausentes da lista nova).

## Fontes

1. Periódicos, 2021-2024 e 2017-2020: Plataforma Sucupira, consulta pública "Qualis Periódicos", https://sucupira-legado.capes.gov.br/sucupira/public/consultas/coleta/veiculoPublicacaoQualis/listaConsultaGeralPeriodicos.jsf (evento 237 = 2021-2024; evento 236 = 2017-2020; sem filtro de área). A planilha baixada é a "classificações publicadas todas as áreas avaliação" oferecida na própria página de resultado.
2. Eventos da Computação, 2021-2024: Plataforma Sucupira, consulta pública "Qualis Eventos", https://sucupira-legado.capes.gov.br/sucupira/public/consultas/coleta/qualisEventos/listaQualisEventos.xhtml (evento "Classificação de trabalho em anais 2025", área COMPUTAÇÃO). Foram baixados o "Arquivo de classificações" (`Computação_Classificação de Eventos 2025.xlsx`) e os "Critérios de Avaliação" (`Computação_Eventos 2025.pdf`, relatório da comissão de Qualis Eventos da área, que traz a mesma lista em tabela).
3. Eventos da Computação, 2017-2020: mesma página do Sucupira, evento "Classificação de trabalho em anais 2021", área COMPUTAÇÃO, arquivo `09012022_CLASSIFICACAODEEVENTOSPARA20172020.xlsx` (aba "Lista"; a aba "Metodologia" está vazia). Para este evento o Sucupira não oferece PDF de critérios.
4. Segunda fonte para eventos 2017-2020: relatório da CAPES "Relatório Qualis Eventos 2017-2020, Computação", espelhado pelo PPGIA/PUCPR em https://www.ppgia.pucpr.br/pt/arquivos/secretaria/RelatorioQualisEventos2017-2020-Computacao.pdf (cópia em `brutos/RelatorioQualisEventos2017-2020-Computacao_espelho_PUCPR.pdf`).
5. Contexto: Ofício Circular nº 4/2026-DAV/CAPES (06/02/2026), que anuncia a publicação dos relatórios das comissões do Qualis Periódicos da quadrienal 2021-2024, https://www.gov.br/capes/pt-br/centrais-de-conteudo/documentos/avaliacao/08052026_Oficio_Circular_4_relatorios_qualis.pdf (cópia em `brutos/`).

Os arquivos originais estão em `brutos/`, sem alteração. Os nomes das planilhas de periódicos foram trocados apenas para indicar o quadriênio (o Sucupira as entrega com o nome `classificações_publicadas_todas_as_areas_avaliacao<carimbo>.xlsx`).

## Arquivos gerados

| Arquivo | Linhas de dados (sem cabeçalho) | Colunas |
| --- | --- | --- |
| `qualis_periodicos.csv` | 171.154 | `issn,titulo,estrato,area,quadrienio` |
| `qualis_eventos.csv` | 781 | `sigla,nome,estrato,quadrienio` |
| `qualis_periodicos_2017-2020.csv` | 154.517 | `issn,titulo,estrato,area,quadrienio` |
| `qualis_eventos_2017-2020.csv` | 1.405 | `sigla,nome,estrato,quadrienio` |

Todos em UTF-8, separados por vírgula, com cabeçalho.

Distribuição de estratos:

- `qualis_periodicos.csv` (2021-2024, todas as 50 áreas, 33.347 ISSNs distintos): A1 36.917; A2 29.905; A3 23.560; A4 20.402; B1 17.148; B2 14.542; B3 10.665; B4 8.258; C 9.757. Só a área COMPUTAÇÃO: 2.785 linhas (A1 801; A2 554; A3 369; A4 305; B1 197; B2 183; B3 113; B4 67; C 196).
- `qualis_eventos.csv` (2021-2024): A1 110; A2 86; A3 171; A4 134; B1 78; B2 60; B3 52; B4 90.
- `qualis_periodicos_2017-2020.csv`: A1 28.363; A2 23.036; A3 19.871; A4 18.692; B1 17.324; B2 14.141; B3 11.666; B4 9.618; C 11.806.
- `qualis_eventos_2017-2020.csv`: A1 127; A2 126; A3 238; A4 187; B1 157; B2 159; B3 163; B4 248.

## Tratamento aplicado

- Periódicos: uma linha por par (ISSN, área de avaliação), exatamente como na planilha oficial (não há pares repetidos). Todas as áreas foram mantidas. Todos os ISSNs já vinham no formato `NNNN-NNNN`; apenas se normalizaram espaços e Unicode (NFC). O nome da área é o do Sucupira, em maiúsculas (ex.: `COMPUTAÇÃO`).
- Eventos: colunas Sigla, Nome do evento e Estrato da planilha oficial, com espaços normalizados. Não há siglas repetidas em nenhuma das listas.

## Conferência com segunda fonte

- Eventos 2021-2024: a planilha foi comparada com a tabela do PDF de critérios da área (mesmo portal, documento diferente). Dos 781 eventos, 773 casaram por sigla e estrato de forma automática; os 8 restantes têm a sigla quebrada em duas linhas no PDF e foram conferidos manualmente, todos com o mesmo estrato. Nenhum conflito.
- Eventos 2017-2020: a planilha foi comparada com o relatório espelhado pela PUCPR. Dos 1.405 eventos, 1.393 casaram de forma automática e nenhum apresentou estrato divergente; os 12 restantes têm sigla com espaço ou hífen (ex.: `USENIX Security`, `ACM CC`, `IEEE VIS`), que o casamento automático não reconhece; três deles foram conferidos manualmente e batem.

## Observações

- O Qualis Periódicos 2021-2024 foi divulgado em caráter preliminar em janeiro de 2026 e consta no Sucupira como classificação publicada do quadriênio; a CAPES informou que essa lista vale apenas para a avaliação de 2021-2024 e que o modelo será substituído a partir do ciclo 2025-2028.
- A lista de eventos 2021-2024 (781 eventos) é menor que a de 2017-2020 (1.405), pois a base da área é o conjunto de eventos em que os programas publicaram no quadriênio, a lista anterior e as indicações das Comissões Especiais da SBC. Eventos ausentes da lista nova podem ser procurados na de 2017-2020.
- As siglas são as da CAPES e nem sempre coincidem com as usadas por DBLP ou CORE (ex.: `INFOCOM-E` para o Companion do INFOCOM, `GEOPROCESSING-IARIA`). Para casar com os veículos dos trabalhos citantes convém comparar também pelo nome.
