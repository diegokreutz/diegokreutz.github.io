/* Cenas 3D da apresentação "Harness engineering: para ir além" (three.js r160).
   Utilitários, materiais, voo de câmera e a cena do núcleo vêm da apresentação principal;
   as demais maquetes são próprias desta apresentação.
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

/* ================= 2. guias constroem, sensores conferem ================= */

const N_CAMADAS = 8;
const CAMADA_RUIM = 4;

function cenaSensores() {
  const g = new T.Group();
  const camadas = [];
  for (let i = 0; i < N_CAMADAS; i++) {
    const mat = vidro(COR.branco);
    const m = malha(new T.BoxGeometry(3.2, 0.5, 3.2), mat);
    m.position.y = 0.45 + i * 0.56;
    camadas.push({ m, mat });
    g.add(m);
  }
  const base = pedestal(2.6, 0.2);
  const guias = [-1, 1].map((lado) => {
    const torre = malha(new T.CylinderGeometry(0.22, 0.28, 6.4, 24), vidro(COR.azul, { emissive: COR.azul, emissiveIntensity: 0.25 }));
    torre.position.set(lado * 4.4, 3.2, -1.2);
    g.add(torre);
    return torre;
  });
  const feixe = malha(new T.BoxGeometry(8.8, 0.05, 0.05), luz(COR.azul, 0.8), false);
  feixe.position.z = -1.2;
  const sensor = malha(new T.TorusGeometry(2.7, 0.12, 16, 96), luz(COR.laranja, 0.5));
  sensor.rotation.x = Math.PI / 2;
  const lblG = rotulo("guias", { cor: HEX.azul, tam: 56, pilula: true, altura: 0.62 });
  lblG.position.set(-4.4, 7.1, -1.2);
  const lblS = rotulo("sensores", { cor: HEX.laranja, tam: 56, pilula: true, altura: 0.62 });
  lblS.position.set(3.6, 5.6, 1.8);
  g.add(base, feixe, sensor, lblG, lblS);
  const e = { camadas, guias, feixe, sensor, lblG, lblS };
  return {
    grupo: g,
    cameras: { sensores: { pos: [2, 7, 19], alvo: [0, 3, 0], lado: 0.25 } },
    atualizar: (t) => atualizarSensores(e, t),
  };
}

/* Cada camada nasce guiada pelo feixe azul; o anel laranja confere a pilha de baixo para cima. */
function atualizarSensores(e, t) {
  e.camadas.forEach((c, i) => {
    const nasce = fase(t, 0.4 + i * 0.35, 0.5);
    escala(c.m, elastico(nasce));
    const conferida = fase(t, 3.6 + i * 0.28, 0.2);
    const ruim = i === CAMADA_RUIM && t < 6.6;
    const alvo = ruim ? C.vermelho : C.verde;
    c.mat.color.copy(C.branco).lerp(alvo, conferida * 0.85);
    if (i === CAMADA_RUIM && t >= 6.6) escala(c.m, elastico(fase(t, 6.6, 0.8)));
  });
  const construindo = Math.min(Math.floor((t - 0.4) / 0.35), N_CAMADAS - 1);
  e.feixe.visible = t > 0.4 && t < 3.3;
  e.feixe.position.y = 0.45 + clamp(construindo, 0, N_CAMADAS - 1) * 0.56;
  const varre = fase(t, 3.5, 2.4);
  e.sensor.visible = t > 3.4;
  e.sensor.position.y = lerp(0.2, 0.45 + N_CAMADAS * 0.56, saida(varre));
  e.sensor.scale.setScalar(1 + Math.sin(t * 5) * 0.015);
  mostrar(e.lblG, fase(t, 0.3, 0.6));
  mostrar(e.lblS, fase(t, 3.4, 0.6));
}

/* ================= 3. computacional e inferencial ================= */

function cenaTipos() {
  const g = new T.Group();
  const esq = new T.Group();
  esq.position.x = -2.9;
  const engrenagem = malha(new T.CylinderGeometry(1.3, 1.3, 0.5, 12), MAT.metal);
  engrenagem.position.y = 2.4;
  engrenagem.rotation.x = Math.PI / 2;
  const dentes = new T.InstancedMesh(new T.BoxGeometry(0.36, 0.5, 0.42), MAT.metal, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    tmpObj.position.set(Math.cos(a) * 1.45, 0, Math.sin(a) * 1.45);
    tmpObj.rotation.set(0, -a, 0);
    tmpObj.scale.setScalar(1);
    tmpObj.updateMatrix();
    dentes.setMatrixAt(i, tmpObj.matrix);
  }
  dentes.castShadow = true;
  engrenagem.add(dentes);
  esq.add(pedestal(2, 0.4), engrenagem);
  const dir = new T.Group();
  dir.position.x = 2.9;
  const nuvem = malha(new T.IcosahedronGeometry(1.15, 4), vidro(COR.laranja, { emissive: COR.laranja, emissiveIntensity: 0.2, transparent: true, opacity: 0.85 }));
  nuvem.position.y = 2.4;
  const poeira = pontos(180, aleatorio(31), { rMin: 1.4, rMax: 2.6, cor: COR.laranja, tamanho: 0.14 });
  poeira.position.y = 2.4;
  const brilho = halo(COR.laranja, 5, 0.35);
  brilho.position.y = 2.4;
  dir.add(pedestal(2, 0.4), nuvem, poeira, brilho);
  const lblC = rotulo("computacional", { tam: 52, pilula: true, altura: 0.6 });
  lblC.position.set(-2.9, 4.6, 0);
  const lblI = rotulo("inferencial", { cor: HEX.laranja, tam: 52, pilula: true, altura: 0.6 });
  lblI.position.set(2.9, 4.6, 0);
  g.add(esq, dir, lblC, lblI);
  const e = { engrenagem, nuvem, poeira, lblC, lblI };
  return {
    grupo: g,
    cameras: { tipos: { pos: [0, 6, 19], alvo: [0, 2.4, 0], lado: 0.27 } },
    atualizar: (t) => atualizarTipos(e, t),
  };
}

/* A engrenagem gira em passos sempre iguais; a nuvem muda de forma o tempo todo. */
function atualizarTipos(e, t) {
  escala(e.engrenagem, elastico(fase(t, 0.3, 1.2)));
  const passo = Math.floor(t * 1.5);
  const k = suave(clamp((t * 1.5 - passo) * 3));
  e.engrenagem.rotation.y = ((passo + k) * Math.PI) / 6;
  escala(e.nuvem, elastico(fase(t, 0.7, 1.2)) * (1 + Math.sin(t * 2.3) * 0.08));
  e.nuvem.rotation.set(Math.sin(t * 0.7) * 0.6, t * 0.4, Math.cos(t * 0.5) * 0.4);
  e.poeira.rotation.y = -t * 0.3;
  e.poeira.rotation.x = Math.sin(t * 0.4) * 0.3;
  mostrar(e.lblC, fase(t, 0.6, 0.6));
  mostrar(e.lblI, fase(t, 1.0, 0.6));
}

/* ================= 4. rigor proporcional ao risco ================= */

const NIVEIS = [
  { nome: "protótipo", altura: 0.6, aneis: 1 },
  { nome: "produto", altura: 1.6, aneis: 2 },
  { nome: "missão crítica", altura: 2.8, aneis: 3 },
];

function cenaRisco() {
  const g = new T.Group();
  const niveis = NIVEIS.map((n, i) => {
    const grupo = new T.Group();
    grupo.position.x = (i - 1) * 4.4;
    const base = malha(new T.BoxGeometry(3.4, n.altura, 3.4), MAT.plastico);
    base.position.y = n.altura / 2;
    const nucleo = nucleoAzul(0.55);
    nucleo.position.y = n.altura + 1.2;
    const aneis = [];
    for (let k = 0; k < n.aneis; k++) {
      const cor = k === n.aneis - 1 ? COR.laranja : COR.cinza;
      const anel = malha(new T.TorusGeometry(0.9 + k * 0.38, 0.07, 12, 80), vidro(cor, { emissive: cor, emissiveIntensity: 0.15 }));
      anel.position.y = nucleo.position.y;
      aneis.push(anel);
      grupo.add(anel);
    }
    const lbl = rotulo(n.nome, { tam: 50, pilula: true, altura: 0.56, cor: i === 2 ? HEX.laranja : HEX.ink });
    lbl.position.y = n.altura + 3.2;
    grupo.add(base, nucleo, lbl);
    g.add(grupo);
    return { base, nucleo, aneis, lbl, altura: n.altura };
  });
  return {
    grupo: g,
    cameras: { risco: { pos: [0, 8, 25], alvo: [0, 2.8, 0], lado: 0.27 } },
    atualizar: (t) => niveis.forEach((n, i) => atualizarNivel(n, i, t)),
  };
}

function atualizarNivel(n, i, t) {
  const t0 = 0.3 + i * 0.6;
  const sobe = saida(fase(t, t0, 1));
  n.base.scale.set(1, Math.max(sobe, 1e-4), 1);
  n.base.position.y = (n.altura * sobe) / 2;
  escala(n.nucleo, elastico(fase(t, t0 + 0.7, 1)));
  n.aneis.forEach((a, k) => {
    escala(a, elastico(fase(t, t0 + 1 + k * 0.35, 1)));
    a.rotation.set(1.2 + k * 0.5 + Math.sin(t * 0.7 + k) * 0.15, t * (0.4 + k * 0.2), 0);
  });
  mostrar(n.lbl, fase(t, t0 + 0.9, 0.6));
}

/* ================= 5. o harness também precisa de manutenção ================= */

const LADO_JARDIM = 6;

function papelSensor(i) {
  if ([7, 22].includes(i)) return "cego";
  if ([15, 28].includes(i)) return "ruidoso";
  return "ok";
}

function cenaManutencao() {
  const g = new T.Group();
  const sensores = [];
  for (let i = 0; i < LADO_JARDIM * LADO_JARDIM; i++) {
    const mat = vidro(COR.verde, { emissive: COR.verde, emissiveIntensity: 0.15 });
    const m = malha(new T.CylinderGeometry(0.32, 0.38, 1.4, 20), mat);
    const x = (i % LADO_JARDIM) - (LADO_JARDIM - 1) / 2;
    const z = Math.floor(i / LADO_JARDIM) - (LADO_JARDIM - 1) / 2;
    m.position.set(x * 1.35, 0.7, z * 1.35);
    sensores.push({ m, mat, papel: papelSensor(i), i });
    g.add(m);
  }
  const base = pedestal(5.6, 0.2);
  const lblC = rotulo("nunca dispara", { tam: 46, pilula: true, altura: 0.5, cor: HEX.mute });
  lblC.position.set(-2.6, 3.2, -1);
  const lblR = rotulo("alarme falso", { tam: 46, pilula: true, altura: 0.5, cor: HEX.vermelho });
  lblR.position.set(2.6, 3.4, 1.2);
  g.add(base, lblC, lblR);
  const e = { sensores, lblC, lblR };
  return {
    grupo: g,
    cameras: { manutencao: { pos: [3, 12, 17], alvo: [0, 0.8, 0], lado: 0.28 } },
    atualizar: (t) => atualizarManutencao(e, t),
  };
}

/* Os cegos ficam cinza e são retirados; os ruidosos piscam em vermelho e são consertados. */
function atualizarManutencao(e, t) {
  e.sensores.forEach((s) => {
    const nasce = elastico(fase(t, 0.2 + s.i * 0.03, 0.8));
    let k = nasce;
    s.mat.color.copy(C.verde);
    if (s.papel === "cego") {
      s.mat.color.lerp(C.cinza, fase(t, 2, 0.8));
      k *= 1 - saida(fase(t, 4.6, 0.8));
    }
    if (s.papel === "ruidoso") {
      const pisca = t > 2.2 && t < 5 ? (Math.sin(t * 9) + 1) / 2 : 0;
      s.mat.color.lerp(C.vermelho, pisca);
    }
    s.mat.emissive.copy(s.mat.color);
    escala(s.m, k);
  });
  mostrar(e.lblC, fase(t, 2.2, 0.5) * (1 - fase(t, 5.4, 0.5)));
  mostrar(e.lblR, fase(t, 2.6, 0.5) * (1 - fase(t, 5.4, 0.5)));
}

/* ================= 6. o ciclo de aprender ================= */

const ETAPAS_APRENDER = ["medir", "planejar", "ensinar", "praticar"];
const R_CICLO = 4.2;

function cenaCiclo() {
  const g = new T.Group();
  const trilho = malha(new T.TorusGeometry(R_CICLO, 0.08, 12, 160), MAT.plastico);
  trilho.rotation.x = Math.PI / 2;
  trilho.position.y = 1;
  const estacoes = ETAPAS_APRENDER.map((nome, i) => {
    const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
    const mat = vidro(COR.branco);
    const m = malha(new T.CylinderGeometry(0.75, 0.85, 0.7, 40), mat);
    m.position.set(Math.cos(a) * R_CICLO, 0.6, Math.sin(a) * R_CICLO);
    const lbl = rotulo(nome, { tam: 54, pilula: true, altura: 0.6, cor: i === 2 ? HEX.laranja : HEX.ink });
    lbl.position.set(m.position.x * 1.05, 2.2, m.position.z * 1.05);
    g.add(m, lbl);
    return { m, mat, lbl, a };
  });
  const pulso = malha(new T.SphereGeometry(0.32, 24, 16), luz(COR.laranja, 0.7));
  const brilhoPulso = halo(COR.laranja, 2.2, 0.5);
  pulso.add(brilhoPulso);
  const cristal = malha(new T.OctahedronGeometry(1, 0), vidro(COR.azul, { emissive: COR.azul, emissiveIntensity: 0.25 }));
  cristal.position.y = 2.4;
  g.add(pedestal(5.4, 0.2), trilho, pulso, cristal, halo(COR.azul, 5, 0.3));
  const e = { estacoes, pulso, cristal };
  return {
    grupo: g,
    cameras: {
      ciclo: { pos: [0, 10, 18], alvo: [0, 1.4, 0], lado: 0.27 },
      ensinar: { pos: [4, 6, 16], alvo: [0, 1.4, 1.6], lado: 0.27 },
    },
    atualizar: (t) => atualizarCiclo(e, t),
  };
}

/* O pulso percorre as quatro etapas; a cada volta o cristal (o entendimento) cresce. */
function atualizarCiclo(e, t) {
  const volta = Math.max(t - 1, 0) / 6;
  const a = (volta % 1) * Math.PI * 2 - Math.PI / 2;
  e.pulso.visible = t > 1;
  e.pulso.position.set(Math.cos(a) * R_CICLO, 1.2, Math.sin(a) * R_CICLO);
  e.estacoes.forEach((s, i) => {
    escala(s.m, elastico(fase(t, 0.2 + i * 0.15, 0.9)));
    mostrar(s.lbl, fase(t, 0.5 + i * 0.15, 0.5));
    const perto = Math.abs(((volta * 4 - i + 4.5) % 4) - 0.5);
    const aceso = t > 1 ? clamp(1 - perto * 2.5) : 0;
    s.mat.color.copy(C.branco).lerp(C.laranja, aceso * 0.8);
    s.m.position.y = 0.6 + aceso * 0.15;
  });
  const tamanho = 0.5 + Math.min(Math.floor(volta), 4) * 0.18 + elastico(fase(t, 0.4, 1.2)) * 0.2;
  escala(e.cristal, tamanho);
  e.cristal.rotation.y = t * 0.5;
}

/* ================= 7. o mapa do que você sabe ================= */

const NIVEIS_GRAFO = [5, 6, 6, 5, 3, 1];
const FRONTEIRA = 3;
const CAMINHO = [[3, 1], [4, 1], [5, 0]];

function montarNos(g, rnd) {
  const nos = [];
  NIVEIS_GRAFO.forEach((n, nivel) => {
    for (let k = 0; k < n; k++) {
      const x = (k - (n - 1) / 2) * 1.35 + (rnd() - 0.5) * 0.3;
      const z = (rnd() - 0.5) * 2.2;
      const mat = vidro(COR.branco);
      const raio = nivel === NIVEIS_GRAFO.length - 1 ? 0.55 : 0.32;
      const m = malha(new T.SphereGeometry(raio, 24, 16), mat);
      m.position.set(x, 0.8 + nivel * 1.25, z);
      g.add(m);
      nos.push({ m, mat, nivel, k });
    }
  });
  return nos;
}

function ligarNos(g, nos, rnd) {
  const pontosLinha = [];
  nos.forEach((no) => {
    if (no.nivel === 0) return;
    const abaixo = nos.filter((o) => o.nivel === no.nivel - 1);
    const pais = [abaixo[Math.floor(rnd() * abaixo.length)], abaixo[Math.min(no.k, abaixo.length - 1)]];
    pais.forEach((p) => pontosLinha.push(p.m.position.clone(), no.m.position.clone()));
  });
  const geo = new T.BufferGeometry().setFromPoints(pontosLinha);
  const linhas = new T.LineSegments(geo, new T.LineBasicMaterial({ color: COR.cinza, transparent: true, opacity: 0.7 }));
  g.add(linhas);
  return linhas;
}

function cenaGrafo() {
  const g = new T.Group();
  const rnd = aleatorio(53);
  const nos = montarNos(g, rnd);
  const linhas = ligarNos(g, nos, rnd);
  const objetivo = nos[nos.length - 1];
  const caminho = CAMINHO.map(([nivel, k]) => nos.find((n) => n.nivel === nivel && n.k === k));
  const lblSabe = rotulo("você já sabe", { cor: HEX.azul, tam: 48, pilula: true, altura: 0.52 });
  lblSabe.position.set(5.2, 1.4, 0);
  const lblFront = rotulo("fronteira", { cor: HEX.laranja, tam: 48, pilula: true, altura: 0.52 });
  lblFront.position.set(5.2, 0.8 + FRONTEIRA * 1.25, 0);
  const lblObj = rotulo("objetivo", { tam: 48, pilula: true, altura: 0.52 });
  lblObj.position.set(0, objetivo.m.position.y + 1.1, 0);
  g.add(lblSabe, lblFront, lblObj);
  const e = { nos, linhas, objetivo, caminho, lblSabe, lblFront, lblObj, tPlano: null };
  return {
    grupo: g,
    cameras: {
      medir: { pos: [0, 5, 21], alvo: [1.2, 3.8, 0], lado: 0.27 },
      planejar: { pos: [-4, 9, 19], alvo: [1.2, 4.2, 0], lado: 0.27 },
    },
    atualizar: (t, nome) => atualizarGrafo(e, t, nome),
  };
}

/* Medir: os níveis acendem de baixo para cima até a fronteira.
   Planejar: o caminho da fronteira até o objetivo acende em sequência. */
function atualizarGrafo(e, t, nome) {
  if (nome === "planejar" && e.tPlano === null) e.tPlano = t;
  if (nome !== "planejar") e.tPlano = null;
  const tp = e.tPlano === null ? -1 : estatico ? 60 : t - e.tPlano;
  e.nos.forEach((no) => {
    escala(no.m, elastico(fase(t, 0.2 + no.nivel * 0.25 + no.k * 0.04, 0.8)));
    no.mat.color.copy(C.branco);
    if (no.nivel < FRONTEIRA) no.mat.color.lerp(C.azul, fase(t, 1.4 + no.nivel * 0.5, 0.5) * 0.85);
    if (no.nivel === FRONTEIRA) no.mat.color.lerp(C.laranja, fase(t, 3, 0.5) * 0.35);
    no.mat.emissive.copy(no.mat.color).multiplyScalar(0.15);
  });
  e.caminho.forEach((no, i) => {
    no.mat.color.lerp(C.laranja, fase(tp, 0.6 + i * 0.6, 0.4));
    no.mat.emissive.copy(no.mat.color).multiplyScalar(0.3);
  });
  e.objetivo.mat.color.lerp(C.ouro, tp < 0 ? 0.6 : 1);
  e.objetivo.mat.emissive.copy(C.ouro).multiplyScalar(0.25);
  mostrar(e.lblSabe, fase(t, 1.8, 0.5));
  mostrar(e.lblFront, fase(t, 3, 0.5));
  mostrar(e.lblObj, fase(t, 1, 0.5));
}

/* ================= 8. a rubrica é um sensor ================= */

const CRITERIOS = ["fontes", "roda", "uso de IA"];
const TRABALHOS = 5;
const FALHAS = new Set(["0-3", "1-1", "2-4"]);

function cenaRubrica() {
  const g = new T.Group();
  const quadro = malha(new T.BoxGeometry(9.4, 5.2, 0.3), MAT.plastico);
  quadro.position.set(0.6, 2.9, -0.4);
  const celulas = [];
  CRITERIOS.forEach((nome, linha) => {
    const lbl = rotulo(nome, { tam: 44, fonte: MONO, altura: 0.48 });
    lbl.position.set(-2.9, 4.3 - linha * 1.4, 0);
    g.add(lbl);
    for (let col = 0; col < TRABALHOS; col++) {
      const mat = vidro(COR.branco);
      const m = malha(new T.BoxGeometry(0.9, 0.9, 0.3), mat);
      m.position.set(-0.9 + col * 1.25, 4.3 - linha * 1.4, 0);
      celulas.push({ m, mat, col, linha, falha: FALHAS.has(`${linha}-${col}`) });
      g.add(m);
    }
  });
  const barra = malha(new T.BoxGeometry(0.12, 4.8, 0.6), luz(COR.laranja, 0.8), false);
  barra.position.set(-1.6, 2.9, 0.2);
  g.add(quadro, barra);
  const e = { celulas, barra };
  return {
    grupo: g,
    cameras: { rubrica: { pos: [3, 4.5, 17], alvo: [0.8, 2.9, 0], lado: 0.27 } },
    atualizar: (t) => atualizarRubrica(e, t),
  };
}

/* A barra laranja varre os trabalhos; cada critério acende verde ou vermelho. */
function atualizarRubrica(e, t) {
  const varre = fase(t, 1.2, 3.6);
  const xBarra = lerp(-1.6, -0.9 + TRABALHOS * 1.25, varre);
  e.barra.visible = varre > 0 && varre < 1;
  e.barra.position.x = xBarra;
  e.celulas.forEach((c) => {
    escala(c.m, elastico(fase(t, 0.2 + c.col * 0.08 + c.linha * 0.1, 0.8)));
    const conferido = xBarra > c.m.position.x ? 1 : 0;
    c.mat.color.copy(C.branco).lerp(c.falha ? C.vermelho : C.verde, conferido * 0.85);
    c.mat.emissive.copy(c.mat.color).multiplyScalar(0.12 * conferido);
  });
}

/* ================= 9. entrega com portões ================= */

const PORTOES_ENTREGA = ["formato", "fontes", "testes"];
const N_ENTREGAS = 4;
const DUR_ENTREGA = 6;

function criarPortaoEntrega(nome, x) {
  const grupo = new T.Group();
  grupo.position.x = x;
  const mat = vidro(COR.branco, { transparent: true, opacity: 0.9 });
  const arco = malha(new T.TorusGeometry(1.3, 0.12, 16, 64, Math.PI), mat);
  arco.position.y = 0.2;
  arco.rotation.y = Math.PI / 2;
  const lbl = rotulo(nome, { tam: 46, fonte: MONO, pilula: true, altura: 0.5 });
  lbl.position.y = 2.2;
  grupo.add(arco, lbl);
  return { grupo, mat, lbl };
}

function cenaEntrega() {
  const g = new T.Group();
  const pista = malha(new T.BoxGeometry(14, 0.16, 2), MAT.branco);
  pista.position.y = 0.08;
  g.add(pista);
  const portoes = PORTOES_ENTREGA.map((nome, i) => {
    const p = criarPortaoEntrega(nome, -3.2 + i * 3.4);
    g.add(p.grupo);
    return p;
  });
  const entregas = [];
  for (let i = 0; i < N_ENTREGAS; i++) {
    const mat = vidro(COR.branco);
    const m = malha(new T.BoxGeometry(0.8, 0.12, 1.05), mat);
    m.add(malha(new T.BoxGeometry(0.6, 0.02, 0.06), MAT.escuro, false));
    m.children[0].position.y = 0.07;
    entregas.push({ m, mat, i, volta: i === 1 });
    g.add(m);
  }
  const mesa = malha(new T.BoxGeometry(1.8, 0.9, 1.8), MAT.plastico);
  mesa.position.set(6.4, 0.45, 0);
  const lblProf = rotulo("professor", { tam: 46, pilula: true, altura: 0.5 });
  lblProf.position.set(6.4, 2.2, 0);
  g.add(mesa, lblProf);
  const e = { portoes, entregas, lblProf };
  return {
    grupo: g,
    cameras: {
      entrega: { pos: [2, 8, 21], alvo: [1.2, 0.8, 0], lado: 0.27 },
      aluno: { pos: [-11, 5.5, 12], alvo: [0.5, 1, 0], lado: 0.27 },
    },
    atualizar: (t) => atualizarEntrega(e, t),
  };
}

function posEntrega(d, idade) {
  const k = clamp(idade / DUR_ENTREGA);
  if (!d.volta) return { x: lerp(-6.6, 6.4, k), ruim: false, k };
  /* A entrega com falha bate no portão "fontes", volta, é corrigida e passa. */
  const xFalha = 0.2;
  if (k < 0.4) return { x: lerp(-6.6, xFalha, k / 0.4), ruim: k > 0.36, k };
  if (k < 0.55) return { x: lerp(xFalha, -4.6, (k - 0.4) / 0.15), ruim: true, k };
  return { x: lerp(-4.6, 6.4, (k - 0.55) / 0.45), ruim: false, k };
}

function atualizarEntrega(e, t) {
  e.portoes.forEach((p, i) => mostrar(p.lbl, fase(t, 0.3 + i * 0.2, 0.5)));
  mostrar(e.lblProf, fase(t, 0.9, 0.5));
  let alarme = 0;
  e.entregas.forEach((d) => {
    const idade = ciclo(t - d.i * 1.6, DUR_ENTREGA * (d.volta ? 1.6 : 1) + 1.5) * (d.volta ? 1 / 1.6 : 1);
    const p = posEntrega(d, idade);
    d.m.visible = p.k > 0 && p.k < 1;
    d.m.position.set(p.x, 0.3 + Math.sin(p.k * Math.PI * 6) * 0.04, 0);
    d.m.rotation.y = p.k * 0.6;
    d.mat.color.copy(p.ruim ? C.vermelho : C.branco);
    if (!p.ruim && p.x > 3.6) d.mat.color.copy(C.verde);
    if (p.ruim) alarme = 1;
  });
  e.portoes[1].mat.color.copy(C.branco).lerp(C.vermelho, alarme * 0.8);
}

/* ================= 10. resultado que se refaz sozinho ================= */

const ALTURAS = [1.4, 2.6, 2.1, 3.4, 2.9, 4.1];

function cenaPesquisa() {
  const g = new T.Group();
  const placa = malha(new T.BoxGeometry(9.6, 0.24, 4.4), MAT.plastico);
  placa.position.y = 0.12;
  g.add(placa);
  const barras = ALTURAS.map((h, i) => {
    const mat = vidro(i === ALTURAS.length - 1 ? COR.laranja : COR.azul, { emissive: COR.azul, emissiveIntensity: 0.08 });
    const m = malha(new T.BoxGeometry(0.9, 1, 0.9), mat);
    m.position.set(-3.6 + i * 1.45, 0.24, 0);
    const fantasma = new T.Mesh(new T.BoxGeometry(0.98, h, 0.98), new T.MeshBasicMaterial({ color: COR.ink, wireframe: true, transparent: true, opacity: 0.35 }));
    fantasma.position.set(m.position.x, 0.24 + h / 2, 0);
    g.add(m, fantasma);
    return { m, mat, h, fantasma };
  });
  const selo = malha(new T.TorusGeometry(0.9, 0.12, 16, 64), luz(COR.verde, 0.5));
  selo.position.set(4.6, 5, 0);
  const lblRun = rotulo("execução 1", { tam: 46, fonte: MONO, pilula: true, altura: 0.5 });
  lblRun.position.set(-3.2, 5.2, 0);
  const lblOk = rotulo("mesmos números", { cor: HEX.verde, tam: 46, pilula: true, altura: 0.5 });
  lblOk.position.set(2.2, 6.4, 0);
  g.add(selo, lblRun, lblOk);
  const e = { barras, selo, lblRun, lblOk, rotuloAtual: 1 };
  return {
    grupo: g,
    cameras: { pesquisa: { pos: [1, 7, 18], alvo: [0.6, 2.6, 0], lado: 0.27 } },
    atualizar: (t) => atualizarPesquisa(e, t),
  };
}

function trocarRotuloExecucao(e, n) {
  if (e.rotuloAtual === n) return;
  e.rotuloAtual = n;
  const novo = rotulo(`execução ${n}`, { tam: 46, fonte: MONO, pilula: true, altura: 0.5 });
  e.lblRun.material.map.dispose();
  e.lblRun.material.map = novo.material.map;
  e.lblRun.scale.copy(novo.scale);
}

/* As barras sobem, descem e sobem de novo até exatamente o mesmo contorno: o resultado se reproduz. */
function atualizarPesquisa(e, t) {
  const segunda = t > 3.4;
  trocarRotuloExecucao(e, segunda ? 2 : 1);
  e.barras.forEach((b, i) => {
    const t0 = (segunda ? 3.6 : 0.4) + i * 0.15;
    const desce = segunda ? 1 : 1 - fase(t, 2.8, 0.5);
    const k = saida(fase(t, t0, 1)) * desce;
    const h = Math.max(b.h * k, 1e-3);
    b.m.scale.y = h;
    b.m.position.y = 0.24 + h / 2;
    b.fantasma.visible = t > 2.6;
  });
  escala(e.selo, elastico(fase(t, 5.2, 1)));
  e.selo.rotation.y = t * 0.8;
  mostrar(e.lblRun, fase(t, 0.3, 0.5));
  mostrar(e.lblOk, fase(t, 5.4, 0.5));
}

/* ================= 11. pipeline de dados ================= */

const N_REGISTROS = 26;
const DUR_REGISTRO = 6;
const X_CHECAGEM = 0;

function cenaDados() {
  const g = new T.Group();
  const esteira = malha(new T.BoxGeometry(11, 0.2, 1.6), MAT.escuro);
  esteira.position.set(0.5, 0.1, 0);
  const portal = malha(new T.TorusGeometry(1.2, 0.14, 16, 72), luz(COR.laranja, 0.5));
  portal.rotation.y = Math.PI / 2;
  portal.position.set(X_CHECAGEM, 1.1, 0);
  const armazem = malha(new T.CylinderGeometry(1.4, 1.4, 2.4, 48), vidro(COR.azul, { transparent: true, opacity: 0.35 }));
  armazem.position.set(7, 1.2, 0);
  const nivel = malha(new T.CylinderGeometry(1.3, 1.3, 1, 48), vidro(COR.azul, { emissive: COR.azul, emissiveIntensity: 0.2 }));
  nivel.position.set(7, 0.1, 0);
  const quarentena = malha(new T.BoxGeometry(2, 1, 2), vidro(COR.vermelho, { transparent: true, opacity: 0.35 }));
  quarentena.position.set(1.6, 0.5, 3.4);
  const rnd = aleatorio(71);
  const registros = [];
  const instancias = new T.InstancedMesh(new T.SphereGeometry(0.24, 16, 12), new T.MeshStandardMaterial({ roughness: 0.35 }), N_REGISTROS);
  instancias.castShadow = true;
  for (let i = 0; i < N_REGISTROS; i++) registros.push({ ruim: rnd() < 0.22, atraso: i * (DUR_REGISTRO / N_REGISTROS) });
  const lblQ = rotulo("quarentena", { cor: HEX.vermelho, tam: 46, pilula: true, altura: 0.5 });
  lblQ.position.set(1.6, 1.9, 3.4);
  const lblP = rotulo("painel", { cor: HEX.azul, tam: 46, pilula: true, altura: 0.5 });
  lblP.position.set(7, 3.2, 0);
  g.add(esteira, portal, armazem, nivel, quarentena, instancias, lblQ, lblP);
  const e = { registros, instancias, nivel, lblQ, lblP };
  return {
    grupo: g,
    cameras: { dados: { pos: [2, 11, 22], alvo: [1.6, 2.2, 1], lado: 0.27 } },
    atualizar: (t) => atualizarDados(e, t),
  };
}

function posRegistro(r, idade) {
  const k = idade / DUR_REGISTRO;
  const x = lerp(-4.8, 7, k);
  if (!r.ruim || x < X_CHECAGEM) return [x, 0.45, 0];
  /* Depois da checagem, o registro reprovado cai na quarentena. */
  const d = clamp((x - X_CHECAGEM) / 1.6);
  return [lerp(X_CHECAGEM, 1.6, d), 0.45 + Math.sin(d * Math.PI) * 0.8 - d * 0.1, lerp(0, 3.4, d)];
}

function atualizarDados(e, t) {
  e.registros.forEach((r, i) => {
    const idade = ciclo(t - r.atraso, DUR_REGISTRO);
    const [x, y, z] = posRegistro(r, idade);
    colocar(e.instancias, i, [x, y, z], t > r.atraso * 0.3 ? 1 : 0);
    const passou = x > X_CHECAGEM;
    e.instancias.setColorAt(i, tmpCor.copy(passou ? (r.ruim ? C.vermelho : C.verde) : C.cinza));
  });
  e.instancias.instanceMatrix.needsUpdate = true;
  e.instancias.instanceColor.needsUpdate = true;
  const enche = 0.15 + saida(fase(t, 1, 10)) * 1.9;
  e.nivel.scale.y = enche;
  e.nivel.position.y = 0.05 + enche / 2;
  mostrar(e.lblQ, fase(t, 1.5, 0.5));
  mostrar(e.lblP, fase(t, 0.8, 0.5));
}

/* Cada fábrica e os nomes de câmera que ela atende. As maquetes são montadas sob demanda:
   a do slide atual na hora, e as demais aos poucos, quando o navegador fica ocioso. */
const FABRICAS = [
  [cenaNucleo, ["capa", "fim"]], [cenaSensores, ["sensores"]], [cenaTipos, ["tipos"]], [cenaRisco, ["risco"]],
  [cenaManutencao, ["manutencao"]], [cenaCiclo, ["ciclo", "ensinar"]], [cenaGrafo, ["medir", "planejar"]],
  [cenaRubrica, ["rubrica"]], [cenaEntrega, ["entrega", "aluno"]], [cenaPesquisa, ["pesquisa"]], [cenaDados, ["dados"]],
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
