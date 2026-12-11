// A single flowering stem grows along the right margin as the reader moves through
// the page, opens its leaves on the way and blooms at the contact section.
// Botanical engraving style: fine strokes, dark greens and wine reds.
// Everything lives in one fixed, decorative SVG and is removed on cleanup.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const NS = "http://www.w3.org/2000/svg";
const VIEW = { width: 160, height: 1000 };
// Drawn from the soil (bottom) to the flower (top).
const STEM =
  "M106 1004 C100 940 116 880 110 810 C104 740 88 690 92 620 C96 550 116 500 112 430 C108 360 90 310 90 250 C90 200 97 162 93 126";
// Visible before any scroll: a barely-there sprout.
const SPROUT = 0.025;

// Fractions of the stem where each part grows. side: 1 right, -1 left.
const LEAVES = [
  { t: 0.1, side: 1, angle: -38, size: 0.85 },
  { t: 0.3, side: -1, angle: -36, size: 1 },
  { t: 0.41, side: 1, angle: -46, size: 0.95 },
  { t: 0.6, side: -1, angle: -30, size: 0.9 },
  { t: 0.82, side: 1, angle: -52, size: 0.75 },
];
const BRANCHES = [
  {
    t: 0.2,
    curve: [-14, -10, -30, -14, -46, -36],
    end: { kind: "leaf", angle: -128, size: 0.95 },
  },
  {
    t: 0.5,
    curve: [12, -12, 22, -24, 24, -48],
    end: { kind: "bud", angle: 12 },
  },
  {
    t: 0.7,
    curve: [-12, -6, -26, -14, -32, -34],
    end: { kind: "leaf", angle: -118, size: 0.8 },
  },
];
const THORNS = [0.06, 0.16, 0.25, 0.36, 0.47, 0.55, 0.66, 0.76, 0.88];

// Petals, back to front. r: open angle; base offset x/y; w/h: size.
const PETALS = [
  { layer: "back", w: 18, h: 40, r: -52, x: -7, y: -6 },
  { layer: "back", w: 18, h: 40, r: 52, x: 7, y: -6 },
  { layer: "back", w: 21, h: 48, r: -22, x: -3, y: -8 },
  { layer: "back", w: 21, h: 48, r: 22, x: 3, y: -8 },
  { layer: "mid", w: 15, h: 40, r: -8, x: -3, y: -9 },
  { layer: "mid", w: 15, h: 40, r: 12, x: 3, y: -9 },
  { layer: "core" },
  { layer: "outer", w: 16, h: 30, r: -98, x: -6, y: -3 },
  { layer: "outer", w: 16, h: 30, r: 98, x: 6, y: -3 },
  { layer: "front", w: 19, h: 25, r: -40, x: -6, y: -1 },
  { layer: "front", w: 19, h: 25, r: 40, x: 6, y: -1 },
  { layer: "front", w: 25, h: 21, r: -6, x: 0, y: 0 },
];
// Outer petals open first, the heart last.
const BLOOM_ORDER = { outer: 0, front: 1, back: 2, mid: 3, core: 4 };
const SEPALS = [-34, -12, 10, 30, 0];

const fixed = (value) => Math.round(value * 1000) / 1000;
// A zero scale makes some engines drop the element's geometry entirely.
const nonZero = (value) =>
  Math.abs(value) < 0.001 ? (value < 0 ? -0.001 : 0.001) : value;

function element(name, attributes = {}, parent) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes))
    node.setAttribute(key, value);
  parent?.append(node);
  return node;
}

// A transform owned by this module, written as an SVG attribute so the
// rotation always turns around the part's own base point.
function part(node, x, y, state) {
  const proxy = { x, y, r: 0, sx: 1, sy: 1, o: 1, ...state };
  const render = () => {
    node.setAttribute(
      "transform",
      `translate(${fixed(proxy.x)} ${fixed(proxy.y)}) rotate(${fixed(proxy.r)}) scale(${fixed(nonZero(proxy.sx))} ${fixed(nonZero(proxy.sy))})`,
    );
    node.style.opacity = proxy.o;
  };
  render();
  return { node, proxy, render };
}

// A leaflet pointing along +x, with a serrated edge like an engraving.
function leafletPath(length, width) {
  const steps = 12;
  const half = (s) =>
    width * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.85)), 0.9);
  const upper = [];
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    upper.push([s * length, -half(s)]);
    if (i > 1 && i < steps - 1) {
      const tooth = (i + 0.6) / steps;
      upper.push([tooth * length, -half(tooth) - width * 0.12]);
    }
  }
  const lower = upper.map(([x, y]) => [x, -y]).reverse();
  const points = [...upper, ...lower];
  return (
    "M0 0 " +
    points.map(([x, y]) => `L${fixed(x)} ${fixed(y)}`).join(" ") +
    " Z"
  );
}

function leafletVeins(length, width) {
  let d = `M0 0 Q${fixed(length * 0.5)} ${fixed(-width * 0.08)} ${fixed(length * 0.97)} 0`;
  for (let k = 1; k <= 4; k++) {
    const s = k / 5.4;
    const e = Math.min(s + 0.14, 0.95);
    const reach = width * 0.78 * Math.sin(Math.PI * Math.pow(e, 0.85));
    d += ` M${fixed(s * length)} 0 Q${fixed((s + 0.08) * length)} ${fixed(-reach * 0.5)} ${fixed(e * length)} ${fixed(-reach)}`;
    d += ` M${fixed(s * length)} 0 Q${fixed((s + 0.08) * length)} ${fixed(reach * 0.5)} ${fixed(e * length)} ${fixed(reach)}`;
  }
  return d;
}

function petalPath(w, h) {
  return [
    "M0 0",
    `C${-w * 0.55} ${-h * 0.1} ${-w * 1.02} ${-h * 0.45} ${-w * 0.8} ${-h * 0.8}`,
    `C${-w * 0.6} ${-h * 1.04} ${-w * 0.22} ${-h * 1.04} 0 ${-h * 0.97}`,
    `C${w * 0.22} ${-h * 1.04} ${w * 0.6} ${-h * 1.04} ${w * 0.8} ${-h * 0.8}`,
    `C${w * 1.02} ${-h * 0.45} ${w * 0.55} ${-h * 0.1} 0 0 Z`,
  ]
    .join(" ")
    .replace(/-?\d+\.\d+/g, (n) => fixed(Number(n)));
}

// The rolled-back lip along a petal's top edge.
function lipPath(w, h) {
  return [
    `M${-w * 0.8} ${-h * 0.8}`,
    `C${-w * 0.6} ${-h * 1.04} ${-w * 0.22} ${-h * 1.04} 0 ${-h * 0.97}`,
    `C${w * 0.22} ${-h * 1.04} ${w * 0.6} ${-h * 1.04} ${w * 0.8} ${-h * 0.8}`,
    `C${w * 0.42} ${-h * 0.84} ${-w * 0.42} ${-h * 0.84} ${-w * 0.8} ${-h * 0.8} Z`,
  ]
    .join(" ")
    .replace(/-?\d+\.\d+/g, (n) => fixed(Number(n)));
}

// Engraver's hatching: fine lines fanning up from the base of the petal.
function hatchPath(w, h) {
  let d = "";
  for (const k of [-0.5, -0.22, 0.06, 0.34]) {
    d += `M${fixed(k * w * 0.35)} ${fixed(-h * 0.08)} Q${fixed(k * w * 0.9)} ${fixed(-h * 0.4)} ${fixed(k * w * 1.05)} ${fixed(-h * 0.66)} `;
  }
  return d.trim();
}

function measure(path) {
  const length = path.getTotalLength();
  return {
    length,
    at(t) {
      const l = gsap.utils.clamp(0, length, t * length);
      const p = path.getPointAtLength(l);
      const a = path.getPointAtLength(Math.max(0, l - 1));
      const b = path.getPointAtLength(Math.min(length, l + 1));
      return {
        x: p.x,
        y: p.y,
        angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
      };
    },
  };
}

function hidePath(path) {
  const length = path.getTotalLength();
  path.style.strokeDasharray = `${length} ${length}`;
  path.style.strokeDashoffset = length;
  return length;
}

function buildLeaf(parent, x, y, angle, size) {
  const holder = element(
    "g",
    {
      class: "flower-leaf",
      transform: `translate(${fixed(x)} ${fixed(y)}) rotate(${angle})`,
    },
    parent,
  );
  const petioleLength = 18 * size;
  const petiole = element(
    "path",
    {
      class: "flower-petiole",
      d: `M0 0 Q${fixed(petioleLength * 0.5)} ${fixed(-1.6 * size)} ${fixed(petioleLength)} 0`,
    },
    holder,
  );
  hidePath(petiole);
  const leaflets = [];
  const specs = [
    { at: 0.55, angle: -42, scale: 0.72 },
    { at: 0.55, angle: 42, scale: 0.72 },
    { at: 1, angle: 0, scale: 1 },
  ];
  for (const spec of specs) {
    const length = 31 * size * spec.scale;
    const width = 11 * size * spec.scale;
    const g = element("g", { class: "flower-leaflet" }, holder);
    element("path", { class: "leaf-blade", d: leafletPath(length, width) }, g);
    element("path", { class: "leaf-vein", d: leafletVeins(length, width) }, g);
    leaflets.push(
      part(g, petioleLength * spec.at, 0, {
        r: spec.angle * 0.3,
        target: spec.angle,
        sx: 0.2,
        sy: 0.08,
        o: 0,
      }),
    );
  }
  return { petiole, leaflets };
}

function buildBud(parent, x, y, angle) {
  const g = element("g", { class: "flower-bud" }, parent);
  const inner = element("g", { transform: `rotate(${angle})` }, g);
  element(
    "path",
    {
      class: "petal",
      d: "M0 0 C-5 -3 -6 -11 0 -17 C6 -11 5 -3 0 0 Z",
    },
    inner,
  );
  element(
    "path",
    { class: "petal-hatch", d: "M-2 -3 Q-3 -8 -1 -13 M1 -3 Q2 -8 0.5 -12" },
    inner,
  );
  for (const r of [-24, 0, 24])
    element(
      "path",
      {
        class: "sepal",
        d: "M0 0 C-2 -4 -2 -9 0 -14 C2 -9 2 -4 0 0 Z",
        transform: `rotate(${r})`,
      },
      inner,
    );
  return part(g, x, y, { sx: 0, sy: 0, o: 0 });
}

function buildThorn(parent, point, side) {
  const g = element("g", { class: "flower-thorn" }, parent);
  // Prickles hook slightly downward, away from the light.
  element("path", { d: "M0 -2.2 Q2.6 -0.8 7.5 2.6 Q2.6 0.6 0 2 Z" }, g);
  const normal = point.angle + (side > 0 ? 90 : -90);
  return part(g, point.x, point.y, {
    r: normal,
    sx: 0,
    sy: 0,
    flip: side > 0 ? 1 : -1,
  });
}

function buildFlower(parent, x, y) {
  // The outer group forms the bud while the stem grows; the inner one blooms.
  const holder = element("g", { class: "flower-head" }, parent);
  const flower = element("g", {}, holder);
  const sepals = SEPALS.map((r) => {
    const g = element("g", { class: "flower-sepal" }, flower);
    element(
      "path",
      {
        class: "sepal",
        d: "M0 0 C-3.4 -6 -2.6 -18 0.4 -28 C2.8 -18 3.2 -6 0 0 Z M-1.4 -13 L-5 -16 M1.6 -18 L4.6 -21",
      },
      g,
    );
    return part(g, 0, 2, {
      r: r * 0.2,
      target: r < 0 ? r - 108 : r + 108,
      sx: 0.8,
      sy: 1,
    });
  });
  const petals = [];
  for (const spec of PETALS) {
    const g = element("g", { class: `flower-petal is-${spec.layer}` }, flower);
    if (spec.layer === "core") {
      element(
        "path",
        {
          class: "petal",
          d: "M0 0 C-10 -6 -11 -26 -2 -38 C6 -34 11 -22 9 -10 C8 -4 4 -1 0 0 Z",
        },
        g,
      );
      element(
        "path",
        {
          class: "petal-curl",
          d: "M-5 -30 C0 -36 7 -30 2 -24 C-3 -19 -6 -14 1 -12 M-7 -18 C-4 -10 4 -8 8 -12",
        },
        g,
      );
      petals.push({ ...part(g, 0, -12, { sx: 0.7, sy: 0.82 }), spec });
      continue;
    }
    element("path", { class: "petal", d: petalPath(spec.w, spec.h) }, g);
    element("path", { class: "petal-lip", d: lipPath(spec.w, spec.h) }, g);
    element("path", { class: "petal-hatch", d: hatchPath(spec.w, spec.h) }, g);
    petals.push({
      ...part(g, spec.x * 0.4, spec.y, {
        r: spec.r * 0.1,
        sx: 0.42,
        sy: 0.7,
      }),
      spec,
    });
  }
  // The hip under the flower, where the sepals meet the stem.
  element(
    "path",
    {
      class: "flower-hip",
      d: "M-5 1 C-6 6 -3 10 0 11 C3 10 6 6 5 1 C2 2 -2 2 -5 1 Z",
    },
    flower,
  );
  const head = part(holder, x, y, { r: -7, sx: 0, sy: 0 });
  const opening = part(flower, 0, 0);
  return { head, opening, sepals, petals };
}

function create() {
  const svg = element("svg", {
    class: "flower-stem",
    viewBox: `0 0 ${VIEW.width} ${VIEW.height}`,
    preserveAspectRatio: "xMaxYMax meet",
    "aria-hidden": "true",
    focusable: "false",
  });
  const defs = element("defs", {}, svg);
  const petalGradient = element(
    "linearGradient",
    { id: "flower-petal-shade", x1: "0", y1: "1", x2: "0", y2: "0" },
    defs,
  );
  element("stop", { offset: "0", class: "stop-deep" }, petalGradient);
  element("stop", { offset: "0.55", class: "stop-mid" }, petalGradient);
  element("stop", { offset: "1", class: "stop-light" }, petalGradient);
  const leafGradient = element(
    "linearGradient",
    { id: "flower-leaf-shade", x1: "0", y1: "0", x2: "1", y2: "0" },
    defs,
  );
  element("stop", { offset: "0", class: "stop-leaf-deep" }, leafGradient);
  element("stop", { offset: "1", class: "stop-leaf-light" }, leafGradient);

  const plant = element("g", { class: "flower-plant" }, svg);
  const branchesLayer = element("g", {}, plant);
  const stem = element("path", { class: "flower-stalk", d: STEM }, plant);
  const thornsLayer = element("g", {}, plant);
  const leavesLayer = element("g", {}, plant);
  const flowerLayer = element("g", {}, plant);
  document.body.append(svg);

  const stemLength = hidePath(stem);
  stem.style.strokeDashoffset = stemLength * (1 - SPROUT);
  const along = measure(stem);

  const leaves = LEAVES.map((spec) => {
    const point = along.at(spec.t);
    const normal = point.angle + (spec.side > 0 ? 90 : -90);
    const angle = spec.side > 0 ? normal + spec.angle : normal - spec.angle;
    return {
      t: spec.t,
      ...buildLeaf(leavesLayer, point.x, point.y, angle, spec.size),
    };
  });

  const branches = BRANCHES.map((spec) => {
    const start = along.at(spec.t);
    const [a, b, c, d, e, f] = spec.curve;
    const path = element(
      "path",
      {
        class: "flower-branch",
        d: `M${fixed(start.x)} ${fixed(start.y)} c${a} ${b} ${c} ${d} ${e} ${f}`,
      },
      branchesLayer,
    );
    hidePath(path);
    const tip = { x: start.x + e, y: start.y + f };
    const end =
      spec.end.kind === "leaf"
        ? buildLeaf(leavesLayer, tip.x, tip.y, spec.end.angle, spec.end.size)
        : { bud: buildBud(leavesLayer, tip.x, tip.y, spec.end.angle) };
    return { t: spec.t, path, end };
  });

  const thorns = THORNS.map((t, index) => ({
    t,
    ...buildThorn(thornsLayer, along.at(t), index % 2 ? 1 : -1),
  }));

  const top = along.at(1);
  const flower = buildFlower(flowerLayer, top.x, top.y);
  return { svg, stem, stemLength, leaves, branches, thorns, flower };
}

// Where on the growth timeline the stem tip reaches a fraction t.
const reach = (t) => Math.max(0, (t - SPROUT) / (1 - SPROUT));

function unfoldLeaf(timeline, leaf, at) {
  timeline.to(
    leaf.petiole,
    { strokeDashoffset: 0, duration: 0.025, ease: "none" },
    at,
  );
  leaf.leaflets.forEach((leaflet, index) => {
    timeline.to(
      leaflet.proxy,
      {
        r: leaflet.proxy.target,
        sx: 1,
        sy: 1,
        o: 1,
        duration: 0.06,
        ease: "sine.out",
        onUpdate: leaflet.render,
      },
      at + 0.015 + index * 0.01,
    );
  });
}

function growthTimeline(plant) {
  const timeline = gsap.timeline({ defaults: { ease: "none" } });
  timeline.to(plant.stem, { strokeDashoffset: 0, duration: 1 }, 0);
  for (const leaf of plant.leaves) unfoldLeaf(timeline, leaf, reach(leaf.t));
  for (const branch of plant.branches) {
    const at = reach(branch.t);
    timeline.to(
      branch.path,
      { strokeDashoffset: 0, duration: 0.05, ease: "sine.out" },
      at,
    );
    if (branch.end.bud) {
      const bud = branch.end.bud;
      timeline.to(
        bud.proxy,
        {
          sx: 1,
          sy: 1,
          o: 1,
          duration: 0.05,
          ease: "sine.out",
          onUpdate: bud.render,
        },
        at + 0.04,
      );
    } else unfoldLeaf(timeline, branch.end, at + 0.04);
  }
  for (const thorn of plant.thorns) {
    timeline.to(
      thorn.proxy,
      {
        sx: 1,
        sy: thorn.proxy.flip,
        duration: 0.025,
        ease: "sine.out",
        onUpdate: thorn.render,
      },
      reach(thorn.t),
    );
  }
  // A closed bud forms at the tip as the stem arrives.
  const head = plant.flower.head;
  timeline.to(
    head.proxy,
    {
      sx: 0.8,
      sy: 0.8,
      duration: 0.03,
      ease: "sine.out",
      onUpdate: head.render,
    },
    0.985,
  );
  return timeline;
}

function bloomTimeline(plant) {
  const { opening, sepals, petals } = plant.flower;
  const timeline = gsap.timeline();
  timeline.to(
    opening.proxy,
    {
      sx: 1.7,
      sy: 1.7,
      r: 3,
      duration: 1,
      ease: "sine.inOut",
      onUpdate: opening.render,
    },
    0,
  );
  sepals.forEach((sepal, index) => {
    timeline.to(
      sepal.proxy,
      {
        r: sepal.proxy.target,
        duration: 0.45,
        ease: "power1.inOut",
        onUpdate: sepal.render,
      },
      0.04 * index,
    );
  });
  const ordered = [...petals].sort(
    (a, b) => BLOOM_ORDER[a.spec.layer] - BLOOM_ORDER[b.spec.layer],
  );
  ordered.forEach((petal, index) => {
    const open =
      petal.spec.layer === "core"
        ? { sx: 1, sy: 1 }
        : { r: petal.spec.r, x: petal.spec.x, sx: 1, sy: 1 };
    timeline.to(
      petal.proxy,
      {
        ...open,
        duration: 0.5,
        ease: "power2.out",
        onUpdate: petal.render,
      },
      0.18 + index * 0.045,
    );
  });
  return timeline;
}

let media;

function start() {
  media = gsap.matchMedia();
  media.add(
    {
      motion: "(prefers-reduced-motion: no-preference)",
      reduced: "(prefers-reduced-motion: reduce)",
      desktop: "(min-width: 1000px)",
    },
    (context) => {
      const plant = create();
      const contact = document.querySelector(".contact-section");
      const cleanups = [() => plant.svg.remove()];

      if (context.conditions.reduced) {
        // No growth: the finished composition simply appears near the end.
        const growth = growthTimeline(plant).progress(1);
        const bloom = bloomTimeline(plant).progress(1);
        plant.svg.classList.add("is-still");
        if (contact)
          ScrollTrigger.create({
            trigger: contact,
            start: "top 85%",
            // Once reached it stays, including at the very bottom of the page.
            onEnter: () => plant.svg.classList.add("is-shown"),
            onLeaveBack: () => plant.svg.classList.remove("is-shown"),
          });
        cleanups.push(
          () => growth.kill(),
          () => bloom.kill(),
        );
        return () => cleanups.forEach((cleanup) => cleanup());
      }

      const growth = growthTimeline(plant);
      ScrollTrigger.create({
        animation: growth,
        trigger: document.body,
        start: "top top",
        endTrigger: contact || document.body,
        end: contact ? "top 70%" : "bottom bottom",
        scrub: 0.8,
        invalidateOnRefresh: true,
      });
      const bloom = bloomTimeline(plant);
      ScrollTrigger.create({
        animation: bloom,
        trigger: contact || document.body,
        start: contact ? "top 70%" : "bottom bottom",
        // Fully open a little before the very bottom, so it can be seen at rest.
        end: (self) =>
          Math.min(
            self.start + innerHeight * 0.55,
            ScrollTrigger.maxScroll(window) - 24,
          ),
        scrub: 1,
        invalidateOnRefresh: true,
      });

      // Over the wide project cards the plant steps back so they read cleanly.
      const projects = document.querySelector(".projects-section");
      if (projects && context.conditions.desktop) {
        ScrollTrigger.create({
          trigger: projects,
          start: "top 60%",
          end: "bottom 40%",
          onToggle: (self) =>
            gsap.to(plant.svg, {
              opacity: self.isActive ? 0.28 : 1,
              duration: 0.6,
              ease: "power2.out",
              overwrite: true,
            }),
        });
      }
      return () => cleanups.forEach((cleanup) => cleanup());
    },
  );
}

start();
// Pinned sections above may have settled since; measure once more.
requestAnimationFrame(() => ScrollTrigger.refresh());

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    media?.revert();
  });
