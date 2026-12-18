/* Cenas 3D da apresentação de harness engineering (three.js r160).
   Um único mundo com uma maquete por slide; a câmera voa de uma para outra.
   Cada cena calcula o próprio estado a partir do tempo desde que foi ativada:
   voltar a um slide reinicia a animação, e o modo de movimento reduzido mostra o quadro final. */
import * as T from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";

const canvas = document.getElementById("cena3d");
const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/* ?quadro=8 congela cada cena no instante 8 s, sem voo de câmera (inspeção e impressão). */
const quadroFixo = Number(new URLSearchParams(location.search).get("quadro")) || 0;
const estatico = reduzido || quadroFixo > 0;
const ESPACO = 120;
const DISP = '"Space Grotesk", "Inter", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const COR = {
  ink: 0x14171f,
  azul: 0x2459d6,
  laranja: 0xe0552a,
  verde: 0x1e9a56,
  vermelho: 0xd8342a,
  cinza: 0xb4bac6,
  ouro: 0xe8b23a,
  branco: 0xf4f6f9,
};
const C = Object.fromEntries(Object.entries(COR).map(([k, v]) => [k, new T.Color(v)]));
const HEX = { ink: "#14171f", laranja: "#c2410c", azul: "#1f4fbf", verde: "#17784a", vermelho: "#c0281f", mute: "#545b69" };

/* ================= utilidades ================= */

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const fase = (t, inicio, dur) => clamp((t - inicio) / dur);
const saida = (k) => 1 - (1 - k) ** 3;
const suave = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const lerp = (a, b, k) => a + (b - a) * k;
const escala = (m, k) => m.scale.setScalar(Math.max(k, 1e-4));
const ciclo = (v, p) => ((v % p) + p) % p;

function elastico(k) {
  if (k <= 0 || k >= 1) return clamp(k);
  return 2 ** (-10 * k) * Math.sin(((k * 10 - 0.75) * 2 * Math.PI) / 3) + 1;
}

function quique(k) {
  const n = 7.5625;
  const d = 2.75;
  if (k < 1 / d) return n * k * k;
  if (k < 2 / d) return n * (k - 1.5 / d) ** 2 + 0.75;
  if (k < 2.5 / d) return n * (k - 2.25 / d) ** 2 + 0.9375;
  return n * (k - 2.625 / d) ** 2 + 0.984375;
}

function aleatorio(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const tmpObj = new T.Object3D();
const tmpCor = new T.Color();

function colocar(inst, i, [x, y, z], s = 1, rotY = 0) {
  tmpObj.position.set(x, y, z);
  tmpObj.rotation.set(0, rotY, 0);
  tmpObj.scale.setScalar(Math.max(s, 1e-4));
  tmpObj.updateMatrix();
  inst.setMatrixAt(i, tmpObj.matrix);
}

/* ================= renderizador e ambiente ================= */

let renderer = null;
const mundo = new T.Scene();
mundo.background = new T.Color(0xffffff);
mundo.fog = new T.Fog(0xffffff, 48, 110);
const camera = new T.PerspectiveCamera(38, 16 / 9, 0.1, 400);
const sol = new T.DirectionalLight(0xffffff, 2.3);

function estudio() {
  const sala = new T.Scene();
  sala.add(new T.Mesh(new T.BoxGeometry(40, 20, 40), new T.MeshBasicMaterial({ color: 0xc9cfda, side: T.BackSide })));
  const painel = (w, h, pos, forca) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(forca, forca, forca) }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    sala.add(m);
  };
  painel(18, 6, [0, 9.8, 0], 3.2);
  painel(5, 12, [-19.8, 3, 0], 2.2);
  painel(5, 12, [19.8, 3, 6], 1.3);
  painel(30, 3, [0, 2, -19.8], 1.1);
  const pm = new T.PMREMGenerator(renderer);
  const tex = pm.fromScene(sala, 0.04).texture;
  pm.dispose();
  return tex;
}

function prepararLuzes() {
  mundo.environment = estudio();
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 });
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.02;
  sol.shadow.radius = 5;
  mundo.add(sol, sol.target);
  mundo.add(new T.HemisphereLight(0xffffff, 0xe2e6ee, 0.4));
  const chao = new T.Mesh(new T.PlaneGeometry(4000, 400), new T.ShadowMaterial({ opacity: 0.15 }));
  chao.rotation.x = -Math.PI / 2;
  chao.receiveShadow = true;
  mundo.add(chao);
}

/* ================= materiais e peças ================= */

const MAT = {
  branco: new T.MeshStandardMaterial({ color: 0xeef1f6, roughness: 0.55, envMapIntensity: 0.85 }),
  plastico: new T.MeshPhysicalMaterial({ color: 0xf7f8fb, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25 }),
  escuro: new T.MeshStandardMaterial({ color: 0x1c2230, roughness: 0.38, metalness: 0.3 }),
  metal: new T.MeshStandardMaterial({ color: 0xd0d6e0, roughness: 0.22, metalness: 0.95 }),
};

function vidro(cor, extra = {}) {
  return new T.MeshPhysicalMaterial({ color: cor, roughness: 0.26, clearcoat: 0.8, clearcoatRoughness: 0.2, ...extra });
}

function luz(cor, forca = 0.5) {
  return new T.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: forca, roughness: 0.35 });
}

function malha(geo, mat, sombra = true) {
  const m = new T.Mesh(geo, mat);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

function texturaBrilho() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.7)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
const BRILHO = texturaBrilho();

function halo(cor, tamanho, opacidade = 0.55) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: BRILHO, color: cor, transparent: true, opacity: opacidade, depthWrite: false }));
  s.scale.setScalar(tamanho);
  return s;
}

function pontos(n, rnd, { rMin, rMax, cor, tamanho }) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = lerp(rMin, rMax, rnd());
    const a = rnd() * Math.PI * 2;
    const y = (rnd() - 0.5) * 2;
    pos.set([Math.cos(a) * r, y * r * 0.5, Math.sin(a) * r], i * 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  const mat = new T.PointsMaterial({ map: BRILHO, color: cor, size: tamanho, transparent: true, opacity: 0.8, depthWrite: false });
  return new T.Points(geo, mat);
}

function desenharPilula(x, w, h, borda) {
  const lw = Math.max(h * 0.06, 3);
  x.fillStyle = "#ffffff";
  x.strokeStyle = borda;
  x.lineWidth = lw;
  x.beginPath();
  x.roundRect(lw, lw, w - 2 * lw, h - 2 * lw, (h - 2 * lw) / 2);
  x.fill();
  x.stroke();
}

const ROTULO_PADRAO = { cor: HEX.ink, tam: 64, fonte: DISP, peso: 700, altura: 0.7, pilula: false };

/* Rótulo de texto que sempre olha para a câmera. */
function rotulo(texto, opcoes = {}) {
  const { cor, tam, fonte, peso, altura, pilula, borda } = { ...ROTULO_PADRAO, borda: opcoes.cor || HEX.ink, ...opcoes };
  const c = document.createElement("canvas");
  const x = c.getContext("2d");
  const f = `${peso} ${tam}px ${fonte}`;
  x.font = f;
  const pad = pilula ? tam * 0.75 : tam * 0.2;
  c.width = Math.ceil(x.measureText(texto).width + pad * 2);
  c.height = Math.ceil(tam * 1.7);
  if (pilula) desenharPilula(x, c.width, c.height, borda);
  x.font = f;
  x.fillStyle = cor;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(texto, c.width / 2, c.height / 2 + tam * 0.05);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set((altura * c.width) / c.height, altura, 1);
  s.renderOrder = 10;
  return s;
}

function mostrar(sprite, k) {
  sprite.material.opacity = k;
  sprite.visible = k > 0.001;
}

function pedestal(r, h, mat = MAT.plastico) {
  const m = malha(new T.CylinderGeometry(r, r * 1.06, h, 64), mat);
  m.position.y = h / 2;
  return m;
}

function nucleoAzul(r) {
  return malha(new T.SphereGeometry(r, 48, 32), vidro(COR.azul, { emissive: COR.azul, emissiveIntensity: 0.3 }));
}

function pulsar(sprite, k, tamanho) {
  sprite.visible = k > 0 && k < 1;
  sprite.scale.setScalar(tamanho * (0.4 + saida(k)));
  sprite.material.opacity = 0.7 * (1 - k);
}

/* ================= 1. núcleo: capa e fim ================= */

function cenaNucleo() {
  const g = new T.Group();
  const centro = new T.Group();
  centro.position.y = 3.6;
  const nucleo = nucleoAzul(1.2);
  const anelFerr = malha(new T.TorusGeometry(2.4, 0.17, 24, 120), MAT.plastico);
  const matSeu = vidro(COR.laranja, { emissive: COR.laranja, emissiveIntensity: 0.12 });
  const anelSeu = malha(new T.TorusGeometry(3.5, 0.24, 24, 140), matSeu);
  const poeira = pontos(260, aleatorio(7), { rMin: 4.4, rMax: 7, cor: COR.azul, tamanho: 0.16 });
  const travas = new T.Group();
  const matTrava = luz(COR.verde, 0.35);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const m = malha(new T.BoxGeometry(0.34, 0.34, 0.34), matTrava);
    m.position.set(Math.cos(a) * 4.7, 0, Math.sin(a) * 4.7);
    travas.add(m);
  }
  centro.add(nucleo, anelFerr, anelSeu, halo(COR.azul, 7, 0.4), poeira, travas);
  g.add(pedestal(5.4, 0.4), centro);
  const e = { nucleo, anelFerr, anelSeu, matSeu, poeira, travas };
  return {
    grupo: g,
    cameras: {
      capa: { pos: [0, 5.6, 15], alvo: [0, 3.3, 0], lado: 0.24 },
      fim: { pos: [4, 10, 17], alvo: [0, 3.2, 0], lado: 0.24 },
    },
    atualizar: (t, nome) => atualizarNucleo(e, t, nome === "fim"),
  };
}

function atualizarNucleo(e, t, fim) {
  escala(e.nucleo, elastico(fase(t, 0.2, 1.4)) * (1 + Math.sin(t * 2) * 0.03));
  escala(e.anelFerr, elastico(fase(t, 0.6, 1.5)));
  e.anelFerr.rotation.set(1.15 + Math.sin(t * 0.6) * 0.18, t * 0.5, 0);
  escala(e.anelSeu, elastico(fase(t, 1.0, 1.5)));
  e.anelSeu.rotation.set(1.42 + Math.sin(t * 0.4) * 0.12, 0, t * 0.25);
  e.poeira.rotation.y = t * 0.08;
  const verde = fim ? saida(fase(t, 1.4, 1.2)) : 0;
  e.matSeu.color.copy(C.laranja).lerp(C.verde, verde);
  e.matSeu.emissive.copy(e.matSeu.color);
  e.travas.children.forEach((m, i) => escala(m, fim ? elastico(fase(t, 1.8 + i * 0.08, 1)) : 0));
  e.travas.rotation.y = -t * 0.2;
}

/* ================= 2. mesmo modelo, três resultados ================= */

function cenaFerramentas() {
  const g = new T.Group();
  const rnd = aleatorio(21);
  const colunas = [-4.9, 0, 4.9].map((x, j) => criarColuna(x, j, rnd));
  colunas.forEach((c) => g.add(c.grupo));
  return {
    grupo: g,
    cameras: { ferramentas: { pos: [0, 10, 25], alvo: [0, 3, 0], lado: 0.26 } },
    atualizar: (t) => colunas.forEach((c) => atualizarColuna(c, t)),
  };
}

function alvoBloco(i, comHarness, rnd) {
  if (comHarness) return { x: 0, y: 0.6 + i * 0.6, z: 0, rot: 0, ruim: false };
  const a = rnd() * Math.PI * 2;
  const r = 0.5 + rnd() * 1.9;
  const y = r > 1.7 ? 0.28 : 0.58;
  return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, rot: rnd() * 3, ruim: rnd() < 0.45 };
}

function criarColuna(x, j, rnd) {
  const comHarness = j === 2;
  const g = new T.Group();
  g.position.x = x;
  const nucleo = nucleoAzul(0.55);
  nucleo.position.y = 5.8;
  const matVerde = luz(COR.verde, 0.15);
  const matRuim = vidro(COR.vermelho);
  const blocos = [];
  for (let i = 0; i < 6; i++) {
    const alvo = alvoBloco(i, comHarness, rnd);
    const m = malha(new T.BoxGeometry(0.95, 0.56, 0.95), alvo.ruim ? matRuim : MAT.plastico);
    blocos.push({ m, alvo, t0: 0.5 + i * 0.42 + j * 0.1 });
    g.add(m);
  }
  const aneis = [];
  if (comHarness) {
    [1.2, 2.7].forEach((y) => {
      const a = malha(new T.TorusGeometry(1.25, 0.09, 16, 80), vidro(COR.laranja, { emissive: COR.laranja, emissiveIntensity: 0.2 }));
      a.rotation.x = Math.PI / 2;
      a.position.y = y;
      aneis.push(a);
      g.add(a);
    });
  }
  const etiqueta = comHarness
    ? rotulo("com harness", { cor: HEX.verde, pilula: true, tam: 56, altura: 0.62 })
    : rotulo("sem harness", { cor: HEX.mute, pilula: true, tam: 56, altura: 0.62 });
  etiqueta.position.y = 7.2;
  g.add(pedestal(1.75, 0.3), nucleo, etiqueta);
  return { grupo: g, blocos, aneis, nucleo, etiqueta, matVerde, comHarness };
}

function atualizarColuna(c, t) {
  c.nucleo.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
  c.aneis.forEach((a, i) => escala(a, elastico(fase(t, 0.2 + i * 0.2, 1.2))));
  c.blocos.forEach((b) => {
    const k = fase(t, b.t0, 0.9);
    b.m.position.set(lerp(0, b.alvo.x, saida(k)), lerp(5.8, b.alvo.y, quique(k)), lerp(0, b.alvo.z, saida(k)));
    b.m.rotation.set(0, b.alvo.rot * k, b.alvo.ruim ? 0.35 * k : 0);
    escala(b.m, clamp(k * 5));
    if (c.comHarness) b.m.material = k >= 1 ? c.matVerde : MAT.plastico;
  });
  mostrar(c.etiqueta, fase(t, 0.3, 0.6));
}

/* ================= 3. três camadas ================= */

function cenaCamadas() {
  const g = new T.Group();
  const seu = malha(new T.CylinderGeometry(3.9, 3.9, 0.36, 72), vidro(0xf6c2ab));
  const ferr = malha(new T.CylinderGeometry(2.7, 2.7, 0.3, 64), MAT.plastico);
  const modelo = nucleoAzul(0.95);
  const docs = new T.Group();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const d = malha(new T.BoxGeometry(0.55, 0.75, 0.06), MAT.plastico);
    d.position.set(Math.cos(a) * 3.2, 0.55, Math.sin(a) * 3.2);
    d.rotation.y = -a + Math.PI / 2;
    docs.add(d);
  }
  const tools = new T.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const m = malha(new T.BoxGeometry(0.38, 0.38, 0.38), MAT.escuro);
    m.position.set(Math.cos(a) * 2.1, 0.38, Math.sin(a) * 2.1);
    tools.add(m);
  }
  seu.add(docs);
  ferr.add(tools);
  const rotulos = [
    rotulo("o seu harness", { cor: HEX.laranja, pilula: true, tam: 56, altura: 0.6 }),
    rotulo("harness da ferramenta", { pilula: true, tam: 56, altura: 0.6 }),
    rotulo("o modelo", { cor: HEX.azul, pilula: true, tam: 56, altura: 0.6 }),
  ];
  g.add(seu, ferr, modelo, ...rotulos);
  const e = { camadas: [seu, ferr, modelo], alturas: [0.4, 2.7, 5.0], rotulos, docs, tools };
  return {
    grupo: g,
    cameras: { camadas: { pos: [0, 7.5, 15], alvo: [0, 2.8, 0], lado: 0.24 } },
    atualizar: (t) => atualizarCamadas(e, t),
  };
}

function atualizarCamadas(e, t) {
  const frente = [4.4, 3.2, 1.4];
  e.camadas.forEach((m, i) => {
    const k = quique(fase(t, 0.4 + i * 0.3, 1.4));
    m.position.y = lerp(0.4, e.alturas[i], k);
    e.rotulos[i].position.set(0, m.position.y + (i === 2 ? 1.6 : 0.7), frente[i] * (i === 2 ? 0 : 1));
    mostrar(e.rotulos[i], fase(t, 1.6 + i * 0.3, 0.6));
  });
  e.docs.rotation.y = t * 0.15;
  e.tools.rotation.y = -t * 0.4;
  e.camadas[2].scale.setScalar(1 + Math.sin(t * 2) * 0.04);
}

/* ================= 4. pedir não é garantir: a estrada ================= */

const R_BOLA = 0.45;

function cenaEstrada() {
  const g = new T.Group();
  const base = malha(new T.BoxGeometry(16, 2, 3.4), MAT.plastico);
  base.position.set(-1, 1, 0);
  const asfalto = malha(new T.BoxGeometry(16, 0.08, 2.6), MAT.escuro);
  asfalto.position.set(-1, 2.04, 0);
  for (let i = 0; i < 7; i++) {
    const f = malha(new T.BoxGeometry(0.9, 0.02, 0.1), MAT.branco, false);
    f.position.set(-8 + i * 2.2, 2.09, 0);
    g.add(f);
  }
  const poste = malha(new T.CylinderGeometry(0.06, 0.06, 1.9, 12), MAT.metal);
  poste.position.set(-3, 2.95, -1.55);
  const placa = rotulo("60", { cor: HEX.vermelho, pilula: true, tam: 80, altura: 0.95, borda: HEX.vermelho });
  placa.position.set(-3, 4.2, -1.55);
  const trilho = criarTrilho();
  const bola1 = malha(new T.SphereGeometry(R_BOLA, 32, 24), vidro(COR.vermelho));
  const bola2 = malha(new T.SphereGeometry(R_BOLA, 32, 24), vidro(COR.azul));
  const brilho = halo(COR.verde, 2.6, 0);
  const pede = rotulo("o prompt pede", { cor: HEX.mute, pilula: true, tam: 50, altura: 0.55 });
  pede.position.set(-3, 5.2, -1.55);
  const garante = rotulo("o harness garante", { cor: HEX.laranja, pilula: true, tam: 50, altura: 0.55, borda: HEX.laranja });
  garante.position.set(6.4, 4.4, 0);
  g.add(base, asfalto, poste, placa, trilho, bola1, bola2, brilho, pede, garante);
  const e = { bola1, bola2, trilho, brilho, pede, garante };
  return {
    grupo: g,
    cameras: { estrada: { pos: [1, 10, 23], alvo: [0.5, 2, 0], lado: 0.26 } },
    atualizar: (t) => atualizarEstrada(e, t),
  };
}

function criarTrilho() {
  const g = new T.Group();
  g.position.set(6.4, 2.08, 0);
  const mat = vidro(COR.laranja, { emissive: COR.laranja, emissiveIntensity: 0.15 });
  for (let i = 0; i < 4; i++) {
    const p = malha(new T.BoxGeometry(0.16, 0.8, 0.16), mat);
    p.position.set(0, 0.4, -1.2 + i * 0.8);
    g.add(p);
  }
  const barra = malha(new T.BoxGeometry(0.22, 0.3, 3), mat);
  barra.position.y = 0.62;
  g.add(barra);
  return g;
}

function atualizarEstrada(e, t) {
  const fimEstrada = 7;
  const x1 = -8.5 + Math.max(0, t - 0.4) * 6;
  const tf = Math.max(0, (x1 - fimEstrada) / 6);
  const caiu = x1 > fimEstrada;
  e.bola1.position.set(caiu ? fimEstrada + 4.5 * saida(clamp(tf / 1.4)) : x1, caiu ? Math.max(R_BOLA, 2 + R_BOLA - 10 * tf * tf) : 2 + R_BOLA, 0.3);
  e.bola1.rotation.z = -e.bola1.position.x / R_BOLA;
  e.trilho.scale.y = Math.max(elastico(fase(t, 3.4, 1.2)), 1e-4);
  const x2 = lerp(-8.5, 5.75, saida(fase(t, 4.4, 2.8)));
  e.bola2.position.set(x2, 2 + R_BOLA, -0.3);
  e.bola2.rotation.z = -x2 / R_BOLA;
  e.brilho.position.copy(e.bola2.position);
  e.brilho.material.opacity = 0.55 * fase(t, 7, 0.6);
  mostrar(e.pede, fase(t, 0.6, 0.6));
  mostrar(e.garante, fase(t, 3.8, 0.6));
}

/* ================= 5. o loop do agente ================= */

const ETAPAS = ["contexto", "raciocina", "tool", "resultado"];

function cenaLoop() {
  const g = new T.Group();
  const anel = malha(new T.TorusGeometry(4, 0.08, 16, 160), MAT.plastico);
  anel.rotation.x = Math.PI / 2;
  anel.position.y = 0.4;
  const nos = ETAPAS.map((nome, k) => {
    const a = (k / 4) * Math.PI * 2;
    const mat = luz(COR.laranja, 0.1);
    const esfera = malha(new T.SphereGeometry(0.5, 32, 24), mat);
    esfera.position.set(Math.cos(a) * 4, 1.1, Math.sin(a) * 4);
    const base = malha(new T.CylinderGeometry(0.55, 0.6, 0.5, 32), MAT.plastico);
    base.position.set(esfera.position.x, 0.25, esfera.position.z);
    const r = rotulo(nome, { tam: 54, altura: 0.6, pilula: true });
    r.position.set(esfera.position.x, 2.3, esfera.position.z);
    g.add(esfera, base, r);
    return { a, mat, r };
  });
  const agente = nucleoAzul(0.8);
  agente.position.y = 1.7;
  const marcas = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const m = malha(new T.BoxGeometry(0.3, 0.2, 0.3), MAT.plastico);
    m.position.set(Math.cos(a) * 2.1, 0.5, Math.sin(a) * 2.1);
    marcas.push(m);
    g.add(m);
  }
  const pulso = malha(new T.SphereGeometry(0.22, 24, 16), luz(COR.azul, 0.8), false);
  const rastro = halo(COR.azul, 2.2, 0.6);
  g.add(anel, pedestal(1.2, 0.9), agente, pulso, rastro);
  const e = { nos, marcas, pulso, rastro, agente, matVerde: luz(COR.verde, 0.3) };
  return {
    grupo: g,
    cameras: { loop: { pos: [0, 11.5, 16], alvo: [0, 0.8, 0], lado: 0.27 } },
    atualizar: (t) => atualizarLoop(e, t),
  };
}

function atualizarLoop(e, t) {
  const volta = Math.PI * 2;
  const ang = Math.max(0, t - 0.8) * (volta / 2.4);
  const voltas = Math.min(8, Math.floor(ang / volta));
  e.pulso.position.set(Math.cos(ang) * 4, 0.55, Math.sin(ang) * 4);
  e.rastro.position.copy(e.pulso.position);
  e.nos.forEach((n) => {
    const d = ciclo(ang - n.a, volta);
    const brilho = t > 0.8 && d < 0.9 ? 1 - d / 0.9 : 0;
    n.mat.emissiveIntensity = 0.1 + brilho * 1.1;
    mostrar(n.r, fase(t, 0.3, 0.6));
  });
  e.marcas.forEach((m, i) => {
    m.material = i < voltas ? e.matVerde : MAT.plastico;
    m.position.y = i < voltas ? 0.6 : 0.5;
  });
  e.agente.scale.setScalar(1 + Math.sin(t * 2.5) * 0.05);
}

/* ================= 6. três memórias ================= */

const MEMORIAS = [
  { nome: "procedural", cor: COR.azul, hex: HEX.azul },
  { nome: "semântica", cor: COR.verde, hex: HEX.verde },
  { nome: "episódica", cor: COR.laranja, hex: HEX.laranja },
];

function cenaContexto() {
  const g = new T.Group();
  const nucleo = nucleoAzul(0.95);
  nucleo.position.set(0, 2.2, 2.6);
  const brilho = halo(COR.azul, 4, 0.3);
  brilho.position.copy(nucleo.position);
  const colunas = MEMORIAS.map((m, c) => {
    const x = (c - 1) * 4.3;
    const mat = vidro(m.cor, { emissive: m.cor, emissiveIntensity: 0.12 });
    for (let i = 0; i < 7; i++) {
      const p = malha(new T.BoxGeometry(1.9, 0.16, 1.3), mat);
      p.position.set(x, 0.12 + i * 0.24, -2.6);
      g.add(p);
    }
    const voo = malha(new T.BoxGeometry(1.9, 0.16, 1.3), mat);
    const r = rotulo(m.nome, { cor: m.hex, tam: 56, altura: 0.62, pilula: true, borda: m.hex });
    r.position.set(x, 2.9, -2.6);
    g.add(voo, r);
    return { x, voo, r };
  });
  g.add(nucleo, brilho);
  const e = { nucleo, brilho, colunas };
  return {
    grupo: g,
    cameras: { contexto: { pos: [0, 8, 19.5], alvo: [0, 1.6, 0], lado: 0.27 } },
    atualizar: (t) => atualizarContexto(e, t),
  };
}

function atualizarContexto(e, t) {
  let impacto = 0;
  e.colunas.forEach((c, i) => {
    mostrar(c.r, fase(t, 0.3 + i * 0.2, 0.6));
    const local = t - 0.8 - i * 0.9;
    const u = ciclo(local, 2.7);
    const voando = local >= 0 && u < 1.2;
    c.voo.visible = voando;
    if (voando) {
      const k = suave(u / 1.2);
      c.voo.position.set(lerp(c.x, 0, k), lerp(1.8, 2.2, k) + Math.sin(Math.PI * k) * 2.2, lerp(-2.6, 2.6, k));
      c.voo.rotation.set(k * 2, k * 3, 0);
      escala(c.voo, 1 - k * 0.75);
    }
    if (local >= 0 && u >= 1.2 && u < 1.7) impacto = Math.max(impacto, 1 - (u - 1.2) / 0.5);
  });
  e.nucleo.scale.setScalar(1 + impacto * 0.18);
  e.brilho.material.opacity = 0.25 + impacto * 0.45;
}

/* ================= 7. guiar antes, corrigir depois ================= */

const N_ACOES = 24;
const DUR_ACAO = 7;
const X_SENSOR = 3;

function cenaGuiar() {
  const g = new T.Group();
  const pista = malha(new T.BoxGeometry(17, 0.15, 4.6), MAT.plastico);
  pista.position.y = 0.075;
  const matGuia = luz(COR.azul, 0.25);
  [-5, -3.6].forEach((x) => {
    const arco = malha(new T.TorusGeometry(1.9, 0.11, 16, 64, Math.PI), matGuia);
    arco.rotation.y = Math.PI / 2;
    arco.position.set(x, 0.15, 0);
    g.add(arco);
  });
  const matSensor = luz(COR.laranja, 0.4);
  const sensor = malha(new T.TorusGeometry(1.25, 0.14, 16, 72), matSensor);
  sensor.rotation.y = Math.PI / 2;
  sensor.position.set(X_SENSOR, 1.3, 0);
  const lixo = malha(new T.CylinderGeometry(0.95, 0.8, 0.9, 32, 1, true), vidro(COR.vermelho, { side: T.DoubleSide }));
  lixo.position.set(X_SENSOR, 0.45, 3.4);
  const acoes = new T.InstancedMesh(new T.SphereGeometry(0.3, 20, 14), MAT.plastico.clone(), N_ACOES);
  acoes.castShadow = true;
  const rnd = aleatorio(5);
  const dados = Array.from({ length: N_ACOES }, (_, i) => ({ z0: (rnd() - 0.5) * 3.4, ruim: i % 5 === 2 }));
  for (let i = 0; i < N_ACOES; i++) acoes.setColorAt(i, C.cinza);
  const guias = rotulo("guias · antes", { cor: HEX.azul, tam: 52, altura: 0.58, pilula: true, borda: HEX.azul });
  guias.position.set(-4.3, 2.8, 0);
  const sens = rotulo("sensor · depois", { cor: HEX.laranja, tam: 52, altura: 0.58, pilula: true, borda: HEX.laranja });
  sens.position.set(X_SENSOR, 3.4, 0);
  g.add(pista, sensor, lixo, acoes, guias, sens);
  const e = { acoes, dados, matSensor, guias, sens };
  return {
    grupo: g,
    cameras: { guiar: { pos: [0, 11, 20.5], alvo: [0, 0.6, 0.8], lado: 0.27 } },
    atualizar: (t) => atualizarGuiar(e, t),
  };
}

function posicaoAcao(d, idade) {
  const x = -8 + (idade / DUR_ACAO) * 16;
  const z = d.z0 * (1 - clamp((x + 5.5) / 2));
  const y = 0.45 + Math.abs(Math.sin(idade * 6)) * 0.12;
  const tSensor = ((X_SENSOR - 0.4 + 8) / 16) * DUR_ACAO;
  if (!d.ruim || idade < tSensor) return { x, y, z, cor: x > X_SENSOR - 0.2 ? C.verde : C.cinza, s: 1 };
  const dt = idade - tSensor;
  const zr = Math.min(dt * 3.6, 3.4);
  const yr = zr >= 3.4 ? lerp(0.45, 0.2, clamp((dt - 0.95) * 2)) : 0.45;
  return { x: X_SENSOR - 0.4, y: yr, z: zr, cor: C.vermelho, s: dt > 2.2 ? 0 : 1 };
}

function atualizarGuiar(e, t) {
  let pancada = 0;
  e.dados.forEach((d, i) => {
    const base = t - 0.4 - i * 0.6;
    const idade = ciclo(base, N_ACOES * 0.6);
    if (base < 0 || idade > DUR_ACAO) {
      colocar(e.acoes, i, [0, -5, 0], 0);
      return;
    }
    const p = posicaoAcao(d, idade);
    colocar(e.acoes, i, [p.x, p.y, p.z], p.s);
    e.acoes.setColorAt(i, p.cor);
    if (d.ruim && p.cor === C.vermelho) pancada = Math.max(pancada, 1 - (p.z / 3.4) * 1.5);
  });
  e.acoes.instanceMatrix.needsUpdate = true;
  e.acoes.instanceColor.needsUpdate = true;
  e.matSensor.emissive.copy(C.laranja).lerp(C.vermelho, clamp(pancada));
  e.matSensor.emissiveIntensity = 0.4 + clamp(pancada) * 0.8;
  mostrar(e.guias, fase(t, 0.3, 0.6));
  mostrar(e.sens, fase(t, 0.6, 0.6));
}

/* ================= 8. cada erro vira trava ================= */

function cenaTrava() {
  const g = new T.Group();
  const xs = [-4.5, -1.5, 1.5, 4.5];
  const nomes = [["bug", HEX.vermelho], ["correção", HEX.ink], ["regra", HEX.ink], ["verificação", HEX.verde]];
  const cores = [COR.vermelho, COR.azul, COR.laranja, COR.verde];
  const tubo = malha(new T.CylinderGeometry(0.06, 0.06, 9, 12), MAT.metal);
  tubo.rotation.z = Math.PI / 2;
  tubo.position.y = 0.55;
  const pulso = halo(COR.laranja, 1.6, 0.8);
  const estagios = xs.map((x, k) => {
    const topo = luz(COR.cinza, 0.1);
    const aro = malha(new T.TorusGeometry(0.78, 0.07, 12, 64), topo);
    aro.rotation.x = Math.PI / 2;
    aro.position.set(x, 1.02, 0);
    const base = pedestal(0.85, 1);
    base.position.x = x;
    const obj = objetoTrava(k);
    obj.position.set(x, 2, 0);
    const r = rotulo(nomes[k][0], { cor: nomes[k][1], tam: 54, altura: 0.6, pilula: true, borda: nomes[k][1] });
    r.position.set(x, 3.6, 0);
    g.add(base, aro, obj, r);
    return { topo, obj, r, cor: new T.Color(cores[k]) };
  });
  g.add(tubo, pulso);
  const e = { estagios, pulso, xs };
  return {
    grupo: g,
    cameras: { trava: { pos: [0, 8.5, 21], alvo: [0, 1.8, 0], lado: 0.29 } },
    atualizar: (t) => atualizarTrava(e, t),
  };
}

function objetoTrava(k) {
  if (k === 0) {
    return malha(new T.IcosahedronGeometry(0.62, 0), vidro(COR.vermelho, { flatShading: true }));
  }
  if (k === 1) return malha(new T.OctahedronGeometry(0.6, 0), vidro(COR.azul, { flatShading: true }));
  if (k === 2) {
    const g = new T.Group();
    g.add(malha(new T.BoxGeometry(1.1, 1.4, 0.12), MAT.plastico));
    for (let i = 0; i < 4; i++) {
      const l = malha(new T.BoxGeometry(0.7, 0.07, 0.02), luz(COR.laranja, 0.3), false);
      l.position.set(0, 0.4 - i * 0.25, 0.07);
      g.add(l);
    }
    return g;
  }
  const g = new T.Group();
  g.add(malha(new T.BoxGeometry(1.05, 0.85, 0.5), vidro(COR.verde, { emissive: COR.verde, emissiveIntensity: 0.15 })));
  const arco = malha(new T.TorusGeometry(0.33, 0.09, 16, 40, Math.PI), MAT.metal);
  arco.position.y = 0.42;
  arco.name = "arco";
  g.add(arco);
  return g;
}

function atualizarTrava(e, t) {
  e.estagios.forEach((s, k) => {
    const ativo = fase(t, 0.4 + k * 1.2, 0.5);
    s.topo.color.copy(C.cinza).lerp(s.cor, ativo);
    s.topo.emissive.copy(s.topo.color);
    s.topo.emissiveIntensity = 0.1 + ativo * 0.5;
    escala(s.obj, elastico(fase(t, 0.4 + k * 1.2, 1.1)));
    s.obj.rotation.y = k === 3 ? 0 : t * 0.6;
    mostrar(s.r, fase(t, 0.6 + k * 1.2, 0.5));
  });
  const arco = e.estagios[3].obj.getObjectByName("arco");
  arco.position.y = lerp(0.85, 0.42, quique(fase(t, 4.8, 0.8)));
  const k = ciclo(Math.max(0, t - 0.4), 4.4) / 3.6;
  e.pulso.visible = t > 0.4 && k <= 1;
  e.pulso.position.set(lerp(e.xs[0], e.xs[3], clamp(k)), 0.55, 0);
}

/* ================= 9. exemplo 1: o cinema ================= */

const FILAS = 7;
const POLTRONAS = 12;

function cenaCinema() {
  const g = new T.Group();
  const tela = malha(new T.BoxGeometry(9, 3.6, 0.15), luz(0xdfe8ff, 0.6));
  tela.position.set(0, 3.6, -5.6);
  const brilhoTela = halo(0x9db8ff, 12, 0.35);
  brilhoTela.position.set(0, 3.6, -5.3);
  const n = FILAS * POLTRONAS;
  const poltronas = new T.InstancedMesh(new T.BoxGeometry(0.62, 0.55, 0.6), MAT.plastico.clone(), n);
  poltronas.castShadow = true;
  poltronas.receiveShadow = true;
  const rnd = aleatorio(11);
  const vendas = Array.from({ length: n }, () => (rnd() < 0.55 ? 0.6 + rnd() * 3.4 : 99));
  const alvo = 4 * POLTRONAS + 6;
  vendas[alvo] = 99;
  const pinoA = malha(new T.ConeGeometry(0.28, 0.8, 24), vidro(COR.azul));
  const pinoB = malha(new T.ConeGeometry(0.28, 0.8, 24), vidro(COR.laranja));
  [pinoA, pinoB].forEach((p) => {
    p.rotation.x = Math.PI;
  });
  const flash = halo(COR.vermelho, 2.4, 0);
  const aviso = rotulo("409 · poltrona ocupada", { cor: HEX.vermelho, tam: 52, altura: 0.6, pilula: true, borda: HEX.vermelho, fonte: MONO });
  const ok = rotulo("F7 é sua", { cor: HEX.verde, tam: 52, altura: 0.6, pilula: true, borda: HEX.verde });
  g.add(tela, brilhoTela, poltronas, pinoA, pinoB, flash, aviso, ok);
  const e = { poltronas, vendas, alvo, pinoA, pinoB, flash, aviso, ok, pronto: false };
  return {
    grupo: g,
    cameras: { cinema: { pos: [0, 11, 16], alvo: [0, 1.4, -1], lado: 0.27 } },
    atualizar: (t) => atualizarCinema(e, t),
  };
}

function posPoltrona(i) {
  const fila = Math.floor(i / POLTRONAS);
  const col = i % POLTRONAS;
  const corredor = col >= 6 ? 0.5 : 0;
  return { x: (col - 5.5) * 0.78 + corredor - 0.25, y: 0.3 + fila * 0.22, z: -3 + fila * 0.95 };
}

function atualizarCinema(e, t) {
  e.vendas.forEach((tv, i) => {
    const p = posPoltrona(i);
    colocar(e.poltronas, i, [p.x, p.y, p.z]);
    const vendida = t > tv;
    let cor = vendida ? tmpCor.set(0x7d8494) : tmpCor.set(0xe9ecf2);
    if (i === e.alvo && t > 3.6) cor = tmpCor.copy(C.verde);
    e.poltronas.setColorAt(i, cor);
  });
  e.poltronas.instanceMatrix.needsUpdate = true;
  e.poltronas.instanceColor.needsUpdate = true;
  const p = posPoltrona(e.alvo);
  const kA = saida(fase(t, 1.6, 1.6));
  const kB = fase(t, 1.6, 1.6);
  e.pinoA.position.set(lerp(p.x - 3, p.x, kA), lerp(7, p.y + 0.85, kA), lerp(p.z + 2, p.z, kA));
  const volta = saida(fase(t, 3.6, 1));
  e.pinoB.position.set(lerp(p.x + 3, p.x + 0.15, saida(kB)) + volta * 2.5, lerp(7, p.y + 1.05, saida(kB)) + volta * 2.2, lerp(p.z + 2, p.z, saida(kB)));
  e.pinoB.material.color.copy(C.laranja).lerp(C.vermelho, volta);
  pulsar(e.flash, fase(t, 3.4, 0.9), 3);
  e.flash.position.set(p.x, p.y + 1, p.z);
  e.aviso.position.set(p.x + 1, p.y + 4.3, p.z);
  e.ok.position.set(p.x - 2.2, p.y + 2, p.z);
  mostrar(e.aviso, fase(t, 3.7, 0.5));
  mostrar(e.ok, fase(t, 3.9, 0.5));
}

/* ================= 10. exemplo 2: o servidor do MMO ================= */

function cenaMmo() {
  const g = new T.Group();
  const ilha = malha(new T.CylinderGeometry(5.2, 4.2, 1, 8), vidro(0xd8dee9, { flatShading: true }));
  ilha.position.y = 0.5;
  const altar = malha(new T.CylinderGeometry(0.8, 0.95, 0.6, 8), MAT.escuro);
  altar.position.y = 1.3;
  const espada = criarEspada(COR.ouro);
  espada.position.y = 2.6;
  const clone = criarEspada(COR.vermelho);
  clone.position.y = 2.6;
  const jogadores = [-1, 1].map((lado) => {
    const corpo = malha(new T.CapsuleGeometry(0.42, 0.9, 8, 20), vidro(lado < 0 ? COR.azul : COR.laranja));
    corpo.position.set(lado * 3, 1.95, 0.6);
    const raio = halo(lado < 0 ? COR.azul : COR.laranja, 1.4, 0);
    g.add(corpo, raio);
    return { corpo, raio, lado };
  });
  const moedas = new T.InstancedMesh(new T.CylinderGeometry(0.32, 0.32, 0.1, 24), vidro(COR.ouro, { metalness: 0.6, roughness: 0.25 }), 24);
  moedas.castShadow = true;
  const estilhacos = halo(COR.vermelho, 3, 0);
  const dupe = rotulo("dupe bloqueado", { cor: HEX.vermelho, tam: 52, altura: 0.6, pilula: true, borda: HEX.vermelho });
  dupe.position.set(2.2, 5, 0);
  const tick = rotulo("mesmo tick", { cor: HEX.mute, tam: 46, altura: 0.5, pilula: true, fonte: MONO });
  tick.position.set(0, 4.6, 0);
  g.add(ilha, altar, espada, clone, moedas, estilhacos, dupe, tick);
  const e = { espada, clone, jogadores, moedas, estilhacos, dupe, tick };
  return {
    grupo: g,
    cameras: { mmo: { pos: [0, 6, 15.5], alvo: [0, 2.4, 0], lado: 0.27 } },
    atualizar: (t) => atualizarMmo(e, t),
  };
}

function criarEspada(cor) {
  const g = new T.Group();
  const lamina = malha(new T.BoxGeometry(0.16, 1.5, 0.05), MAT.metal);
  lamina.position.y = 0.55;
  const guarda = malha(new T.BoxGeometry(0.7, 0.1, 0.14), vidro(cor, { emissive: cor, emissiveIntensity: 0.3 }));
  guarda.position.y = -0.25;
  const cabo = malha(new T.CylinderGeometry(0.06, 0.06, 0.45, 12), MAT.escuro);
  cabo.position.y = -0.5;
  const brilho = halo(cor, 2.2, 0.45);
  g.add(lamina, guarda, cabo, brilho);
  g.scale.setScalar(1.5);
  return g;
}

function atualizarMmo(e, t) {
  e.espada.rotation.y = t * 0.9;
  const pega = saida(fase(t, 2.4, 1));
  e.espada.position.set(lerp(0, -2.4, pega), 2.6 + Math.sin(t * 2) * 0.1 * (1 - pega), lerp(0, 0.6, pega));
  const nasce = fase(t, 1.9, 0.5);
  const quebra = fase(t, 2.5, 0.4);
  e.clone.visible = nasce > 0 && quebra < 1;
  e.clone.position.set(lerp(0, 1.2, quebra), 2.6, 0);
  e.clone.rotation.y = -t * 0.9;
  escala(e.clone, 1.5 * nasce * (1 - quebra));
  pulsar(e.estilhacos, fase(t, 2.5, 0.9), 3.4);
  e.estilhacos.position.set(1.2, 2.6, 0);
  e.jogadores.forEach((j) => {
    const k = fase(t, 1.2, 0.7);
    j.corpo.position.x = j.lado * lerp(3, 2.4, saida(k));
    j.raio.position.copy(j.corpo.position);
    j.raio.material.opacity = 0.6 * Math.sin(Math.PI * fase(t, 1.6, 0.8));
  });
  for (let i = 0; i < 24; i++) {
    const k = saida(fase(t, 3.4 + i * 0.07, 0.5));
    const col = Math.floor(i / 8);
    colocar(e.moedas, i, [-1.2 + col * 0.8 + 2.4, lerp(4, 1.05 + (i % 8) * 0.11, k), 2.6], k > 0 ? 1 : 0);
  }
  e.moedas.instanceMatrix.needsUpdate = true;
  mostrar(e.tick, fase(t, 1.5, 0.4) * (1 - fase(t, 3.2, 0.5)));
  mostrar(e.dupe, fase(t, 2.8, 0.5));
}

/* ================= 11. Mandato: 10.000 cenários, 16 barradas ================= */

const LADO_GRADE = 100;

function cenaMandato() {
  const g = new T.Group();
  const n = LADO_GRADE * LADO_GRADE;
  const grade = new T.InstancedMesh(new T.BoxGeometry(0.095, 0.095, 0.095), MAT.plastico.clone(), n);
  grade.receiveShadow = true;
  const vidroPlaca = new T.Mesh(
    new T.BoxGeometry(6.4, 0.06, 6.4),
    new T.MeshPhysicalMaterial({ color: 0x9fb8f2, transparent: true, opacity: 0.28, roughness: 0.1, clearcoat: 1, depthWrite: false }),
  );
  vidroPlaca.position.y = 3;
  const barradas = new T.InstancedMesh(new T.BoxGeometry(0.4, 0.4, 0.4), vidro(COR.vermelho, { emissive: COR.vermelho, emissiveIntensity: 0.2 }), 16);
  barradas.castShadow = true;
  g.add(grade, vidroPlaca, barradas);
  const e = { grade, barradas, placa: vidroPlaca, final: false };
  return {
    grupo: g,
    cameras: { mandato: { pos: [0, 15, 23], alvo: [0, 1.8, 0], lado: 0.3 } },
    atualizar: (t) => atualizarMandato(e, t),
  };
}

function atualizarGrade(e, t) {
  if (t > 5.5 && e.final) return;
  e.final = t > 5.5;
  const meio = (LADO_GRADE - 1) / 2;
  for (let i = 0; i < LADO_GRADE * LADO_GRADE; i++) {
    const cx = (i % LADO_GRADE) - meio;
    const cz = Math.floor(i / LADO_GRADE) - meio;
    const k = fase(t, 0.5 + Math.hypot(cx, cz) * 0.06, 0.5);
    colocar(e.grade, i, [cx * 0.125, 0.05 + Math.sin(Math.PI * k) * 0.45, cz * 0.125]);
    e.grade.setColorAt(i, tmpCor.copy(C.cinza).lerp(C.verde, k));
  }
  e.grade.instanceMatrix.needsUpdate = true;
  e.grade.instanceColor.needsUpdate = true;
}

function atualizarMandato(e, t) {
  atualizarGrade(e, t);
  let toque = 0;
  for (let i = 0; i < 16; i++) {
    const k = fase(t, 1.2 + i * 0.12, 1.4);
    const y = k < 0.5 ? lerp(9, 3.25, (k * 2) ** 2) : lerp(3.25, 4.3, saida((k - 0.5) * 2));
    if (k > 0.45 && k < 0.65) toque = 1;
    const x = ((i % 4) - 1.5) * 1.25;
    const z = (Math.floor(i / 4) - 1.5) * 1.25;
    colocar(e.barradas, i, [x, y + Math.sin(t * 2 + i) * 0.05 * (k >= 1 ? 1 : 0), z], k > 0 ? 1 : 0, t * 0.5 + i);
  }
  e.barradas.instanceMatrix.needsUpdate = true;
  e.placa.material.opacity = 0.28 + toque * 0.2;
}

/* ================= 12. SecureCore: 22 guards varrem 1.935 arquivos ================= */

const COLS_ARQ = 45;
const N_ARQ = 1935;

function cenaSecureCore() {
  const g = new T.Group();
  const arquivos = new T.InstancedMesh(new T.BoxGeometry(0.22, 0.04, 0.27), MAT.plastico.clone(), N_ARQ);
  arquivos.receiveShadow = true;
  arquivos.castShadow = true;
  const feixe = new T.Mesh(
    new T.PlaneGeometry(14.5, 2.4),
    new T.MeshBasicMaterial({ color: COR.azul, transparent: true, opacity: 0.14, side: T.DoubleSide, depthWrite: false }),
  );
  const linha = malha(new T.BoxGeometry(14.5, 0.05, 0.05), luz(COR.azul, 1), false);
  const guards = [];
  const matGuard = luz(COR.azul, 0.1);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const m = malha(new T.CylinderGeometry(0.28, 0.28, 1.1, 6), matGuard.clone());
    m.position.set(Math.cos(a) * 8.8, 0.55, Math.sin(a) * 8.2);
    guards.push(m);
    g.add(m);
  }
  const zero = rotulo("0 novos achados", { cor: HEX.verde, tam: 56, altura: 0.75, pilula: true, borda: HEX.verde });
  zero.position.set(0, 3.2, 0);
  g.add(arquivos, feixe, linha, zero);
  const e = { arquivos, feixe, linha, guards, zero };
  return {
    grupo: g,
    cameras: { securecore: { pos: [0, 19, 22], alvo: [0, 0, 0.6], lado: 0.31 } },
    atualizar: (t) => atualizarSecureCore(e, t),
  };
}

function atualizarSecureCore(e, t) {
  const u = ciclo(Math.max(0, t - 0.8), 5.5) / 3.8;
  const zFeixe = lerp(-7.5, 7.5, clamp(u));
  const ativo = t > 0.8 && u <= 1;
  e.feixe.visible = ativo;
  e.linha.visible = ativo;
  e.feixe.position.set(0, 1.2, zFeixe);
  e.linha.position.set(0, 0.06, zFeixe);
  const linhas = Math.ceil(N_ARQ / COLS_ARQ);
  for (let i = 0; i < N_ARQ; i++) {
    const x = ((i % COLS_ARQ) - (COLS_ARQ - 1) / 2) * 0.3;
    const z = (Math.floor(i / COLS_ARQ) - (linhas - 1) / 2) * 0.32;
    const brilho = ativo ? clamp(1 - Math.abs(z - zFeixe) / 0.7) : 0;
    colocar(e.arquivos, i, [x, 0.05 + brilho * 0.3, z]);
    e.arquivos.setColorAt(i, tmpCor.set(0xeef1f6).lerp(C.azul, brilho * 0.8));
  }
  e.arquivos.instanceMatrix.needsUpdate = true;
  e.arquivos.instanceColor.needsUpdate = true;
  e.guards.forEach((m, i) => {
    const k = fase(t, 0.2 + i * 0.05, 0.4);
    m.material.emissiveIntensity = 0.1 + k * 0.7;
    m.scale.y = Math.max(elastico(k), 1e-4);
  });
  mostrar(e.zero, fase(t, 4.6, 0.6));
}

/* ================= 13. nove fases em espiral, um portão em cada ================= */

function pontoEspiral(k) {
  const a = -Math.PI * 0.35 + k * Math.PI * 1.75;
  const r = lerp(6.2, 2.6, k);
  return new T.Vector3(Math.cos(a) * r, 0.2 + k * 2.4, Math.sin(a) * r);
}

function cenaFases() {
  const g = new T.Group();
  const curva = new T.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => pontoEspiral(i / 39)));
  const trilha = malha(new T.TubeGeometry(curva, 240, 0.07, 10), MAT.metal);
  const portoes = Array.from({ length: 9 }, (_, k) => {
    const u = k / 8;
    const p = curva.getPointAt(u);
    const tan = curva.getTangentAt(u);
    const mat = vidro(0xffffff);
    const portao = criarPortao(mat);
    portao.position.copy(p);
    portao.rotation.y = Math.atan2(tan.x, tan.z);
    const r = rotulo(String(k + 1), { cor: HEX.laranja, tam: 60, altura: 0.6, pilula: true, borda: HEX.laranja });
    r.position.set(p.x, p.y + 2.6, p.z);
    const flash = halo(COR.verde, 3, 0);
    flash.position.set(p.x, p.y + 1.1, p.z);
    g.add(portao, r, flash);
    return { mat, r, flash, u };
  });
  const ficha = malha(new T.SphereGeometry(0.32, 32, 24), luz(COR.laranja, 0.5));
  const rastro = halo(COR.laranja, 1.8, 0.6);
  g.add(trilha, ficha, rastro);
  const e = { curva, portoes, ficha, rastro };
  return {
    grupo: g,
    cameras: {
      fases: { pos: [0, 13, 20], alvo: [0, 1.3, 0], lado: 0.28 },
      numeros: { pos: [-7, 12, 18], alvo: [0, 1.6, 0], lado: 0.28 },
    },
    atualizar: (t) => atualizarFases(e, t),
  };
}

function criarPortao(mat) {
  const g = new T.Group();
  [-0.85, 0.85].forEach((x) => {
    const p = malha(new T.BoxGeometry(0.2, 2.1, 0.2), mat);
    p.position.set(x, 1.05, 0);
    g.add(p);
  });
  const topo = malha(new T.BoxGeometry(1.9, 0.22, 0.22), mat);
  topo.position.y = 2.1;
  g.add(topo);
  return g;
}

function atualizarFases(e, t) {
  const u = fase(t, 0.6, 7.2);
  const p = e.curva.getPointAt(u);
  e.ficha.position.set(p.x, p.y + 0.4, p.z);
  e.rastro.position.copy(e.ficha.position);
  e.portoes.forEach((g, k) => {
    const passou = u >= g.u - 0.001 && t > 0.6;
    const tPasso = 0.6 + g.u * 7.2;
    g.mat.color.copy(passou ? C.verde : C.branco);
    pulsar(g.flash, fase(t, tPasso, 0.8), 3.2);
    mostrar(g.r, fase(t, 0.2 + k * 0.08, 0.5));
  });
}

/* ================= 14. proteções: a cúpula do hook ================= */

const PROTEGIDOS = [".env", "workflows", "hooks", "guards", "adr"];

function cenaProtecoes() {
  const g = new T.Group();
  PROTEGIDOS.forEach((nome, i) => {
    const a = Math.PI * (0.1 + (i / 4) * 0.8);
    const x = Math.cos(a) * 2.7;
    const z = -Math.sin(a) * 1.6 + 0.8;
    const b = malha(new T.BoxGeometry(0.95, 1.2, 0.95), MAT.escuro);
    b.position.set(x, 1.05, z);
    const r = rotulo(nome, { tam: 48, altura: 0.5, pilula: true, fonte: MONO });
    r.position.set(x, i % 2 ? 2.15 : 2.75, z + 0.2);
    g.add(b, r);
  });
  const cupula = new T.Mesh(
    new T.SphereGeometry(4.2, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2),
    new T.MeshPhysicalMaterial({ color: 0x8fb0ff, transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1, side: T.DoubleSide, depthWrite: false }),
  );
  cupula.position.y = 0.45;
  const rnd = aleatorio(3);
  const sondas = Array.from({ length: 7 }, (_, i) => {
    const m = malha(new T.SphereGeometry(0.26, 24, 16), luz(COR.laranja, 0.3));
    const impacto = halo(COR.vermelho, 2.2, 0);
    g.add(m, impacto);
    return { m, impacto, fi: -0.1 + (i / 6) * 1.9 + (rnd() - 0.5) * 0.2, el: 0.35 + rnd() * 0.5, t0: i * 0.45 };
  });
  const negado = rotulo("exit 2 · edição negada", { cor: HEX.vermelho, tam: 50, altura: 0.6, pilula: true, borda: HEX.vermelho, fonte: MONO });
  negado.position.set(0, 5.6, 0);
  g.add(pedestal(4.8, 0.45), cupula, negado);
  const e = { sondas, negado, cupula };
  return {
    grupo: g,
    cameras: { protecoes: { pos: [0, 7.5, 18], alvo: [0, 2.2, 0], lado: 0.27 } },
    atualizar: (t) => atualizarProtecoes(e, t),
  };
}

function posSonda(s, r) {
  const y = 0.45 + Math.sin(s.el) * r;
  const h = Math.cos(s.el) * r;
  return [Math.sin(s.fi) * h, y, Math.cos(s.fi) * h];
}

function atualizarProtecoes(e, t) {
  e.sondas.forEach((s) => {
    const local = t - 0.6 - s.t0;
    const u = ciclo(local, 3.2);
    const vis = local >= 0 && u < 2;
    s.m.visible = vis;
    const r = u < 1.1 ? lerp(9.5, 4.45, (u / 1.1) ** 2) : lerp(4.45, 8.5, saida(clamp((u - 1.1) / 0.9)));
    s.m.position.set(...posSonda(s, r));
    s.m.material.color.copy(u < 1.1 ? C.laranja : C.vermelho);
    pulsar(s.impacto, vis ? clamp((u - 1.1) / 0.6) : 0, 2.6);
    s.impacto.position.set(...posSonda(s, 4.25));
  });
  mostrar(e.negado, fase(t, 1.8, 0.5));
}

/* ================= orquestração ================= */

/* Cada fábrica e os nomes de câmera que ela atende. As maquetes são montadas sob demanda:
   a do slide atual na hora, e as demais aos poucos, quando o navegador fica ocioso. */
const FABRICAS = [
  [cenaNucleo, ["capa", "fim"]], [cenaFerramentas, ["ferramentas"]], [cenaCamadas, ["camadas"]],
  [cenaEstrada, ["estrada"]], [cenaLoop, ["loop"]], [cenaContexto, ["contexto"]], [cenaGuiar, ["guiar"]],
  [cenaTrava, ["trava"]], [cenaCinema, ["cinema"]], [cenaMmo, ["mmo"]], [cenaMandato, ["mandato"]],
  [cenaSecureCore, ["securecore"]], [cenaFases, ["fases", "numeros"]], [cenaProtecoes, ["protecoes"]],
];
const indicePorNome = new Map(FABRICAS.flatMap(([, nomes], i) => nomes.map((n) => [n, i])));
const cenas = [];

function cenaDe(nome) {
  const i = indicePorNome.get(nome);
  if (i === undefined) return null;
  if (!cenas[i]) {
    const c = FABRICAS[i][0]();
    c.origem = new T.Vector3(i * ESPACO, 0, 0);
    c.grupo.position.add(c.origem);
    c.grupo.visible = false;
    mundo.add(c.grupo);
    cenas[i] = c;
  }
  return cenas[i];
}

const ocioso = window.requestIdleCallback || ((f) => setTimeout(f, 200));

function montarAosPoucos() {
  const falta = FABRICAS.findIndex((_, i) => !cenas[i]);
  if (falta < 0) return;
  cenaDe(FABRICAS[falta][1][0]);
  ocioso(montarAosPoucos);
}

const estado = {
  atual: null, nome: "", anterior: null, nomeAnterior: "",
  tCena: 0, tAnterior: 0, voo: null, lado: 0.2, largura: 1, altura: 1,
};
const camPos = new T.Vector3(0, 30, 60);
const camAlvo = new T.Vector3();

function pose(cena, nome) {
  const c = cena.cameras[nome];
  return { pos: new T.Vector3(...c.pos).add(cena.origem), alvo: new T.Vector3(...c.alvo).add(cena.origem), lado: c.lado };
}

function aplicarPose(de, k, para) {
  camPos.lerpVectors(de.pos, para.pos, k);
  camAlvo.lerpVectors(de.alvo, para.alvo, k);
  const distancia = de.pos.distanceTo(para.pos);
  camPos.y += Math.sin(Math.PI * k) * Math.min(distancia * 0.1, 18);
  estado.lado = lerp(de.lado, para.lado, k);
}

function moverSol(cena) {
  sol.position.copy(cena.origem).add(new T.Vector3(-9, 19, 7));
  sol.target.position.copy(cena.origem);
}

function ativar(nome) {
  const cena = cenaDe(nome);
  canvas.classList.toggle("apagada", !cena);
  if (!cena) return;
  const destino = pose(cena, nome);
  if (estado.atual !== cena) {
    estado.anterior = estado.atual;
    estado.nomeAnterior = estado.nome;
    estado.tAnterior = estado.tCena;
  }
  /* Trocar só de câmera dentro da mesma maquete (fases → números) mantém o tempo da cena. */
  if (estado.atual !== cena) estado.tCena = estatico ? quadroFixo || 60 : 0;
  estado.atual = cena;
  estado.nome = nome;
  cenas.forEach((c) => {
    if (!c) return;
    c.grupo.visible = c === cena || c === estado.anterior;
  });
  const origem = { pos: camPos.clone(), alvo: camAlvo.clone(), lado: estado.lado };
  estado.voo = estatico ? null : { de: origem, para: destino, t: 0, dur: estado.anterior ? 1.8 : 2.4 };
  if (estatico) aplicarPose(destino, 1, destino);
  moverSol(cena);
}

function voar(dt) {
  const v = estado.voo;
  if (!v) return;
  v.t += dt;
  const k = suave(clamp(v.t / v.dur));
  aplicarPose(v.de, k, v.para);
  if (k >= 1) {
    estado.voo = null;
    if (estado.anterior && estado.anterior !== estado.atual) estado.anterior.grupo.visible = false;
  }
}

function enquadrar(tempo) {
  const deriva = estatico ? 0 : 1;
  camera.position.copy(camPos);
  camera.position.x += Math.sin(tempo * 0.21) * 0.35 * deriva;
  camera.position.y += Math.sin(tempo * 0.17) * 0.2 * deriva;
  camera.lookAt(camAlvo);
  const w = estado.largura;
  const h = estado.altura;
  camera.aspect = w / h;
  camera.setViewOffset(w, h, -w * estado.lado, 0, w, h);
}

function redimensionar(largura, altura) {
  estado.largura = Math.max(largura, 1);
  estado.altura = Math.max(altura, 1);
  if (renderer) renderer.setSize(estado.largura, estado.altura, false);
}

let ultimo = performance.now();
let tempo = 0;

function quadro(agora) {
  const dt = Math.min((agora - ultimo) / 1000, 0.05);
  ultimo = agora;
  tempo += dt;
  if (estado.atual && !canvas.classList.contains("apagada") && !document.hidden) {
    if (!estatico) estado.tCena += dt;
    estado.tAnterior += dt;
    voar(dt);
    estado.atual.atualizar(estado.tCena, estado.nome);
    if (estado.voo && estado.anterior && estado.anterior !== estado.atual) {
      estado.anterior.atualizar(estado.tAnterior, estado.nomeAnterior);
    }
    enquadrar(tempo);
    renderer.render(mundo, camera);
  }
  requestAnimationFrame(quadro);
}

function criarRenderer() {
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch (erro) {
    console.warn("WebGL indisponível; a apresentação segue sem as cenas 3D.", erro);
    canvas.classList.add("apagada");
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  return true;
}

async function preparar() {
  if (!canvas || !criarRenderer()) return false;
  prepararLuzes();
  await Promise.all([
    document.fonts.load(`700 64px ${DISP}`),
    document.fonts.load(`700 52px ${MONO}`),
  ]).catch(() => {});
  document.addEventListener("harness:slide", (ev) => ativar(ev.detail.cena));
  document.addEventListener("harness:tamanho", (ev) => redimensionar(ev.detail.largura, ev.detail.altura));
  redimensionar(canvas.clientWidth, canvas.clientHeight);
  /* O palco pode ter mostrado um slide antes de a cena ficar pronta. */
  const ativo = document.querySelector(".slide.ativo");
  if (ativo) ativar(ativo.dataset.cena);
  requestAnimationFrame(quadro);
  setTimeout(() => ocioso(montarAosPoucos), 2500);
  return true;
}

window.HarnessCenas = { pronto: preparar() };
