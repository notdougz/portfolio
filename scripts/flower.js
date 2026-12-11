// A wine-red flower that blooms with the scroll.
// The bloom is modelled in 3D (each petal is a curved surface) and projected to
// SVG paths on every scrubbed frame. GSAP drives one state object per petal, so
// every petal appears and opens on its own while the reader controls the time.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const SVG = "http://www.w3.org/2000/svg";
const host = document.querySelector("[data-flower]");
const stage = host?.querySelector(".flower-stage");

// Camera looks at the bloom from slightly above; light comes from the upper left.
const TILT = 0.62;
const COS_T = Math.cos(TILT);
const SIN_T = Math.sin(TILT);
const LIGHT = normalize([-0.55, 0.75, 0.55]);
const SAMPLES = 14;

function normalize([x, y, z]) {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}
const lerp = (a, b, t) => a + (b - a) * t;
// Deterministic jitter: the same flower on every visit.
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const element = (name, attributes = {}) => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes))
    node.setAttribute(key, value);
  return node;
};

// Screen position (SVG y grows down) and depth (larger is closer to the viewer).
const project = ([x, y, z]) => [
  x,
  -(y * COS_T - z * SIN_T),
  y * SIN_T + z * COS_T,
];

function createPetals() {
  const rand = random(1987);
  const petals = [];
  // Inner rings stay cupped around the heart; outer rings open and roll back.
  const rings = [
    { count: 3, r: 0.6, h: 10, length: 19, width: 22, base: 0.04, tip: -0.3 },
    { count: 4, r: 1.6, h: 8, length: 25, width: 28, base: 0.14, tip: -0.02 },
    { count: 5, r: 2.9, h: 5.5, length: 31, width: 34, base: 0.34, tip: 0.42 },
    { count: 6, r: 4.6, h: 3, length: 38, width: 41, base: 0.58, tip: 0.95 },
    { count: 7, r: 6.6, h: 0.5, length: 44, width: 47, base: 0.86, tip: 1.38 },
    { count: 8, r: 8.6, h: -2, length: 48, width: 51, base: 1.12, tip: 1.72 },
  ];
  let phase = 0;
  rings.forEach((ring, k) => {
    const t = k / (rings.length - 1);
    phase += 2.39996; // Golden angle: petals of each ring cover the gaps of the last.
    for (let i = 0; i < ring.count; i++) {
      const j = (amount = 0.14) => 1 + (rand() - 0.5) * amount;
      petals.push({
        kind: "petal",
        ring: k,
        depth: t,
        azimuth: phase + (i / ring.count) * Math.PI * 2 + (rand() - 0.5) * 0.3,
        r: ring.r * j(),
        h: ring.h,
        length: ring.length * j(),
        width: ring.width * j(),
        skew: (rand() - 0.5) * 0.3,
        closed: {
          base: 0.02 + 0.08 * t,
          tip: -0.42 + 0.12 * t,
          cup: 1.7,
          roll: 1.3,
        },
        open: {
          base: ring.base * j(0.2),
          tip: ring.tip * j(0.16),
          cup: lerp(1.75, 0.55, t),
          roll: lerp(1.3, -1.05, t ** 0.8),
        },
        state: { show: k < 3 ? 1 : 0, open: 0 },
      });
    }
  });
  for (let i = 0; i < 5; i++)
    petals.push({
      kind: "sepal",
      depth: 1,
      azimuth: (i / 5) * Math.PI * 2 + 0.4,
      r: 3,
      h: -3,
      length: 30,
      width: 6.5,
      skew: (rand() - 0.5) * 0.3,
      closed: { base: 0.12, tip: -0.15, cup: 0.6, roll: 0.2 },
      open: { base: 1.95, tip: 2.6, cup: 0.4, roll: -0.2 },
      state: { show: 1, open: 0 },
    });
  return petals;
}

// Petal outline: narrow claw at the base, broad body, softly rounded crown.
const widthAt = (u) =>
  u < 0.68
    ? Math.sin((Math.PI / 2) * (u / 0.68) ** 0.62)
    : Math.sqrt(Math.max(0, 1 - ((u - 0.68) / 0.32) ** 2));
// Denser sampling towards the crown, where the outline turns.
const STEPS = Array.from({ length: SAMPLES + 1 }, (_, s) =>
  Math.sin((Math.PI / 2) * (s / SAMPLES)),
);

function petalGeometry(petal, spin) {
  const { open, closed, state } = petal;
  const o = state.open;
  const base = lerp(closed.base, open.base, o);
  const tip = lerp(closed.tip, open.tip, o);
  const cup = lerp(closed.cup, open.cup, o);
  const roll = lerp(closed.roll, open.roll, o);
  const grow = lerp(0.55, 1, state.show);
  const length = petal.length * grow * lerp(0.92, 1.04, o);
  const width = petal.width * grow * lerp(0.86, 1.06, o);
  const phi = petal.azimuth + spin;
  const er = [Math.sin(phi), 0, Math.cos(phi)];
  const et = [Math.cos(phi), 0, -Math.sin(phi)];
  const radius = petal.r * lerp(1, 1.6, o);

  let position = [er[0] * radius, petal.h, er[2] * radius];
  const left = [];
  const right = [];
  const spine = [];
  let normalMid;
  for (let s = 0; s <= SAMPLES; s++) {
    const u = STEPS[s];
    const theta = lerp(base, tip, u ** 1.5);
    const st = Math.sin(theta);
    const ct = Math.cos(theta);
    // Outward normal of the petal, in the plane of the stem.
    const n = [er[0] * ct, -st, er[2] * ct];
    const half = (width / 2) * widthAt(u);
    // Edges cup toward the heart at the base and roll back near the crown.
    const bend = (lerp(cup, roll, u ** 1.4) * (half * half)) / petal.width;
    const lean = petal.skew * u * half;
    for (const [side, list] of [
      [-1, left],
      [1, right],
    ]) {
      const offset = side * half + lean;
      list.push(
        project([
          position[0] + et[0] * offset - n[0] * bend,
          position[1] - n[1] * bend,
          position[2] + et[2] * offset - n[2] * bend,
        ]),
      );
    }
    spine.push(project(position));
    if (s === Math.round(SAMPLES * 0.5)) normalMid = n;
    if (s === SAMPLES) break;
    const step = length * (STEPS[s + 1] - u);
    position = [
      position[0] + er[0] * st * step,
      position[1] + ct * step,
      position[2] + er[2] * st * step,
    ];
  }
  return { left, right, spine, normal: normalMid };
}

// Closed Catmull-Rom spline through the outline, as cubic Bézier segments.
function smoothPath(points) {
  const count = points.length;
  let d = `M${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`;
  for (let i = 0; i < count; i++) {
    const p0 = points[(i - 1 + count) % count];
    const p1 = points[i];
    const p2 = points[(i + 1) % count];
    const p3 = points[(i + 2) % count];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d + "Z";
}

const PALETTE = {
  petal: { deep: [24, 1, 6], body: [88, 9, 26], edge: [138, 24, 44] },
  inner: { deep: [30, 2, 8], body: [112, 13, 34], edge: [166, 40, 60] },
  sepal: { deep: [14, 24, 14], body: [38, 64, 36], edge: [72, 104, 62] },
};
const rgb = (color, light) =>
  `rgb(${color.map((c) => Math.round(Math.min(255, c * light))).join(",")})`;

function buildFlower() {
  const svg = element("svg", {
    viewBox: "-150 -150 300 390",
    class: "flower-art",
    focusable: "false",
    "aria-hidden": "true",
  });
  const defs = element("defs");
  const glow = element("radialGradient", { id: "flower-glow" });
  // Colours live in CSS so the glow can soften on the light theme.
  glow.append(
    element("stop", { offset: "0", class: "flower-glow-core" }),
    element("stop", { offset: "0.55", class: "flower-glow-mid" }),
    element("stop", { offset: "1", class: "flower-glow-edge" }),
  );
  defs.append(glow);
  svg.append(defs);

  const halo = element("ellipse", {
    cx: "0",
    cy: "-12",
    rx: "150",
    ry: "124",
    fill: "url(#flower-glow)",
  });

  // Stem and leaf are drawn in screen space: they only need to grow and sway.
  const stem = element("path", {
    class: "flower-stem",
    d: "M0 8 C 3 50, -8 92, -4 132 S 5 196, 2 228",
    fill: "none",
    stroke: "#2c4429",
    "stroke-width": "3.2",
    "stroke-linecap": "round",
  });
  const leaf = element("g", { class: "flower-leaf" });
  leaf.append(
    element("path", {
      d: "M0 0 C 14 -14, 40 -16, 58 -6 C 42 8, 16 12, 0 0 Z",
      fill: "#2f4a2c",
    }),
    element("path", {
      d: "M0 0 C 18 -4, 38 -6, 56 -6",
      fill: "none",
      stroke: "#1d2f1c",
      "stroke-width": "0.8",
      "stroke-linecap": "round",
    }),
  );
  const leafPivot = element("g", {
    transform: "translate(-5 128) rotate(-28)",
  });
  leafPivot.append(leaf);
  const thorn = element("path", {
    d: "M-3 84 l -7 3 l 7 2 Z",
    fill: "#2c4429",
  });

  const bloom = element("g", { class: "flower-bloom" });
  // The shaded heart behind the petals; petals are re-ordered after it.
  const shadow = element("ellipse", {
    cx: "0",
    cy: "0",
    rx: "4",
    ry: "2.4",
    fill: "#1f0208",
  });
  bloom.append(shadow);

  const petals = createPetals();
  for (const petal of petals) {
    const id = `flower-petal-${petals.indexOf(petal)}`;
    petal.gradient = element("linearGradient", {
      id,
      gradientUnits: "userSpaceOnUse",
    });
    petal.stops = [0, 0.38, 0.82, 1].map((offset) => {
      const stop = element("stop", { offset: String(offset) });
      petal.gradient.append(stop);
      return stop;
    });
    defs.append(petal.gradient);
    petal.node = element("path", {
      fill: `url(#${id})`,
      stroke: petal.kind === "sepal" ? "#152314" : "#24030b",
      "stroke-width": "0.45",
      "stroke-opacity": "0.55",
      "stroke-linejoin": "round",
    });
    bloom.append(petal.node);
  }
  // The bloom is modelled small; this frame gives it presence over the stem.
  const frame = element("g", { transform: "scale(1.45)" });
  frame.append(bloom);
  svg.append(halo, stem, thorn, leafPivot, frame);
  stage.append(svg);
  return { svg, halo, stem, leaf, bloom, shadow, petals };
}

function renderBloom(flower, spin) {
  const drawn = [];
  const bloomed = Math.max(...flower.petals.map((petal) => petal.state.open));
  flower.shadow.setAttribute("rx", lerp(4, 21, bloomed).toFixed(2));
  flower.shadow.setAttribute("ry", lerp(2.4, 12, bloomed).toFixed(2));
  for (const petal of flower.petals) {
    const { show } = petal.state;
    if (show <= 0.001) {
      petal.node.setAttribute("visibility", "hidden");
      continue;
    }
    const { left, right, spine, normal } = petalGeometry(petal, spin);
    const outline = [...left, ...right.reverse().slice(1, -1)];
    petal.node.setAttribute("d", smoothPath(outline));
    petal.node.setAttribute("visibility", "visible");
    petal.node.setAttribute("opacity", Math.min(1, show * 1.4).toFixed(3));

    // The face we see: inner (towards the heart) or outer (velvet back).
    const facing = normal[1] * SIN_T + normal[2] * COS_T;
    const seenNormal = facing >= 0 ? normal : normal.map((c) => -c);
    const diffuse = Math.max(
      0,
      seenNormal[0] * LIGHT[0] +
        seenNormal[1] * LIGHT[1] +
        seenNormal[2] * LIGHT[2],
    );
    const open = petal.state.open;
    const contrast = lerp(0.55, 1, open);
    const light =
      lerp(0.62, 0.5 + diffuse * 0.85, contrast) * lerp(0.72, 1, petal.depth);
    const palette =
      petal.kind === "sepal"
        ? PALETTE.sepal
        : facing < 0
          ? PALETTE.inner
          : PALETTE.petal;
    const [base, tip] = [spine[0], spine[spine.length - 1]];
    petal.gradient.setAttribute("x1", base[0].toFixed(2));
    petal.gradient.setAttribute("y1", base[1].toFixed(2));
    petal.gradient.setAttribute("x2", tip[0].toFixed(2));
    petal.gradient.setAttribute("y2", tip[1].toFixed(2));
    petal.stops[0].setAttribute("stop-color", rgb(palette.deep, 1));
    petal.stops[1].setAttribute("stop-color", rgb(palette.body, light * 0.82));
    petal.stops[2].setAttribute("stop-color", rgb(palette.body, light * 1.05));
    petal.stops[3].setAttribute("stop-color", rgb(palette.edge, light));
    // Once folded back, sepals sit under the bloom whatever their depth says.
    const depth =
      petal.kind === "sepal" && open > 0.5
        ? -1e3
        : spine[Math.round(SAMPLES * 0.45)][2];
    drawn.push([depth, petal.node]);
  }
  // Painter's algorithm: far petals first. Only touch the DOM when order changes.
  drawn.sort((a, b) => a[0] - b[0]);
  let previous = flower.shadow;
  for (const [, node] of drawn) {
    if (previous.nextSibling !== node) previous.after(node);
    previous = node;
  }
}

function initialize() {
  const flower = buildFlower();
  const view = { spin: 0 };
  const render = () => renderBloom(flower, view.spin);
  const stemLength = flower.stem.getTotalLength();
  const media = gsap.matchMedia();

  media.add("(prefers-reduced-motion: reduce)", () => {
    host.classList.add("is-static");
    for (const petal of flower.petals) petal.state = { show: 1, open: 0.92 };
    view.spin = 0.35;
    render();
    return () => host.classList.remove("is-static");
  });

  media.add("(prefers-reduced-motion: no-preference)", () => {
    host.classList.add("is-scrubbed");
    const petals = flower.petals.filter((petal) => petal.kind === "petal");
    const sepals = flower.petals.filter((petal) => petal.kind === "sepal");
    const late = petals.filter((petal) => petal.ring >= 3);
    for (const petal of flower.petals) {
      petal.state.open = 0;
      petal.state.show = petal.kind === "petal" && petal.ring >= 3 ? 0 : 1;
    }
    view.spin = 0;
    gsap.set(flower.svg, {
      opacity: 0,
      y: 0,
      scale: 1,
      transformOrigin: "50% 30%",
    });
    gsap.set(flower.stem, {
      strokeDasharray: stemLength,
      strokeDashoffset: stemLength,
    });
    gsap.set(flower.leaf, { scale: 0, svgOrigin: "0 0" });
    gsap.set(flower.bloom, { scale: 0.35, svgOrigin: "0 0" });
    gsap.set(flower.halo, {
      opacity: 0,
      scale: 0.6,
      transformOrigin: "50% 50%",
    });

    // Timeline in "scroll units": 0–100 covers the whole interlude.
    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      onUpdate: render,
    });
    timeline
      // Almost invisible: a stroke of stem and the first hint of a bud.
      .to(flower.svg, { opacity: 1, duration: 8, ease: "power1.in" }, 0)
      .to(
        flower.stem,
        { strokeDashoffset: 0, duration: 14, ease: "power2.out" },
        0,
      )
      .to(flower.leaf, { scale: 1, duration: 10, ease: "back.out(1.4)" }, 8)
      .to(flower.bloom, { scale: 1, duration: 16, ease: "power2.out" }, 6)
      // Outer petals arrive one by one, wrapping the bud.
      .to(
        late.map((petal) => petal.state),
        { show: 1, duration: 6, ease: "power1.out", stagger: { each: 1.1 } },
        14,
      )
      // The sepals peel back, then each petal opens, outermost first.
      .to(
        sepals.map((petal) => petal.state),
        { open: 1, duration: 18, stagger: 0.6, ease: "sine.inOut" },
        18,
      )
      .to(
        [...petals].reverse().map((petal) => petal.state),
        { open: 1, duration: 22, ease: "sine.inOut", stagger: { each: 0.95 } },
        26,
      )
      .to(view, { spin: 0.55, duration: 64, ease: "sine.inOut" }, 12)
      .to(
        flower.halo,
        { opacity: 1, scale: 1, duration: 40, ease: "sine.out" },
        30,
      )
      // Full bloom holds for a moment, then fades softly away.
      .to({}, { duration: 10 }, 78)
      .to(
        flower.svg,
        { opacity: 0, y: -24, scale: 1.04, duration: 12, ease: "power1.in" },
        88,
      );

    const trigger = ScrollTrigger.create({
      trigger: host,
      start: "top 55%",
      end: "bottom bottom",
      scrub: 0.8,
      animation: timeline,
      invalidateOnRefresh: false,
    });
    render();
    return () => {
      trigger.kill();
      timeline.kill();
      host.classList.remove("is-scrubbed");
      gsap.set(
        [flower.svg, flower.stem, flower.leaf, flower.bloom, flower.halo],
        { clearProps: "all" },
      );
    };
  });

  return () => {
    media.revert();
    flower.svg.remove();
  };
}

const dispose = host && stage ? initialize() : null;

if (import.meta.hot) import.meta.hot.dispose(() => dispose?.());
