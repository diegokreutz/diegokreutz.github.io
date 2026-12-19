/* Quem cita meus trabalhos: mapa dos países e cidades de onde vêm as citações, com fios saindo de Alegrete,
   e as seções de impacto, veículos, instituições, países, autores e o catálogo dos trabalhos que citam.
   Dados em dados.js (window.CITACOES), gerados por pesquisa-sites/citacoes/scripts/consolida.py. */
(() => {
  "use strict";

  const DADOS = window.CITACOES;
  if (!DADOS) {
    const lide = document.querySelector("#lide");
    if (lide) {
      lide.textContent = "Não foi possível carregar os dados das citações.";
    }
    return;
  }
  const T = DADOS.totais || {};

  /* ------------------------------------------------------------------ utilidades */
  const $ = (sel) => document.querySelector(sel);
  const NS_SVG = "http://www.w3.org/2000/svg";
  const COLADOR = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
  const NOMES_REGIAO = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["pt-BR"], { type: "region" }) : null;

  function preencher(el, attrs, filhos) {
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) {
        return;
      }
      if (k === "class") {
        el.setAttribute("class", v);
      } else if (k.startsWith("on")) {
        el.addEventListener(k.slice(2), v);
      } else {
        el.setAttribute(k, v === true ? "" : v);
      }
    });
    filhos.flat().forEach((f) => {
      if (f !== null && f !== undefined && f !== false) {
        el.append(f instanceof Node ? f : String(f));
      }
    });
    return el;
  }

  const h = (tag, attrs, ...filhos) => preencher(document.createElement(tag), attrs, filhos);
  const s = (tag, attrs, ...filhos) => preencher(document.createElementNS(NS_SVG, tag), attrs, filhos);

  const esc = (x) =>
    String(x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const normal = (x) =>
    String(x || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const fmt = (n) => Number(n || 0).toLocaleString("pt-BR");
  const plural = (n, um, varios) => `${fmt(n)} ${n === 1 ? um : varios}`;
  /* trabalhos citantes sem autocitação de um país ou instituição (ts); dados antigos sem o campo caem no total */
  const semAuto = (x) => (typeof x.ts === "number" ? x.ts : x.t || 0);
  const comSemAuto = (x) => `${plural(x.t, "trabalho citante", "trabalhos citantes")}${semAuto(x) === x.t ? "" : ` (${fmt(semAuto(x))} sem autocitação)`}`;
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

  function dataPorExtenso(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) {
      return "";
    }
    return `${Number(m[3])} de ${MESES[Number(m[2]) - 1]} de ${m[1]}`;
  }

  const paisPorCc = new Map((DADOS.paises || []).map((p) => [p.cc, p]));

  function nomePais(cc) {
    if (!cc) {
      return "";
    }
    const p = paisPorCc.get(cc);
    if (p) {
      return p.nome;
    }
    try {
      return NOMES_REGIAO ? NOMES_REGIAO.of(cc) : cc;
    } catch {
      return cc;
    }
  }

  const TIPOS = {
    education: "ensino e pesquisa",
    company: "empresa",
    government: "governo",
    facility: "instituto de pesquisa",
    nonprofit: "sem fins lucrativos",
    healthcare: "saúde",
    archive: "arquivo",
    funder: "financiador",
    other: "outro",
  };

  const urlDoi = (doi) => `https://doi.org/${encodeURI(doi)}`;

  /* endereço de um trabalho que cita: DOI quando houver; senão OpenAlex ou Semantic Scholar */
  function urlCitante(c) {
    const id = String(c.id || "");
    if (c.doi) {
      return urlDoi(c.doi);
    }
    if (id.startsWith("DOI:")) {
      return urlDoi(id.slice(4));
    }
    if (id.startsWith("S2:")) {
      return `https://www.semanticscholar.org/paper/${encodeURIComponent(id.slice(3))}`;
    }
    return /^W\d+$/.test(id) ? `https://openalex.org/${id}` : null;
  }

  const urlObra = (o) => (o.doi ? urlDoi(o.doi) : `https://openalex.org/${encodeURIComponent(o.id)}`);

  function linkExterno(href, texto, attrs) {
    return href ? h("a", { href, target: "_blank", rel: "noopener", ...attrs }, texto) : h("span", attrs, texto);
  }

  function encurtar(texto, max) {
    const t = String(texto || "");
    return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
  }

  /* ------------------------------------------------------------------ paginação */
  function paginador(alvo, total, pagina, porPagina, ir) {
    const n = Math.max(1, Math.ceil(total / porPagina));
    if (n <= 1) {
      alvo.replaceChildren();
      return;
    }
    const botao = (texto, destino, rotulo) =>
      h("button", { type: "button", disabled: destino === pagina || destino < 0 || destino >= n, "aria-label": rotulo, onclick: () => ir(destino) }, texto);
    alvo.replaceChildren(
      h(
        "nav",
        { class: "paginas", "aria-label": "Paginação" },
        botao("« Primeira", 0, "Primeira página"),
        botao("‹ Anterior", pagina - 1, "Página anterior"),
        h("span", null, `Página ${fmt(pagina + 1)} de ${fmt(n)}`),
        botao("Próxima ›", pagina + 1, "Próxima página"),
        botao("Última »", n - 1, "Última página"),
      ),
    );
  }

  function trazerParaVista(el) {
    if (el && el.getBoundingClientRect().top < 0) {
      el.scrollIntoView({ block: "start" });
    }
  }

  /* chama acao com o texto do campo depois de uma pausa na digitação */
  function aoDigitar(campo, pausa, acao) {
    let espera = 0;
    campo.addEventListener("input", () => {
      clearTimeout(espera);
      espera = setTimeout(() => acao(campo.value), pausa);
    });
  }

  /* ------------------------------------------------------------------ tabela genérica */
  function comparar(a, b) {
    if (typeof a === "number" && typeof b === "number") {
      return a - b;
    }
    return COLADOR.compare(String(a), String(b));
  }

  function cabecalhoTabela(cfg, ordenar) {
    return cfg.colunas.map((c, i) =>
      h(
        "th",
        { scope: "col", class: c.num ? "num" : null, "data-i": i },
        c.valor ? h("button", { type: "button", class: "ordenar", onclick: () => ordenar(i) }, c.rot) : c.rot,
      ),
    );
  }

  function linhaTabela(cfg, linha) {
    return h(
      "tr",
      null,
      cfg.colunas.map((c) => h(c.cab ? "th" : "td", { class: c.num ? "num" : c.classe || null, scope: c.cab ? "row" : null }, c.cel(linha))),
    );
  }

  function criarTabela(cfg) {
    const alvo = $(cfg.alvo);
    const st = { q: "", col: cfg.ordem, desc: cfg.desc !== false, pag: 0, vista: [] };
    let indice = null;
    const porPagina = cfg.porPagina || 25;
    const entrada = h("input", { type: "search", autocomplete: "off", placeholder: cfg.dica });
    const contagem = h("p", { class: "contagem", "aria-live": "polite" });
    const corpo = h("tbody");
    const pag = h("div");
    const ths = cabecalhoTabela(cfg, (i) => {
      st.desc = st.col === i ? !st.desc : Boolean(cfg.colunas[i].num);
      st.col = i;
      recalcular();
    });
    const tabela = h("table", null, h("caption", { class: "sr" }, cfg.legenda), h("thead", null, h("tr", null, ths)), corpo);
    alvo.replaceChildren(
      h("div", { class: "tabela__barra" }, h("label", { class: "busca" }, h("span", { class: "sr" }, cfg.dica), entrada), contagem),
      h("div", { class: "rolagem" }, tabela),
      pag,
    );

    function filtrar() {
      const q = normal(st.q).trim();
      if (!q) {
        return cfg.linhas.slice();
      }
      if (!indice) {
        indice = cfg.linhas.map((l) => normal(cfg.texto(l)));
      }
      return cfg.linhas.filter((_, i) => indice[i].includes(q));
    }

    function recalcular() {
      const col = cfg.colunas[st.col];
      st.vista = filtrar();
      if (col && col.valor) {
        const sinal = st.desc ? -1 : 1;
        st.vista.sort((a, b) => sinal * comparar(col.valor(a), col.valor(b)));
      }
      ths.forEach((th, i) => th.setAttribute("aria-sort", i === st.col ? (st.desc ? "descending" : "ascending") : "none"));
      st.pag = 0;
      mostrar();
    }

    function mostrar() {
      const ini = st.pag * porPagina;
      corpo.replaceChildren(...st.vista.slice(ini, ini + porPagina).map((l) => linhaTabela(cfg, l)));
      const total = st.vista.length;
      contagem.textContent = total ? `${fmt(ini + 1)}–${fmt(Math.min(total, ini + porPagina))} de ${plural(total, cfg.unidade[0], cfg.unidade[1])}` : "Nada encontrado.";
      paginador(pag, total, st.pag, porPagina, (p) => {
        st.pag = p;
        mostrar();
        trazerParaVista(alvo);
      });
    }

    aoDigitar(entrada, 160, (valor) => {
      st.q = valor;
      recalcular();
    });
    recalcular();
  }

  /* ------------------------------------------------------------------ catálogo dos trabalhos que citam */
  const catalogo = (() => {
    const cit = DADOS.citantes || [];
    const st = { q: "", obra: "", classe: "", pais: "", ano: "", ordem: "c", semAuto: false, pag: 0 };
    const POR_PAGINA = 50;
    let indice = null;

    const indiceBusca = () =>
      cit.map((c) => {
        const v = DADOS.veiculos[c.v];
        const nomes = (c.au || []).map((a) => (DADOS.autores[a] || {}).n || "");
        return normal([c.t, v ? v.n : "", ...nomes].join(" "));
      });

    /* cada filtro ativo vira um teste; o trabalho passa se atender a todos */
    function testes(q) {
      return [
        st.semAuto && ((c) => c.x !== 1),
        st.obra !== "" && ((c) => (c.o || []).includes(Number(st.obra))),
        st.pais && ((c) => (c.p || []).includes(st.pais)),
        st.ano && ((c) => String(c.a) === st.ano),
        st.classe && ((c) => classeDe(c) === st.classe),
        q && ((c, i) => indice[i].includes(q)),
      ].filter(Boolean);
    }

    const classeDe = (c) => (DADOS.veiculos[c.v] ? DADOS.veiculos[c.v].c : "sem veículo");

    const ORDENS = {
      c: (a, b) => b.c - a.c || (b.a || 0) - (a.a || 0),
      novo: (a, b) => (b.a || 0) - (a.a || 0) || b.c - a.c,
      velho: (a, b) => (a.a || 9999) - (b.a || 9999) || b.c - a.c,
    };

    function filtrados() {
      const q = normal(st.q).trim();
      if (q && !indice) {
        indice = indiceBusca();
      }
      const ativos = testes(q);
      const lista = cit.filter((c, i) => ativos.every((f) => f(c, i)));
      return st.ordem === "c" ? lista : lista.sort(ORDENS[st.ordem]);
    }

    function marcas(c) {
      if (c.x === 1) {
        return h("span", { class: "marca", title: "Eu estou entre os autores" }, "autocitação");
      }
      return c.x === 2 ? h("span", { class: "marca", title: "Entre os autores há coautores meus" }, "citação por coautor") : null;
    }

    /* a lista de autores não traz o meu nome (só os autores que citam); na autocitação, ele é lembrado à parte */
    function autoresDe(c) {
      const nomes = (c.au || []).map((a) => (DADOS.autores[a] || {}).n).filter(Boolean);
      const eu = c.x === 1;
      if (!nomes.length) {
        return eu ? "Assinado por mim" : "Autores não informados";
      }
      const lista = nomes.length > 6 ? `${nomes.slice(0, 6).join(", ")} et al.` : nomes.join(", ");
      return eu ? `${lista}; também assinado por mim` : lista;
    }

    function itemCitante(c) {
      const v = DADOS.veiculos[c.v];
      const meta = [c.a ? String(c.a) : "ano não informado", v ? v.n : null].filter(Boolean).join(" · ");
      const obras = (c.o || []).map((o) =>
        h("button", { type: "button", class: "selo-obra", "data-o": o, title: `Ver quem cita: ${DADOS.obras[o].t}` }, encurtar(DADOS.obras[o].t, 60)),
      );
      return h(
        "li",
        { class: "cit" },
        h("p", { class: "cit__tit" }, linkExterno(urlCitante(c), c.t || "(sem título)"), marcas(c)),
        h("p", { class: "cit__meta" }, meta, " · ", h("span", { class: "n-cit" }, plural(c.c, "citação recebida", "citações recebidas"))),
        h("p", { class: "cit__aut" }, autoresDe(c)),
        h("p", { class: "cit__obras" }, h("span", null, "Cita:"), obras),
      );
    }

    function mostrar() {
      const lista = filtrados();
      const ini = st.pag * POR_PAGINA;
      $("#cat-lista").replaceChildren(...lista.slice(ini, ini + POR_PAGINA).map(itemCitante));
      $("#cat-lista").setAttribute("start", String(ini + 1));
      $("#cat-contagem").textContent = lista.length
        ? `${plural(lista.length, "trabalho encontrado", "trabalhos encontrados")}; mostrando ${fmt(ini + 1)}–${fmt(Math.min(lista.length, ini + POR_PAGINA))}.`
        : "Nenhum trabalho corresponde aos filtros.";
      paginador($("#cat-pag"), lista.length, st.pag, POR_PAGINA, (p) => {
        st.pag = p;
        mostrar();
        trazerParaVista($("#cat-contagem"));
      });
    }

    /* os mesmos nomes usados no texto de "Onde fui citado" */
    const ROTULO_CLASSE = { "sem veículo": "veículo não identificado", outro: "sem classificação" };

    function opcoes(sel, primeira, pares) {
      $(sel).replaceChildren(h("option", { value: "" }, primeira), ...pares.map(([v, t]) => h("option", { value: v }, t)));
    }

    function montarFiltros() {
      opcoes(
        "#cat-obra",
        "Todos os meus trabalhos",
        DADOS.obras.map((o, i) => [String(i), `${encurtar(o.t, 80)} (${o.a || "s/d"}; ${plural(o.d, "citação", "citações")})`]),
      );
      const porClasse = new Map();
      cit.forEach((c) => porClasse.set(classeDe(c), (porClasse.get(classeDe(c)) || 0) + 1));
      opcoes(
        "#cat-classe",
        "Todos os tipos",
        [...porClasse.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, `${ROTULO_CLASSE[k] || k} (${fmt(n)})`]),
      );
      const paises = DADOS.paises.slice().sort((a, b) => COLADOR.compare(a.nome, b.nome));
      opcoes("#cat-pais", "Todos os países", paises.map((p) => [p.cc, `${p.nome} (${fmt(p.t)})`]));
      const anos = [...new Set(cit.map((c) => c.a).filter(Boolean))].sort((a, b) => b - a);
      opcoes("#cat-ano", "Todos os anos", anos.map((a) => [String(a), String(a)]));
    }

    const CAMPOS = { "cat-obra": "obra", "cat-classe": "classe", "cat-pais": "pais", "cat-ano": "ano", "cat-ordem": "ordem" };

    function ligar() {
      const form = $("#filtros-cat");
      form.addEventListener("change", (e) => {
        const campo = CAMPOS[e.target.id];
        if (campo) {
          st[campo] = e.target.value;
        } else if (e.target.id === "cat-auto") {
          st.semAuto = e.target.checked;
        }
        st.pag = 0;
        mostrar();
      });
      let espera = 0;
      $("#cat-busca").addEventListener("input", (e) => {
        clearTimeout(espera);
        espera = setTimeout(() => {
          st.q = e.target.value;
          st.pag = 0;
          mostrar();
        }, 200);
      });
      $("#cat-limpar").addEventListener("click", () => {
        $("#cat-ordem").value = "c";
        $("#cat-auto").checked = false;
        Object.assign(st, { ordem: "c", semAuto: false });
        filtrar({}, false);
      });
      $("#cat-lista").addEventListener("click", (e) => {
        const b = e.target.closest("[data-o]");
        if (b) {
          filtrar({ obra: b.dataset.o });
        }
      });
    }

    /* aplica um filtro vindo de outra parte da página e leva o leitor ao catálogo */
    function filtrar(novo, rolar = true) {
      Object.assign(st, { obra: "", pais: "", q: "", ano: "", classe: "" }, novo, { pag: 0 });
      $("#cat-obra").value = st.obra;
      $("#cat-pais").value = st.pais;
      $("#cat-busca").value = "";
      $("#cat-ano").value = "";
      $("#cat-classe").value = "";
      mostrar();
      if (rolar) {
        $("#catalogo").scrollIntoView({ block: "start" });
      }
    }

    function iniciar() {
      montarFiltros();
      ligar();
      mostrar();
    }

    return { iniciar, filtrar };
  })();

  /* ------------------------------------------------------------------ impacto */
  function cartoesImpacto() {
    const sc = T.scholar || {};
    const itens = [
      [T.citantes, "trabalhos citam algum dos meus", true],
      [T.citantes_sem_auto, "sem contar autocitações"],
      [T.autocitacoes, "autocitações (eu entre os autores)"],
      [T.citacoes_coautores, "citações por coautores meus"],
      [T.obras_citadas, `dos meus ${fmt(T.obras_dk_grupos || T.obras_dk)} trabalhos foram citados`],
      [T.indiretas_soma_sem_auto, "citações indiretas, sem autocitação", true],
      [T.indiretas_soma, "citações indiretas, contando autocitações"],
      T.indiretas_distintas > 0 ? [T.indiretas_distintas, "trabalhos novos alcançados na segunda geração", true] : null,
      [T.h_citantes, "índice h dos trabalhos que citam"],
      [T.citantes_com_100, "trabalhos que citam com 100 ou mais citações"],
      [T.citantes_com_1000, "trabalhos que citam com 1.000 ou mais citações"],
      [T.autores, "autores"],
      [T.instituicoes, "instituições"],
      [T.paises, "países"],
      sc.citacoes ? [sc.citacoes, "citações no Google Scholar", true] : null,
      sc.h ? [sc.h, "índice h no Google Scholar"] : null,
      sc.i10 ? [sc.i10, "índice i10 no Google Scholar"] : null,
    ].filter(Boolean);
    $("#cartoes").replaceChildren(...itens.map(([n, t, realce]) => h("li", { class: realce ? "realce" : null }, h("strong", null, fmt(n)), t)));
  }

  function contagemPorAno() {
    const conta = new Map();
    (DADOS.citantes || []).forEach((c) => {
      if (c.a) {
        conta.set(c.a, (conta.get(c.a) || 0) + 1);
      }
    });
    return [...conta.entries()].sort((a, b) => a[0] - b[0]);
  }

  function graficoAnos() {
    const dados = contagemPorAno();
    if (!dados.length) {
      return;
    }
    const anoDados = Number(String(DADOS.gerado_em || "").slice(0, 4)) || 9999;
    const L = 820;
    const A = 260;
    const m = { e: 8, d: 8, c: 22, b: 26 };
    const max = Math.max(...dados.map((d) => d[1]));
    const passo = (L - m.e - m.d) / dados.length;
    const larg = Math.max(4, passo * 0.72);
    const y = (v) => A - m.b - (v / max) * (A - m.b - m.c);
    const barras = dados.map(([ano, n], i) => {
      const x = m.e + i * passo + (passo - larg) / 2;
      return s(
        "g",
        null,
        s(
          "rect",
          { class: ano >= anoDados ? "barra barra--parcial" : "barra", x, y: y(n), width: larg, height: A - m.b - y(n), rx: 2 },
          s("title", null, `${ano}: ${plural(n, "trabalho", "trabalhos")}${ano >= anoDados ? " (ano ainda incompleto)" : ""}`),
        ),
        s("text", { class: "rot-valor", x: x + larg / 2, y: y(n) - 5, "text-anchor": "middle" }, fmt(n)),
        s("text", { class: "rot-eixo", x: x + larg / 2, y: A - 8, "text-anchor": "middle" }, String(ano)),
      );
    });
    const resumo = dados.map(([a, n]) => `${a}: ${n}`).join("; ");
    const notas = [];
    if (dados.some(([ano]) => ano >= anoDados)) {
      notas.push(`As barras mais claras são de ${anoDados} em diante: anos ainda incompletos, porque as bases continuam indexando trabalhos novos (e alguns já saem com data de publicação do ano seguinte).`);
    }
    const semAno = (DADOS.citantes || []).filter((c) => !c.a).length;
    if (semAno) {
      notas.push(`${plural(semAno, "trabalho sem ano informado fica", "trabalhos sem ano informado ficam")} fora do gráfico.`);
    }
    $("#anos-nota").textContent = notas.length ? ` ${notas.join(" ")}` : "";
    $("#anos").replaceChildren(
      s("svg", { viewBox: `0 0 ${L} ${A}`, role: "img", "aria-label": `Trabalhos que citam os meus, por ano. ${resumo}.` }, s("line", { class: "grade", x1: m.e, x2: L - m.d, y1: A - m.b, y2: A - m.b }), barras),
    );
  }

  /* um trabalho meu muito citado que cita outros trabalhos meus inflaria as indiretas deles. O exemplo é, entre os
     trabalhos com 1.000 ou mais indiretas, o que perde a maior fração delas quando as autocitações saem. */
  function exemploAutocitacao() {
    const fracao = (o) => (o.is || 0) / o.i;
    const obras = (DADOS.obras || []).filter((o) => o.i >= 1000 && fracao(o) < 0.5);
    const autos = (DADOS.citantes || []).filter((c) => c.x === 1);
    if (!obras.length || !autos.length) {
      return null;
    }
    const o = obras.reduce((a, b) => (fracao(b) < fracao(a) ? b : a));
    const maior = autos.reduce((a, b) => (b.c > a.c ? b : a));
    return h(
      "p",
      null,
      "As autocitações pesam muito nas indiretas: um trabalho meu citado por outro trabalho meu muito citado herdaria todas as citações dele. É o que acontece com os trabalhos citados por ",
      h("em", null, maior.t),
      `, que assino e tem ${plural(maior.c, "citação", "citações")}. Por isso, na comparação entre os meus trabalhos (gráfico e tabela abaixo), uso as indiretas sem autocitação. Exemplo: `,
      h("em", null, o.t),
      ` (${o.a || "s/d"}) teria ${plural(o.i, "citação indireta", "citações indiretas")} contando autocitações, mas só ${fmt(o.is || 0)} sem elas.`,
    );
  }

  function explicaIndiretas() {
    const p = (...partes) => h("p", null, ...partes);
    const blocos = [
      p(
        h("strong", null, "Citação direta"),
        `: um trabalho que cita pelo menos um dos meus. São ${fmt(T.citantes)} trabalhos distintos, ${fmt(T.citantes_sem_auto)} sem contar as autocitações. Um mesmo trabalho pode citar vários dos meus; por isso há ${fmt(T.relacoes)} pares (trabalho que cita, trabalho citado).`,
      ),
      p(
        h("strong", null, "Autocitação"),
        `: um trabalho que cita os meus e tem a mim entre os autores. São ${fmt(T.autocitacoes)}, e o catálogo permite ocultá-las. Já a `,
        h("strong", null, "citação por coautor"),
        ` vem de um trabalho sem mim entre os autores, mas assinado por alguém que já publicou comigo. São ${fmt(T.citacoes_coautores)}, e elas entram em todas as contagens.`,
      ),
      p(
        h("strong", null, "Citação indireta"),
        `: as citações recebidas pelos trabalhos que citam os meus, isto é, o alcance de segunda geração. Somadas, dão ${fmt(T.indiretas_soma_sem_auto)} sem autocitação, ou ${fmt(T.indiretas_soma)} se entrarem também as citações recebidas pelos trabalhos que eu mesmo assino. A soma conta repetições: um trabalho de segunda geração que cita dois trabalhos da primeira entra duas vezes.`,
      ),
      exemploAutocitacao(),
    ].filter(Boolean);
    if (T.indiretas_distintas > 0) {
      const brutas = T.indiretas_distintas_brutas > T.indiretas_distintas ? ` Sem essa exclusão, seriam ${fmt(T.indiretas_distintas_brutas)}.` : "";
      blocos.push(
        p(
          `Contando cada trabalho de segunda geração uma vez só, e deixando de fora os meus próprios trabalhos e os que já me citam diretamente, são ${fmt(T.indiretas_distintas)} trabalhos novos alcançados na segunda geração.${brutas}`,
        ),
      );
    }
    const lotes = T.lotes_indiretas || [];
    if (lotes[1] > 0 && lotes[0] < lotes[1]) {
      blocos.push(p(`A contagem dos trabalhos distintos de segunda geração ainda está em andamento (${fmt(lotes[0])} de ${fmt(lotes[1])} lotes).`));
    }
    blocos.push(
      p(
        `O índice h dos trabalhos que citam é ${fmt(T.h_citantes)}: há ${fmt(T.h_citantes)} trabalhos que citam os meus com pelo menos ${fmt(T.h_citantes)} citações cada um.`,
      ),
    );
    $("#explica-indiretas").replaceChildren(...blocos);
  }

  /* ------------------------------------------------------------------ dispersão dos trabalhos */
  function escalaLog(maxValor, ini, fim) {
    const topo = Math.max(1, Math.log10(maxValor + 1) * 1.04);
    return (v) => ini + (Math.log10(v + 1) / topo) * (fim - ini);
  }

  function eixosDispersao(dim, x, y, maxX, maxY) {
    const grupo = s("g");
    for (let p = 1; p <= maxX * 1.05; p *= 10) {
      grupo.append(s("line", { class: "grade", x1: x(p), x2: x(p), y1: dim.c, y2: dim.A - dim.b }), s("text", { class: "rot-eixo", x: x(p), y: dim.A - dim.b + 16, "text-anchor": "middle" }, fmt(p)));
    }
    /* a escala é log10(v + 1): o zero fica na base e precisa de rótulo próprio, pois há trabalhos sem citações indiretas */
    for (let p = 0; p <= maxY * 1.05; p = p ? p * 10 : 1) {
      grupo.append(s("line", { class: "grade", x1: dim.e, x2: dim.L - dim.d, y1: y(p), y2: y(p) }), s("text", { class: "rot-eixo", x: dim.e - 6, y: y(p) + 4, "text-anchor": "end" }, fmt(p)));
    }
    grupo.append(
      s("text", { class: "rot-eixo", x: (dim.e + dim.L - dim.d) / 2, y: dim.A - 4, "text-anchor": "middle" }, "citações diretas (trabalhos que citam)"),
      s("text", { class: "rot-eixo", x: 12, y: dim.A / 2, "text-anchor": "middle", transform: `rotate(-90 12 ${dim.A / 2})` }, "citações indiretas sem autocitação"),
    );
    return grupo;
  }

  function pontoObra(o, i, x, y) {
    const r = 3 + 1.7 * Math.sqrt(o.p || 0);
    const rotulo = `${o.t} (${o.a || "s/d"}): ${plural(o.d, "citação direta", "citações diretas")}; ${plural(o.is || 0, "indireta", "indiretas")} sem autocitação (${fmt(o.i)} contando autocitações); ${plural(o.p, "país", "países")}`;
    const ir = () => catalogo.filtrar({ obra: String(i) });
    return s(
      "circle",
      {
        class: "ponto",
        cx: x(o.d),
        cy: y(o.is || 0),
        r,
        tabindex: 0,
        role: "button",
        "aria-label": rotulo,
        onclick: ir,
        onkeydown: (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            ir();
          }
        },
      },
      s("title", null, rotulo),
    );
  }

  function graficoDispersao() {
    const obras = DADOS.obras || [];
    if (!obras.length) {
      return;
    }
    /* o desenho acompanha a largura disponível, para que rótulos e números não encolham no celular */
    const largura = Math.round(Math.min(820, Math.max(320, $("#dispersao").clientWidth || 820)));
    const estreito = largura < 600;
    const dim = { L: largura, A: estreito ? 380 : 440, e: 56, d: 16, c: 14, b: 44 };
    const maxX = Math.max(...obras.map((o) => o.d));
    const maxY = Math.max(1, ...obras.map((o) => o.is || 0));
    const x = escalaLog(maxX, dim.e, dim.L - dim.d);
    const yb = escalaLog(maxY, 0, dim.A - dim.b - dim.c);
    const y = (v) => dim.A - dim.b - yb(v);
    const ordem = obras.map((o, i) => [o, i]).sort((a, b) => (b[0].p || 0) - (a[0].p || 0));
    const pontos = ordem.map(([o, i]) => pontoObra(o, i, x, y));
    const rotulos = obras.slice(0, estreito ? 3 : 6).map((o) => {
      const px = x(o.d);
      const esq = px > dim.L * 0.7;
      const r = 3 + 1.7 * Math.sqrt(o.p || 0);
      return s("text", { class: "rot-ponto", x: esq ? px - r - 4 : px + r + 4, y: y(o.is || 0) + 4, "text-anchor": esq ? "end" : "start" }, encurtar(o.t, estreito ? 26 : 42));
    });
    $("#dispersao").replaceChildren(
      s(
        "svg",
        { viewBox: `0 0 ${dim.L} ${dim.A}`, role: "group", "aria-label": "Gráfico de dispersão: citações diretas e indiretas sem autocitação de cada trabalho meu" },
        eixosDispersao(dim, x, y, maxX, maxY),
        pontos,
        rotulos,
      ),
    );
  }

  /* ------------------------------------------------------------------ tabelas das seções */
  const num = (campo) => ({ valor: (l) => l[campo] || 0, cel: (l) => (l[campo] ? fmt(l[campo]) : "–"), num: true });
  /* contagens em que o zero é um resultado (e não um dado ausente) */
  const num0 = (campo) => ({ valor: (l) => l[campo] || 0, cel: (l) => fmt(l[campo] || 0), num: true });

  function tabelaObras() {
    criarTabela({
      alvo: "#t-obras-tab",
      legenda: "Impacto de cada trabalho meu citado",
      dica: "Filtrar meus trabalhos",
      unidade: ["trabalho", "trabalhos"],
      linhas: DADOS.obras.map((o, i) => ({ ...o, idx: i })),
      texto: (o) => `${o.t} ${o.v || ""} ${o.a || ""}`,
      ordem: 2,
      porPagina: 20,
      colunas: [
        {
          rot: "Trabalho",
          cab: true,
          classe: "texto",
          valor: (o) => o.t,
          cel: (o) =>
            h(
              "span",
              null,
              h("button", { type: "button", class: "ligacao", title: "Ver no catálogo quem cita este trabalho", onclick: () => catalogo.filtrar({ obra: String(o.idx) }) }, o.t),
              h("small", null, o.v ? [o.v, " · "] : null, linkExterno(urlObra(o), o.doi ? "DOI" : "OpenAlex")),
            ),
        },
        { rot: "Ano", valor: (o) => o.a || 0, cel: (o) => o.a || "–", num: true },
        { rot: "Diretas", ...num0("d") },
        { rot: "Diretas sem autocitação", ...num0("ds") },
        { rot: "Indiretas sem autocitação", ...num0("is") },
        { rot: "Indiretas com autocitação", ...num0("i") },
        { rot: "h dos citantes (sem autocitação)", ...num0("hs") },
        { rot: "Países", ...num("p") },
        { rot: "Instituições", ...num("in") },
        { rot: "Google Scholar", ...num("gs") },
        { rot: "Semantic Scholar", ...num("s2") },
        { rot: "OpenCitations", ...num("oc") },
      ],
    });
  }

  function colunasVeiculo() {
    return [
      { rot: "Veículo", cab: true, classe: "texto", valor: (v) => v.n, cel: (v) => [v.n, v.e ? h("small", null, v.e) : null] },
      { rot: "Trabalhos", ...num("t") },
      { rot: "Citações deles", ...num("ci") },
    ];
  }

  const CLASSES_PLURAL = {
    "tese ou dissertação": ["veículo de teses ou dissertações", "veículos de teses ou dissertações"],
    "livro ou série": ["livro ou série", "livros ou séries"],
    "repositório ou preprint": ["repositório ou preprint", "repositórios ou preprints"],
    outro: ["sem classificação", "sem classificação"],
  };

  const juntar = (partes) => (partes.length > 1 ? `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}` : partes.join(""));

  function tabelasVeiculos() {
    const vs = DADOS.veiculos || [];
    [
      ["#t-conf", "conferência", "Conferências onde saíram trabalhos que citam os meus", ["conferência", "conferências"]],
      ["#t-per", "periódico", "Periódicos onde saíram trabalhos que citam os meus", ["periódico", "periódicos"]],
    ].forEach(([alvo, classe, legenda, unidade]) =>
      criarTabela({
        alvo,
        legenda,
        unidade,
        dica: `Buscar ${unidade[0]} ou editora`,
        linhas: vs.filter((v) => v.c === classe),
        texto: (v) => `${v.n} ${v.e || ""}`,
        ordem: 1,
        porPagina: 15,
        colunas: colunasVeiculo(),
      }),
    );
    const porClasse = new Map();
    vs.forEach((v) => porClasse.set(v.c, (porClasse.get(v.c) || 0) + 1));
    const outras = [...porClasse.entries()].filter(([c]) => c !== "conferência" && c !== "periódico").sort((a, b) => b[1] - a[1]);
    const semVeiculo = (DADOS.citantes || []).filter((c) => !DADOS.veiculos[c.v]).length;
    const nOutras = outras.reduce((soma, [, n]) => soma + n, 0);
    $("#veiculos-lide").textContent =
      `Os trabalhos que citam os meus saíram em ${fmt(vs.length)} veículos: ${plural(T.conferencias || porClasse.get("conferência") || 0, "conferência", "conferências")}, ${plural(T.periodicos || porClasse.get("periódico") || 0, "periódico", "periódicos")}` +
      (outras.length ? ` e ${plural(nOutras, "veículo de outro tipo", "veículos de outros tipos")} (${juntar(outras.map(([c, n]) => plural(n, ...(CLASSES_PLURAL[c] || [c, c]))))})` : "") +
      `.${semVeiculo ? ` Em ${plural(semVeiculo, "trabalho", "trabalhos")}, o veículo não foi identificado.` : ""} O filtro de tipo de veículo, no catálogo, mostra os trabalhos de cada tipo.`;
  }

  const MAPA_ANCORA = () => {
    const el = $(".palco");
    if (el) {
      el.scrollIntoView({ block: "start" });
    }
  };

  /* a autocitação leva a minha afiliação (UNIPAMPA, Brasil) ao topo: as seções dizem isso com os números de dados.js */
  const ehMinha = (nome) => Boolean(nome) && String(DADOS.casa.instituicao || "").startsWith(nome);

  function lideInstituicoes() {
    const insts = DADOS.instituicoes || [];
    const partes = ["Instituições declaradas nas afiliações dos autores dos trabalhos que citam os meus. A tabela começa ordenada pela coluna “Sem autocitação”, que deixa de fora os trabalhos que eu assino."];
    if (insts.length) {
      const topo = insts.reduce((a, b) => (b.t > a.t ? b : a));
      const topoSem = insts.reduce((a, b) => (semAuto(b) > semAuto(a) ? b : a));
      if (topo !== topoSem) {
        const quem = ehMinha(topo.n) ? "a instituição onde trabalho fica no topo, porque os trabalhos que eu assino levam a minha afiliação" : "a primeira da lista seria outra";
        partes.push(
          `Contando as autocitações, ${quem} (${topo.n}: ${plural(topo.t, "trabalho citante", "trabalhos citantes")}, só ${fmt(semAuto(topo))} sem autocitação). Sem autocitação, a que mais cita é ${topoSem.n}, com ${plural(semAuto(topoSem), "trabalho", "trabalhos")}.`,
        );
      }
    }
    $("#inst-lide").textContent = partes.join(" ");
  }

  function lidePaises() {
    const partes = ["Um trabalho com autores de vários países conta uma vez em cada um deles. A coluna “Sem autocitação” deixa de fora os trabalhos que eu assino, que levam a minha afiliação."];
    const casa = (DADOS.paises || []).find((x) => x.nome === DADOS.casa.pais);
    if (casa && semAuto(casa) < casa.t) {
      partes.push(`Por isso a diferença é maior no país onde trabalho (${casa.nome}: ${plural(casa.t, "trabalho citante", "trabalhos citantes")}, ${fmt(semAuto(casa))} sem autocitação).`);
    }
    $("#paises-lide").textContent = partes.join(" ");
  }

  function tabelaInstituicoes() {
    lideInstituicoes();
    criarTabela({
      alvo: "#t-inst",
      legenda: "Instituições dos autores que citam meus trabalhos",
      dica: "Buscar instituição, cidade ou país",
      unidade: ["instituição", "instituições"],
      linhas: DADOS.instituicoes || [],
      texto: (i) => `${i.n} ${i.ci || ""} ${nomePais(i.cc)} ${TIPOS[i.tp] || ""}`,
      ordem: 4,
      colunas: [
        { rot: "Instituição", cab: true, classe: "texto", valor: (i) => i.n, cel: (i) => [i.n, h("small", null, TIPOS[i.tp] || i.tp || "")] },
        { rot: "País", valor: (i) => nomePais(i.cc), cel: (i) => nomePais(i.cc) || "–" },
        { rot: "Cidade", valor: (i) => i.ci || "", cel: (i) => i.ci || "–" },
        { rot: "Trabalhos", ...num("t") },
        { rot: "Sem autocitação", valor: semAuto, cel: (i) => fmt(semAuto(i)), num: true },
        { rot: "Autores", ...num("au") },
        { rot: "Meus trabalhos citados", ...num("o") },
      ],
    });
  }

  function tabelaPaises() {
    lidePaises();
    criarTabela({
      alvo: "#t-pais",
      legenda: "Países de onde vêm as citações",
      dica: "Buscar país",
      unidade: ["país", "países"],
      linhas: DADOS.paises || [],
      texto: (p) => `${p.nome} ${p.cc}`,
      ordem: 1,
      colunas: [
        {
          rot: "País",
          cab: true,
          valor: (p) => p.nome,
          cel: (p) =>
            h(
              "button",
              {
                type: "button",
                class: "ligacao",
                title: "Ver no mapa",
                onclick: () => {
                  MAPA_ANCORA();
                  mapa.abrirPais(p.cc, true);
                },
              },
              p.nome,
            ),
        },
        { rot: "Trabalhos", ...num("t") },
        { rot: "Sem autocitação", valor: semAuto, cel: (p) => fmt(semAuto(p)), num: true },
        { rot: "Autores", ...num("au") },
        { rot: "Instituições", ...num("in") },
        { rot: "Meus trabalhos citados", ...num("o") },
      ],
    });
  }

  function celulaAutor(a) {
    const links = [];
    if (a.id) {
      links.push(linkExterno(`https://openalex.org/${encodeURIComponent(a.id)}`, "OpenAlex"));
    }
    if (a.or) {
      links.push(linkExterno(`https://orcid.org/${encodeURIComponent(a.or)}`, "ORCID"));
    }
    const pequenos = links.flatMap((l, i) => (i ? [" · ", l] : [l]));
    return [a.n, pequenos.length ? h("small", null, pequenos) : null];
  }

  function tabelaAutores() {
    const inst = DADOS.instituicoes || [];
    const nomeInst = (a) => (inst[a.in] ? inst[a.in].n : "");
    criarTabela({
      alvo: "#t-aut",
      legenda: "Autores de trabalhos que citam os meus",
      dica: "Buscar autor, instituição ou país",
      unidade: ["autor", "autores"],
      linhas: DADOS.autores || [],
      texto: (a) => `${a.n} ${nomeInst(a)} ${nomePais(a.cc)}`,
      ordem: 3,
      porPagina: 50,
      colunas: [
        { rot: "Autor", cab: true, classe: "texto", valor: (a) => a.n, cel: celulaAutor },
        { rot: "Instituição principal", classe: "texto", valor: nomeInst, cel: (a) => nomeInst(a) || "–" },
        { rot: "País", valor: (a) => nomePais(a.cc), cel: (a) => nomePais(a.cc) || "–" },
        { rot: "Trabalhos", ...num("t") },
        { rot: "Meus trabalhos citados", ...num("o") },
      ],
    });
  }

  /* ------------------------------------------------------------------ como foi feito */
  function limpeza() {
    const partes = [];
    if (T.registros_excluidos > 0) {
      partes.push(
        `retirei do catálogo ${fmt(T.registros_excluidos)} ${T.registros_excluidos === 1 ? "registro que não é de fato um trabalho que cita" : "registros que não são de fato trabalhos que citam"} os meus (capas, índices e volumes inteiros de anais, cópias retiradas, anúncios e registros do Semantic Scholar que o Crossref refuta, além de falsos positivos conferidos à mão)`,
      );
    }
    if (T.s2_descartados > 0) {
      partes.push(
        `descartei ${plural(T.s2_descartados, "citante", "citantes")} do Semantic Scholar que vinham de um registro de outro trabalho (quando o DOI ou o título de um trabalho meu caiu, lá, no registro errado)`,
      );
    }
    return partes.length ? h("p", null, `Na limpeza dos dados, ${partes.join("; e ")}.`) : null;
  }

  /* conferência dos citantes que só o Semantic Scholar liga a mim */
  function conferenciaS2() {
    if (!(T.so_s2 > 0)) {
      return null;
    }
    const naoConf = T.s2_nao_confirmados > 0 ? T.s2_nao_confirmados : 0;
    const frases = [
      "Os trabalhos que só o Semantic Scholar liga a mim foram conferidos um a um, porque essa base às vezes associa a referência ao trabalho errado.",
      `Ficaram no catálogo os que têm prova: a lista de referências depositada no Crossref me cita, ou o Semantic Scholar mostra o trecho do texto em que a citação aparece (${plural(T.so_s2, "trabalho", "trabalhos")}).`,
      "Saíram os que o Crossref refuta (a lista de referências depositada lá não me cita) e que não têm trecho de citação.",
    ];
    if (naoConf) {
      frases.push(
        `Os demais, ${plural(naoConf, "trabalho sem prova nem refutação, foi", "trabalhos sem prova nem refutação, foram")} para uma lista à parte e ${naoConf === 1 ? "fica" : "ficam"} fora de todos os totais desta página.`,
      );
    }
    return h("p", null, frases.join(" "));
  }

  function metodologia() {
    const p = (texto) => h("p", null, texto);
    const li = (texto) => h("li", null, texto);
    const data = dataPorExtenso(DADOS.gerado_em);
    const semPais = (DADOS.citantes || []).filter((c) => !(c.p || []).length).length;
    const somaPaises = (DADOS.paises || []).reduce((soma, x) => soma + (x.t || 0), 0);
    const fontes = [
      li(`OpenAlex: ${fmt(T.citantes_oa)} trabalhos que citam, com autores, afiliações, instituições, países e veículos.`),
      li(`Semantic Scholar: ${fmt(T.citantes_s2)} trabalhos que citam; ${fmt(T.so_s2)} deles só aparecem lá, todos conferidos um a um (veja abaixo).`),
    ];
    if (T.citantes_oc > 0) {
      fontes.push(li(`OpenCitations, com metadados do Crossref: ${fmt(T.citantes_oc)} trabalhos que citam; ${fmt(T.so_oc || 0)} deles só aparecem lá.`));
    } else {
      fontes.push(li("OpenCitations, com metadados do Crossref, para completar a lista de trabalhos que citam."));
    }
    fontes.push(li("Perfil do Google Scholar: só as contagens de citações de cada trabalho, para comparação."));
    return [
      p(`Levantamento de ${data || "dezembro de 2026"}. Parti dos ${fmt(T.obras_dk)} registros dos meus trabalhos (${fmt(T.obras_dk_grupos)} depois de agrupar versões do mesmo trabalho) e reuni os trabalhos que os citam a partir destas fontes:`),
      h("ul", null, fontes),
      p(
        `Os trabalhos que vêm de mais de uma fonte foram unidos pelo DOI e pelo título normalizado, sem acentos, pontuação nem maiúsculas; assim, ${plural(T.duplicados_fundidos, "duplicata foi fundida", "duplicatas foram fundidas")}. É autocitação quando eu estou entre os autores do trabalho que cita; é citação por coautor quando, sem mim, há entre os autores alguém que já publicou comigo.`,
      ),
      p(
        `Citações indiretas são as citações recebidas pelos trabalhos que citam os meus, segundo a contagem do OpenAlex (ou da fonte de onde o trabalho veio). O índice h dos citantes usa essas mesmas contagens. Na comparação entre os meus trabalhos, as indiretas e o índice h deixam de fora os trabalhos que eu assino, para que as citações de um trabalho meu muito citado não sejam atribuídas aos outros trabalhos meus que ele cita. Os ${fmt(T.indiretas_distintas)} trabalhos novos de segunda geração são os trabalhos distintos que citam algum dos trabalhos que me citam, sem contar os meus nem os que já me citam diretamente (sem essa exclusão, ${fmt(T.indiretas_distintas_brutas)}).`,
      ),
      conferenciaS2(),
      limpeza(),
      p(
        `Um trabalho com autores de vários países conta uma vez em cada um deles; por isso, a soma das contagens por país (${fmt(somaPaises)}) passa do total de trabalhos que citam. O mesmo vale para cidades e instituições.`,
      ),
      p(
        `Limitações: instituições, cidades e países vêm das afiliações declaradas no OpenAlex, que às vezes faltam ou estão incompletas; ${plural(semPais, "trabalho que cita não tem", "trabalhos que citam não têm")} nenhum país identificado e ${semPais === 1 ? "fica" : "ficam"} fora do mapa e das contagens por país, entre eles os que só aparecem no Semantic Scholar ou no OpenCitations;${T.s2_nao_confirmados > 0 ? ` ${plural(T.s2_nao_confirmados, "trabalho que só o Semantic Scholar liga a mim, sem prova da citação, fica", "trabalhos que só o Semantic Scholar liga a mim, sem prova da citação, ficam")} fora dos totais, de modo que o número real de trabalhos que citam pode ser um pouco maior;` : ""} o Google Scholar não permite listar de forma automatizada quem cita cada trabalho, por isso dele uso apenas as contagens; e as fontes divergem entre si, de modo que os números aqui não coincidem exatamente com os de nenhuma delas.`,
      ),
    ];
  }

  /* ------------------------------------------------------------------ mapa */
  const mapa = (() => {
    const L = window.L;
    const M = { modo: "paises", fiosPais: new Map(), halosPais: new Map(), camadaPais: new Map(), paisAtivo: null, cidadeAtiva: null, grupos: [], regiao: null, tPais: new Map(), minPais: 1, minCidade: 10 };
    /* países de cada vista: ao escolher uma região, só ficam as arestas dos países dela
       (Turquia, Rússia e Chipre aparecem na Europa e na Ásia); o Brasil não tem aresta de país,
       então "br" só mantém as arestas das cidades brasileiras */
    const REGIOES = {
      americas: new Set("BR US CA MX AR UY PE EC CO CL CU PR VE PA TT PY CR SV".split(" ")),
      europa: new Set("GB FR DE ES IT PT SE FI PL NO NL IE GR RU UA BE CH AT DK RO HU LU SK RS BG CZ HR EE BA CY MK LT SI BY LV AL ME MT XK TR".split(" ")),
      africa: new Set("ZA TN EG MA NG DZ LY SD ET GH SN CM NA BW KE CI BF TZ MZ ML UG SO ZW CD MU BJ GM RW CF".split(" ")),
      asia: new Set("CN IN KR SA TR PK IR TW JP MY ID IQ RU HK AE VN BD JO SG IL LB QA TH LK PH KZ AZ UZ KW NP OM CY YE PS MO BN BH SY MM KH MV".split(" ")),
      oceania: new Set(["AU", "NZ", "FJ"]),
      br: new Set(["BR"]),
    };
    const naRegiao = (cc) => !M.regiao || !REGIOES[M.regiao] || REGIOES[M.regiao].has(cc);
    /* mínimo de trabalhos citantes escolhido no painel para ganhar fio */
    const paisAtinge = (cc) => (M.tPais.get(cc) || 0) >= M.minPais;
    const cidadesComFio = () => DADOS.cidades.filter((c) => c.lat !== null && c.lat !== undefined && c.t >= M.minCidade && naRegiao(c.cc));
    const VISTAS = {
      mundo: [
        [-50, -150],
        [68, 165],
      ],
      americas: [
        [-55, -128],
        [58, -32],
      ],
      europa: [
        [35, -12],
        [62, 35],
      ],
      africa: [
        [-36, -19],
        [38, 60],
      ],
      asia: [
        [-11, 25],
        [56, 150],
      ],
      oceania: [
        [-48, 112],
        [-8, 180],
      ],
      br: [
        [-34.5, -74],
        [5.5, -34.5],
      ],
    };
    const LIMITES = [1, 3, 10, 30, 100, 300, 1000];
    const CORES = ["#d2e8e4", "#a7d2cb", "#79bab1", "#4b9f96", "#22847b", "#0f6464", "#073c3c"];
    const SEM_COR = "#e7e5df";
    const CELULA = 64;
    const LADO_PEQUENO = 1.3; /* graus de latitude e de longitude abaixo dos quais o contorno do país some no mapa-múndi */
    const ATRIB = 'Relevo e rótulos: Esri, USGS, NOAA, OpenStreetMap · Fronteiras: Natural Earth · <a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>';
    const URL_RELEVO = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}";
    const URL_ROTULOS = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}";

    const corDe = (t) => {
      let i = 0;
      while (i + 1 < LIMITES.length && t >= LIMITES[i + 1]) {
        i += 1;
      }
      return CORES[i];
    };
    const largo = () => window.matchMedia("(width >= 900px)").matches;
    const paddingPainel = () => (largo() ? [410, 20] : [10, 10]);
    const larguraFio = (t) => Math.min(10, 0.8 + 0.28 * Math.sqrt(t));
    const raioSelo = (t) => Math.round(16 + 10 * Math.log10(1 + t));

    /* curva suave de a até b, calculada em pixels da projeção de Mercator e devolvida em lat/lon */
    function curva(a, b, amostras = 48) {
      const crs = L.CRS.EPSG3857;
      const pa = crs.latLngToPoint(a, 0);
      const pb = crs.latLngToPoint(b, 0);
      const d = pb.subtract(pa);
      const dist = Math.hypot(d.x, d.y) || 1;
      let nx = -d.y / dist;
      let ny = d.x / dist;
      if (ny > 0) {
        nx = -nx;
        ny = -ny;
      }
      const k = dist * 0.16;
      const ctrl = L.point((pa.x + pb.x) / 2 + nx * k, (pa.y + pb.y) / 2 + ny * k);
      const pts = [];
      for (let i = 0; i <= amostras; i += 1) {
        const t = i / amostras;
        const u = 1 - t;
        const x = u * u * pa.x + 2 * u * t * ctrl.x + t * t * pb.x;
        const y = u * u * pa.y + 2 * u * t * ctrl.y + t * t * pb.y;
        pts.push(crs.pointToLatLng(L.point(x, y), 0));
      }
      return pts;
    }

    function criarMapa() {
      M.mapa = L.map("mapa", { zoomControl: false, minZoom: 2, maxZoom: 11, worldCopyJump: false, zoomSnap: 0.25, scrollWheelZoom: false });
      L.control.zoom({ position: "bottomright", zoomInTitle: "Aproximar", zoomOutTitle: "Afastar" }).addTo(M.mapa);
      M.mapa.attributionControl.setPrefix(false);
      L.tileLayer(URL_RELEVO, { maxNativeZoom: 8, maxZoom: 11, attribution: ATRIB }).addTo(M.mapa);
      L.tileLayer(URL_ROTULOS, { maxNativeZoom: 13, maxZoom: 11, opacity: 0.6, pane: "shadowPane" }).addTo(M.mapa);
      M.camadaFronteiras = L.layerGroup().addTo(M.mapa);
      M.camadaFiosCidades = L.layerGroup().addTo(M.mapa);
      M.camadaFios = L.layerGroup().addTo(M.mapa);
      M.camadaPequenos = L.layerGroup().addTo(M.mapa);
      M.pequenos = new Map();
      M.camadaCidades = L.layerGroup();
      M.camadaCasa = L.layerGroup().addTo(M.mapa);
      M.casa = L.latLng(DADOS.casa.lat, DADOS.casa.lon);
      M.canvas = L.canvas({ padding: 0.3 });
      /* a roda do mouse só aproxima depois de um clique no mapa, para não prender a rolagem da página */
      M.mapa.on("click", () => M.mapa.scrollWheelZoom.enable());
      M.mapa.getContainer().addEventListener("mouseleave", () => M.mapa.scrollWheelZoom.disable());
      M.mapa.on("zoomend", () => {
        if (M.geo) {
          M.geo.setStyle(estiloPais);
        }
      });
      M.mapa.on("moveend", () => {
        if (M.modo === "cidades") {
          desenharCidades();
        }
      });
      desenharCasa();
    }

    function desenharCasa() {
      const html =
        '<div class="cid cid--casa" style="--r:16px"><span class="cid__selo" style="width:16px;height:16px"></span>' +
        '<span class="cid__rot">Alegrete<small>casa · UNIPAMPA</small></span></div>';
      const m = L.marker(M.casa, { icon: L.divIcon({ className: "", html, iconSize: [0, 0] }), keyboard: false, zIndexOffset: 5000 }).addTo(M.camadaCasa);
      m.bindTooltip("Alegrete, RS: casa, campus da UNIPAMPA onde trabalho", { className: "dica", direction: "top", offset: [0, -12] });
    }

    /* ------------------------------ países */
    /* contornos simplificados: de perto, o preenchimento fica mais leve para não esconder o relevo e a costa */
    function opacidadePaises() {
      if (M.modo !== "paises") {
        return 0.3;
      }
      return M.mapa && M.mapa.getZoom() >= 5 ? 0.5 : 0.8;
    }

    function estiloPais(f) {
      const p = paisPorCc.get(f.properties.cc);
      const t = p ? p.t : 0;
      const ativo = f.properties.cc === M.paisAtivo;
      return {
        fillColor: t ? corDe(t) : SEM_COR,
        fillOpacity: opacidadePaises(),
        color: ativo ? "#b45309" : "#ffffff",
        weight: ativo ? 2.5 : 0.6,
        opacity: 0.95,
      };
    }

    function ligarPais(f, camada) {
      const cc = f.properties.cc;
      const p = paisPorCc.get(cc);
      M.camadaPais.set(cc, camada);
      const nome = p ? p.nome : f.properties.nome;
      camada.bindTooltip(p ? `${nome}: ${comSemAuto(p)}` : `${nome}: sem citações`, { className: "dica", sticky: true });
      if (!p) {
        return;
      }
      camada.on("click", () => abrirPais(cc, false));
      camada.on("mouseover", () => camada.setStyle({ color: "#b45309", weight: 2 }));
      camada.on("mouseout", () => camada.setStyle(estiloPais(f)));
    }

    async function carregarFronteiras() {
      try {
        const r = await fetch("paises.geojson");
        if (!r.ok) {
          throw new Error(`HTTP ${r.status}`);
        }
        const geo = await r.json();
        M.geo = L.geoJSON(geo, {
          style: estiloPais,
          onEachFeature: ligarPais,
          className: "pais",
        }).addTo(M.camadaFronteiras);
      } catch (erro) {
        $("#nota-mapa").append(` As fronteiras dos países não puderam ser carregadas (${erro.message}); os fios continuam no mapa.`);
      }
      desenharPequenos();
      desenharFiosPaises();
      desenharEncarte();
    }

    /* países sem polígono no paises.geojson, ou pequenos demais para aparecer no mundo inteiro
       (Hong Kong, Singapura, Macau, Malta, Bahrein...), ganham um círculo com a mesma cor da escala */
    function pequenoDemais(cc) {
      const camada = M.camadaPais.get(cc);
      if (!camada) {
        return true;
      }
      const b = camada.getBounds();
      return b.getNorth() - b.getSouth() < LADO_PEQUENO && b.getEast() - b.getWest() < LADO_PEQUENO;
    }

    function desenharPequenos() {
      M.camadaPequenos.clearLayers();
      M.pequenos = new Map();
      DADOS.paises
        .filter((p) => p.cc !== "BR" && pequenoDemais(p.cc))
        .forEach((p) => {
          const centro = centroPais(p);
          if (!centro) {
            return;
          }
          const ponto = L.circleMarker(centro, { radius: 5, fillColor: corDe(p.t), fillOpacity: 1, color: "#fff", weight: 1.5, className: "pais-pequeno" });
          ponto.bindTooltip(`${p.nome}: ${comSemAuto(p)}`, { className: "dica", direction: "top", offset: [0, -6] });
          ponto.on("click", () => abrirPais(p.cc, false));
          ponto.addTo(M.camadaPequenos);
          M.pequenos.set(p.cc, ponto);
        });
      if (M.pequenos.size) {
        const nomes = [...M.pequenos.keys()].map(nomePais);
        $("#nota-mapa").append(` ${juntar(nomes)} ${nomes.length === 1 ? "aparece" : "aparecem"} como círculos, porque o contorno seria pequeno demais para ver no mapa.`);
      }
    }

    /* centros de reserva para países que vêm sem coordenadas em dados.js e cujo contorno pode faltar ou ser pequeno demais */
    const CENTROS_RESERVA = { KH: [12.6, 104.9], MV: [3.2, 73.2] };

    function centroPais(p) {
      if (typeof p.lat === "number" && typeof p.lon === "number") {
        return L.latLng(p.lat, p.lon);
      }
      const camada = M.camadaPais.get(p.cc);
      if (camada) {
        return camada.getBounds().getCenter();
      }
      return CENTROS_RESERVA[p.cc] ? L.latLng(...CENTROS_RESERVA[p.cc]) : null;
    }

    function desenharFiosPaises() {
      M.camadaFios.clearLayers();
      M.fiosPais.clear();
      M.halosPais.clear();
      M.tPais.clear();
      DADOS.paises
        .slice()
        .sort((a, b) => a.t - b.t)
        .forEach((p) => {
          const centro = centroPais(p);
          if (!centro || p.cc === "BR") {
            return;
          }
          const pts = curva(M.casa, centro);
          const w = larguraFio(p.t);
          const halo = L.polyline(pts, { color: "#fff", weight: w + 2.2, opacity: 0.5, interactive: false, lineCap: "round" }).addTo(M.camadaFios);
          const fio = L.polyline(pts, { color: "#0f5f5f", opacity: 0.72, weight: w, className: "fio", lineCap: "round" }).addTo(M.camadaFios);
          fio.on("click", () => abrirPais(p.cc, false));
          fio.bindTooltip(`${p.nome}: ${comSemAuto(p)}`, { className: "dica", sticky: true });
          M.fiosPais.set(p.cc, fio);
          M.tPais.set(p.cc, p.t);
          M.halosPais.set(p.cc, halo);
        });
      marcarPaisAtivo();
    }

    /* os círculos dos países pequenos ficam sempre por cima dos fios e dos contornos */
    function pequenosNaFrente() {
      M.pequenos.forEach((ponto, cc) => {
        ponto.setStyle({ color: cc === M.paisAtivo ? "#b45309" : "#fff", weight: cc === M.paisAtivo ? 2.5 : 1.5, fillOpacity: M.modo === "paises" ? 1 : 0.5 });
        ponto.bringToFront();
      });
    }

    /* a aresta fica se o país é da região escolhida e atinge o mínimo, ou se é o país aberto no cartão */
    function filtrarFios() {
      M.fiosPais.forEach((fio, cc) => {
        const ver = (naRegiao(cc) && paisAtinge(cc)) || cc === M.paisAtivo;
        [M.halosPais.get(cc), fio].forEach((l) => {
          if (ver && !M.camadaFios.hasLayer(l)) {
            M.camadaFios.addLayer(l);
          } else if (!ver && M.camadaFios.hasLayer(l)) {
            M.camadaFios.removeLayer(l);
          }
        });
      });
      contarMinimos();
    }

    /* quantos países e cidades ficam com fio, já com a região escolhida */
    function contarMinimos() {
      const alvo = $("#conta-minimos");
      if (!alvo) {
        return;
      }
      const paises = [...M.fiosPais.keys()].filter(naRegiao);
      const comFio = paises.filter(paisAtinge).length;
      const cidades = DADOS.cidades.filter((c) => c.lat !== null && c.lat !== undefined && naRegiao(c.cc)).length;
      const nCidades = cidadesComFio().length;
      const ligado = $("#fios-cidades").checked ? "" : " (ligue os fios até as cidades para vê-las)";
      alvo.textContent = `Mínimos em trabalhos citantes. Com fio: ${fmt(comFio)} de ${plural(paises.length, "país", "países")} e ${fmt(nCidades)} de ${plural(cidades, "cidade", "cidades")}${ligado}.`;
    }

    function marcarPaisAtivo() {
      filtrarFios();
      M.fiosPais.forEach((fio, cc) => {
        const el = fio.getElement();
        if (el) {
          el.classList.toggle("fio--ativo", cc === M.paisAtivo);
        }
        if (cc === M.paisAtivo) {
          fio.bringToFront();
        }
      });
      if (M.geo) {
        M.geo.setStyle(estiloPais);
      }
      pequenosNaFrente();
      document.querySelectorAll("#lista [data-cc]").forEach((b) => b.classList.toggle("ativo", b.dataset.cc === M.paisAtivo));
    }

    /* ------------------------------ cidades agrupadas em grade conforme o zoom */
    function agruparCidades() {
      const z = M.mapa.getZoom();
      const caixa = M.mapa.getBounds().pad(0.25);
      const celulas = new Map();
      DADOS.cidades.forEach((c, i) => {
        if (c.lat === null || c.lat === undefined || !caixa.contains([c.lat, c.lon])) {
          return;
        }
        const pt = M.mapa.project([c.lat, c.lon], z);
        const k = `${Math.floor(pt.x / CELULA)}:${Math.floor(pt.y / CELULA)}`;
        if (!celulas.has(k)) {
          celulas.set(k, { t: 0, lat: 0, lon: 0, peso: 0, cidades: [] });
        }
        const g = celulas.get(k);
        const w = Math.max(1, c.t);
        g.t += c.t;
        g.lat += c.lat * w;
        g.lon += c.lon * w;
        g.peso += w;
        g.cidades.push(i);
      });
      return [...celulas.values()]
        .map((g) => ({ ...g, lat: g.lat / g.peso, lon: g.lon / g.peso, cidades: g.cidades.sort((a, b) => DADOS.cidades[b].t - DADOS.cidades[a].t) }))
        .sort((a, b) => b.t - a.t);
    }

    function htmlGrupo(g, ordem) {
      const r = raioSelo(g.t);
      const um = g.cidades.length === 1;
      const principal = DADOS.cidades[g.cidades[0]];
      const sub = um ? nomePais(principal.cc) : `e mais ${plural(g.cidades.length - 1, "cidade", "cidades")}`;
      const ativa = g.cidades.includes(M.cidadeAtiva);
      const fonte = Math.min(14, 10 + Math.log10(1 + g.t) * 1.4);
      const rotulo = ordem < 25 ? `<span class="cid__rot">${esc(principal.n)}<small>${esc(sub)}</small></span>` : "";
      return (
        `<div class="cid${ativa ? " cid--ativa" : ""}" data-prio="${g.t}" style="--r:${r}px">` +
        `<span class="cid__selo${um ? " cid__selo--um" : ""}" style="width:${r}px;height:${r}px;font-size:${fonte}px">${esc(fmt(g.t))}</span>${rotulo}</div>`
      );
    }

    function desenharCidades() {
      M.camadaCidades.clearLayers();
      M.grupos = agruparCidades();
      M.grupos.forEach((g, ordem) => {
        const principal = DADOS.cidades[g.cidades[0]];
        const titulo = g.cidades.length === 1 ? `${principal.n}, ${nomePais(principal.cc)}` : `${principal.n} e mais ${g.cidades.length - 1} cidades`;
        const m = L.marker([g.lat, g.lon], { icon: L.divIcon({ className: "", html: htmlGrupo(g, ordem), iconSize: [0, 0] }), title: titulo, alt: titulo, riseOnHover: true });
        m.setZIndexOffset(Math.round(Math.log10(1 + g.t) * 100));
        m.bindTooltip(`${titulo}: ${plural(g.t, "trabalho citante", "trabalhos citantes")}${g.cidades.length > 1 ? " (soma das cidades)" : ""}`, {
          className: "dica",
          direction: "top",
          offset: [0, -raioSelo(g.t) / 2 - 4],
        });
        m.on("click", () => (g.cidades.length === 1 ? abrirCidade(g.cidades[0], false) : abrirGrupo(g)));
        m.addTo(M.camadaCidades);
      });
      arrumarRotulos();
    }

    /* rótulos: o de maior prioridade escolhe primeiro; cada um tenta a direita, depois a esquerda,
       e some se colidir com um selo ou com outro rótulo já posto */
    const colide = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

    function tentarLado(el, rot, esq, ocupados) {
      el.classList.toggle("cid--esq", esq);
      const r = rot.getBoundingClientRect();
      const caixa = { left: r.left - 2, right: r.right + 2, top: r.top - 1, bottom: r.bottom + 1 };
      return ocupados.some((o) => o.el !== el && colide(caixa, o)) ? null : caixa;
    }

    function arrumarRotulos() {
      const els = [...document.querySelectorAll("#mapa .cid")].sort((a, b) => b.dataset.prio - a.dataset.prio);
      const ocupados = els.map((el) => Object.assign({ el }, el.querySelector(".cid__selo").getBoundingClientRect().toJSON()));
      els.forEach((el) => {
        const rot = el.querySelector(".cid__rot");
        if (!rot) {
          return;
        }
        rot.hidden = false;
        const caixa = tentarLado(el, rot, false, ocupados) || tentarLado(el, rot, true, ocupados);
        if (caixa) {
          ocupados.push(caixa);
        } else {
          rot.hidden = true;
        }
      });
    }

    function desenharFiosCidades(ligar) {
      M.camadaFiosCidades.clearLayers();
      contarMinimos();
      if (!ligar) {
        return;
      }
      cidadesComFio()
        .sort((a, b) => a.t - b.t)
        .forEach((c) => {
          L.polyline(curva(M.casa, L.latLng(c.lat, c.lon), 32), {
            renderer: M.canvas,
            color: "#0f5f5f",
            opacity: 0.35,
            weight: Math.min(4, 0.4 + 0.3 * Math.sqrt(c.t)),
            interactive: false,
          }).addTo(M.camadaFiosCidades);
        });
    }

    function mudarModo(modo) {
      M.modo = modo;
      if (modo === "cidades") {
        M.camadaFios.remove();
        M.camadaCidades.addTo(M.mapa);
        desenharCidades();
      } else {
        M.camadaCidades.remove();
        M.camadaFios.addTo(M.mapa);
      }
      marcarPaisAtivo();
    }

    /* ------------------------------ encarte (mundo inteiro) */
    function desenharEncarte() {
      const el = $("#encarte");
      if (!el || getComputedStyle(el.parentElement).display === "none") {
        return;
      }
      const opcoes = { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false, zoomSnap: 0.1 };
      const encarte = L.map(el, opcoes);
      L.tileLayer(URL_RELEVO, { maxNativeZoom: 8 }).addTo(encarte);
      encarte.fitBounds(VISTAS.mundo, { padding: [2, 2] });
      DADOS.paises.forEach((p) => {
        const centro = centroPais(p);
        if (centro && p.cc !== "BR") {
          L.polyline(curva(M.casa, centro, 24), { color: "#0f5f5f", weight: Math.max(0.6, larguraFio(p.t) / 3), opacity: 0.7, interactive: false }).addTo(encarte);
        }
      });
      const retangulo = L.rectangle(M.mapa.getBounds(), { color: "#b45309", weight: 1.5, fillOpacity: 0.08, interactive: false }).addTo(encarte);
      encarte.on("click", (e) => M.mapa.flyTo(e.latlng, Math.max(M.mapa.getZoom(), 4), { duration: 0.9 }));
      M.mapa.on("move", () => retangulo.setBounds(M.mapa.getBounds()));
    }

    /* ------------------------------ vistas */
    function irPara(vista) {
      M.mapa.flyToBounds(VISTAS[vista], { duration: 0.9, paddingTopLeft: paddingPainel(), paddingBottomRight: [20, 50] });
      document.querySelectorAll(".vistas button").forEach((b) => b.classList.toggle("ativo", b.dataset.vista === vista));
      mudarRegiao(vista === "mundo" ? null : vista);
    }

    function mudarRegiao(regiao) {
      if (M.regiao === regiao) {
        return;
      }
      M.regiao = regiao;
      marcarPaisAtivo();
      desenharFiosCidades($("#fios-cidades").checked);
    }

    /* campo vazio ou inválido não redesenha nada; abaixo de 1 vale 1 */
    function mudarMinimo(chave, valor) {
      const n = Math.floor(Number(valor));
      if (valor === "" || !Number.isFinite(n)) {
        return;
      }
      M[chave] = Math.max(1, n);
      if (chave === "minPais") {
        marcarPaisAtivo();
      } else {
        desenharFiosCidades($("#fios-cidades").checked);
      }
    }

    function limparVistas() {
      document.querySelectorAll(".vistas button").forEach((b) => b.classList.remove("ativo"));
      mudarRegiao(null);
    }

    /* ------------------------------ cartão */
    const cartao = $("#cartao");

    function fecharCartao() {
      cartao.hidden = true;
      M.paisAtivo = null;
      M.cidadeAtiva = null;
      marcarPaisAtivo();
      if (M.modo === "cidades") {
        desenharCidades();
      }
    }

    function mostrarCartao(...conteudo) {
      const fechar = h("button", { type: "button", class: "cartao__fechar", "aria-label": "Fechar", onclick: fecharCartao }, "×");
      cartao.replaceChildren(fechar, ...conteudo.flat(Infinity));
      cartao.hidden = false;
      cartao.scrollTop = 0;
      if (!largo()) {
        $(".mapa-area").scrollIntoView({ block: "nearest" });
      }
    }

    function ranking(itens, visiveis) {
      const lista = h("ol", { class: "ranking" }, itens.slice(0, visiveis));
      if (itens.length <= visiveis) {
        return [lista];
      }
      const mais = h("button", { type: "button", class: "mais" }, `mostrar mais ${fmt(itens.length - visiveis)}`);
      mais.addEventListener("click", () => {
        lista.append(...itens.slice(visiveis));
        mais.remove();
      });
      return [lista, mais];
    }

    const linhaRanking = (principal, detalhe, n) => h("li", null, h("span", null, principal, detalhe ? h("small", null, detalhe) : null), h("span", { class: "n" }, fmt(n)));

    /* instituições nos cartões: ordem e número sem autocitação, para a minha afiliação não subir só por causa delas */
    const ordemInst = (a, b) => semAuto(b) - semAuto(a) || b.t - a.t;
    const linhaInst = (i, detalhe) =>
      linhaRanking(i.n, [detalhe, semAuto(i) === i.t ? "" : `${plural(i.t, "trabalho", "trabalhos")} contando autocitações`].filter(Boolean).join(" · "), semAuto(i));

    function obrasNoPais(cc) {
      const conta = new Map();
      (DADOS.citantes || []).forEach((c) => {
        if ((c.p || []).includes(cc)) {
          (c.o || []).forEach((o) => conta.set(o, (conta.get(o) || 0) + 1));
        }
      });
      return [...conta.entries()].sort((a, b) => b[1] - a[1]);
    }

    function conteudoPais(p) {
      const inst = DADOS.instituicoes.filter((i) => i.cc === p.cc).sort(ordemInst);
      const aut = DADOS.autores.filter((a) => a.cc === p.cc).sort((a, b) => b.t - a.t);
      const obras = obrasNoPais(p.cc);
      const instPrinc = (a) => (DADOS.instituicoes[a.in] ? DADOS.instituicoes[a.in].n : "");
      return [
        h("div", { class: "cartao__cab" }, h("h2", null, p.nome), h("p", { class: "cartao__local" }, "país de onde vêm citações")),
        h(
          "ul",
          { class: "etiquetas" },
          h("li", { class: "forte" }, plural(p.t, "trabalho citante", "trabalhos citantes")),
          h("li", null, `${fmt(semAuto(p))} sem autocitação`),
          h("li", null, plural(p.au, "autor", "autores")),
          h("li", null, plural(p.in, "instituição", "instituições")),
          h("li", null, plural(p.o, "trabalho meu citado", "trabalhos meus citados")),
        ),
        h("h3", null, "Instituições que mais citam, sem autocitação"),
        ranking(
          inst.map((i) => linhaInst(i, [i.ci, TIPOS[i.tp]].filter(Boolean).join(" · "))),
          6,
        ),
        h("h3", null, "Autores que mais citam"),
        ranking(
          aut.map((a) => linhaRanking(a.n, instPrinc(a), a.t)),
          6,
        ),
        h("h3", null, "Meus trabalhos mais citados ali"),
        ranking(
          obras.map(([o, n]) => linhaRanking(h("button", { type: "button", class: "ligacao", onclick: () => catalogo.filtrar({ obra: String(o), pais: p.cc }) }, DADOS.obras[o].t), DADOS.obras[o].a, n)),
          5,
        ),
        h(
          "p",
          { class: "cartao__acao" },
          h("button", { type: "button", class: "ligacao", onclick: () => catalogo.filtrar({ pais: p.cc }) }, "Ver no catálogo os trabalhos deste país"),
        ),
      ];
    }

    /* em tela estreita o cartão cobre a metade de baixo do mapa: o alvo fica na parte de cima, à vista */
    function voar(alvo, zoom) {
      let centro = alvo;
      if (!largo()) {
        centro = M.mapa.unproject(M.mapa.project(alvo, zoom).add([0, M.mapa.getSize().y * 0.28]), zoom);
      }
      M.mapa.flyTo(centro, zoom, { duration: 0.8 });
    }

    function abrirPais(cc, mover) {
      const p = paisPorCc.get(cc);
      if (!p) {
        return;
      }
      M.paisAtivo = cc;
      M.cidadeAtiva = null;
      marcarPaisAtivo();
      const centro = centroPais(p);
      if (mover && centro) {
        limparVistas();
        voar(centro, Math.max(3, Math.min(M.mapa.getZoom(), 4)));
      }
      mostrarCartao(conteudoPais(p));
    }

    function abrirCidade(i, mover) {
      const c = DADOS.cidades[i];
      if (!c) {
        return;
      }
      M.cidadeAtiva = i;
      M.paisAtivo = null;
      marcarPaisAtivo();
      const inst = (c.in || []).map((k) => DADOS.instituicoes[k]).filter(Boolean).sort(ordemInst);
      if (mover) {
        if (M.modo !== "cidades") {
          document.querySelector('input[name="camada"][value="cidades"]').checked = true;
          mudarModo("cidades");
        }
        limparVistas();
        voar(L.latLng(c.lat, c.lon), Math.max(M.mapa.getZoom(), 7));
      } else if (M.modo === "cidades") {
        desenharCidades();
      }
      mostrarCartao(
        h("div", { class: "cartao__cab" }, h("h2", null, c.n), h("p", { class: "cartao__local" }, nomePais(c.cc))),
        h(
          "ul",
          { class: "etiquetas" },
          h("li", { class: "forte" }, plural(c.t, "trabalho citante", "trabalhos citantes")),
          h("li", null, plural(c.au, "autor", "autores")),
          h("li", null, plural(inst.length, "instituição", "instituições")),
        ),
        h("h3", null, "Instituições da cidade, por trabalhos sem autocitação"),
        ranking(
          inst.map((x) => linhaInst(x, TIPOS[x.tp] || "")),
          10,
        ),
      );
    }

    function abrirGrupo(g) {
      const caixa = L.latLngBounds(g.cidades.map((i) => [DADOS.cidades[i].lat, DADOS.cidades[i].lon]));
      limparVistas();
      M.mapa.flyToBounds(caixa, { duration: 0.8, paddingTopLeft: paddingPainel().map((v) => v + 40), paddingBottomRight: [80, 80], maxZoom: Math.min(11, M.mapa.getZoom() + 3) });
      mostrarCartao(
        h("div", { class: "cartao__cab" }, h("h2", null, plural(g.cidades.length, "cidade", "cidades")), h("p", { class: "cartao__local" }, "aproxime o mapa para separá-las")),
        h("ul", { class: "etiquetas" }, h("li", { class: "forte" }, `${plural(g.t, "trabalho citante", "trabalhos citantes")} (soma)`)),
        h("h3", null, "Cidades"),
        ranking(
          g.cidades.map((i) => {
            const c = DADOS.cidades[i];
            return linhaRanking(h("button", { type: "button", class: "ligacao", onclick: () => abrirCidade(i, true) }, c.n), nomePais(c.cc), c.t);
          }),
          10,
        ),
      );
    }

    /* ------------------------------ ligações do painel */
    function ligar() {
      $(".vistas").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-vista]");
        if (b) {
          irPara(b.dataset.vista);
        }
      });
      document.querySelectorAll('input[name="camada"]').forEach((r) => r.addEventListener("change", () => mudarModo(r.value)));
      $("#fios-cidades").addEventListener("change", (e) => desenharFiosCidades(e.target.checked));
      $("#min-pais").addEventListener("input", (e) => mudarMinimo("minPais", e.target.value));
      $("#min-cidade").addEventListener("input", (e) => mudarMinimo("minCidade", e.target.value));
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !cartao.hidden) {
          fecharCartao();
        }
      });
    }

    function iniciar() {
      if (!L) {
        $("#nota-mapa").append(" O mapa não pôde ser carregado (biblioteca Leaflet indisponível); as listas e tabelas continuam abaixo.");
        return;
      }
      criarMapa();
      M.mapa.fitBounds(VISTAS.mundo, { paddingTopLeft: paddingPainel(), paddingBottomRight: [20, 50] });
      ligar();
      carregarFronteiras();
    }

    const semMapa = () => undefined;
    return {
      iniciar,
      abrirPais: (cc, mover) => (L && M.mapa ? abrirPais(cc, mover) : semMapa()),
      abrirCidade: (i, mover) => (L && M.mapa ? abrirCidade(i, mover) : semMapa()),
      LIMITES,
      CORES,
      SEM_COR,
    };
  })();

  /* ------------------------------------------------------------------ painel */
  function desenharNumeros() {
    const itens = [
      [T.citantes, "trabalhos citantes"],
      [T.autores, "autores"],
      [T.instituicoes, "instituições"],
      [T.paises, "países"],
      [T.cidades, "cidades"],
      [T.conferencias, "conferências"],
      [T.periodicos, "periódicos"],
      [T.indiretas_soma_sem_auto, "citações indiretas, sem autocitação"],
      [T.h_citantes, "índice h dos citantes"],
    ];
    $("#numeros").replaceChildren(...itens.map(([n, t]) => h("li", null, h("strong", null, fmt(n)), t)));
    $("#lide").textContent =
      `${fmt(T.citantes)} trabalhos, de autores de ${plural(T.instituicoes, "instituição", "instituições")} em ${plural(T.paises, "país", "países")}, citam ${fmt(T.obras_citadas)} dos meus trabalhos. Cada fio sai de Alegrete, onde trabalho, no campus da UNIPAMPA.`;
    $("#nota-mapa").textContent = `Países, cidades e instituições vêm das afiliações declaradas no OpenAlex. Dados de ${dataPorExtenso(DADOS.gerado_em)}.`;
  }

  function desenharLegenda() {
    const lim = mapa.LIMITES;
    const faixas = lim.map((v, i) => {
      const prox = lim[i + 1];
      const rot = prox ? (prox - 1 === v ? fmt(v) : `${fmt(v)}–${fmt(prox - 1)}`) : `${fmt(v)}+`;
      return h("li", null, h("i", { style: `background:${mapa.CORES[i]}` }), rot);
    });
    $("#legenda").replaceChildren(
      h(
        "div",
        null,
        h("span", null, "Trabalhos citantes por país"),
        h("ul", { class: "escala", "aria-label": "Escala de cores" }, h("li", null, h("i", { style: `background:${mapa.SEM_COR}` }), "0"), faixas),
      ),
      h(
        "div",
        { class: "legenda__item", "aria-hidden": "true" },
        s("svg", { width: 44, height: 22, viewBox: "0 0 44 22" }, s("path", { d: "M2 20 Q22 -2 42 20", fill: "none", stroke: "currentColor", "stroke-width": 1.2 }), s("path", { d: "M2 20 Q22 4 42 20", fill: "none", stroke: "currentColor", "stroke-width": 4 })),
        h("span", null, "fio mais grosso, mais trabalhos citantes no país"),
      ),
      h(
        "div",
        { class: "legenda__item", "aria-hidden": "true" },
        h("span", { class: "legenda__ponto", style: `background:${mapa.CORES[3]}` }),
        h("span", null, "círculo: país pequeno demais para o contorno aparecer"),
      ),
      h("div", { class: "legenda__item", "aria-hidden": "true" }, h("span", { class: "legenda__selo" }, "12"), h("span", null, "selo: trabalhos citantes na cidade (ou na soma das cidades próximas)")),
    );
  }

  function itemLista(attrs, nome, detalhe, n, maximo) {
    const largura = maximo ? Math.max(3, Math.round((100 * Math.sqrt(n)) / Math.sqrt(maximo))) : 0;
    return h(
      "li",
      null,
      h(
        "button",
        { type: "button", class: "item", ...attrs },
        h("span", { class: "item__nome" }, nome, detalhe ? h("small", null, detalhe) : null),
        h("span", { class: "item__barra", "aria-hidden": "true" }, h("i", { style: `width:${largura}%` })),
        h("span", { class: "item__n" }, fmt(n)),
      ),
    );
  }

  const indicesPainel = {};

  function prepararIndicesPainel() {
    if (indicesPainel.paises) {
      return;
    }
    indicesPainel.paises = DADOS.paises.map((p) => normal(`${p.nome} ${p.cc}`));
    indicesPainel.cidades = DADOS.cidades.map((c) => normal(`${c.n} ${nomePais(c.cc)}`));
    indicesPainel.inst = DADOS.instituicoes.map((i) => normal(`${i.n} ${i.ci || ""}`));
    indicesPainel.cidadePorChave = new Map(DADOS.cidades.map((c, i) => [`${c.n}|${c.cc}`, i]));
  }

  function achados(lista, indice, q, limite) {
    const saida = [];
    for (let i = 0; i < lista.length && saida.length < limite; i += 1) {
      if (indice[i].includes(q)) {
        saida.push(i);
      }
    }
    return saida;
  }

  const detalheInst = (i) => [i.ci, semAuto(i) === i.t ? "" : `${fmt(semAuto(i))} sem autocitação`].filter(Boolean).join(" · ");

  function desenharLista(busca) {
    const q = normal(busca).trim();
    const maxPais = DADOS.paises.length ? DADOS.paises[0].t : 1;
    if (!q) {
      $("#lista").replaceChildren(
        h("h2", null, "Países, por trabalhos citantes"),
        h(
          "ul",
          { class: "itens" },
          DADOS.paises.map((p) => itemLista({ "data-cc": p.cc }, p.nome, null, p.t, maxPais)),
        ),
      );
      return;
    }
    prepararIndicesPainel();
    const paises = achados(DADOS.paises, indicesPainel.paises, q, 8);
    const cidades = achados(DADOS.cidades, indicesPainel.cidades, q, 8);
    const inst = achados(DADOS.instituicoes, indicesPainel.inst, q, 10);
    const blocos = [];
    if (paises.length) {
      blocos.push(h("h2", null, "Países"), h("ul", { class: "itens" }, paises.map((i) => itemLista({ "data-cc": DADOS.paises[i].cc }, DADOS.paises[i].nome, null, DADOS.paises[i].t, maxPais))));
    }
    if (cidades.length) {
      blocos.push(h("h2", null, "Cidades"), h("ul", { class: "itens" }, cidades.map((i) => itemLista({ "data-ci": i }, DADOS.cidades[i].n, nomePais(DADOS.cidades[i].cc), DADOS.cidades[i].t, 0))));
    }
    if (inst.length) {
      blocos.push(h("h2", null, "Instituições"), h("ul", { class: "itens" }, inst.map((i) => itemLista({ "data-in": i }, DADOS.instituicoes[i].n, detalheInst(DADOS.instituicoes[i]), DADOS.instituicoes[i].t, 0))));
    }
    $("#lista").replaceChildren(...(blocos.length ? blocos : [h("p", { class: "vazio" }, "Nada encontrado.")]));
  }

  function cliqueLista(e) {
    const b = e.target.closest("button");
    if (!b) {
      return;
    }
    if (b.dataset.cc) {
      mapa.abrirPais(b.dataset.cc, true);
    } else if (b.dataset.ci) {
      mapa.abrirCidade(Number(b.dataset.ci), true);
    } else if (b.dataset.in) {
      const inst = DADOS.instituicoes[Number(b.dataset.in)];
      const ci = indicesPainel.cidadePorChave.get(`${inst.ci}|${inst.cc}`);
      if (ci === undefined) {
        mapa.abrirPais(inst.cc, true);
      } else {
        mapa.abrirCidade(ci, true);
      }
    }
  }

  /* em tela estreita o menu do topo rola de lado; deixa à vista o item da página atual */
  function mostrarItemAtivoDoMenu() {
    const nav = $(".topo__nav");
    const ativo = nav && nav.querySelector(".ativo");
    if (ativo && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft += ativo.getBoundingClientRect().right - nav.getBoundingClientRect().right;
    }
  }

  function iniciarPainel() {
    mostrarItemAtivoDoMenu();
    /* a fonte do menu pode chegar depois e alargar os itens: refaz a conta quando o item muda de tamanho */
    const ativo = document.querySelector(".topo__nav .ativo");
    if (ativo && typeof ResizeObserver === "function") {
      new ResizeObserver(mostrarItemAtivoDoMenu).observe(ativo);
    }
    desenharNumeros();
    desenharLegenda();
    desenharLista("");
    $("#lista").addEventListener("click", cliqueLista);
    let espera = 0;
    $("#busca").addEventListener("input", (e) => {
      clearTimeout(espera);
      espera = setTimeout(() => desenharLista(e.target.value), 150);
    });
  }

  /* ------------------------------------------------------------------ início */
  iniciarPainel();
  mapa.iniciar();
  cartoesImpacto();
  graficoAnos();
  explicaIndiretas();
  graficoDispersao();
  let larguraDispersao = $("#dispersao").clientWidth;
  window.addEventListener("resize", () => {
    const nova = $("#dispersao").clientWidth;
    if (Math.abs(nova - larguraDispersao) > 40) {
      larguraDispersao = nova;
      graficoDispersao();
    }
  });
  tabelaObras();
  tabelasVeiculos();
  tabelaInstituicoes();
  tabelaPaises();
  tabelaAutores();
  catalogo.iniciar();
  $("#metodo-texto").replaceChildren(...metodologia().filter(Boolean));
  $("#rodape").textContent = `Diego Kreutz · Universidade Federal do Pampa (UNIPAMPA), Alegrete · dados de ${dataPorExtenso(DADOS.gerado_em)}`;
})();
