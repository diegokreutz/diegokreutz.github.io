/* Mapa de colaboradores: um fio sai de Alegrete até cada cidade onde há coautores.
   Dados em dados.js (window.COLABORADORES), gerados de pesquisa-sites/colaboradores/colaboradores.json. */
(() => {
  "use strict";

  const L = window.L;
  const DADOS = window.COLABORADORES;
  if (!L || !DADOS) {
    return;
  }

  /* ------------------------------------------------------------------ constantes */
  const CASA = "Alegrete|Brasil";
  /* total arredondado, igual ao da página inicial; com filtro, a contagem é exata */
  const TOTAL_COAUTORES = "200+";
  const VISTAS = {
    rs: [
      [-33.8, -57.8],
      [-27.0, -49.5],
    ],
    br: [
      [-34.5, -74],
      [5.5, -34.5],
    ],
    eu: [
      [36, -11],
      [55.5, 13],
    ],
    mundo: [
      [-42, -125],
      [58, 155],
    ],
  };
  /* rótulo à esquerda do selo, onde o da direita colidiria com o vizinho */
  const ROTULO_ESQ = new Set([
    "São Leopoldo",
    "Cachoeira do Sul",
    "Venâncio Aires",
    "Santa Maria",
    "Ijuí",
    "Campinas",
    "São Carlos",
    "Cascavel",
    "Coimbra",
    "Lisboa",
    "Porto",
    "Joinville",
    "Itajaí",
    "Juiz de Fora",
    "Brest",
    "Londres",
    "Saarbrücken",
    "Carlsbad",
  ]);
  const PARTICULAS = new Set(["da", "de", "do", "das", "dos", "e", "di", "van", "von", "del"]);
  const SUFIXOS = new Set(["junior", "júnior", "jr", "jr.", "neto", "filho", "sobrinho"]);
  const PUBS_VISIVEIS = 6;
  const REGIOES = [
    ["sul", "Sul", ["RS", "SC", "PR"]],
    ["sudeste", "Sudeste", ["SP", "RJ", "MG", "ES"]],
    ["centro-oeste", "Centro-Oeste", ["DF", "GO", "MT", "MS"]],
    ["nordeste", "Nordeste", ["BA", "SE", "AL", "PE", "PB", "RN", "CE", "PI", "MA"]],
    ["norte", "Norte", ["AM", "PA", "AC", "RO", "RR", "AP", "TO"]],
    ["exterior", "Exterior", []],
  ];
  const EUROPA = new Set(["Portugal", "Espanha", "França", "Itália", "Alemanha", "Reino Unido", "Irlanda", "Países Baixos", "Bélgica", "Suíça", "Áustria"]);
  /* o que cada botão de enquadramento destaca; "mundo" não destaca nada */
  const RECORTES = {
    rs: (p) => p.pais === "Brasil" && p.uf === "RS",
    br: (p) => p.pais === "Brasil" && Boolean(p.chave),
    eu: (p) => EUROPA.has(p.pais),
  };
  const REGIAO_DA_UF = new Map(REGIOES.flatMap(([id, , ufs]) => ufs.map((uf) => [uf, id])));

  /* ------------------------------------------------------------------ utilidades */
  const $ = (sel) => document.querySelector(sel);

  function h(tag, attrs, ...filhos) {
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) {
        return;
      }
      if (k === "class") {
        el.className = v;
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

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const normal = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const fmt = (n) => n.toLocaleString("pt-BR");

  function partesNome(nome) {
    const p = nome.split(/\s+/).filter(Boolean);
    let fim = p.length - 1;
    while (fim > 0 && SUFIXOS.has(p[fim].toLowerCase())) {
      fim -= 1;
    }
    return { primeiro: p[0] || "", ultimo: p[fim] || "", sufixo: p.slice(fim + 1).join(" ") };
  }

  function iniciais(nome) {
    const { primeiro, ultimo } = partesNome(nome);
    return (primeiro.charAt(0) + (ultimo !== primeiro ? ultimo.charAt(0) : "")).toUpperCase();
  }

  function nomeCurto(nome) {
    const { primeiro, ultimo, sufixo } = partesNome(nome);
    if (ultimo === primeiro || PARTICULAS.has(ultimo.toLowerCase())) {
      return nome;
    }
    return [primeiro, ultimo, sufixo].filter(Boolean).join(" ");
  }

  const plural = (n, um, varios) => `${fmt(n)} ${n === 1 ? um : varios}`;

  /* ------------------------------------------------------------------ dados */
  /* região só para quem tem localização: UF brasileira vira região; outro país, "exterior" */
  function regiaoDe(p) {
    if (p.lat === null || p.lat === undefined) {
      return null;
    }
    if (p.pais === "Brasil") {
      return REGIAO_DA_UF.get(p.uf) || null;
    }
    return p.pais ? "exterior" : null;
  }

  const pessoas = DADOS.pessoas.map((p) => ({
    ...p,
    pubs: [...new Set(p.pubs || [])],
    curto: nomeCurto(p.nome),
    ini: iniciais(p.nome),
    chave: p.lat === null || p.lat === undefined ? null : `${p.cidade}|${p.pais}`,
    busca: normal([p.nome, p.inst, p.sigla, p.cidade, p.uf, p.pais].join(" ")),
    regiao: regiaoDe(p),
  }));
  const porId = new Map(pessoas.map((p) => [p.id, p]));

  const estado = { busca: "", soConfirmados: false, regioes: new Set(), recorte: null, cidadeAtiva: null, pessoaAtiva: null };

  /* busca e confirmação, sem o filtro de região (serve também para as contagens dos botões) */
  function filtradas() {
    const q = normal(estado.busca).trim();
    return pessoas.filter((p) => (!estado.soConfirmados || p.ok) && (!q || p.busca.includes(q)));
  }

  /* destaque: regiões escolhidas ou o recorte do botão de enquadramento (RS, Brasil, Europa) */
  const haDestaque = () => estado.regioes.size > 0 || Boolean(estado.recorte);

  function emDestaque(p) {
    if (estado.regioes.size) {
      return estado.regioes.has(p.regiao);
    }
    return estado.recorte ? RECORTES[estado.recorte](p) : true;
  }

  function agruparCidades(lista) {
    const mapa = new Map();
    lista
      .filter((p) => p.chave)
      .forEach((p) => {
        if (!mapa.has(p.chave)) {
          mapa.set(p.chave, { chave: p.chave, nome: p.cidade, uf: p.uf, pais: p.pais, lat: p.lat, lon: p.lon, pessoas: [], pubs: 0 });
        }
        const c = mapa.get(p.chave);
        c.pessoas.push(p);
        c.pubs += p.n;
      });
    const cidades = [...mapa.values()];
    cidades.forEach((c) => {
      c.pessoas.sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome, "pt-BR"));
      c.siglas = siglasDe(c.pessoas);
    });
    return cidades.sort((a, b) => (b.chave === CASA) - (a.chave === CASA) || b.pessoas.length - a.pessoas.length || b.pubs - a.pubs);
  }

  /* reduz siglas longas: "Universidade do Porto (U.Porto)" vira "U.Porto"; "TIS Tech (empresa)" vira "TIS Tech" */
  function siglaCurta(sigla) {
    const s = String(sigla || "").replace(/\s*\(empresa\)\s*$/i, "").trim();
    if (s.length <= 18) {
      return s;
    }
    const entre = s.match(/\(([^()]+)\)?\s*$/);
    if (entre && entre[1].length <= 18) {
      return entre[1];
    }
    const sem = s.replace(/\s*\(.*$/, "");
    return sem.length <= 26 ? sem : null;
  }

  function siglasDe(lista) {
    const conta = new Map();
    lista.forEach((p) => {
      const sg = siglaCurta(p.sigla);
      if (sg) {
        conta.set(sg, (conta.get(sg) || 0) + 1);
      }
    });
    return [...conta.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s);
  }

  const localDe = (c) => (c.pais === "Brasil" ? `${c.nome}, ${c.uf}` : `${c.nome}, ${c.pais}`);

  /* ------------------------------------------------------------------ mapa */
  const ATRIB = 'Relevo e rótulos: Esri, USGS, NOAA, OpenStreetMap · <a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>';
  const URL_RELEVO = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}";
  const OPAC_ROTULOS = 0.6;
  const URL_ROTULOS = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}";

  const mapa = L.map("mapa", { zoomControl: false, minZoom: 2, maxZoom: 11, worldCopyJump: false, zoomSnap: 0.25, attributionControl: true });
  L.control.zoom({ position: "bottomright", zoomInTitle: "Aproximar", zoomOutTitle: "Afastar" }).addTo(mapa);
  mapa.attributionControl.setPrefix(false);
  L.tileLayer(URL_RELEVO, { maxNativeZoom: 8, maxZoom: 11, attribution: ATRIB }).addTo(mapa);
  L.tileLayer(URL_ROTULOS, { maxNativeZoom: 13, maxZoom: 11, opacity: OPAC_ROTULOS }).addTo(mapa);

  const camadaFios = L.layerGroup().addTo(mapa);
  const camadaCidades = L.layerGroup().addTo(mapa);
  const casa = L.latLng(DADOS.casa.lat, DADOS.casa.lon);

  /* curva suave de a até b, calculada em pixels da projeção de Mercator e devolvida em lat/lon */
  function curva(a, b, amostras = 48) {
    const crs = L.CRS.EPSG3857;
    const pa = crs.latLngToPoint(a, 0);
    const pb = crs.latLngToPoint(b, 0);
    const d = pb.subtract(pa);
    const dist = Math.hypot(d.x, d.y);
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

  const larguraFio = (pubs) => Math.min(9, 1.1 + 0.85 * Math.sqrt(pubs));
  const raioSelo = (n) => Math.round(17 + 3.6 * Math.sqrt(n));

  function htmlCidade(c) {
    const n = c.pessoas.length;
    const r = raioSelo(n);
    const ehCasa = c.chave === CASA;
    const esq = ROTULO_ESQ.has(c.nome);
    const um = n === 1 && !ehCasa;
    const texto = um ? c.pessoas[0].ini : fmt(n);
    const fonte = um ? 10 : Math.min(15, 10 + Math.sqrt(n));
    const sub = ehCasa ? "casa · UNIPAMPA" : c.siglas.slice(0, 2).join(" · ");
    const classes = ["cid", ehCasa && "cid--casa", esq && "cid--pref-esq", c.apagada && "cid--apagada"].filter(Boolean).join(" ");
    const prio = ehCasa ? 1e6 : n * 1000 + c.pubs - (c.apagada ? 1e5 : 0);
    return (
      `<div class="${classes}" data-c="${esc(c.chave)}" data-prio="${prio}" style="--r:${r}px">` +
      `<span class="cid__selo${um ? " cid__selo--um" : ""}" style="width:${r}px;height:${r}px;font-size:${fonte}px">${esc(texto)}</span>` +
      `<span class="cid__rot">${esc(c.nome)}<small>${esc(sub)}</small></span></div>`
    );
  }

  let cidadesAtuais = [];
  const fiosPorCidade = new Map();
  const FIO_NORMAL = { color: "#0f5f5f", opacity: 0.7 };
  const FIO_APAGADO = { color: "#0f5f5f", opacity: 0.12 };

  function desenharMapa(cidades) {
    camadaFios.clearLayers();
    camadaCidades.clearLayers();
    fiosPorCidade.clear();
    cidades
      .filter((c) => c.chave !== CASA)
      .sort((a, b) => b.apagada - a.apagada || a.pubs - b.pubs)
      .forEach((c) => desenharFio(c));
    cidades.forEach((c) => desenharCidade(c));
    if (!cidades.some((c) => c.chave === CASA)) {
      desenharCidade({ chave: CASA, nome: "Alegrete", uf: "RS", pais: "Brasil", lat: casa.lat, lng: casa.lng, lon: casa.lng, pessoas: [], pubs: 0, siglas: [] });
    }
    marcarAtivos();
    arrumarRotulos();
  }

  function desenharFio(c) {
    const pts = curva(casa, L.latLng(c.lat, c.lon));
    const w = larguraFio(c.pubs);
    if (!c.apagada) {
      L.polyline(pts, { color: "#fff", weight: w + 2.5, opacity: 0.55, interactive: false, lineCap: "round" }).addTo(camadaFios);
    }
    const base = c.apagada ? FIO_APAGADO : FIO_NORMAL;
    const fio = L.polyline(pts, { ...base, weight: w, className: "fio", lineCap: "round" }).addTo(camadaFios);
    fio.apagado = Boolean(c.apagada);
    fio.on("click", () => abrirCidade(c.chave, true));
    fio.bindTooltip(`${localDe(c)}: ${plural(c.pubs, "autoria", "autorias")} em comum`, { className: "dica", sticky: true });
    fiosPorCidade.set(c.chave, fio);
  }

  function desenharCidade(c) {
    const icone = L.divIcon({ className: "", html: htmlCidade(c), iconSize: [0, 0] });
    const m = L.marker([c.lat, c.lon], { icon: icone, keyboard: true, title: localDe(c), alt: localDe(c), riseOnHover: true }).addTo(camadaCidades);
    m.setZIndexOffset(c.chave === CASA ? 1000 : c.pessoas.length * 10);
    const n = c.pessoas.length;
    const dica = c.chave === CASA ? `Alegrete, RS: casa (${plural(n, "coautor", "coautores")} aqui)` : `${localDe(c)}: ${plural(n, "coautor", "coautores")}`;
    m.bindTooltip(dica, { className: "dica", direction: "top", offset: [0, -raioSelo(n) / 2 - 4] });
    m.on("click", () => abrirCidade(c.chave, false));
    m.on("mouseover", () => destacarFio(c.chave, true));
    m.on("mouseout", () => destacarFio(c.chave, false));
  }

  function destacarFio(chave, ligar) {
    const fio = fiosPorCidade.get(chave);
    if (!fio || chave === estado.cidadeAtiva) {
      return;
    }
    fio.setStyle(ligar ? { color: "#b45309", opacity: 0.95 } : fio.apagado ? FIO_APAGADO : FIO_NORMAL);
    if (ligar) {
      fio.bringToFront();
    }
  }

  function marcarAtivos() {
    const ativa = estado.cidadeAtiva;
    mapa.getContainer().classList.toggle("mapa--esmaecido", Boolean(ativa));
    fiosPorCidade.forEach((fio, chave) => {
      const el = fio.getElement();
      if (el) {
        el.classList.toggle("fio--ativo", chave === ativa);
      }
      if (chave === ativa) {
        fio.bringToFront();
      }
    });
    document.querySelectorAll(".cid").forEach((el) => el.classList.toggle("cid--ativa", el.dataset.c === ativa));
  }

  /* rótulos: o de maior prioridade escolhe primeiro; cada um tenta o lado preferido, depois o outro,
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
      rot.hidden = false;
      const pref = el.classList.contains("cid--pref-esq");
      const caixa = tentarLado(el, rot, pref, ocupados) || tentarLado(el, rot, !pref, ocupados);
      if (caixa) {
        ocupados.push(caixa);
      } else {
        rot.hidden = true;
      }
    });
  }
  mapa.on("zoomend", arrumarRotulos);

  /* ------------------------------------------------------------------ encarte (mundo inteiro) */
  let encarte = null;
  let retangulo = null;

  function criarEncarte() {
    const el = $("#encarte");
    if (!el || getComputedStyle(el.parentElement).display === "none") {
      return;
    }
    encarte = L.map(el, {
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
      touchZoom: false,
      zoomSnap: 0.1,
    });
    L.tileLayer(URL_RELEVO, { maxNativeZoom: 8 }).addTo(encarte);
    encarte.fitBounds(VISTAS.mundo, { padding: [2, 2] });
    retangulo = L.rectangle(mapa.getBounds(), { color: "#b45309", weight: 1.5, fillOpacity: 0.08, interactive: false }).addTo(encarte);
    encarte.on("click", (e) => mapa.flyTo(e.latlng, Math.max(mapa.getZoom(), 5), { duration: 0.9 }));
    mapa.on("move", () => retangulo.setBounds(mapa.getBounds()));
  }

  function desenharEncarte(cidades) {
    if (!encarte) {
      return;
    }
    encarte.eachLayer((l) => {
      if (l instanceof L.Path && l !== retangulo) {
        encarte.removeLayer(l);
      }
    });
    cidades.forEach((c) => {
      if (c.chave !== CASA) {
        L.polyline(curva(casa, L.latLng(c.lat, c.lon), 24), { color: "#0f5f5f", weight: 0.8, opacity: 0.7, interactive: false }).addTo(encarte);
      }
      L.circleMarker([c.lat, c.lon], { radius: 2, color: "#0a5252", weight: 1, fillColor: "#fff", fillOpacity: 1, interactive: false }).addTo(encarte);
    });
  }

  /* ------------------------------------------------------------------ vistas */
  function irPara(vista) {
    mapa.flyToBounds(VISTAS[vista], { duration: 0.9, paddingTopLeft: paddingPainel(), paddingBottomRight: [20, 50] });
    document.querySelectorAll(".vistas button").forEach((b) => b.classList.toggle("ativo", b.dataset.vista === vista));
  }

  function paddingPainel() {
    return window.matchMedia("(width >= 900px)").matches ? [410, 20] : [10, 10];
  }

  $(".vistas").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-vista]");
    if (!b) {
      return;
    }
    const vista = b.dataset.vista;
    estado.recorte = RECORTES[vista] ? vista : null;
    estado.regioes.clear();
    atualizar();
    irPara(vista);
  });

  /* ------------------------------------------------------------------ painel */
  function desenharNumeros(lista, cidades) {
    const noMapa = lista.filter((p) => p.chave).length;
    const paises = new Set(cidades.map((c) => c.pais)).size;
    const itens = [
      [lista.length === pessoas.length ? TOTAL_COAUTORES : fmt(lista.length), "coautores"],
      [fmt(noMapa), "no mapa"],
      [fmt(DADOS.totais.publicacoes), "publicações"],
      [fmt(cidades.length), "cidades"],
      [fmt(paises), paises === 1 ? "país" : "países"],
      [fmt(lista.filter((p) => p.ok).length), "confirmados"],
    ];
    $("#numeros").replaceChildren(...itens.map(([n, t]) => h("li", null, h("strong", null, n), t)));
  }

  function botaoPessoa(p, comContagem) {
    return h(
      "li",
      null,
      h(
        "button",
        {
          type: "button",
          class: `pessoa${p.ok ? "" : " pessoa--incerta"}${estado.pessoaAtiva === p.id ? " ativo" : ""}`,
          "data-p": p.id,
          title: p.ok ? p.nome : `${p.nome} (afiliação atual não confirmada)`,
        },
        h("span", { class: "medalha", "aria-hidden": "true" }, p.ini),
        h("span", { class: "pessoa__nome" }, p.curto),
        comContagem ? h("span", { class: "pessoa__n" }, fmt(p.n)) : null,
      ),
    );
  }

  function grupoCidade(c) {
    const ehCasa = c.chave === CASA;
    return h(
      "section",
      { class: "grupo", "aria-label": localDe(c) },
      h(
        "button",
        { type: "button", class: "grupo__cab", "data-c": c.chave },
        h("span", { class: "grupo__cidade" }, localDe(c)),
        h("span", { class: "grupo__inst" }, ehCasa ? "casa · " + c.siglas.join(", ") : c.siglas.join(", ")),
        h("span", { class: "grupo__n" }, fmt(c.pessoas.length)),
      ),
      h(
        "ul",
        { class: "pessoas" },
        c.pessoas.map((p) => botaoPessoa(p, false)),
      ),
    );
  }

  function desenharLista(lista, cidades) {
    const semLocal = lista.filter((p) => !p.chave).sort((a, b) => b.n - a.n);
    const blocos = cidades.map(grupoCidade);
    if (semLocal.length) {
      blocos.push(
        h(
          "details",
          { class: "sem-local" },
          h("summary", null, `Sem localização no mapa (${fmt(semLocal.length)})`),
          h("p", null, "Coautores cuja afiliação atual não foi encontrada com segurança."),
          h(
            "ul",
            { class: "pessoas" },
            semLocal.map((p) => botaoPessoa(p, false)),
          ),
        ),
      );
    }
    if (!blocos.length) {
      blocos.push(h("p", { class: "vazio" }, "Ninguém corresponde à busca ou ao destaque escolhido."));
    }
    $("#lista").replaceChildren(...blocos);
  }

  $("#lista").addEventListener("click", (e) => {
    const bp = e.target.closest("[data-p]");
    if (bp) {
      abrirPessoa(bp.dataset.p);
      return;
    }
    const bc = e.target.closest("[data-c]");
    if (bc) {
      abrirCidade(bc.dataset.c, true);
    }
  });

  /* ------------------------------------------------------------------ cartão */
  const cartao = $("#cartao");

  function fecharCartao() {
    cartao.hidden = true;
    estado.cidadeAtiva = null;
    estado.pessoaAtiva = null;
    marcarAtivos();
    document.querySelectorAll(".pessoa.ativo").forEach((b) => b.classList.remove("ativo"));
  }

  function mostrarCartao(...conteudo) {
    const fechar = h("button", { type: "button", class: "cartao__fechar", "aria-label": "Fechar", onclick: fecharCartao }, "×");
    cartao.replaceChildren(fechar, ...conteudo.flat());
    cartao.hidden = false;
    cartao.scrollTop = 0;
  }

  function enquadrarCidade(c) {
    document.querySelectorAll(".vistas button").forEach((b) => b.classList.remove("ativo"));
    if (c.chave === CASA) {
      mapa.flyTo([c.lat, c.lon], Math.max(mapa.getZoom(), 6), { duration: 0.8 });
      return;
    }
    const b = L.latLngBounds([casa, L.latLng(c.lat, c.lon)]);
    mapa.flyToBounds(b, { duration: 0.9, paddingTopLeft: paddingPainel().map((v) => v + 40), paddingBottomRight: [80, 120], maxZoom: 8 });
  }

  function abrirCidade(chave, mover) {
    const c = cidadesAtuais.find((x) => x.chave === chave);
    if (!c) {
      return;
    }
    estado.cidadeAtiva = chave;
    estado.pessoaAtiva = null;
    marcarAtivos();
    if (mover) {
      enquadrarCidade(c);
    }
    const n = c.pessoas.length;
    mostrarCartao(
      h("div", { class: "cartao__cab" }, h("div", null, h("h2", null, localDe(c)), h("p", { class: "cartao__local" }, c.chave === CASA ? "casa, onde fica a UNIPAMPA" : c.pais))),
      h(
        "ul",
        { class: "etiquetas" },
        h("li", { class: "forte" }, plural(n, "coautor", "coautores")),
        h("li", null, plural(c.pubs, "autoria em comum", "autorias em comum")),
      ),
      h("p", { class: "cartao__inst" }, c.siglas.join(" · ")),
      h("h3", null, "Pessoas (publicações em comum)"),
      h(
        "ul",
        { class: "pessoas" },
        c.pessoas.map((p) => botaoPessoa(p, true)),
      ),
    );
    cartao.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => abrirPessoa(b.dataset.p)));
    rolarListaAte(`.grupo__cab[data-c="${CSS.escape(chave)}"]`);
  }

  function linksDe(p) {
    const itens = [
      p.orcid && ["ORCID", `https://orcid.org/${p.orcid}`],
      p.lattes && ["Lattes", p.lattes],
      p.web && ["Página", p.web],
      p.dblp && ["DBLP", p.dblp],
      p.oa && ["OpenAlex", `https://openalex.org/${p.oa}`],
    ].filter(Boolean);
    return itens.map(([t, href]) => h("a", { href, target: "_blank", rel: "noopener" }, t));
  }

  function listaPubs(p) {
    const ol = h(
      "ol",
      { class: "pubs" },
      p.pubs.slice(0, PUBS_VISIVEIS).map((t) => h("li", null, t)),
    );
    const resto = p.pubs.length - PUBS_VISIVEIS;
    if (resto <= 0) {
      return [ol];
    }
    const mais = h("button", { type: "button", class: "mais" }, `mostrar mais ${fmt(resto)}`);
    mais.addEventListener("click", () => {
      ol.append(...p.pubs.slice(PUBS_VISIVEIS).map((t) => h("li", null, t)));
      mais.remove();
    });
    return [ol, mais];
  }

  function etiquetasPessoa(p) {
    const periodo = p.a0 && p.a1 ? (p.a0 === p.a1 ? String(p.a0) : `${p.a0}–${p.a1}`) : null;
    return h(
      "ul",
      { class: "etiquetas" },
      h("li", { class: "forte" }, plural(p.n, "publicação em comum", "publicações em comum")),
      periodo ? h("li", null, periodo) : null,
      p.ok ? h("li", null, `afiliação confirmada (confiança ${p.conf})`) : h("li", { class: "alerta" }, "afiliação atual não confirmada"),
    );
  }

  function abrirPessoa(id) {
    const p = porId.get(id);
    if (!p) {
      return;
    }
    estado.pessoaAtiva = id;
    estado.cidadeAtiva = p.chave;
    marcarAtivos();
    document.querySelectorAll(".pessoa").forEach((b) => b.classList.toggle("ativo", b.dataset.p === id));
    const c = cidadesAtuais.find((x) => x.chave === p.chave);
    if (c) {
      enquadrarCidade(c);
    }
    const local = p.chave ? localDe({ nome: p.cidade, uf: p.uf, pais: p.pais }) : "localização não encontrada";
    mostrarCartao(
      h("div", { class: "cartao__cab" }, h("span", { class: "medalha", "aria-hidden": "true" }, p.ini), h("div", null, h("h2", null, p.nome), h("p", { class: "cartao__local" }, local))),
      h("p", { class: "cartao__inst" }, [p.cargo, p.inst].filter(Boolean).join(" · ") || "Instituição não informada"),
      etiquetasPessoa(p),
      h("p", { class: "links" }, linksDe(p)),
      h("h3", null, "Publicações em comum"),
      listaPubs(p),
    );
    cartao.focus({ preventScroll: true });
  }

  function rolarListaAte(seletor) {
    const el = document.querySelector(seletor);
    const painel = $(".painel");
    if (el && painel && window.matchMedia("(width >= 900px)").matches) {
      painel.scrollTo({ top: el.offsetTop - painel.offsetTop - 12, behavior: "smooth" });
    }
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !cartao.hidden) {
      fecharCartao();
    }
  });

  /* ------------------------------------------------------------------ regiões */
  const botoesRegiao = REGIOES.map(([id, nome]) =>
    h("button", { type: "button", class: "regiao", "data-r": id, "aria-pressed": "false" }, h("span", null, nome), h("span", { class: "regiao__n" }, "")),
  );
  $("#regioes").replaceChildren(...botoesRegiao);

  function desenharRegioes() {
    const conta = new Map();
    filtradas().forEach((p) => conta.set(p.regiao, (conta.get(p.regiao) || 0) + 1));
    botoesRegiao.forEach((b) => {
      const n = conta.get(b.dataset.r) || 0;
      const ligado = estado.regioes.has(b.dataset.r);
      b.setAttribute("aria-pressed", String(ligado));
      b.disabled = n === 0 && !ligado;
      b.querySelector(".regiao__n").textContent = fmt(n);
      b.title = plural(n, "coautor", "coautores");
    });
  }

  /* enquadra Alegrete e as cidades das regiões escolhidas; sem região escolhida, volta ao Brasil */
  function enquadrarRegioes() {
    document.querySelectorAll(".vistas button").forEach((b) => b.classList.remove("ativo"));
    if (!estado.regioes.size) {
      irPara("br");
      return;
    }
    const pontos = cidadesAtuais.filter((c) => !c.apagada).map((c) => L.latLng(c.lat, c.lon));
    if (!pontos.length) {
      return;
    }
    const caixa = L.latLngBounds([casa, ...pontos]);
    /* em tela larga, deixa livre a faixa do encarte no canto superior direito */
    const direita = window.matchMedia("(width >= 900px)").matches ? 300 : 30;
    mapa.flyToBounds(caixa, { duration: 0.9, paddingTopLeft: paddingPainel().map((v) => v + 30), paddingBottomRight: [direita, 80], maxZoom: 7 });
  }

  $("#regioes").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-r]");
    if (!b) {
      return;
    }
    const id = b.dataset.r;
    estado.recorte = null;
    if (estado.regioes.has(id)) {
      estado.regioes.delete(id);
    } else {
      estado.regioes.add(id);
    }
    atualizar();
    enquadrarRegioes();
  });

  /* ------------------------------------------------------------------ filtros */
  function atualizar() {
    desenharRegioes();
    const todas = filtradas();
    cidadesAtuais = agruparCidades(todas);
    cidadesAtuais.forEach((c) => {
      c.apagada = haDestaque() && !c.pessoas.some(emDestaque);
    });
    if (estado.cidadeAtiva && !cidadesAtuais.some((c) => c.chave === estado.cidadeAtiva)) {
      fecharCartao();
    }
    const lista = todas.filter(emDestaque);
    const cidadesDestaque = cidadesAtuais.filter((c) => !c.apagada);
    desenharNumeros(lista, cidadesDestaque);
    desenharLista(lista, cidadesDestaque);
    desenharMapa(cidadesAtuais);
    desenharEncarte(cidadesAtuais);
  }

  let espera = 0;
  $("#busca").addEventListener("input", (e) => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      estado.busca = e.target.value;
      atualizar();
    }, 150);
  });
  $("#confirmados").addEventListener("change", (e) => {
    estado.soConfirmados = e.target.checked;
    atualizar();
  });

  /* ------------------------------------------------------------------ início */
  mapa.fitBounds(VISTAS.br, { paddingTopLeft: paddingPainel(), paddingBottomRight: [20, 50] });
  criarEncarte();
  atualizar();
})();
