# Instrução comum para os agentes de análise de sites

Contexto: pesquisa sobre os melhores sites pessoais de pesquisadores renomados, para inspirar a reformulação do site acadêmico pessoal de um professor brasileiro de Ciência da Computação (redes, segurança, IA, educação em computação). Data de referência: dezembro de 2026.

A lista completa de candidatos está em `/home/kreutz/pesquisa-sites/candidatos.tsv` (colunas: id, nome, area, grupo, instituicao_presumida, url). Você recebe um subconjunto de ids.

## O que fazer para cada id

1. Visite de fato a página inicial com WebFetch (URL da coluna url). Se WebFetch falhar, tente `curl -sL -A "Mozilla/5.0 ..."` via Bash. Se a página exigir desafio anti-robô (Cloudflare "Just a moment...") ou der erro, tente uma alternativa óbvia e oficial do mesmo pesquisador (ex.: outra página do próprio site, versão http, página no departamento) e registre exatamente qual URL funcionou. Se nada funcionar, marque `acessivel: false` e explique o erro. Nunca invente conteúdo de um site que você não conseguiu ler.
2. Visite também 1 ou 2 páginas internas relevantes (publicações, pesquisa, CV ou ensino), quando existirem, para avaliar a apresentação das publicações.
3. Para tipografia: procure `font-family` no CSS inline ou baixe o CSS principal com curl (`curl -sL URL_DO_CSS | grep -o 'font-family[^;]*' | sort | uniq -c | sort -rn | head`). Procure também Google Fonts ou Adobe Fonts no HTML. Se não houver CSS de fonte, diga "fonte padrão do navegador (provavelmente Times/serifada)".
4. Confirme a instituição e o cargo atuais conforme o próprio site (não confie na coluna instituicao_presumida). Se o site não disser, use "não informado no site".
5. Registre a data mais recente perceptível no conteúdo (notícia, publicação, "last updated", ano de copyright), se houver.

## Rubrica (notas de 0 a 10, inteiras ou com uma casa decimal)

- clareza: clareza e hierarquia da informação (quem é, o que pesquisa, como contatar, em poucos segundos).
- design: design visual e tipografia (legibilidade, medida da linha, contraste, coerência, espaço em branco).
- publicacoes: apresentação das publicações e da pesquisa (organização, destaque de selecionadas, links para PDF/código/slides, miniaturas, temas).
- navegacao: navegação e estrutura (menus, páginas, profundidade, links quebrados percebidos).
- responsividade: responsividade e acessibilidade (viewport, layout fluido ou fixo, contraste, textos alternativos nas imagens, semântica). Considere o que se vê no HTML.
- personalidade: personalidade e memorabilidade (voz própria, diferenciais, algo que se lembra depois).
- atualizacao: atualização e completude (datas recentes, informação completa).

Calibração: 10 é referência mundial no critério; 7 é bom; 5 é mediano; 3 é fraco. Seja crítico e diferencie: não dê notas parecidas para tudo. Um site institucional genérico ou um blog sem informação acadêmica deve perder em clareza/publicações; uma página HTML de 1998 sem CSS pode ganhar em leveza, mas perde em design e responsividade.

## Saída

Grave um arquivo JSON (UTF-8, sem BOM) em `/home/kreutz/pesquisa-sites/analises/LOTE.json` (o nome LOTE está no seu pedido), contendo uma lista de objetos, um por id, com exatamente estas chaves:

```
{
  "id": "c01",
  "nome": "...",
  "url_visitada": "URL exata que funcionou",
  "acessivel": true,
  "erro": "", 
  "instituicao_cargo": "conforme o site",
  "arquetipo": "um de: minimalista-texto | academico-classico-uma-pagina | template (diga qual: al-folio, Hugo/Wowchemy, academicpages, Jon Barron, Quarto, WordPress, Google Sites, Squarespace etc.) | portfolio-visual | blog-ensaios | institucional | interativo-exploravel",
  "template_ou_gerador": "...",
  "tipografia": "serifada ou sem serifa, nome da fonte",
  "paleta": "...",
  "foto": "sim/não e como",
  "secoes": "lista das seções da página inicial e do menu",
  "publicacoes": "como apresenta (lista, por ano, por tema, cartões com miniatura, selecionadas, links PDF/código/vídeo)",
  "navegacao": "...",
  "responsividade": "...",
  "multilingue": "sim/não, quais idiomas",
  "densidade": "baixa/média/alta, com comentário",
  "personalidade": "...",
  "diferenciais": "...",
  "data_mais_recente": "ex.: 2026-11 (notícia X) ou 'não identificada'",
  "funciona": "1 a 2 frases",
  "nao_funciona": "1 a 2 frases",
  "copiar": "1 frase: o que um professor brasileiro deveria copiar deste site",
  "notas": {"clareza": 0, "design": 0, "publicacoes": 0, "navegacao": 0, "responsividade": 0, "personalidade": 0, "atualizacao": 0}
}
```

Para sites inacessíveis, preencha id, nome, url_visitada (a última tentada), acessivel=false, erro, e deixe as demais chaves com string vazia e notas null.

## Regras de escrita (obrigatórias)

- Todo texto em português do Brasil impecável, com acentuação completa e correta.
- NUNCA use o travessão (o caractere em dash, U+2014). Use vírgula, dois-pontos, parênteses ou ponto. Hífen comum é permitido.
- Não invente prêmios, cargos, URLs ou fatos. Se não verificou, escreva "não verificado".
- Valide o JSON ao final com `python3 -I -m json.tool ARQUIVO > /dev/null && echo ok` e confira que não há o caractere U+2014 (`grep -c $'\xe2\x80\x94' ARQUIVO` deve dar 0).

## Resposta final ao coordenador

Responda em no máximo 10 linhas: quantos sites foram acessíveis, quais falharam e por quê, e os 3 melhores do seu lote na sua opinião. Não repita o JSON.
