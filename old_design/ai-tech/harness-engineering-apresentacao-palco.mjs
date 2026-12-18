/* Palco da apresentação de harness engineering: escala, navegação,
   notas do apresentador e contadores. Conversa com as cenas 3D por eventos. */

const LARG = 1920;
const ALT = 1080;
const palco = document.getElementById("palco");
const canvas = document.getElementById("cena3d");
const veu = document.getElementById("veu");
const slides = [...palco.querySelectorAll(".slide")];
const numero = document.getElementById("numero");
const anuncio = document.getElementById("anuncio");
const progresso = document.getElementById("progresso");
const notas = document.getElementById("notas");
const notasFala = document.getElementById("notas-fala");
const notasMeta = document.getElementById("notas-meta");
const ajuda = document.getElementById("ajuda");
const cortina = document.getElementById("cortina");
const controles = document.getElementById("controles");
const carregando = document.getElementById("carregando");
const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const formatos = new Map();

let atual = -1;
let digitado = "";
let inicio = 0;
let ocioso = 0;

/* ---------- escala do palco lógico ---------- */

function ajustar() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const s = Math.min(w / LARG, h / ALT);
  const ox = (w - LARG * s) / 2;
  const oy = (h - ALT * s) / 2;
  palco.style.transform = `translate(${ox}px, ${oy}px) scale(${s})`;
  const caixa = { left: `${ox}px`, top: `${oy}px`, width: `${LARG * s}px`, height: `${ALT * s}px` };
  Object.assign(canvas.style, caixa);
  Object.assign(veu.style, caixa);
  Object.assign(numero.style, {
    right: `${ox + 60 * s}px`,
    bottom: `${oy + 34 * s}px`,
    fontSize: `${30 * s}px`,
  });
  document.dispatchEvent(
    new CustomEvent("harness:tamanho", { detail: { largura: LARG * s, altura: ALT * s } }),
  );
}

/* ---------- contadores ---------- */

function formato() {
  if (!formatos.has(0)) formatos.set(0, new Intl.NumberFormat("pt-BR"));
  return formatos.get(0);
}

function contar(el) {
  const alvo = Number(el.dataset.contar);
  const atraso = Number(el.dataset.atraso || 0) * 1000;
  const dur = Number(el.dataset.dur || 2) * 1000;
  const fmt = formato();
  if (reduzido) {
    el.textContent = fmt.format(alvo);
    return;
  }
  const t0 = performance.now();
  const passo = (agora) => {
    if (!el.closest(".ativo")) return;
    const k = Math.min(Math.max((agora - t0 - atraso) / dur, 0), 1);
    el.textContent = fmt.format(Math.round(alvo * (1 - (1 - k) ** 4)));
    if (k < 1) requestAnimationFrame(passo);
  };
  el.textContent = fmt.format(0);
  requestAnimationFrame(passo);
}

/* ---------- navegação ---------- */

function reiniciarAnimacoes(slide) {
  slide.classList.remove("ativo");
  // Lê a largura para o navegador recalcular o estilo e reiniciar as animações CSS.
  void slide.offsetWidth;
  slide.classList.add("ativo");
}

function irPara(indice) {
  const novo = Math.min(Math.max(indice, 0), slides.length - 1);
  if (novo === atual) return;
  if (atual >= 0) {
    slides[atual].classList.remove("ativo");
    slides[atual].inert = true;
  }
  atual = novo;
  const slide = slides[atual];
  slide.inert = false;
  reiniciarAnimacoes(slide);
  slide.querySelectorAll("[data-contar]").forEach(contar);
  numero.textContent = String(atual + 1).padStart(2, "0");
  progresso.style.width = `${((atual + 1) / slides.length) * 100}%`;
  const titulo = slide.querySelector("h1, h2");
  anuncio.textContent = `Slide ${atual + 1} de ${slides.length}: ${titulo ? titulo.textContent.replace(/\s+/g, " ").trim() : ""}`;
  atualizarControles();
  history.replaceState(null, "", `#${atual + 1}`);
  const nota = slide.querySelector(".notas-texto");
  notasFala.textContent = nota ? nota.textContent.trim() : "";
  atualizarMeta();
  document.dispatchEvent(
    new CustomEvent("harness:slide", { detail: { indice: atual, cena: slide.dataset.cena } }),
  );
}

function avancar(passo) {
  if (!inicio) inicio = performance.now();
  irPara(atual + passo);
}

function atualizarMeta() {
  const seg = inicio ? Math.floor((performance.now() - inicio) / 1000) : 0;
  const mm = String(Math.floor(seg / 60)).padStart(2, "0");
  const ss = String(seg % 60).padStart(2, "0");
  notasMeta.textContent = `${atual + 1}/${slides.length} · ${mm}:${ss}`;
}

function atualizarControles() {
  const noInicio = atual === 0;
  const noFim = atual === slides.length - 1;
  controles.querySelector('[data-acao="inicio"]').disabled = noInicio;
  controles.querySelector('[data-acao="anterior"]').disabled = noInicio;
  controles.querySelector('[data-acao="proximo"]').disabled = noFim;
  controles.querySelector('[data-acao="fim"]').disabled = noFim;
}

function telaCheia() {
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else {
    document.documentElement.requestFullscreen().catch(() => {});
  }
}

const ACOES = {
  inicio: () => irPara(0),
  anterior: () => avancar(-1),
  proximo: () => avancar(1),
  fim: () => irPara(slides.length - 1),
  telaCheia,
  ajuda: () => ajuda.classList.toggle("aberta"),
};

function botao(ev) {
  const b = ev.target.closest("button[data-acao]");
  if (!b) return;
  ACOES[b.dataset.acao]();
}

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
  Escape: () => ajuda.classList.remove("aberta"),
  n: () => notas.classList.toggle("aberta"),
  f: telaCheia,
  b: () => cortina.classList.toggle("fechada"),
  "?": () => ajuda.classList.toggle("aberta"),
};

/* Espaço e Enter num botão focado acionam o botão, não a navegação. */
function ehAtivacaoDeBotao(ev) {
  const ativa = ev.key === " " || ev.key === "Enter";
  return ativa && !digitado && Boolean(ev.target.closest?.("button"));
}

function tecla(ev) {
  if (ev.altKey || ev.ctrlKey || ev.metaKey || ehAtivacaoDeBotao(ev)) return;
  if (/^\d$/.test(ev.key)) {
    digitado += ev.key;
    return;
  }
  if (ev.key === "Enter" && digitado) {
    irPara(Number(digitado) - 1);
    digitado = "";
    return;
  }
  const acao = ATALHOS[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key];
  if (!acao) return;
  ev.preventDefault();
  digitado = "";
  acao();
}

function clique(ev) {
  if (ev.button !== 0 || ev.target.closest("a, button, .notas, .ajuda")) return;
  avancar(1);
}

function toque() {
  let x0 = null;
  window.addEventListener(
    "touchstart",
    (ev) => {
      x0 = ev.touches[0].clientX;
    },
    { passive: true },
  );
  window.addEventListener("touchend", (ev) => {
    if (x0 === null) return;
    const dx = ev.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) avancar(dx < 0 ? 1 : -1);
    x0 = null;
  });
}

function cursorOcioso() {
  document.body.classList.remove("ocioso");
  clearTimeout(ocioso);
  ocioso = setTimeout(() => document.body.classList.add("ocioso"), 2500);
}

function ligarEventos() {
  window.addEventListener("resize", ajustar);
  window.addEventListener("keydown", tecla);
  window.addEventListener("click", clique);
  controles.addEventListener("click", botao);
  document.addEventListener("fullscreenchange", () => {
    const b = controles.querySelector('[data-acao="telaCheia"]');
    b.setAttribute("aria-pressed", String(Boolean(document.fullscreenElement)));
  });
  window.addEventListener("contextmenu", (ev) => {
    if (ev.target.closest("a")) return;
    ev.preventDefault();
    avancar(-1);
  });
  window.addEventListener("mousemove", cursorOcioso);
  window.addEventListener("hashchange", () => irPara(Number(location.hash.slice(1)) - 1));
  toque();
  setInterval(atualizarMeta, 1000);
}

/* ---------- início ---------- */

async function iniciar() {
  slides.forEach((s) => {
    s.inert = true;
  });
  ajustar();
  ligarEventos();
  /* O texto não espera a cena 3D: ela entra em fade quando estiver pronta. */
  await Promise.race([document.fonts.ready, new Promise((ok) => setTimeout(ok, 1500))]);
  ajustar();
  const pedido = Number(location.hash.slice(1)) - 1;
  irPara(Number.isInteger(pedido) && pedido >= 0 ? pedido : 0);
  carregando.classList.add("pronto");
}

iniciar();
