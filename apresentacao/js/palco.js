/* Palco da apresentação: escala, navegação, notas do apresentador e contadores. */
{
  const LARG = 1920;
  const ALT = 1080;
  const $ = (id) => document.getElementById(id);
  const palco = $("palco");
  const slides = [...palco.querySelectorAll(".slide")];
  const el = {
    canvas: $("cena3d"),
    veu: $("veu"),
    numero: $("numero"),
    marca: $("marca"),
    progresso: $("progresso"),
    notas: $("notas"),
    notasFala: $("notas-fala"),
    notasMeta: $("notas-meta"),
    ajuda: $("ajuda"),
    cortina: $("cortina"),
    controles: $("controles"),
    carregando: $("carregando"),
  };
  const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const formatos = new Map();
  const estado = { atual: -1, digitado: "", inicio: 0, ocioso: 0 };

  /* ---------- escala do palco lógico ---------- */

  const ajustar = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const s = Math.min(w / LARG, h / ALT);
    const ox = (w - LARG * s) / 2;
    const oy = (h - ALT * s) / 2;
    palco.style.transform = `translate(${ox}px, ${oy}px) scale(${s})`;
    const caixa = { left: `${ox}px`, top: `${oy}px`, width: `${LARG * s}px`, height: `${ALT * s}px` };
    Object.assign(el.canvas.style, caixa);
    Object.assign(el.veu.style, caixa);
    Object.assign(el.numero.style, { right: `${ox + 62 * s}px`, bottom: `${oy + 36 * s}px`, fontSize: `${30 * s}px` });
    Object.assign(el.marca.style, { left: `${ox + 120 * s}px`, bottom: `${oy + 36 * s}px`, fontSize: `${24 * s}px` });
    document.dispatchEvent(new CustomEvent("dk:tamanho", { detail: { largura: LARG * s, altura: ALT * s } }));
  };

  /* ---------- contadores ---------- */

  const formato = (dec) => {
    if (!formatos.has(dec)) {
      formatos.set(dec, new Intl.NumberFormat("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec }));
    }
    return formatos.get(dec);
  };

  const contar = (alvoEl) => {
    const alvo = Number(alvoEl.dataset.contar);
    const fmt = formato(Number(alvoEl.dataset.dec || 0));
    const atraso = Number(alvoEl.dataset.atraso || 0) * 1000;
    const dur = Number(alvoEl.dataset.dur || 2) * 1000;
    if (reduzido) {
      alvoEl.textContent = fmt.format(alvo);
      return;
    }
    const t0 = performance.now();
    const passo = (agora) => {
      if (!alvoEl.closest(".ativo")) return;
      const k = Math.min(Math.max((agora - t0 - atraso) / dur, 0), 1);
      alvoEl.textContent = fmt.format(alvo * (1 - (1 - k) ** 4));
      if (k < 1) requestAnimationFrame(passo);
    };
    alvoEl.textContent = fmt.format(0);
    requestAnimationFrame(passo);
  };

  /* ---------- navegação ---------- */

  const atualizarMeta = () => {
    const seg = estado.inicio ? Math.floor((performance.now() - estado.inicio) / 1000) : 0;
    const mm = String(Math.floor(seg / 60)).padStart(2, "0");
    const ss = String(seg % 60).padStart(2, "0");
    el.notasMeta.textContent = `${estado.atual + 1}/${slides.length} · ${mm}:${ss}`;
  };

  const atualizarControles = () => {
    const noInicio = estado.atual === 0;
    const noFim = estado.atual === slides.length - 1;
    const botao = (acao) => el.controles.querySelector(`[data-acao="${acao}"]`);
    botao("inicio").disabled = noInicio;
    botao("anterior").disabled = noInicio;
    botao("proximo").disabled = noFim;
    botao("fim").disabled = noFim;
  };

  const ativar = (slide) => {
    slide.inert = false;
    slide.classList.remove("ativo");
    // Força o recálculo de estilo para reiniciar as animações CSS ao voltar a um slide.
    void slide.offsetWidth;
    slide.classList.add("ativo");
    slide.querySelectorAll("[data-contar]").forEach(contar);
  };

  const irPara = (indice) => {
    const novo = Math.min(Math.max(indice, 0), slides.length - 1);
    if (novo === estado.atual || Number.isNaN(novo)) return;
    if (estado.atual >= 0) {
      slides[estado.atual].classList.remove("ativo");
      slides[estado.atual].inert = true;
    }
    estado.atual = novo;
    const slide = slides[novo];
    ativar(slide);
    el.numero.textContent = `${String(novo + 1).padStart(2, "0")} / ${slides.length}`;
    el.progresso.style.transform = `scaleX(${(novo + 1) / slides.length})`;
    atualizarControles();
    history.replaceState(null, "", `#${novo + 1}`);
    const nota = slide.querySelector(".notas-texto");
    el.notasFala.textContent = nota ? nota.textContent.trim() : "";
    atualizarMeta();
    document.dispatchEvent(new CustomEvent("dk:slide", { detail: { indice: novo, cena: slide.dataset.cena } }));
  };

  const avancar = (passo) => {
    if (!estado.inicio) estado.inicio = performance.now();
    irPara(estado.atual + passo);
  };

  const telaCheia = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  const ACOES_BOTAO = {
    inicio: () => irPara(0),
    anterior: () => avancar(-1),
    proximo: () => avancar(1),
    fim: () => irPara(slides.length - 1),
    telaCheia,
  };

  const ATALHOS = {
    ArrowRight: () => avancar(1),
    ArrowDown: () => avancar(1),
    PageDown: () => avancar(1),
    " ": () => avancar(1),
    ArrowLeft: () => avancar(-1),
    ArrowUp: () => avancar(-1),
    PageUp: () => avancar(-1),
    Home: () => irPara(0),
    End: () => irPara(slides.length - 1),
    n: () => el.notas.classList.toggle("aberta"),
    f: telaCheia,
    b: () => el.cortina.classList.toggle("fechada"),
    "?": () => el.ajuda.classList.toggle("aberta"),
  };

  const tecla = (ev) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (/^\d$/.test(ev.key)) {
      estado.digitado += ev.key;
      return;
    }
    if (ev.key === "Enter" && estado.digitado) {
      irPara(Number(estado.digitado) - 1);
      estado.digitado = "";
      return;
    }
    const acao = ATALHOS[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key];
    if (!acao) return;
    ev.preventDefault();
    estado.digitado = "";
    acao();
  };

  const clique = (ev) => {
    if (ev.button !== 0 || ev.target.closest("a, button, aside")) return;
    avancar(1);
  };

  const botao = (ev) => {
    const b = ev.target.closest("button[data-acao]");
    if (!b) return;
    ACOES_BOTAO[b.dataset.acao]();
    b.blur();
  };

  const toque = () => {
    let x0 = null;
    window.addEventListener("touchstart", (ev) => {
      x0 = ev.touches[0].clientX;
    }, { passive: true });
    window.addEventListener("touchend", (ev) => {
      if (x0 === null) return;
      const dx = ev.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) avancar(dx < 0 ? 1 : -1);
      x0 = null;
    });
  };

  const cursorOcioso = () => {
    document.body.classList.remove("ocioso");
    clearTimeout(estado.ocioso);
    estado.ocioso = setTimeout(() => document.body.classList.add("ocioso"), 2500);
  };

  /* ---------- início ---------- */

  const ligarEventos = () => {
    window.addEventListener("resize", ajustar);
    window.addEventListener("keydown", tecla);
    window.addEventListener("click", clique);
    el.controles.addEventListener("click", botao);
    document.addEventListener("fullscreenchange", () => {
      const b = el.controles.querySelector('[data-acao="telaCheia"]');
      b.setAttribute("aria-pressed", String(Boolean(document.fullscreenElement)));
    });
    window.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      avancar(-1);
    });
    window.addEventListener("mousemove", cursorOcioso);
    window.addEventListener("hashchange", () => irPara(Number(location.hash.slice(1)) - 1));
    toque();
    setInterval(atualizarMeta, 1000);
  };

  const iniciar = async () => {
    slides.forEach((s) => {
      s.inert = true;
    });
    ajustar();
    ligarEventos();
    try {
      await document.fonts.ready;
      if (window.DKCenas) await window.DKCenas.pronto;
    } catch (erro) {
      console.error("Falha ao preparar a cena 3D:", erro);
    }
    ajustar();
    const pedido = Number(location.hash.slice(1)) - 1;
    irPara(Number.isInteger(pedido) && pedido >= 0 ? pedido : 0);
    el.carregando.classList.add("pronto");
  };

  iniciar();
}
