// Flor vermelho-vinho desenhada em SVG a partir de um modelo 3D simples.
// Cada pétala é uma folha curva presa ao centro: abrir a pétala muda o ângulo
// de inclinação, o enrolar das bordas e o quanto ela abraça o miolo. O modelo é
// projetado com a câmera um pouco acima, e cada pétala vira um <path> próprio
// com gradiente calculado pela luz. Sem dependências: quem anima é o GSAP.

const NS = "http://www.w3.org/2000/svg";
const DEG = Math.PI / 180;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const TILT = 32 * DEG; // câmera acima da flor: deixa ver o miolo em espiral
const COS_T = Math.cos(TILT);
const SIN_T = Math.sin(TILT);
const LIGHT = normalize([-0.5, 0.72, 0.48]); // luz suave do alto, à esquerda

export const VIEW = { width: 600, height: 800, cx: 300, cy: 318, scale: 185 };

const WINE = {
  deep: [17, 2, 6],
  shadow: [52, 5, 17],
  body: [104, 12, 32],
  light: [150, 26, 48],
  glow: [196, 70, 88],
  flat: [62, 8, 22],
};
const LEAF = {
  deep: [4, 12, 9],
  body: [16, 36, 25],
  light: [40, 70, 48],
  flat: [12, 26, 19],
};

// Camadas de dentro para fora. Ângulos em graus a partir da vertical:
// c* = botão fechado, o* = flor aberta. 0 = início da pétala, 1 = ponta.
const LAYERS = [
  {
    n: 4,
    rb: 0.025,
    yb: 0.2,
    L: 0.5,
    W: 0.26,
    c0: 10,
    c1: -34,
    o0: 9,
    o1: -10,
    curl: 0,
    roll: 0.15,
    flat: 0,
    wrap: 2.6,
    tone: 0.42,
  },
  {
    n: 5,
    rb: 0.05,
    yb: 0.12,
    L: 0.68,
    W: 0.4,
    c0: 14,
    c1: -36,
    o0: 20,
    o1: 10,
    curl: 0.15,
    roll: 0.35,
    flat: 0.08,
    wrap: 2.2,
    tone: 0.58,
  },
  {
    n: 6,
    rb: 0.09,
    yb: 0.05,
    L: 0.84,
    W: 0.54,
    c0: 18,
    c1: -36,
    o0: 34,
    o1: 44,
    curl: 0.45,
    roll: 0.65,
    flat: 0.22,
    wrap: 1.8,
    tone: 0.78,
  },
  {
    n: 7,
    rb: 0.13,
    yb: -0.01,
    L: 0.98,
    W: 0.68,
    c0: 22,
    c1: -34,
    o0: 52,
    o1: 80,
    curl: 0.7,
    roll: 0.95,
    flat: 0.38,
    wrap: 1.55,
    tone: 1,
  },
];
const SEPALS = {
  n: 5,
  rb: 0.09,
  yb: -0.05,
  L: 0.5,
  W: 0.12,
  c0: 12,
  c1: -6,
  o0: 96,
  o1: 128,
  curl: 0,
  roll: 0,
  flat: 0.55,
  wrap: 0.7,
  tone: 1,
};

const SAMPLES = 12;

function normalize(v) {
  const l = Math.hypot(...v) || 1;
  return v.map((c) => c / l);
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);
const rgb = (c) =>
  `rgb(${c.map((v) => Math.round(clamp(v, 0, 255))).join(",")})`;

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const petalWidth = (v) =>
  0.14 + 0.86 * Math.pow(Math.sin(Math.min(1, v / 0.8) * Math.PI * 0.5), 0.85);
const sepalWidth = (v) =>
  Math.pow(Math.sin(Math.PI * Math.pow(Math.min(v, 1), 0.5)), 1.2);

function makeSpecs() {
  const rand = random(7);
  const jitter = (amount) => (rand() * 2 - 1) * amount;
  const specs = [];
  let k = 0;
  LAYERS.forEach((layer, index) => {
    for (let i = 0; i < layer.n; i++, k++) {
      const s = 1 + jitter(0.07);
      specs.push({
        kind: "petal",
        layer: index,
        phi: k * GOLDEN + jitter(0.12),
        rb: layer.rb,
        yb: layer.yb + jitter(0.015),
        L: layer.L * s,
        W: layer.W * (1 + jitter(0.08)),
        c0: (layer.c0 + jitter(2)) * DEG,
        c1: (layer.c1 + jitter(3)) * DEG,
        o0: (layer.o0 + jitter(5)) * DEG,
        o1: (layer.o1 + jitter(8)) * DEG,
        curl: layer.curl * (1 + jitter(0.2)),
        roll: layer.roll * (1 + jitter(0.15)),
        flat: layer.flat,
        wrap: layer.wrap,
        tone: layer.tone,
        width: petalWidth,
      });
    }
  });
  for (let i = 0; i < SEPALS.n; i++) {
    specs.push({
      ...SEPALS,
      kind: "sepal",
      layer: -1,
      phi: (i / SEPALS.n) * Math.PI * 2 + 0.4 + jitter(0.15),
      L: SEPALS.L * (1 + jitter(0.12)),
      c0: SEPALS.c0 * DEG,
      c1: SEPALS.c1 * DEG,
      o0: (SEPALS.o0 + jitter(8)) * DEG,
      o1: (SEPALS.o1 + jitter(10)) * DEG,
      width: sepalWidth,
    });
  }
  return specs;
}

// Linha central da pétala no plano (raio, altura), integrada da base à ponta.
function centerline(spec, open, grow) {
  const L = spec.L * grow;
  const a0 = lerp(spec.c0, spec.o0, open);
  const a1 = lerp(spec.c1, spec.o1, open);
  const curl = spec.curl * open;
  let r = spec.rb * (0.75 + 0.25 * open);
  let y = spec.yb;
  const line = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const v = i / SAMPLES;
    const a =
      a0 +
      (a1 - a0) * Math.pow(v, 1.3) +
      curl * Math.pow(Math.max(0, (v - 0.55) / 0.45), 2) * 1.1;
    line.push({ r, y, a });
    r += (Math.sin(a) * L) / SAMPLES;
    y += (Math.cos(a) * L) / SAMPLES;
  }
  return line;
}

function surface(spec, line, open, grow, u, v) {
  const f = clamp(v, 0, 1) * SAMPLES;
  const i = Math.min(SAMPLES - 1, Math.floor(f));
  const t = f - i;
  const A = line[i];
  const B = line[i + 1];
  const cr = lerp(A.r, B.r, t);
  const cy = lerp(A.y, B.y, t);
  const ca = lerp(A.a, B.a, t);
  const hw = spec.W * grow * (0.86 + 0.14 * open) * spec.width(v) * 0.5;
  // Bordas enroladas para fora: o que dá às flores abertas as pontas afiladas.
  const e =
    spec.roll * open * Math.pow(Math.abs(u), 2.2) * Math.pow(v, 1.3) * hw * 0.9;
  const r = cr + e * Math.cos(ca);
  const y = cy - e * Math.sin(ca);
  const d = clamp((u * hw) / Math.max(cr, 0.035), -spec.wrap, spec.wrap);
  const phi = spec.phi;
  const flat = spec.flat * open;
  const wx = r * Math.cos(phi + d);
  const wz = r * Math.sin(phi + d);
  const fx = r * Math.cos(phi) - u * hw * Math.sin(phi);
  const fz = r * Math.sin(phi) + u * hw * Math.cos(phi);
  const x = lerp(wx, fx, flat);
  const z = lerp(wz, fz, flat);
  // Câmera acima: o fundo da flor sobe na tela, o que está perto ganha profundidade.
  return [x, y * COS_T - z * SIN_T, y * SIN_T + z * COS_T];
}

const toScreen = (p) => [
  VIEW.cx + p[0] * VIEW.scale,
  VIEW.cy - p[1] * VIEW.scale,
];

// Curva suave fechada (Catmull-Rom convertido em Bézier cúbica).
function smoothPath(points) {
  const n = points.length;
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

function outline(spec, line, open, grow) {
  const pts = [];
  const edge = 11;
  for (let i = 0; i <= edge; i++)
    pts.push(surface(spec, line, open, grow, -1, i / edge));
  if (spec.kind === "petal") {
    // Ponta larga e arredondada, com um leve vinco no meio.
    for (let i = 1; i < 8; i++) {
      const u = -1 + (i / 8) * 2;
      const v =
        1 -
        0.2 * Math.pow(Math.abs(u), 3) -
        0.035 * Math.exp(-((u / 0.22) ** 2));
      pts.push(surface(spec, line, open, grow, u, v));
    }
  }
  for (let i = edge; i >= 1; i--)
    pts.push(surface(spec, line, open, grow, 1, i / edge));
  return pts;
}

function shade(spec, line, open, grow, definition) {
  const p = surface(spec, line, open, grow, 0, 0.55);
  const pu = surface(spec, line, open, grow, 0.35, 0.55);
  const pv = surface(spec, line, open, grow, 0, 0.7);
  const du = pu.map((c, i) => c - p[i]);
  const dv = pv.map((c, i) => c - p[i]);
  let n = normalize([
    du[1] * dv[2] - du[2] * dv[1],
    du[2] * dv[0] - du[0] * dv[2],
    du[0] * dv[1] - du[1] * dv[0],
  ]);
  if (n[2] < 0) n = n.map((c) => -c);
  const lit = clamp(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2], 0, 1);
  const light = 0.22 + 0.78 * lit;
  const palette = spec.kind === "sepal" ? LEAF : WINE;
  const tone = spec.tone;
  const depth = 0.5 + 0.5 * tone;
  let base = mix(palette.deep, palette.body, 0.18 * light);
  let mid = mix(palette.deep, palette.body, light).map((c) => c * depth);
  let tip = mix(palette.body, palette.light, light).map(
    (c) => c * (0.62 + 0.38 * tone),
  );
  if (palette === WINE) tip = mix(tip, WINE.glow, 0.22 * lit * tone * open);
  const crisp = 0.35 + 0.65 * definition;
  base = mix(palette.flat, base, crisp);
  mid = mix(palette.flat, mid, crisp);
  tip = mix(palette.flat, tip, crisp);
  return [base, mid, tip];
}

export function createFlower(container, { id = "flower" } = {}) {
  const el = (name, attrs = {}, parent) => {
    const node = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent?.appendChild(node);
    return node;
  };
  const svg = el("svg", {
    viewBox: `0 0 ${VIEW.width} ${VIEW.height}`,
    "aria-hidden": "true",
    focusable: "false",
    class: "flower-svg",
  });
  const defs = el("defs", {}, svg);
  const halo = el("radialGradient", { id: `${id}-halo` }, defs);
  el(
    "stop",
    { offset: "0", "stop-color": "rgb(120,14,38)", "stop-opacity": "0.55" },
    halo,
  );
  el(
    "stop",
    { offset: "0.55", "stop-color": "rgb(80,6,24)", "stop-opacity": "0.16" },
    halo,
  );
  el(
    "stop",
    { offset: "1", "stop-color": "rgb(60,4,18)", "stop-opacity": "0" },
    halo,
  );
  const stemPaint = el(
    "linearGradient",
    { id: `${id}-stem`, x1: "0", y1: "0", x2: "1", y2: "0" },
    defs,
  );
  el("stop", { offset: "0", "stop-color": rgb(LEAF.light) }, stemPaint);
  el("stop", { offset: "0.55", "stop-color": rgb(LEAF.body) }, stemPaint);
  el("stop", { offset: "1", "stop-color": rgb(LEAF.deep) }, stemPaint);
  const leafPaint = el(
    "linearGradient",
    { id: `${id}-leaf`, x1: "0", y1: "0", x2: "1", y2: "1" },
    defs,
  );
  el("stop", { offset: "0", "stop-color": rgb(LEAF.light) }, leafPaint);
  el("stop", { offset: "0.6", "stop-color": rgb(LEAF.body) }, leafPaint);
  el("stop", { offset: "1", "stop-color": rgb(LEAF.deep) }, leafPaint);

  const glow = el(
    "ellipse",
    {
      class: "flower-halo",
      cx: VIEW.cx,
      cy: VIEW.cy - 40,
      rx: 250,
      ry: 220,
      fill: `url(#${id}-halo)`,
    },
    svg,
  );

  // Caule com espinhos e duas folhas serrilhadas: desenhados uma vez só.
  const stemGroup = el("g", { class: "flower-stem" }, svg);
  const stemD = `M${VIEW.cx} ${VIEW.cy + 12}C${VIEW.cx + 6} ${VIEW.cy + 150} ${VIEW.cx + 70} ${VIEW.cy + 240} ${VIEW.cx + 52} ${VIEW.cy + 330}S${VIEW.cx + 30} ${VIEW.height - 40} ${VIEW.cx + 70} ${VIEW.height + 20}`;
  const stem = el(
    "path",
    {
      d: stemD,
      fill: "none",
      stroke: `url(#${id}-stem)`,
      "stroke-width": "7",
      "stroke-linecap": "round",
    },
    stemGroup,
  );
  const thorns = el("g", { fill: rgb(LEAF.deep) }, stemGroup);
  el("path", { d: `M${VIEW.cx + 22} ${VIEW.cy + 168}l14 -9l-9 15z` }, thorns);
  el("path", { d: `M${VIEW.cx + 50} ${VIEW.cy + 300}l-15 -6l13 14z` }, thorns);
  el("path", { d: `M${VIEW.cx + 46} ${VIEW.cy + 420}l14 -10l-8 16z` }, thorns);
  const leaves = [
    leaf(el, stemGroup, id, VIEW.cx + 49, VIEW.cy + 258, 150, -38),
    leaf(el, stemGroup, id, VIEW.cx + 44, VIEW.cy + 380, 118, 208),
  ];

  const head = el("g", { class: "flower-head" }, svg);
  el(
    "ellipse",
    { cx: VIEW.cx, cy: VIEW.cy + 14, rx: 15, ry: 11, fill: rgb(LEAF.body) },
    head,
  );
  const specs = makeSpecs();
  const petals = specs.map((spec, i) => {
    const group = el("g", { class: `flower-${spec.kind}` }, head);
    const shadow = el(
      "path",
      { fill: "rgb(10,1,4)", transform: "translate(1.5 4)" },
      group,
    );
    const gradient = el(
      "linearGradient",
      { id: `${id}-p${i}`, gradientUnits: "userSpaceOnUse" },
      defs,
    );
    const stops = [0, 0.5, 1].map((offset) => el("stop", { offset }, gradient));
    const face = el(
      "path",
      {
        fill: `url(#${id}-p${i})`,
        stroke: "rgba(255,190,200,0)",
        "stroke-width": "0.7",
      },
      group,
    );
    return {
      spec,
      group,
      shadow,
      face,
      gradient,
      stops,
      open: 0,
      appear: 0,
      depth: 0,
    };
  });
  container.appendChild(svg);

  const state = {
    definition: 0,
    scale: 1,
    rotation: 0,
    y: 0,
    leafA: 1,
    leafB: 1,
  };
  const [ox, oy] = [VIEW.cx, VIEW.cy + 14];
  let order = [];

  function render() {
    const definition = state.definition;
    head.setAttribute(
      "transform",
      `translate(0 ${state.y.toFixed(2)}) rotate(${state.rotation.toFixed(2)} ${ox} ${oy}) translate(${ox} ${oy}) scale(${state.scale.toFixed(4)}) translate(${-ox} ${-oy})`,
    );
    leaves.forEach((leaf, i) =>
      leaf.setAttribute(
        "transform",
        `scale(${Math.max(0.001, state[i ? "leafB" : "leafA"]).toFixed(4)})`,
      ),
    );
    for (const petal of petals) {
      const { spec } = petal;
      const appear = clamp(petal.appear, 0, 1);
      if (appear <= 0.001) {
        petal.group.setAttribute("opacity", "0");
        petal.depth = -9;
        continue;
      }
      const open = clamp(petal.open, 0, 1);
      const grow = 0.55 + 0.45 * appear;
      const line = centerline(spec, open, grow);
      const d = smoothPath(outline(spec, line, open, grow).map(toScreen));
      petal.face.setAttribute("d", d);
      petal.shadow.setAttribute("d", d);
      petal.shadow.setAttribute("opacity", (0.34 * definition).toFixed(3));
      petal.face.setAttribute(
        "stroke",
        `rgba(255,186,196,${(spec.kind === "sepal" ? 0.04 : 0.14 * definition * (0.4 + 0.6 * spec.tone)).toFixed(3)})`,
      );
      petal.group.setAttribute("opacity", Math.pow(appear, 1.4).toFixed(3));
      const [b, m, t] = shade(spec, line, open, grow, definition);
      const start = toScreen(surface(spec, line, open, grow, 0, 0));
      const end = toScreen(surface(spec, line, open, grow, 0, 1));
      petal.gradient.setAttribute("x1", start[0].toFixed(1));
      petal.gradient.setAttribute("y1", start[1].toFixed(1));
      petal.gradient.setAttribute("x2", end[0].toFixed(1));
      petal.gradient.setAttribute("y2", end[1].toFixed(1));
      petal.stops[0].setAttribute("stop-color", rgb(b));
      petal.stops[1].setAttribute("stop-color", rgb(m));
      petal.stops[2].setAttribute("stop-color", rgb(t));
      petal.depth =
        (surface(spec, line, open, grow, 0, 0.35)[2] +
          surface(spec, line, open, grow, 0, 0.75)[2]) /
          2 +
        (spec.kind === "sepal" ? -0.03 : 0);
    }
    // Pintor: o que está mais longe é desenhado primeiro. Só mexe no DOM se a ordem mudar.
    const next = [...petals].sort((a, b) => a.depth - b.depth);
    if (next.some((p, i) => p !== order[i])) {
      for (const p of next) head.appendChild(p.group);
      order = next;
    }
  }

  return {
    svg,
    head,
    glow,
    stem,
    thorns,
    leaves,
    state,
    render,
    petals: petals.filter((p) => p.spec.kind === "petal"),
    sepals: petals.filter((p) => p.spec.kind === "sepal"),
    layer: (n) => petals.filter((p) => p.spec.layer === n),
  };
}

// Folha serrilhada com nervura central, em coordenadas locais girada no caule.
function leaf(el, parent, id, x, y, length, angle) {
  const group = el(
    "g",
    { transform: `translate(${x} ${y}) rotate(${angle})` },
    parent,
  );
  const inner = el("g", { class: "flower-leaf" }, group);
  const top = [];
  const bottom = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const w =
      Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.9) * length * 0.27;
    const tooth = i % 2 ? 1.08 : 0.94;
    const bend = Math.sin(t * Math.PI) * length * 0.05;
    top.push([t * length, -w * tooth + bend]);
    bottom.push([t * length, w * (i % 2 ? 0.94 : 1.08) + bend]);
  }
  const pts = [...top, ...bottom.reverse()];
  const d =
    "M" +
    pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") +
    "Z";
  el(
    "path",
    {
      d,
      fill: `url(#${id}-leaf)`,
      stroke: "rgba(150,200,160,0.12)",
      "stroke-width": "0.8",
      "stroke-linejoin": "round",
    },
    inner,
  );
  el(
    "path",
    {
      d: `M0 0Q${length * 0.5} ${length * 0.07} ${length * 0.97} 0`,
      fill: "none",
      stroke: "rgba(150,200,160,0.28)",
      "stroke-width": "1.1",
    },
    inner,
  );
  return inner;
}
