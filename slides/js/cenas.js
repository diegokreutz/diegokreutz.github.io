/* Cenas 3D da apresentação de Diego Kreutz (three.js r158).
   Um único mundo com uma maquete por slide; a câmera voa de uma para outra.
   Cada cena calcula o próprio estado a partir do tempo desde que foi ativada:
   voltar a um slide reinicia a animação, e o modo reduzido mostra o quadro final.
   ?quadro=8 congela todas as cenas no instante 8 s (inspeção e impressão). */
{
  /* O three.js é carregado depois da primeira pintura, para o texto aparecer na hora. */
  let T = null;
  const canvas = document.getElementById("cena3d");
  const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const quadroFixo = Number(new URLSearchParams(location.search).get("quadro")) || 0;
  const estatico = reduzido || quadroFixo > 0;
  const ESPACO = 170;
  const COR = {
    ink: 0x00153c,
    azul: 0x2560ff,
    azulClaro: 0x8fb0ff,
    vermelho: 0xe0332e,
    ambar: 0xf2a114,
    verde: 0x00a86b,
    branco: 0xf3f5fa,
    cinza: 0xc3cad8,
  };

  /* ================= utilidades ================= */

  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
  const fase = (t, inicio, dur) => clamp((t - inicio) / dur);
  const saida = (k) => 1 - (1 - k) ** 3;
  const suave = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
  const lerp = (a, b, k) => a + (b - a) * k;

  const elastico = (k) => {
    if (k <= 0 || k >= 1) return clamp(k);
    return 2 ** (-10 * k) * Math.sin(((k * 10 - 0.75) * 2 * Math.PI) / 3) + 1;
  };

  const quique = (k) => {
    const n = 7.5625;
    const d = 2.75;
    if (k < 1 / d) return n * k * k;
    if (k < 2 / d) return n * (k - 1.5 / d) ** 2 + 0.75;
    if (k < 2.5 / d) return n * (k - 2.25 / d) ** 2 + 0.9375;
    return n * (k - 2.625 / d) ** 2 + 0.984375;
  };

  const aleatorio = (semente) => {
    let a = semente >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* Ponto de entrada: só monta o mundo se o three.js e o canvas existirem. */
  const montarMundo = () => {
    const tmpObj = new T.Object3D();
    const tmpCor = new T.Color();
    const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

    /* ---------- renderizador, estúdio e luz ---------- */

    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const mundo = new T.Scene();
    mundo.background = new T.Color(0xffffff);
    mundo.fog = new T.Fog(0xffffff, 46, 110);
    const camera = new T.PerspectiveCamera(40, 16 / 9, 0.1, 400);

    const estudio = () => {
      const sala = new T.Scene();
      sala.add(new T.Mesh(new T.BoxGeometry(40, 20, 40), new T.MeshBasicMaterial({ color: 0xc9d1df, side: T.BackSide })));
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
    };
    mundo.environment = estudio();

    const sol = new T.DirectionalLight(0xffffff, 2.4);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
    sol.shadow.bias = -0.0004;
    sol.shadow.normalBias = 0.02;
    sol.shadow.radius = 5;
    mundo.add(sol, sol.target);
    mundo.add(new T.HemisphereLight(0xffffff, 0xdfe5f0, 0.4));

    const chao = new T.Mesh(new T.PlaneGeometry(4000, 400), new T.ShadowMaterial({ opacity: 0.15 }));
    chao.rotation.x = -Math.PI / 2;
    chao.receiveShadow = true;
    mundo.add(chao);

    /* ---------- materiais e peças ---------- */

    const plastico = (cor) => new T.MeshPhysicalMaterial({
      color: cor, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25, envMapIntensity: 0.9,
    });
    const MAT = {
      branco: plastico(0xffffff),
      base: new T.MeshStandardMaterial({ color: 0xf2f5fa, roughness: 0.85, envMapIntensity: 0.8 }),
      escuro: new T.MeshStandardMaterial({ color: 0x1a2335, roughness: 0.38, metalness: 0.3 }),
      metal: new T.MeshStandardMaterial({ color: 0xd0d6e0, roughness: 0.22, metalness: 0.95 }),
      ouro: new T.MeshStandardMaterial({ color: 0xf0b429, roughness: 0.26, metalness: 1, envMapIntensity: 1.25 }),
    };

    const malha = (geo, mat) => {
      const m = new T.Mesh(geo, mat);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    };

    const multiplas = (geo, mat, n) => {
      const m = new T.InstancedMesh(geo, mat, n);
      m.castShadow = true;
      m.receiveShadow = true;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      return m;
    };

    /* Posiciona a instância i; escala pode ser número ou Vector3. */
    const colocar = (inst, i, pos, escala = 1, rotY = 0) => {
      tmpObj.position.copy(pos);
      tmpObj.rotation.set(0, rotY, 0);
      if (typeof escala === "number") tmpObj.scale.setScalar(Math.max(escala, 1e-4));
      else tmpObj.scale.set(Math.max(escala.x, 1e-4), Math.max(escala.y, 1e-4), Math.max(escala.z, 1e-4));
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    };

    const pintar = (inst, cores) => {
      cores.forEach((c, i) => inst.setColorAt(i, tmpCor.set(c)));
      inst.instanceColor.needsUpdate = true;
    };

    const texturaBrilho = () => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const x = c.getContext("2d");
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.25, "rgba(255,255,255,0.75)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      return tex;
    };
    const BRILHO = texturaBrilho();

    const halo = (cor, tamanho, opacidade = 0.7) => {
      const s = new T.Sprite(new T.SpriteMaterial({
        map: BRILHO, color: cor, transparent: true, opacity: opacidade, depthWrite: false,
      }));
      s.scale.setScalar(tamanho);
      return s;
    };

    /* Rótulo em 3D: texto em JetBrains Mono sobre fundo branco, sempre de frente para a câmera.
       O texto pode ter uma versão por idioma ({ en, pt, es }); a troca de idioma redesenha a textura. */
    const traduziveis = [];
    const texturaRotulo = (texto, cor) => {
      const c = document.createElement("canvas");
      const x = c.getContext("2d");
      const fonte = '700 60px "JetBrains Mono", monospace';
      x.font = fonte;
      const w = Math.ceil(x.measureText(texto).width) + 56;
      c.width = w;
      c.height = 100;
      x.fillStyle = "rgba(255,255,255,0.92)";
      x.beginPath();
      x.roundRect(0, 0, w, 100, 18);
      x.fill();
      x.font = fonte;
      x.fillStyle = cor;
      x.textBaseline = "middle";
      x.fillText(texto, 28, 54);
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 8;
      return tex;
    };

    const desenharRotulo = (r) => {
      const idioma = document.documentElement.lang.slice(0, 2);
      const texto = typeof r.textos === "string" ? r.textos : r.textos[idioma] || r.textos.en;
      const tex = texturaRotulo(texto, r.cor);
      if (r.s.material.map) r.s.material.map.dispose();
      r.s.material.map = tex;
      r.s.scale.set((r.altura * tex.image.width) / 100, r.altura, 1);
    };

    const rotulo = (textos, cor = "#00153c", altura = 0.8) => {
      const s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, fog: false }));
      s.renderOrder = 10;
      const r = { s, textos, cor, altura };
      desenharRotulo(r);
      if (typeof textos !== "string") traduziveis.push(r);
      return s;
    };

    const redesenharRotulos = () => traduziveis.forEach(desenharRotulo);

    const figura = (n) => ({
      corpo: multiplas(new T.CapsuleGeometry(0.26, 0.55, 6, 14), plastico(0xffffff), n),
      cabeca: multiplas(new T.SphereGeometry(0.23, 20, 14), plastico(0xffffff), n),
    });

    const colocarFigura = (fig, i, pos, escala, rotY) => {
      colocar(fig.corpo, i, v3(pos.x, pos.y + 0.55 * escala, pos.z), escala, rotY);
      colocar(fig.cabeca, i, v3(pos.x, pos.y + 1.3 * escala, pos.z), escala, rotY);
    };

    const ctx = {
      T, MAT, COR, v3, malha, multiplas, colocar, pintar, halo, rotulo, plastico, figura, colocarFigura, tmpObj, tmpCor,
    };
    return { renderer, mundo, camera, sol, ctx, redesenharRotulos };
  };

  /* ================= as maquetes ================= */

  /* 1 e 13. Rede distribuída: esfera de nós, enlaces e mensagens circulando. */
  const cenaRede = (ctx, g, acesos) => {
    const { T: Th, v3, COR: C } = ctx;
    const N = 72;
    const R = 5;
    const CY = 6.6;
    const rnd = aleatorio(acesos ? 31 : 7);
    const giro = new Th.Group();
    giro.position.y = CY;
    giro.rotation.x = 0.22;
    g.add(giro);

    const pts = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = i * 2.399963;
      pts.push(v3(Math.cos(th) * r * R, y * R, Math.sin(th) * r * R));
    }
    const azul = pts.map((_, i) => i % 6 === 0);
    const nos = ctx.multiplas(new Th.SphereGeometry(0.2, 24, 16), ctx.plastico(0xffffff), N);
    ctx.pintar(nos, azul.map((a) => (a ? C.azul : C.branco)));
    giro.add(nos);

    const pares = new Set();
    pts.forEach((p, i) => {
      const perto = pts.map((q, j) => [p.distanceTo(q), j]).sort((a, b) => a[0] - b[0]).slice(1, 4);
      perto.forEach(([, j]) => pares.add(i < j ? `${i}-${j}` : `${j}-${i}`));
    });
    const arestas = [...pares].map((k) => k.split("-").map(Number));
    const posLinhas = new Float32Array(arestas.length * 6);
    arestas.forEach(([a, b], i) => {
      posLinhas.set([pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z], i * 6);
    });
    const geoL = new Th.BufferGeometry();
    geoL.setAttribute("position", new Th.BufferAttribute(posLinhas, 3));
    const linhas = new Th.LineSegments(geoL, new Th.LineBasicMaterial({ color: C.azulClaro, transparent: true, opacity: 0 }));
    giro.add(linhas);

    const pacotes = Array.from({ length: acesos ? 40 : 26 }, () => {
      const s = ctx.halo(C.azul, 0.75, 0);
      giro.add(s);
      return { s, e: Math.floor(rnd() * arestas.length), v: 0.35 + rnd() * 0.5, f: rnd(), ida: rnd() < 0.5 };
    });

    const base = ctx.malha(new Th.CylinderGeometry(2.6, 2.9, 0.3, 64), ctx.MAT.base);
    base.position.y = 0.15;
    g.add(base);
    const brilho = ctx.halo(C.azulClaro, 9, 0.25);
    brilho.position.set(0, CY, -2);
    g.add(brilho);

    const pos = v3();
    const corAzul = new Th.Color(C.azul);
    const atualizar = (t) => {
      giro.rotation.y = t * 0.12;
      const expansao = 0.55 + 0.45 * saida(fase(t, 0.15, 1.7));
      for (let i = 0; i < N; i++) {
        const k = saida(fase(t, 0.15 + i * 0.012, 0.9));
        const pulso = azul[i] ? 1.5 + 0.25 * Math.sin(t * 3 + i) : 1;
        pos.copy(pts[i]).multiplyScalar(expansao);
        ctx.colocar(nos, i, pos, k * pulso);
        if (acesos) nos.setColorAt(i, ctx.tmpCor.set(C.branco).lerp(corAzul, fase(t, 1.2 + i * 0.03, 0.5)));
      }
      nos.instanceMatrix.needsUpdate = true;
      if (acesos) nos.instanceColor.needsUpdate = true;
      linhas.scale.setScalar(expansao);
      linhas.material.opacity = 0.55 * fase(t, 0.9, 1.2);
      const vis = fase(t, 1.6, 0.6);
      pacotes.forEach((p) => {
        const [a, b] = arestas[p.e];
        const u = (t * p.v + p.f) % 1;
        const [de, para] = p.ida ? [pts[a], pts[b]] : [pts[b], pts[a]];
        p.s.position.lerpVectors(de, para, u);
        p.s.material.opacity = 0.95 * vis * Math.sin(u * Math.PI);
      });
    };
    return { cam: [0.5, 8, 25], alvo: [0, 5.6, 0], atualizar };
  };

  /* 2. Trajetória: quatro pilares que sobem, ligados por um fio. */
  const cenaTrajetoria = (ctx, g) => {
    const { T: Th, v3, COR: C } = ctx;
    const xs = [[-5.4, 1.8], [-1.8, -0.8], [1.8, 1.4], [5.4, -1.1]];
    const hs = [2.2, 3.4, 4.6, 6.1];
    const nomes = [{ en: "LUXEMBOURG", pt: "LUXEMBURGO", es: "LUXEMBURGO" }, "MONASH", "UNIPAMPA", "CESeg/SBC"];
    const base = ctx.malha(new Th.BoxGeometry(15, 0.24, 7.5), ctx.MAT.base);
    base.position.y = 0.12;
    g.add(base);
    const pilares = xs.map(([x, z], i) => {
      const p = ctx.malha(new Th.CylinderGeometry(0.95, 1.05, 1, 48), ctx.MAT.branco);
      const topo = ctx.malha(new Th.SphereGeometry(0.55, 32, 20), ctx.plastico(i === 3 ? C.ambar : C.azul));
      const r = ctx.rotulo(nomes[i], i === 3 ? "#a86400" : "#1240c8", 0.72);
      p.position.set(x, 0, z);
      topo.position.set(x, 0, z);
      r.position.set(x, hs[i] + 1.75, z);
      g.add(p, topo, r);
      return { p, topo, r, h: hs[i] };
    });
    const curva = new Th.CatmullRomCurve3(xs.map(([x, z], i) => v3(x, hs[i] + 0.55, z)), false, "catmullrom", 0.4);
    const geoTubo = new Th.TubeGeometry(curva, 240, 0.07, 10);
    const tubo = new Th.Mesh(geoTubo, new Th.MeshBasicMaterial({ color: C.azul }));
    g.add(tubo);
    const total = geoTubo.index.count;

    const atualizar = (t) => {
      pilares.forEach((o, i) => {
        const k = elastico(fase(t, 0.3 + i * 0.45, 1.3));
        const h = Math.max(o.h * k, 0.001);
        o.p.scale.set(1, h, 1);
        o.p.position.y = 0.24 + h / 2;
        o.topo.position.y = 0.24 + h + 0.55;
        o.topo.scale.setScalar(Math.max(saida(fase(t, 0.6 + i * 0.45, 0.6)), 1e-4));
        o.r.material.opacity = fase(t, 1.1 + i * 0.45, 0.5);
      });
      const kt = suave(fase(t, 1.2, 2.2));
      geoTubo.setDrawRange(0, Math.floor((total * kt) / 6) * 6);
    };
    return { cam: [1, 9, 24], alvo: [0, 3.6, 0], atualizar };
  };

  /* 3. Números: uma cidade de blocos, cada um um artigo (azuis: periódicos). */
  const cenaNumeros = (ctx, g) => {
    const { T: Th, v3, COR: C } = ctx;
    const NX = 13;
    const NZ = 10;
    const N = NX * NZ;
    const rnd = aleatorio(11);
    const blocos = ctx.multiplas(new Th.BoxGeometry(1, 1, 1), ctx.plastico(0xffffff), N);
    const dados = Array.from({ length: N }, (_, i) => {
      const ix = i % NX;
      const iz = Math.floor(i / NX);
      const centro = 1 - Math.hypot(ix - NX / 2, iz - NZ / 2) / 8;
      return { x: (ix - (NX - 1) / 2) * 1.02, z: (iz - (NZ - 1) / 2) * 1.02, h: 0.4 + 3.2 * clamp(centro) * (0.45 + rnd() * 0.55), d: ix + iz, azul: false };
    });
    const ordem = dados.map((_, i) => i).sort(() => rnd() - 0.5).slice(0, 30);
    ordem.forEach((i) => {
      dados[i].azul = true;
    });
    ctx.pintar(blocos, dados.map((d) => (d.azul ? C.azul : C.branco)));
    const grade = new Th.Group();
    grade.add(blocos);
    grade.rotation.y = -0.5;
    g.add(grade);
    const pos = v3();
    const esc = v3();
    const atualizar = (t) => {
      dados.forEach((d, i) => {
        const k = quique(fase(t, 0.3 + d.d * 0.06, 1));
        esc.set(0.84, d.h, 0.84);
        pos.set(d.x, lerp(14, d.h / 2, k), d.z);
        ctx.colocar(blocos, i, pos, esc);
      });
      blocos.instanceMatrix.needsUpdate = true;
      grade.rotation.y = -0.5 + Math.sin(t * 0.25) * 0.12;
    };
    return { cam: [0, 14, 21], alvo: [0, 1.2, 0], atualizar };
  };

  /* 4. SDN: plano de controle replicado programando os switches. */
  const cenaSdn = (ctx, g) => {
    const { T: Th, v3, COR: C } = ctx;
    const NS = 8;
    const R = 5.6;
    const sw = ctx.multiplas(new Th.BoxGeometry(1.5, 0.6, 1.1), ctx.plastico(0xffffff), NS);
    const leds = ctx.multiplas(new Th.BoxGeometry(1.0, 0.08, 0.02), new Th.MeshBasicMaterial({ color: C.azul }), NS);
    const posSw = Array.from({ length: NS }, (_, i) => {
      const a = (i / NS) * Math.PI * 2;
      return { p: v3(Math.cos(a) * R, 0.3, Math.sin(a) * R * 0.8), rot: -a + Math.PI / 2 };
    });
    g.add(sw, leds);

    const plano = new Th.Group();
    const laje = ctx.malha(new Th.BoxGeometry(7, 0.3, 2.6), ctx.MAT.base);
    plano.add(laje);
    [-2.2, 0, 2.2].forEach((x) => {
      const c = ctx.malha(new Th.BoxGeometry(1.4, 1.8, 1.4), ctx.MAT.escuro);
      c.position.set(x, 1.05, 0);
      const faixa = new Th.Mesh(new Th.BoxGeometry(1.42, 0.12, 1.42), new Th.MeshBasicMaterial({ color: C.azul }));
      faixa.position.set(x, 1.3, 0);
      plano.add(c, faixa);
    });
    const rotCtrl = ctx.rotulo({ en: "CONTROLLER", pt: "CONTROLADOR", es: "CONTROLADOR" }, "#1240c8", 0.62);
    rotCtrl.position.set(0, 2.75, 0);
    plano.add(rotCtrl);
    g.add(plano);
    const ALTO = 7.4;

    const seg = [];
    posSw.forEach((s, i) => {
      const prox = posSw[(i + 1) % NS].p;
      seg.push(0, ALTO - 0.15, 0, s.p.x, 0.6, s.p.z, s.p.x, 0.6, s.p.z, prox.x, 0.6, prox.z);
    });
    const geoL = new Th.BufferGeometry();
    geoL.setAttribute("position", new Th.Float32BufferAttribute(seg, 3));
    const linhas = new Th.LineSegments(geoL, new Th.LineBasicMaterial({ color: C.azulClaro, transparent: true, opacity: 0 }));
    g.add(linhas);
    const topo = v3(0, ALTO - 0.15, 0);
    const pacotes = posSw.flatMap((s, i) => [
      { s: ctx.halo(C.azul, 0.7, 0), de: topo, para: s.p, f: i / NS },
      { s: ctx.halo(C.azulClaro, 0.6, 0), de: s.p, para: posSw[(i + 1) % NS].p, f: (i * 0.37) % 1 },
    ]);
    pacotes.forEach((p) => g.add(p.s));

    const pos = v3();
    const atualizar = (t) => {
      posSw.forEach((s, i) => {
        const k = elastico(fase(t, 0.2 + i * 0.08, 0.9));
        ctx.colocar(sw, i, s.p, k, s.rot);
        pos.copy(s.p).addScaledVector(v3(Math.sin(s.rot), 0, Math.cos(s.rot)), 0.56);
        ctx.colocar(leds, i, pos, k * (0.8 + 0.2 * Math.sin(t * 6 + i)), s.rot);
      });
      sw.instanceMatrix.needsUpdate = true;
      leds.instanceMatrix.needsUpdate = true;
      plano.position.y = lerp(ALTO + 7, ALTO, saida(fase(t, 0.7, 1.2)));
      linhas.material.opacity = 0.6 * fase(t, 1.6, 0.8);
      const vis = fase(t, 2.2, 0.6);
      pacotes.forEach((p) => {
        const u = (t * 0.45 + p.f) % 1;
        p.s.position.lerpVectors(p.de, p.para, u);
        p.s.position.y += 0.05;
        p.s.material.opacity = vis * Math.sin(u * Math.PI);
      });
    };
    return { cam: [-2, 9.5, 24], alvo: [-2, 3.8, 0], atualizar };
  };

  /* 5. Linhas de pesquisa: quatro satélites orbitando o núcleo "segurança". */
  const satelites = (ctx) => {
    const { T: Th, COR: C } = ctx;
    const cadeia = new Th.Group();
    [-0.7, 0, 0.7].forEach((x, i) => {
      const b = ctx.malha(new Th.BoxGeometry(0.55, 0.55, 0.55), ctx.plastico(C.ambar));
      b.position.set(x, 0, 0);
      b.rotation.set(0.3 * i, 0.4 * i, 0);
      cadeia.add(b);
    });
    const ico = ctx.malha(new Th.IcosahedronGeometry(0.85, 0), new Th.MeshPhysicalMaterial({ color: C.verde, roughness: 0.3, clearcoat: 0.6, flatShading: true }));
    return [
      { obj: ctx.malha(new Th.TorusKnotGeometry(0.62, 0.2, 160, 18), ctx.plastico(C.azul)), nome: { en: "AI", pt: "IA", es: "IA" }, cor: "#1240c8" },
      { obj: ctx.malha(new Th.OctahedronGeometry(0.9), ctx.plastico(C.vermelho)), nome: "MALWARE", cor: "#b3241f" },
      { obj: ico, nome: { en: "REPRODUCIBILITY", pt: "REPRODUTIBILIDADE", es: "REPRODUCIBILIDAD" }, cor: "#00754a" },
      { obj: cadeia, nome: "BLOCKCHAIN", cor: "#a86400" },
    ];
  };

  const cenaLinhas = (ctx, g) => {
    const { T: Th, COR: C } = ctx;
    const CY = 5.2;
    const R = 4.5;
    const nucleo = ctx.malha(new Th.SphereGeometry(1.45, 64, 40), new Th.MeshPhysicalMaterial({
      color: C.azul, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.1,
    }));
    nucleo.position.y = CY;
    const aura = ctx.halo(C.azulClaro, 7, 0.45);
    aura.position.y = CY;
    const anel = new Th.Mesh(new Th.TorusGeometry(R, 0.025, 8, 160), new Th.MeshBasicMaterial({ color: C.cinza }));
    anel.rotation.x = Math.PI / 2 - 0.18;
    anel.position.y = CY;
    const pedestal = ctx.malha(new Th.CylinderGeometry(1.2, 1.5, 0.4, 48), ctx.MAT.base);
    pedestal.position.y = 0.2;
    g.add(nucleo, aura, anel, pedestal);
    const sats = satelites(ctx).map((s) => {
      const r = ctx.rotulo(s.nome, s.cor, 0.55);
      g.add(s.obj, r);
      return { ...s, r };
    });
    const atualizar = (t) => {
      nucleo.scale.setScalar(Math.max(elastico(fase(t, 0, 1.3)), 1e-4));
      aura.material.opacity = 0.45 * fase(t, 0.3, 1);
      anel.scale.setScalar(Math.max(saida(fase(t, 0.3, 1.2)), 1e-4));
      sats.forEach((s, i) => {
        const k = saida(fase(t, 0.6 + i * 0.25, 0.9));
        const a = t * 0.32 + (i * Math.PI) / 2 + 0.4;
        s.obj.position.set(Math.cos(a) * R, CY + Math.sin(a) * R * 0.18, Math.sin(a) * R);
        s.obj.scale.setScalar(Math.max(k, 1e-4));
        s.obj.rotation.set(t * 0.7 + i, t * 0.9, 0);
        s.r.position.copy(s.obj.position).add(ctx.v3(0, 1.45, 0));
        s.r.material.opacity = fase(t, 1 + i * 0.25, 0.5);
      });
    };
    return { cam: [-2, 8.5, 25], alvo: [-2, 4.6, 0], atualizar };
  };

  /* 6. Dados abertos: mil cubos se juntam num bloco (vermelhos: malware). */
  const cenaDados = (ctx, g) => {
    const { T: Th, v3, COR: C } = ctx;
    const L = 10;
    const N = L * L * L;
    const rnd = aleatorio(23);
    const cubos = ctx.multiplas(new Th.BoxGeometry(0.47, 0.47, 0.47), ctx.plastico(0xffffff), N);
    const dados = Array.from({ length: N }, (_, i) => {
      const fim = v3((i % L) - (L - 1) / 2, Math.floor(i / (L * L)) - (L - 1) / 2, (Math.floor(i / L) % L) - (L - 1) / 2).multiplyScalar(0.54);
      const ini = v3(rnd() - 0.5, rnd() - 0.3, rnd() - 0.5).normalize().multiplyScalar(9 + rnd() * 9);
      const sorte = rnd();
      return { fim, ini, atraso: rnd() * 1.6, rx: rnd() * 6, ry: rnd() * 6, cor: sorte < 0.09 ? C.vermelho : sorte < 0.15 ? C.azul : C.branco };
    });
    ctx.pintar(cubos, dados.map((d) => d.cor));
    const bloco = new Th.Group();
    bloco.position.y = 3.6;
    bloco.add(cubos);
    const varredura = new Th.Mesh(new Th.BoxGeometry(6.6, 0.03, 6.6), new Th.MeshBasicMaterial({ color: C.azul, transparent: true, opacity: 0 }));
    bloco.add(varredura);
    g.add(bloco);
    const pos = v3();
    const atualizar = (t) => {
      dados.forEach((d, i) => {
        const k = suave(fase(t, 0.2 + d.atraso, 1.5));
        pos.lerpVectors(d.ini, d.fim, k);
        ctx.tmpObj.position.copy(pos);
        ctx.tmpObj.rotation.set(d.rx * (1 - k), d.ry * (1 - k), 0);
        ctx.tmpObj.scale.setScalar(0.4 + 0.6 * k);
        ctx.tmpObj.updateMatrix();
        cubos.setMatrixAt(i, ctx.tmpObj.matrix);
      });
      cubos.instanceMatrix.needsUpdate = true;
      bloco.rotation.y = 0.6 + t * 0.12;
      bloco.position.y = 3.6 + Math.sin(t * 1.2) * 0.12;
      varredura.material.opacity = 0.35 * fase(t, 3.6, 0.6);
      varredura.position.y = Math.sin(t * 1.4) * 2.9;
    };
    return { cam: [0, 8, 22], alvo: [0, 3.4, 0], atualizar };
  };

  /* 7. Ferramentas: vinte blocos formam a pirâmide; os nove azuis foram premiados. */
  const cenaFerramentas = (ctx, g) => {
    const { T: Th, v3, COR: C } = ctx;
    const linhas = [6, 5, 4, 3, 2];
    const premiados = new Set([2, 7, 10, 12, 15, 16, 17, 18, 19]);
    const pos = [];
    linhas.forEach((n, r) => {
      for (let j = 0; j < n; j++) pos.push(v3((j - (n - 1) / 2) * 1.62, 0.5 + r * 1.02, 0));
    });
    const blocos = ctx.multiplas(new Th.BoxGeometry(1.5, 1, 1.5), ctx.plastico(0xffffff), pos.length);
    ctx.pintar(blocos, pos.map((_, i) => (premiados.has(i) ? C.azul : C.branco)));
    const muro = new Th.Group();
    muro.add(blocos);
    muro.rotation.y = -0.38;
    const base = ctx.malha(new Th.BoxGeometry(11.5, 0.2, 3.8), ctx.MAT.base);
    base.position.y = -0.1;
    muro.add(base);
    muro.position.y = 0.2;
    g.add(muro);
    const estrela = ctx.halo(C.azulClaro, 6, 0);
    estrela.position.set(0, 6.2, -1);
    g.add(estrela);
    const p = v3();
    const atualizar = (t) => {
      pos.forEach((alvo, i) => {
        const k = quique(fase(t, 0.3 + i * 0.13, 0.9));
        p.set(alvo.x, lerp(alvo.y + 11, alvo.y, k), alvo.z);
        ctx.colocar(blocos, i, p, k > 0 ? 1 : 1e-4);
      });
      blocos.instanceMatrix.needsUpdate = true;
      muro.rotation.y = -0.38 + Math.sin(t * 0.3) * 0.08;
      estrela.material.opacity = 0.5 * fase(t, 3.2, 0.8);
    };
    return { cam: [0, 7.5, 22], alvo: [0, 2.8, 0], atualizar };
  };

  /* 8. Avaliação de artefatos: quatro selos giram; dezoito moedas, uma por prêmio. */
  const cenaArtefatos = (ctx, g) => {
    const { T: Th, v3, COR: C } = ctx;
    const cores = [C.azul, C.verde, C.ambar, C.ink];
    const selos = cores.map((cor, i) => {
      const s = new Th.Group();
      const disco = ctx.malha(new Th.CylinderGeometry(1.2, 1.2, 0.26, 64), ctx.plastico(cor));
      disco.rotation.x = Math.PI / 2;
      const aro = ctx.malha(new Th.TorusGeometry(1.22, 0.09, 16, 80), ctx.MAT.metal);
      const miolo = ctx.malha(new Th.CylinderGeometry(0.5, 0.5, 0.3, 48), ctx.MAT.metal);
      miolo.rotation.x = Math.PI / 2;
      s.add(disco, aro, miolo);
      s.position.set((i - 1.5) * 2.75, i === 1 || i === 2 ? 6.2 : 5.6, 0);
      g.add(s);
      return s;
    });
    const NM = 18;
    const moedas = ctx.multiplas(new Th.CylinderGeometry(0.8, 0.8, 0.16, 48), ctx.MAT.ouro, NM);
    g.add(moedas);
    const base = ctx.malha(new Th.CylinderGeometry(1.4, 1.6, 0.3, 48), ctx.MAT.base);
    base.position.y = 0.15;
    g.add(base);
    const p = v3();
    const atualizar = (t) => {
      selos.forEach((s, i) => {
        const k = saida(fase(t, 0.3 + i * 0.3, 1.6));
        s.rotation.y = (1 - k) * Math.PI * 4 + Math.sin(t * 0.8 + i) * 0.25;
        s.scale.setScalar(Math.max(k, 1e-4));
        s.position.z = Math.sin(t * 1.3 + i) * 0.25;
      });
      for (let i = 0; i < NM; i++) {
        const k = quique(fase(t, 1.3 + i * 0.11, 0.7));
        const y = 0.38 + i * 0.17;
        p.set(Math.sin(i * 1.7) * 0.06, lerp(y + 6, y, k), Math.cos(i * 1.3) * 0.06);
        ctx.colocar(moedas, i, p, k > 0 ? 1 : 1e-4, i * 0.4);
      }
      moedas.instanceMatrix.needsUpdate = true;
    };
    return { cam: [-2.6, 6.5, 23], alvo: [-2.6, 4.4, 0], atualizar };
  };

  /* 9. Prêmios de 2026: troféu dourado e cinco estrelas em órbita. */
  const trofeu = (ctx) => {
    const { T: Th, v3 } = ctx;
    const t = new Th.Group();
    const b1 = ctx.malha(new Th.BoxGeometry(2.4, 0.5, 2.4), ctx.MAT.escuro);
    b1.position.y = 0.25;
    const b2 = ctx.malha(new Th.BoxGeometry(1.7, 0.4, 1.7), ctx.MAT.escuro);
    b2.position.y = 0.7;
    const haste = ctx.malha(new Th.CylinderGeometry(0.2, 0.4, 1.3, 32), ctx.MAT.ouro);
    haste.position.y = 1.55;
    const perfil = [[0.05, 0], [0.4, 0.05], [0.95, 0.35], [1.35, 1], [1.55, 1.85], [1.6, 2.5], [1.48, 2.5], [1.42, 1.9], [1.22, 1.1], [0.05, 0.9]];
    const copa = ctx.malha(new Th.LatheGeometry(perfil.map(([x, y]) => new Th.Vector2(x, y)), 72), ctx.MAT.ouro);
    copa.position.y = 2.15;
    copa.material.side = Th.DoubleSide;
    t.add(b1, b2, haste, copa);
    [-1, 1].forEach((lado) => {
      const alca = ctx.malha(new Th.TorusGeometry(0.55, 0.09, 14, 40, Math.PI), ctx.MAT.ouro);
      alca.position.copy(v3(lado * 1.45, 3.5, 0));
      alca.rotation.z = lado > 0 ? -Math.PI / 2 : Math.PI / 2;
      t.add(alca);
    });
    return t;
  };

  const cenaPremios = (ctx, g) => {
    const { T: Th, COR: C } = ctx;
    const tr = trofeu(ctx);
    g.add(tr);
    const aura = ctx.halo(C.ambar, 9, 0);
    aura.position.set(0, 3.4, -1.5);
    g.add(aura);
    const forma = new Th.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.55 : 0.23;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i === 0) forma.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const geoE = new Th.ExtrudeGeometry(forma, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 });
    geoE.center();
    const estrelas = Array.from({ length: 5 }, () => {
      const e = ctx.malha(geoE, ctx.MAT.ouro);
      g.add(e);
      return e;
    });
    const atualizar = (t) => {
      const k = saida(fase(t, 0.2, 1.3));
      tr.position.y = lerp(-6, 0, k);
      tr.rotation.y = t * 0.35;
      aura.material.opacity = 0.5 * fase(t, 1, 1);
      estrelas.forEach((e, i) => {
        const ke = elastico(fase(t, 1.4 + i * 0.35, 1));
        const a = t * 0.45 + (i / 5) * Math.PI * 2;
        e.position.set(Math.cos(a) * 3.7, 3.4 + Math.sin(t * 1.5 + i) * 0.4, Math.sin(a) * 3.7);
        e.rotation.y = -a + t * 1.2;
        e.scale.setScalar(Math.max(ke * 1.1, 1e-4));
      });
    };
    return { cam: [0, 6.5, 20], alvo: [0, 3, 0], atualizar };
  };

  /* 10. Projetos: pilhas de moedas, uma por projeto (azul: Malware Hunter). */
  const cenaProjetos = (ctx, g) => {
    const { T: Th, v3 } = ctx;
    const valores = [35, 112, 227, 600, 3500, 227, 150, 45];
    const pilhas = valores.map((v) => Math.round(3 + 3.4 * Math.log(v / 35)));
    const moedas = [];
    pilhas.forEach((n, s) => {
      for (let j = 0; j < n; j++) moedas.push({ s, j, x: (s - 3.5) * 1.75, z: s % 2 === 0 ? 0.5 : -0.5 });
    });
    const inst = ctx.multiplas(new Th.CylinderGeometry(0.7, 0.7, 0.16, 48), new Th.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 1, envMapIntensity: 1.2 }), moedas.length);
    ctx.pintar(inst, moedas.map((m) => (m.s === 4 ? 0x6f95ff : 0xf0b429)));
    g.add(inst);
    const base = ctx.malha(new Th.BoxGeometry(15, 0.2, 3.6), ctx.MAT.base);
    base.position.y = 0.1;
    g.add(base);
    const valoresRotulo = [
      [4, { en: "R$ 3.5M", pt: "R$ 3,5 mi", es: "R$ 3,5 M" }, "#1240c8"],
      [3, { en: "R$ 600K", pt: "R$ 600 mil", es: "R$ 600 mil" }, "#a86400"],
    ];
    const rotulos = valoresRotulo.map(([s, txt, cor]) => {
      const r = ctx.rotulo(txt, cor, 0.66);
      r.position.set((s - 3.5) * 1.75, 0.3 + pilhas[s] * 0.18 + 1, 0);
      g.add(r);
      return r;
    });
    const p = v3();
    const atualizar = (t) => {
      moedas.forEach((m, i) => {
        const k = quique(fase(t, 0.3 + m.s * 0.06 + m.j * 0.085, 0.6));
        const y = 0.3 + m.j * 0.18;
        p.set(m.x + Math.sin(i * 2.1) * 0.05, lerp(y + 6, y, k), m.z + Math.cos(i * 1.7) * 0.05);
        ctx.colocar(inst, i, p, k > 0 ? 1 : 1e-4, i);
      });
      inst.instanceMatrix.needsUpdate = true;
      rotulos.forEach((r, i) => {
        r.material.opacity = fase(t, 2.4 + i * 0.3, 0.5);
      });
      g.rotation.y = Math.sin(t * 0.3) * 0.06;
    };
    return { cam: [-2.4, 7.5, 22], alvo: [-2.4, 2.6, 0], atualizar };
  };

  /* 11. Comunidade: anéis de pessoas em volta do pódio. */
  const cenaComunidade = (ctx, g) => {
    const { T: Th, v3, COR: C } = ctx;
    const aneis = [[3.2, 10, C.azul], [5, 16, C.azulClaro], [6.8, 22, C.cinza]];
    const pessoas = [{ p: v3(0, 1.0, 0), anel: -1, j: 0, cor: C.azul, rot: 0 }];
    aneis.forEach(([r, n, cor], a) => {
      for (let j = 0; j < n; j++) {
        const ang = (j / n) * Math.PI * 2 + a * 0.3;
        pessoas.push({ p: v3(Math.cos(ang) * r, 0, Math.sin(ang) * r), anel: a, j, cor, rot: -ang - Math.PI / 2 });
      }
    });
    const fig = ctx.figura(pessoas.length);
    ctx.pintar(fig.corpo, pessoas.map((p) => p.cor));
    ctx.pintar(fig.cabeca, pessoas.map((p) => p.cor));
    const podio = ctx.malha(new Th.CylinderGeometry(1.2, 1.4, 1, 48), ctx.MAT.branco);
    podio.position.y = 0.5;
    const linhas = aneis.map(([r]) => {
      const m = new Th.Mesh(new Th.RingGeometry(r - 0.04, r + 0.04, 128), new Th.MeshBasicMaterial({ color: C.azulClaro, transparent: true, opacity: 0, side: Th.DoubleSide }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.02;
      return m;
    });
    const roda = new Th.Group();
    roda.add(fig.corpo, fig.cabeca, podio, ...linhas);
    g.add(roda);
    const atualizar = (t) => {
      pessoas.forEach((p, i) => {
        const k = elastico(fase(t, 0.3 + (p.anel + 1) * 0.55 + p.j * 0.025, 0.9));
        ctx.colocarFigura(fig, i, p.p, k * (p.anel < 0 ? 1.2 : 1), p.rot);
      });
      fig.corpo.instanceMatrix.needsUpdate = true;
      fig.cabeca.instanceMatrix.needsUpdate = true;
      linhas.forEach((l, a) => {
        l.material.opacity = 0.8 * fase(t, 0.6 + a * 0.55, 0.6);
      });
      roda.rotation.y = t * 0.08;
    };
    return { cam: [-2, 13, 26], alvo: [-2, 1.2, 0], atualizar };
  };

  /* 12. Formação: cinquenta estudantes avançam em cunha até a bandeira do CTF. */
  const bandeira = (ctx) => {
    const { T: Th, COR: C } = ctx;
    const grupo = new Th.Group();
    const mastro = ctx.malha(new Th.CylinderGeometry(0.07, 0.09, 6.4, 16), ctx.MAT.metal);
    mastro.position.y = 3.2;
    const geo = new Th.PlaneGeometry(2.8, 1.7, 24, 12);
    geo.translate(1.4, 0, 0);
    const pano = ctx.malha(geo, new Th.MeshStandardMaterial({ color: C.azul, roughness: 0.6, side: Th.DoubleSide }));
    pano.position.set(0.08, 5.4, 0);
    const base = ctx.malha(new Th.CylinderGeometry(0.6, 0.7, 0.25, 32), ctx.MAT.base);
    base.position.y = 0.12;
    grupo.add(mastro, pano, base);
    const orig = Float32Array.from(geo.attributes.position.array);
    const ondular = (t) => {
      const arr = geo.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        const x = orig[i];
        arr[i + 2] = Math.sin(x * 2.2 - t * 4) * 0.16 * (x / 2.8);
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    };
    return { grupo, ondular };
  };

  const cenaFormacao = (ctx, g) => {
    const { v3, COR: C } = ctx;
    const alunos = [];
    for (let r = 1; alunos.length < 50; r++) {
      for (let j = 0; j < r && alunos.length < 50; j++) {
        alunos.push({ p: v3((j - (r - 1) / 2) * 1.05, 0, -3 + r * 0.95), r });
      }
    }
    const fig = ctx.figura(alunos.length);
    const cores = alunos.map((_, i) => (i % 5 === 0 ? C.azul : C.branco));
    ctx.pintar(fig.corpo, cores);
    ctx.pintar(fig.cabeca, cores);
    g.add(fig.corpo, fig.cabeca);
    const flag = bandeira(ctx);
    flag.grupo.position.set(-0.2, 0, -4.6);
    g.add(flag.grupo);
    const p = v3();
    const atualizar = (t) => {
      alunos.forEach((a, i) => {
        const k = suave(fase(t, 0.2 + a.r * 0.12, 2.2));
        const passo = k < 1 ? Math.abs(Math.sin(t * 9 + i)) * 0.18 : 0;
        p.set(a.p.x, passo, a.p.z + (1 - k) * 9);
        ctx.colocarFigura(fig, i, p, Math.max(saida(fase(t, 0.1 + a.r * 0.12, 0.5)), 1e-4), Math.PI);
      });
      fig.corpo.instanceMatrix.needsUpdate = true;
      fig.cabeca.instanceMatrix.needsUpdate = true;
      flag.ondular(t);
    };
    return { cam: [2, 10, 20], alvo: [0, 1.8, -1], atualizar };
  };

  const FABRICAS = {
    rede: (ctx, g) => cenaRede(ctx, g, false),
    trajetoria: cenaTrajetoria,
    numeros: cenaNumeros,
    sdn: cenaSdn,
    linhas: cenaLinhas,
    dados: cenaDados,
    ferramentas: cenaFerramentas,
    artefatos: cenaArtefatos,
    premios: cenaPremios,
    projetos: cenaProjetos,
    comunidade: cenaComunidade,
    formacao: cenaFormacao,
    fim: (ctx, g) => cenaRede(ctx, g, true),
  };

  /* ================= câmera, ciclo de quadros e eventos ================= */

  /* Monta uma maquete por tarefa, cedendo a vez ao navegador entre elas. */
  const montarCenas = async (base, cenas, primeira) => {
    const { mundo, ctx } = base;
    const nomes = Object.keys(FABRICAS);
    const ordem = [primeira, ...nomes.filter((n) => n !== primeira)].filter((n) => FABRICAS[n]);
    for (const nome of ordem) {
      const g = new ctx.T.Group();
      g.position.x = nomes.indexOf(nome) * ESPACO;
      g.visible = false;
      mundo.add(g);
      const c = FABRICAS[nome](ctx, g);
      cenas.set(nome, {
        g,
        atualizar: c.atualizar,
        cam: ctx.v3(...c.cam).add(g.position),
        alvo: ctx.v3(...c.alvo).add(g.position),
        t0: 0,
      });
      await new Promise((r) => setTimeout(r, 0));
    }
  };

  const iniciarCiclo = (base, cenas, pedido) => {
    const { renderer, mundo, camera, sol, ctx } = base;
    const voo = { de: { cam: ctx.v3(0, 30, 60), alvo: ctx.v3() }, t0: 0, dur: 1700 };
    const atualCam = { cam: ctx.v3(0, 30, 60), alvo: ctx.v3() };
    let ativa = null;
    let anterior = null;

    const trocar = (nova) => {
      if (anterior && anterior !== nova) anterior.g.visible = false;
      anterior = ativa;
      voo.de = { cam: atualCam.cam.clone(), alvo: atualCam.alvo.clone() };
      voo.t0 = performance.now();
      ativa = nova;
      ativa.t0 = voo.t0 + 500;
      ativa.g.visible = true;
      sol.position.copy(ativa.g.position).add(ctx.v3(9, 22, 12));
      sol.target.position.copy(ativa.g.position);
      canvas.classList.add("pronta");
    };

    const posicionarCamera = (agora) => {
      const k = estatico ? 1 : suave(fase(agora - voo.t0, 0, voo.dur));
      atualCam.cam.lerpVectors(voo.de.cam, ativa.cam, k);
      atualCam.alvo.lerpVectors(voo.de.alvo, ativa.alvo, k);
      atualCam.cam.y += Math.sin(k * Math.PI) * 7;
      const deriva = estatico ? 0 : Math.sin(agora / 2600) * 0.7;
      camera.position.copy(atualCam.cam).add(ctx.v3(deriva, deriva * 0.3, 0));
      camera.lookAt(atualCam.alvo);
    };

    const quadro = (agora) => {
      requestAnimationFrame(quadro);
      const desejada = cenas.get(pedido.cena);
      if (desejada && desejada !== ativa) trocar(desejada);
      if (!ativa) return;
      posicionarCamera(agora);
      const t = estatico ? quadroFixo || 12 : Math.max(0, (agora - ativa.t0) / 1000);
      ativa.atualizar(t);
      renderer.render(mundo, camera);
    };

    const ajustar = (largura, altura) => {
      renderer.setSize(largura, altura, false);
      camera.aspect = largura / altura;
      /* Desloca o centro óptico para a direita: a maquete fica ao lado do texto. */
      camera.setViewOffset(largura, altura, -largura * 0.21, 0, largura, altura);
      camera.updateProjectionMatrix();
    };
    document.addEventListener("dk:tamanho", (ev) => ajustar(ev.detail.largura, ev.detail.altura));
    if (pedido.tamanho) ajustar(pedido.tamanho.largura, pedido.tamanho.altura);
    requestAnimationFrame(quadro);
  };

  /* Os eventos do palco chegam antes de o mundo existir: guarda o último pedido. */
  const pedido = { cena: null, tamanho: null };
  document.addEventListener("dk:slide", (ev) => {
    pedido.cena = ev.detail.cena;
  });
  document.addEventListener("dk:tamanho", (ev) => {
    pedido.tamanho = ev.detail;
  });

  const preparar = async () => {
    try {
      await document.fonts.load('700 60px "JetBrains Mono"');
    } catch {
      /* Sem a fonte, os rótulos usam a monoespaçada do sistema. */
    }
    await new Promise((r) => setTimeout(r, 0));
    const base = montarMundo();
    document.addEventListener("dk:idioma", base.redesenharRotulos);
    const cenas = new Map();
    const hash = Number(location.hash.slice(1)) - 1;
    const secoes = document.querySelectorAll(".slide");
    const primeira = pedido.cena || secoes[hash >= 0 && hash < secoes.length ? hash : 0]?.dataset.cena;
    iniciarCiclo(base, cenas, pedido);
    await montarCenas(base, cenas, primeira);
  };

  const carregarThree = () => new Promise((resolve, reject) => {
    const sc = document.createElement("script");
    sc.src = "js/three.min.js";
    sc.onload = resolve;
    sc.onerror = () => reject(new Error("three.js não carregou"));
    document.head.append(sc);
  });

  const comecar = async () => {
    await carregarThree();
    T = window.THREE;
    await preparar();
  };

  if (canvas) {
    window.addEventListener("load", () => {
      setTimeout(() => comecar().catch((erro) => console.error("Falha ao preparar a cena 3D:", erro)), 50);
    });
  }
}
