// "Uma presença que floresce": a flower stem that grows with the reader's scroll,
// runs along the page margins, crosses behind the project carousel and blooms
// beside the education section. Everything is an original SVG built from the
// measured layout, so it follows the real page instead of fixed coordinates.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const SVG = "http://www.w3.org/2000/svg";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const desktop = matchMedia("(min-width: 1000px)");

let layer;
let state;
let signature = "";
let queued = 0;

const el = (name, attributes = {}, parent) => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes))
    node.setAttribute(key, value);
  parent?.append(node);
  return node;
};
const round = (value) => Math.round(value * 100) / 100;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = gsap.utils.clamp;

// Deterministic randomness: the plant looks organic but identical on every visit.
function random(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Layout position, ignoring transforms that entrance animations apply.
function documentTop(element) {
  let top = 0;
  for (let node = element; node; node = node.offsetParent)
    top += node.offsetTop;
  return top;
}

// ---------------------------------------------------------------- shapes

function petalPath(w, h, k = 0) {
  const l = (w / 2) * (1 + k);
  const r = (w / 2) * (1 - k);
  return (
    `M0 0C${-l} ${-h * 0.1} ${-l * 1.25} ${-h * 0.62} ${-l * 0.85} ${-h * 0.9}` +
    `Q${-l * 0.62} ${-h * 1.02} ${-l * 0.3} ${-h * 1.0}Q${-l * 0.12} ${-h * 0.99} 0 ${-h * 0.95}` +
    `Q${r * 0.14} ${-h * 1.03} ${r * 0.42} ${-h * 1.02}Q${r * 0.7} ${-h * 1.0} ${r * 0.85} ${-h * 0.9}` +
    `C${r * 1.25} ${-h * 0.62} ${r} ${-h * 0.1} 0 0Z`
  );
}
// A soft crease from the base, where the petal cups.
function petalFold(w, h, k = 0) {
  return `M0 ${-h * 0.08}Q${w * (0.07 - k * 0.1)} ${-h * 0.48} ${-w * k * 0.2} ${-h * 0.86}`;
}
// The rolled-back edge of a petal, as a thin crescent along its rim.
function petalRim(w, h, k = 0) {
  const l = (w / 2) * (1 + k);
  const r = (w / 2) * (1 - k);
  return (
    `M${-l * 0.85} ${-h * 0.9}Q${-l * 0.45} ${-h * 1.05} 0 ${-h * 0.97}` +
    `Q${r * 0.45} ${-h * 1.05} ${r * 0.85} ${-h * 0.9}` +
    `Q${r * 0.4} ${-h * 0.92} 0 ${-h * 0.87}Q${-l * 0.4} ${-h * 0.92} ${-l * 0.85} ${-h * 0.9}Z`
  );
}

// A serrated flower leaflet pointing along +x with its base at the origin.
function leafletPath(length, width) {
  const steps = 22;
  const upper = [];
  const lower = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let half = (width / 2) * Math.sin(Math.PI * Math.pow(t, 0.72)) ** 0.9;
    if (t > 0.14 && t < 0.96) half *= i % 2 ? 1 : 0.86;
    const x = t * length;
    upper.push(`${round(x)} ${round(-half)}`);
    lower.unshift(`${round(x + (i % 2 ? 0.6 : 0))} ${round(half * 0.94)}`);
  }
  return `M0 0L${upper.join("L")}L${lower.join("L")}Z`;
}
function leafletVeins(length, width) {
  let d = `M0 0Q${length * 0.5} ${-width * 0.05} ${length * 0.97} 0`;
  for (let j = 1; j <= 4; j++) {
    const t = j / 5.4;
    const half =
      (width / 2) * Math.sin(Math.PI * Math.pow(t + 0.1, 0.72)) ** 0.9;
    d += `M${t * length} 0L${(t + 0.13) * length} ${-half * 0.78}`;
    d += `M${t * length} 0L${(t + 0.13) * length} ${half * 0.74}`;
  }
  return d;
}

function defs(svg) {
  const d = el("defs", {}, svg);
  const gradient = (id, stops, attrs = {}) => {
    const g = el(
      "linearGradient",
      { id, x1: 0, y1: 1, x2: 0, y2: 0, ...attrs },
      d,
    );
    stops.forEach(([offset, cls]) => el("stop", { offset, class: cls }, g));
  };
  gradient("bloom-petal-deep", [
    [0, "rp-0"],
    [0.55, "rp-2"],
    [1, "rp-3"],
  ]);
  gradient("bloom-petal-mid", [
    [0, "rp-1"],
    [0.5, "rp-3"],
    [1, "rp-4"],
  ]);
  gradient("bloom-petal-light", [
    [0, "rp-1"],
    [0.45, "rp-4"],
    [1, "rp-5"],
  ]);
  gradient(
    "bloom-leaf",
    [
      [0, "rl-0"],
      [0.55, "rl-1"],
      [1, "rl-0"],
    ],
    { x1: 0, y1: 0, x2: 1, y2: 0 },
  );
  gradient("bloom-sepal", [
    [0, "rl-0"],
    [1, "rl-1"],
  ]);
  const glow = el("radialGradient", { id: "bloom-glow" }, d);
  el("stop", { offset: 0, class: "rg-0" }, glow);
  el("stop", { offset: 1, class: "rg-1" }, glow);
}

// ---------------------------------------------------------------- geometry

function smoothPath(points) {
  // Catmull-Rom through the points, as cubic Bézier segments.
  const segments = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    segments.push({
      from: p1,
      c1: [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6],
      c2: [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6],
      to: p2,
    });
  }
  return segments;
}
const segmentD = (s) =>
  `C${round(s.c1[0])} ${round(s.c1[1])} ${round(s.c2[0])} ${round(s.c2[1])} ${round(s.to[0])} ${round(s.to[1])}`;

function measure() {
  const width = document.documentElement.clientWidth;
  const vh = innerHeight;
  const big = desktop.matches;
  const about = document.querySelector(".about-section");
  const projects = document.querySelector(".projects-section");
  const tech = document.querySelector(".tech-section");
  const education = document.querySelector(".education-section");
  const educationHeading = document.querySelector(".education-heading");
  const contact = document.querySelector(".contact-section");
  if (!about || !education || !contact) return null;
  const gutter = parseFloat(getComputedStyle(about).paddingLeft) || 40;
  layer.style.height = "0px";
  const height = document.documentElement.scrollHeight;
  let techRight = width * 0.7;
  for (const item of tech?.querySelectorAll(".tech-item, h2") || [])
    techRight = Math.max(techRight, item.getBoundingClientRect().right);
  return {
    width,
    height,
    vh,
    big,
    gutter,
    start: (document.querySelector(".hero")?.offsetHeight || vh) * 0.62,
    projectsTop: projects ? documentTop(projects) : null,
    projectsHeight: projects?.offsetHeight || 0,
    techTop: tech ? documentTop(tech) : null,
    techHeight: tech?.offsetHeight || 0,
    techRight,
    educationTop: documentTop(education),
    headingTop: documentTop(educationHeading || education),
    headingHeight: (educationHeading || education).offsetHeight,
    contactTop: documentTop(contact),
    maxScroll: Math.max(1, height - vh),
  };
}

function stemPoints(m, flower) {
  const rand = random(1907);
  const points = [];
  const xL = m.gutter * 0.6;
  const xR = m.width - (m.big ? m.gutter * 0.6 : Math.max(9, m.gutter * 0.42));
  const amp = m.big ? Math.min(14, m.gutter * 0.14) : 2.5;
  const step = m.big ? 300 : 360;
  const wave = (i, x) =>
    x + Math.sin(i * 1.27 + 0.6) * amp + (rand() - 0.5) * amp * 0.8;
  let i = 0;
  if (m.big && m.projectsTop != null) {
    // Left margin, from the hero down to the project carousel.
    const crossStart = m.projectsTop + m.projectsHeight * 0.1;
    for (let y = m.start; y < crossStart - step * 0.4; y += step)
      points.push([wave(i++, xL), y]);
    // Crossing behind the pinned cards: a long, calm S from left to right.
    const crossEnd = m.projectsTop + m.projectsHeight * 0.9;
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      const eased = t * t * (3 - 2 * t);
      points.push([
        lerp(xL, xR, eased) + Math.sin(t * Math.PI * 2) * 40,
        lerp(crossStart, crossEnd, t),
      ]);
    }
    // Right margin, swinging into the open space beside the technologies.
    const swing = clamp(0, 190, xR - (m.techRight + 90));
    for (let y = crossEnd + step; y < flower.hookTop; y += step) {
      let x = wave(i++, xR);
      if (m.techTop != null) {
        const t = (y - m.techTop) / (m.techHeight || 1);
        if (t > -0.2 && t < 1.25)
          x -= swing * Math.sin(Math.PI * clamp(0, 1, (t + 0.2) / 1.45));
      }
      points.push([x, y]);
    }
  } else {
    for (let y = m.start; y < flower.hookTop; y += step)
      points.push([wave(i++, xR), y]);
  }
  // The stem passes the flower, turns under it and rises into the calyx.
  points.push([xR, flower.hookTop]);
  points.push([lerp(xR, flower.x, 0.45), flower.hookBottom]);
  points.push([flower.x + flower.scale * 6, flower.y + flower.scale * 22]);
  points.push([flower.x, flower.y + flower.scale * 2]);
  return points;
}

function flowerPlacement(m) {
  if (m.big) {
    const scale = clamp(0.9, 1.25, m.width / 1180);
    const xR = m.width - m.gutter * 0.6;
    const x = xR - 125 * scale;
    const headCenter = m.headingTop + m.headingHeight * 0.45;
    const y = headCenter + 52 * scale;
    return {
      scale,
      x,
      y,
      hookTop: y - 10 * scale,
      hookBottom: y + 56 * scale,
    };
  }
  const scale = clamp(0.42, 0.58, m.width / 700);
  const xR = m.width - Math.max(9, m.gutter * 0.42);
  const x = xR - 62 * scale - 18;
  const y = m.contactTop + 30 * scale;
  return {
    scale,
    x,
    y,
    hookTop: y - 20 * scale,
    hookBottom: y + 50 * scale,
  };
}

// ---------------------------------------------------------------- build

function buildFlower(parent, flower) {
  const group = el(
    "g",
    {
      class: "bloom-head",
      transform: `translate(${round(flower.x)} ${round(flower.y)}) scale(0)`,
    },
    parent,
  );
  const glow = el(
    "circle",
    { cx: 0, cy: -52, r: 150, fill: "url(#bloom-glow)", opacity: 0 },
    group,
  );
  const parts = [];
  const part = (spec, build) => {
    const node = el("g", {}, group);
    build(node);
    parts.push({ node, lift: 0, ...spec, p: 0 });
  };
  const sepal = (back) => (node) =>
    el(
      "path",
      {
        d: "M0 0C-6 -14 -7 -36 1 -60C4 -42 7 -20 0 0Z",
        fill: "url(#bloom-sepal)",
        class: back ? "bloom-sepal is-back" : "bloom-sepal",
      },
      node,
    );
  // Back sepals sit behind every petal and fold down as the flower opens.
  for (const [angle, open] of [
    [-18, -104],
    [18, 104],
    [0, 172],
  ])
    part(
      { base: [0, 0], bud: [angle, 1, 1], open: [open, 0.92, 0.92], at: 0 },
      sepal(true),
    );
  // Petals, back to front. Bud and open are [rotation, scaleX, scaleY]; a
  // negative scaleY folds a petal forward, towards the viewer.
  const petal = (spec, w, h, tone, k = 0) =>
    part({ lift: 30, ...spec }, (node) => {
      el(
        "path",
        {
          d: petalPath(w, h, k),
          fill: `url(#bloom-petal-${tone})`,
          class: "bloom-petal",
        },
        node,
      );
      el("path", { d: petalFold(w, h, k), class: "bloom-fold" }, node);
      el("path", { d: petalRim(w, h, k), class: "bloom-rim" }, node);
    });
  petal(
    { base: [-4, -46], bud: [-4, 0.34, 0.6], open: [-34, 1, 1], at: 0.3 },
    74,
    74,
    "deep",
    0.12,
  );
  petal(
    { base: [4, -46], bud: [4, 0.34, 0.6], open: [31, 1, 1], at: 0.3 },
    72,
    72,
    "deep",
    -0.1,
  );
  petal(
    { base: [0, -47], bud: [0, 0.32, 0.62], open: [0, 1, 1], at: 0.34 },
    80,
    82,
    "deep",
  );
  petal(
    { base: [-4, -40], bud: [-8, 0.3, 0.58], open: [-80, 1, 0.94], at: 0.18 },
    70,
    92,
    "mid",
    0.08,
  );
  petal(
    { base: [4, -40], bud: [8, 0.3, 0.58], open: [77, 1, 0.94], at: 0.18 },
    70,
    90,
    "mid",
    -0.08,
  );
  petal(
    { base: [-2, -44], bud: [-3, 0.5, 0.75], open: [-19, 1, 1], at: 0.5 },
    44,
    52,
    "deep",
    0.15,
  );
  petal(
    { base: [2, -44], bud: [3, 0.5, 0.75], open: [18, 1, 1], at: 0.5 },
    44,
    52,
    "deep",
    -0.15,
  );
  part(
    {
      base: [0, -84],
      lift: 30,
      bud: [-60, 0.5, 0.5],
      open: [0, 1, 1],
      at: 0.56,
    },
    (node) => {
      el("ellipse", { cx: 0, cy: 2, rx: 15, ry: 9, class: "bloom-core" }, node);
      el(
        "path",
        {
          d: "M-2 4C4 -1 11 1 8 6C5 12 -9 11 -11 3C-13 -6 3 -11 13 -6",
          class: "bloom-swirl",
        },
        node,
      );
    },
  );
  petal(
    { base: [0, -46], bud: [0, 0.42, 0.72], open: [0, 1, 1], at: 0.55 },
    38,
    46,
    "deep",
  );
  petal(
    { base: [0, -34], bud: [0, 0.4, 0.9], open: [0, 1, 1], at: 0.4 },
    66,
    30,
    "mid",
  );
  // Receptacle and the two front sepals that hold the bud closed.
  el(
    "ellipse",
    { cx: 0, cy: 3, rx: 7, ry: 8, class: "bloom-receptacle" },
    group,
  );
  for (const [angle, open] of [
    [-12, -122],
    [12, 122],
  ])
    part(
      { base: [0, 2], bud: [angle, 1, 1], open: [open, 0.92, 0.92], at: 0 },
      sepal(false),
    );
  petal(
    { base: [-8, -34], bud: [-6, 0.3, 0.5], open: [-40, 1, -0.8], at: 0.1 },
    72,
    80,
    "light",
    0.1,
  );
  petal(
    { base: [8, -34], bud: [6, 0.3, 0.5], open: [38, 1, -0.78], at: 0.1 },
    72,
    78,
    "light",
    -0.1,
  );
  petal(
    { base: [0, -32], bud: [0, 0.36, 0.55], open: [3, 1, -0.52], at: 0.04 },
    86,
    74,
    "light",
    0.06,
  );
  return {
    group,
    glow,
    parts,
    x: flower.x,
    y: flower.y,
    scale: flower.scale,
    p: 0,
  };
}

function renderHead(head) {
  const scale = head.scale * gsap.parseEase("back.out(1.4)")(head.p);
  head.group.setAttribute(
    "transform",
    `translate(${round(head.x)} ${round(head.y)}) rotate(${round(-7 * head.p)}) scale(${round(Math.max(0.001, scale))})`,
  );
}

function renderPart(item) {
  const t = item.p;
  const rotation = lerp(item.bud[0], item.open[0], t);
  const sx = lerp(item.bud[1], item.open[1], t);
  const sy = lerp(item.bud[2], item.open[2], t);
  const y = item.base[1] + item.lift * (1 - t);
  item.node.setAttribute(
    "transform",
    `translate(${item.base[0]} ${round(y)}) rotate(${round(rotation)}) scale(${round(sx)} ${round(Math.abs(sy) < 0.02 ? 0.02 : sy)})`,
  );
}

function buildLeaf(parent, sample, side, size, rand) {
  const angle = sample.angle + side * (48 + rand() * 18);
  const node = el("g", { class: "bloom-leaf" }, parent);
  const spray = el("g", {}, node);
  const petiole = 18 * size;
  el(
    "path",
    {
      d: `M0 0Q${petiole * 0.5} ${-side * 2} ${petiole} 0`,
      class: "bloom-petiole",
    },
    spray,
  );
  const leaflets = [];
  const add = (x, base, length, width) => {
    const g = el("g", {}, spray);
    el(
      "path",
      {
        d: leafletPath(length, width),
        fill: "url(#bloom-leaf)",
        class: "bloom-leaflet",
      },
      g,
    );
    el("path", { d: leafletVeins(length, width), class: "bloom-vein" }, g);
    leaflets.push({ g, x, base });
  };
  add(petiole * 0.45, -46, 20 * size, 11 * size);
  add(petiole * 0.45, 46, 20 * size, 11 * size);
  add(petiole, (rand() - 0.5) * 14, 30 * size, 15 * size);
  return {
    node,
    spray,
    leaflets,
    x: sample.x,
    y: sample.y,
    angle,
    side,
    p: 0,
  };
}
function renderLeaf(leaf) {
  const grow = clamp(0, 1, leaf.p / 0.55);
  const open = clamp(0, 1, (leaf.p - 0.3) / 0.7);
  leaf.spray.setAttribute(
    "transform",
    `translate(${round(leaf.x)} ${round(leaf.y)}) rotate(${round(leaf.angle - (1 - grow) * 24 * leaf.side)}) scale(${round(grow)})`,
  );
  for (const leaflet of leaf.leaflets) {
    const angle = leaflet.base * lerp(0.18, 1, open);
    leaflet.g.setAttribute(
      "transform",
      `translate(${round(leaflet.x)} 0) rotate(${round(angle)}) scale(1 ${round(lerp(0.12, 1, open))})`,
    );
  }
}

function buildThorn(parent, sample, side, size) {
  const node = el(
    "path",
    {
      d: `M-3.4 0Q-4.4 ${-2.6 * side} -9 ${-6 * side}Q-2.4 ${-3.2 * side} 3.4 0Z`,
      class: "bloom-thorn",
    },
    parent,
  );
  return { node, x: sample.x, y: sample.y, angle: sample.angle, size, p: 0 };
}
function renderThorn(thorn) {
  thorn.node.setAttribute(
    "transform",
    `translate(${round(thorn.x)} ${round(thorn.y)}) rotate(${round(thorn.angle)}) scale(${round(thorn.p * thorn.size)})`,
  );
}

function build() {
  const m = measure();
  if (!m) return;
  const spot = flowerPlacement(m);
  layer.style.height = `${m.height}px`;
  const svg = el("svg", {
    width: m.width,
    height: m.height,
    viewBox: `0 0 ${m.width} ${m.height}`,
    focusable: "false",
  });
  defs(svg);
  const stemGradient = el(
    "linearGradient",
    {
      id: "bloom-stem",
      gradientUnits: "userSpaceOnUse",
      x1: 0,
      y1: m.start,
      x2: 0,
      y2: spot.y,
    },
    svg.querySelector("defs"),
  );
  const fadeIn = Math.min(0.12, m.vh / Math.max(1, spot.y - m.start));
  for (const [offset, cls] of [
    [0, "rs-0"],
    [fadeIn, "rs-1"],
    [0.8, "rs-1"],
    [1, "rs-2"],
  ])
    el("stop", { offset, class: cls }, stemGradient);

  const plant = el("g", { class: "bloom-plant" }, svg);
  const stemGroup = el("g", { class: "bloom-stem" }, plant);
  const thornGroup = el("g", {}, plant);
  const leafGroup = el("g", {}, plant);
  layer.replaceChildren(svg);

  // Stem in chunks: only the chunk at the growing tip repaints while scrolling.
  const segments = smoothPath(stemPoints(m, spot));
  const chunks = [];
  let current = null;
  const probe = el("path", {}, svg);
  for (const segment of segments) {
    if (!current) current = { from: segment.from, d: "" };
    current.d += segmentD(segment);
    probe.setAttribute(
      "d",
      `M${current.from[0]} ${current.from[1]}${current.d}`,
    );
    if (probe.getTotalLength() > 1300) {
      chunks.push(current);
      current = null;
    }
  }
  if (current) chunks.push(current);
  probe.remove();

  const thin = m.big ? 0.9 : 0.7;
  const thick = m.big ? 2.3 : 1.4;
  let total = 0;
  const samples = [];
  chunks.forEach((chunk, index) => {
    chunk.path = el(
      "path",
      {
        d: `M${round(chunk.from[0])} ${round(chunk.from[1])}${chunk.d}`,
        "stroke-width": lerp(
          thin,
          thick,
          index / Math.max(1, chunks.length - 1),
        ),
      },
      stemGroup,
    );
    chunk.length = chunk.path.getTotalLength();
    chunk.start = total;
    chunk.path.style.strokeDasharray = `${chunk.length + 1} ${chunk.length + 1}`;
    chunk.path.style.strokeDashoffset = chunk.length + 1;
    chunk.offset = chunk.length + 1;
    for (let l = 0; l < chunk.length; l += 6) {
      const a = chunk.path.getPointAtLength(l);
      const b = chunk.path.getPointAtLength(Math.min(chunk.length, l + 2));
      samples.push({
        l: total + l,
        x: a.x,
        y: a.y,
        angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
      });
    }
    total += chunk.length;
  });
  const end = chunks.at(-1).path.getPointAtLength(chunks.at(-1).length);
  samples.push({ l: total, x: end.x, y: end.y, angle: -90 });

  // Scroll position at which each point of the stem is reached: its tip keeps
  // to the lower part of the viewport, and the final rise still takes time.
  const tip = m.vh * (m.big ? 0.85 : 0.86);
  let previous = samples[0];
  for (const sample of samples) {
    const rising = sample.y < previous.y;
    const s = Math.max(
      (previous.s ?? 0) + (rising ? (sample.l - previous.l) * 0.25 : 0),
      sample.y - tip,
    );
    sample.s = Math.max(0, s);
    previous = sample;
  }
  // Leave room on short pages for the bloom and its farewell.
  const bloomLength = m.vh * 0.32;
  const room = m.maxScroll - bloomLength - m.vh * 0.1;
  const stemEnd = samples.at(-1).s;
  if (stemEnd > room && stemEnd > 0)
    for (const sample of samples) sample.s *= Math.max(0.2, room / stemEnd);
  const sAt = (length) => {
    let low = 0;
    let high = samples.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (samples[mid].l < length) low = mid + 1;
      else high = mid;
    }
    return samples[low].s;
  };
  const lengthAt = (scroll) => {
    if (scroll <= samples[0].s) return 0;
    let low = 0;
    let high = samples.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (samples[mid].s <= scroll) low = mid;
      else high = mid - 1;
    }
    const a = samples[low];
    const b = samples[low + 1];
    if (!b || b.s === a.s) return a.l;
    return lerp(a.l, b.l, (scroll - a.s) / (b.s - a.s));
  };

  // Leaves and thorns along the stem, kept out of the content columns.
  const rand = random(271);
  const leaves = [];
  const thorns = [];
  const inCarousel = (y) =>
    m.big &&
    m.projectsTop != null &&
    y > m.projectsTop + m.projectsHeight * 0.06 &&
    y < m.projectsTop + m.projectsHeight * 0.94;
  const leafSpacing = m.big ? 330 : 420;
  let side = 1;
  for (let l = 180; l < total - 260; l += leafSpacing * (0.8 + rand() * 0.45)) {
    const sample = samples[Math.round(l / 6)] || samples.at(-1);
    if (inCarousel(sample.y)) continue;
    let size = m.big ? 1.25 : 0.62;
    const nearRight = sample.x > m.width / 2;
    if (m.big && nearRight && sample.y > (m.techTop ?? Infinity) - 200)
      size = 1.55;
    if (!m.big) side = -1; // On phones the leaves lean into the edge.
    leaves.push(
      buildLeaf(leafGroup, sample, side, size * (0.85 + rand() * 0.3), rand),
    );
    leaves.at(-1).l = l;
    side = m.big ? -side : side;
    if (m.big && rand() > 0.55) {
      // An occasional pair, like a node with two sprays.
      const pair = buildLeaf(leafGroup, sample, -side, size * 0.7, rand);
      pair.l = l + 20;
      leaves.push(pair);
    }
  }
  let thornSide = 1;
  for (
    let l = 120;
    l < total - 120;
    l += (m.big ? 210 : 300) * (0.7 + rand() * 0.6)
  ) {
    const sample = samples[Math.round(l / 6)] || samples.at(-1);
    const thorn = buildThorn(thornGroup, sample, thornSide, m.big ? 1 : 0.65);
    thorn.l = l;
    thorns.push(thorn);
    thornSide = -thornSide;
  }
  leaves.forEach(renderLeaf);
  thorns.forEach(renderThorn);

  const flower = buildFlower(plant, spot);
  flower.parts.forEach(renderPart);

  // One scroll-driven timeline: its time is the scroll position in thousands
  // of pixels, so leaves, thorns and petals open exactly where the stem is.
  const unit = 1000;
  const timeline = gsap.timeline({ paused: true });
  const scrollEnd = m.maxScroll;
  timeline.set({}, {}, scrollEnd / unit);
  const draw = () => {
    const length = lengthAt(timeline.time() * unit);
    for (const chunk of chunks) {
      const drawn = clamp(0, chunk.length, length - chunk.start);
      const offset = chunk.length + 1 - drawn;
      if (Math.abs(offset - chunk.offset) < 0.2) continue;
      chunk.offset = offset;
      chunk.path.style.strokeDashoffset = offset;
    }
  };
  timeline.eventCallback("onUpdate", draw);
  const unfold = m.vh * 0.26;
  for (const leaf of leaves)
    timeline.to(
      leaf,
      {
        p: 1,
        duration: unfold / unit,
        ease: "sine.inOut",
        onUpdate: () => renderLeaf(leaf),
      },
      sAt(leaf.l + 10) / unit,
    );
  for (const thorn of thorns)
    timeline.to(
      thorn,
      {
        p: 1,
        duration: (m.vh * 0.08) / unit,
        ease: "back.out(2)",
        onUpdate: () => renderThorn(thorn),
      },
      sAt(thorn.l + 4) / unit,
    );
  // The bud swells out of the stem tip just before the flower opens.
  renderHead(flower);
  timeline.to(
    flower,
    {
      p: 1,
      duration: (m.vh * 0.12) / unit,
      ease: "none",
      onUpdate: () => renderHead(flower),
    },
    sAt(total - 30) / unit,
  );
  const bloomStart = sAt(total) + m.vh * 0.02;
  const bloom = Math.min(bloomLength, m.maxScroll - bloomStart);
  for (const item of flower.parts)
    timeline.to(
      item,
      {
        p: 1,
        duration: (bloom * (1 - item.at * 0.75)) / unit,
        ease: "power2.inOut",
        onUpdate: () => renderPart(item),
      },
      (bloomStart + bloom * item.at * 0.75) / unit,
    );
  timeline.fromTo(
    flower.glow,
    { attr: { opacity: 0 } },
    { attr: { opacity: 1 }, duration: bloom / unit, ease: "sine.inOut" },
    bloomStart / unit,
  );
  // The composition lingers, then withdraws as the reader reaches the end.
  const fadeStart = bloomStart + bloom + m.vh * 0.22;
  if (fadeStart < m.maxScroll - m.vh * 0.12)
    timeline.fromTo(
      plant,
      { opacity: 1 },
      {
        opacity: 0.3,
        duration: (m.maxScroll - fadeStart) / unit,
        ease: "sine.in",
      },
      fadeStart / unit,
    );

  if (reducedMotion.matches) {
    // A still composition: the plant fully grown and the flower open.
    timeline.time((bloomStart + bloom) / unit);
    draw();
    return { timeline };
  }
  timeline.time(clamp(0, scrollEnd, scrollY) / unit);
  draw();
  const trigger = ScrollTrigger.create({
    start: 0,
    end: "max",
    scrub: 0.9,
    animation: timeline,
  });
  return { timeline, trigger };
}

// ---------------------------------------------------------------- lifecycle

function teardown() {
  state?.trigger?.kill();
  state?.timeline?.kill();
  state = null;
}
function rebuild() {
  queued = 0;
  if (!layer) return;
  teardown();
  state = build();
}
function layoutSignature() {
  const edu = document.querySelector(".education-section");
  const projects = document.querySelector(".projects-section");
  return [
    document.documentElement.clientWidth,
    innerHeight,
    document.body.offsetHeight,
    edu ? documentTop(edu) : 0,
    projects?.offsetHeight || 0,
    reducedMotion.matches,
  ].join("|");
}
function schedule() {
  const next = layoutSignature();
  if (next === signature || queued) return;
  signature = next;
  queued = requestAnimationFrame(rebuild);
}
const forceRebuild = () => {
  signature = "";
  schedule();
};

export function initBloom() {
  if (layer || !document.querySelector(".education-section")) return;
  layer = document.createElement("div");
  layer.className = "bloom-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.prepend(layer);
  signature = layoutSignature();
  rebuild();
  ScrollTrigger.addEventListener("refresh", schedule);
  reducedMotion.addEventListener("change", forceRebuild);
}

export function destroyBloom() {
  if (queued) cancelAnimationFrame(queued);
  queued = 0;
  ScrollTrigger.removeEventListener("refresh", schedule);
  reducedMotion.removeEventListener("change", forceRebuild);
  teardown();
  layer?.remove();
  layer = null;
  signature = "";
}

if (import.meta.hot) import.meta.hot.dispose(destroyBloom);
