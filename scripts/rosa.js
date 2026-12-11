// Rosa Caveira: a rose that opens as the page scrolls past it.
// Five versions for review, picked with ?rosa=1..5. Scroll progress lives in --p (0..1)
// on the stage and in --q (0..1) on each piece, so the styles do the drawing.

const stage = document.querySelector(".rosa-stage");

// Petal shapes share one 200x280 drawing; the calyx sits at (100, 146).
const PARTS = [
  // key, class, path, style
  ["back", "pt g1", "M100 140C70 140 40 124 34 96C30 78 38 60 52 52C58 66 70 74 84 76C80 96 86 120 100 140Z", "--r:-40deg"],
  ["back", "pt g1", "M100 140C130 140 160 124 166 96C170 78 162 60 148 52C142 66 130 74 116 76C120 96 114 120 100 140Z", "--r:40deg"],
  ["back", "pt g1", "M60 62C66 40 84 30 100 34C116 30 134 40 140 62C126 54 112 52 100 56C88 52 74 54 60 62Z", "--r:0deg"],
  ["cup", "pt g2", "M56 90C54 64 74 48 100 48C126 48 146 64 144 90C142 118 124 140 100 142C76 140 58 118 56 90Z", "--r:0deg"],
  ["curl", "pt g7", "M66 72C72 56 88 50 100 52C92 58 86 68 86 80C78 76 72 74 66 72Z", "--r:-18deg"],
  ["curl", "pt g7r", "M134 72C128 56 112 50 100 52C108 58 114 68 114 80C122 76 128 74 134 72Z", "--r:18deg"],
  ["bud", "pt g5", "M84 78C84 62 94 56 102 56C112 56 118 64 117 76C116 90 108 98 100 98C92 98 84 90 84 78Z", "--r:0deg"],
  ["fold", "pt g6", "M90 70C94 62 108 60 113 68C106 66 98 68 95 76C93 74 92 72 90 70Z", "--r:14deg"],
  ["frontL", "pt g3", "M54 92C58 120 78 140 104 142C88 128 80 108 84 88C74 86 62 88 54 92Z", "--r:-28deg"],
  ["frontR", "pt g4", "M146 92C142 120 122 140 96 142C112 128 120 108 116 88C126 86 138 88 146 92Z", "--r:28deg"],
  ["frontC", "pt g8", "M76 116C86 130 114 130 124 116C118 134 108 142 100 142C92 142 82 134 76 116Z", "--r:0deg"],
  ["spiral", "ln sp", "M103 64C114 64 118 76 110 84C102 91 90 86 90 76C90 68 98 64 104 68C108 71 107 78 101 79M86 66C90 58 100 54 110 57", ""],
  ["edges", "ln ed", "M54 92C62 88 74 86 84 88M146 92C138 88 126 86 116 88M76 116C86 130 114 130 124 116", ""],
  ["rim", "ln rim", "M34 96C34 82 42 66 52 56M166 96C166 82 158 66 148 56M66 72C74 60 86 54 100 52C114 54 126 60 134 72", ""],
  ["sepals", "pt lf", "M84 140C88 154 95 157 100 150C105 157 112 154 116 140C108 147 92 147 84 140Z", "--r:0deg"],
];
const STEM = [
  ["stem", "ln st", "M100 146C97 180 104 214 99 272", ""],
  ["thorns", "th", "M99 176l-10-4 9 10z", ""],
  ["thorns", "th", "M102 222l10-5-8 11z", ""],
  ["thorns", "th", "M100 258l-9-3 8 8z", ""],
  ["leaves", "lf leaf", "M98 200C80 186 58 190 44 179C53 203 76 213 98 206Z", "--o:100% 60%"],
  ["leaves", "ln vein", "M96 203C80 198 64 192 50 183", ""],
  ["leaves", "lf leaf", "M101 238C118 224 141 226 156 213C147 238 124 249 101 244Z", "--o:0% 60%"],
  ["leaves", "ln vein", "M103 241C120 236 136 228 150 218", ""],
];


const DEFS = `<svg class="rosa-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
<linearGradient id="rz-g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a1426"/><stop offset=".45" stop-color="#3a0a14"/><stop offset="1" stop-color="#0e0407"/></linearGradient>
<radialGradient id="rz-g2" cx=".5" cy=".28" r=".75"><stop offset="0" stop-color="#7d182b"/><stop offset=".6" stop-color="#430c16"/><stop offset="1" stop-color="#1c0509"/></radialGradient>
<linearGradient id="rz-g3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22060c"/><stop offset=".65" stop-color="#5e1222"/><stop offset="1" stop-color="#8e2034"/></linearGradient>
<linearGradient id="rz-g4" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#1a050a"/><stop offset=".65" stop-color="#521020"/><stop offset="1" stop-color="#80192d"/></linearGradient>
<radialGradient id="rz-g5" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#a8283e"/><stop offset=".55" stop-color="#6b1324"/><stop offset="1" stop-color="#2e0710"/></radialGradient>
<linearGradient id="rz-g6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7394f"/><stop offset="1" stop-color="#6b1324"/></linearGradient>
<linearGradient id="rz-g7" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f1f33"/><stop offset="1" stop-color="#3b0912"/></linearGradient>
<linearGradient id="rz-g7r" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#80192d"/><stop offset="1" stop-color="#330810"/></linearGradient>
<linearGradient id="rz-g8" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a172a"/><stop offset="1" stop-color="#22060c"/></linearGradient>
</defs></svg>`;

const OPEN = {
  stem: [0, 0.35], leaves: [0.2, 0.45], thorns: [0.3, 0.45], sepals: [0.34, 0.5],
  back: [0.4, 0.64], outer: [0.44, 0.7], cup: [0.5, 0.74], frontL: [0.57, 0.81],
  frontR: [0.6, 0.84], frontC: [0.63, 0.87], curl: [0.64, 0.9], bud: [0.68, 0.92],
  fold: [0.74, 0.95], spiral: [0.78, 1], edges: [0.8, 1], rim: [0.84, 1],
};
const DRAW = {
  stem: [0, 0.3], leaves: [0.1, 0.36], thorns: [0.2, 0.36], sepals: [0.3, 0.48],
  back: [0.24, 0.5], outer: [0.28, 0.54], cup: [0.32, 0.6], frontL: [0.38, 0.64],
  frontR: [0.4, 0.66], frontC: [0.42, 0.68], curl: [0.44, 0.7], bud: [0.47, 0.72],
  fold: [0.5, 0.74], spiral: [0.54, 0.78], edges: [0.58, 0.8], rim: [0.62, 0.84],
};
const shift = (map, from, to) =>
  Object.fromEntries(Object.entries(map).map(([k, [a, b]]) => [k, [from + a * (to - from), from + b * (to - from)]]));

function piece([key, cls, d, style], times) {
  const [a, b] = times?.[key] ?? [0, 0];
  const timing = times ? ` data-a="${a}" data-b="${b}"` : "";
  return `<path class="${cls}" d="${d}" pathLength="1"${style ? ` style="${style}"` : ""}${timing}/>`;
}
const rose = (times, { stem = true, cls = "", box = "0 0 200 280" } = {}) =>
  `<svg class="rosa-svg ${cls}" viewBox="${box}" focusable="false">` +
  (stem ? `<g class="rosa-stem">${STEM.map((p) => piece(p, times)).join("")}</g>` : "") +
  `<g class="rosa-head">${PARTS.map((p) => piece(p, times)).join("")}</g></svg>`;

// 3: a rose built from petals in real 3D space.
function rose3d() {
  const rings = [
    { n: 5, w: 9, h: 30, off: 16, t1: 2, a: 0.3, b: 0.8, sepal: true },
    { n: 9, w: 34, h: 40, off: 2, t1: 10, a: 0.22, b: 0.7, tone: 0 },
    { n: 7, w: 30, h: 36, off: 1, t1: 30, a: 0.34, b: 0.8, tone: 1 },
    { n: 6, w: 24, h: 30, off: 1, t1: 50, a: 0.46, b: 0.9, tone: 2 },
    { n: 5, w: 18, h: 24, off: 0, t1: 66, a: 0.58, b: 0.97, tone: 3 },
    { n: 3, w: 13, h: 18, off: 0, t1: 80, a: 0.7, b: 1, tone: 4 },
  ];
  let html = "";
  rings.forEach((ring, i) => {
    for (let k = 0; k < ring.n; k++) {
      const ang = (360 / ring.n) * k + i * 23;
      html += `<i class="r3-petal${ring.sepal ? " r3-sepal" : ""}" data-a="${ring.a}" data-b="${ring.b}" style="--ang:${ang}deg;--w:${ring.w};--h:${ring.h};--off:${ring.off};--t1:${ring.t1};--tone:${ring.tone ?? 0}"></i>`;
    }
  });
  return `<div class="r3"><div class="r3-glow"></div><div class="r3-head">${html}</div></div>`;
}

// 4: a thorny stem that grows in from both sides and meets in a small rose.
function divider() {
  const left = "M10 132C150 112 240 160 360 128C420 112 462 108 500 116";
  const right = "M990 132C850 112 760 160 640 128C580 112 538 108 500 116";
  const thorns = [
    [120, 121, -1], [205, 138, 1], [290, 147, -1], [395, 120, 1],
  ];
  const t = (x, y, dir, i, mirror) => {
    const X = mirror ? 1000 - x : x;
    const s = mirror ? -1 : 1;
    const d = `M${X - 6 * s} ${y}L${X + 9 * s} ${y + 13 * dir}L${X + 6 * s} ${y}Z`;
    return `<path class="th" d="${d}" data-a="${0.12 + i * 0.1}" data-b="${0.22 + i * 0.1}"/>`;
  };
  const leaf = (x, y, flip, a) =>
    `<g transform="translate(${x} ${y}) scale(${flip} 1)"><path class="lf leaf" style="--o:0% 100%" d="M0 0C10 -22 34 -30 56 -26C46 -6 24 4 0 0Z" data-a="${a}" data-b="${a + 0.16}"/><path class="ln vein" pathLength="1" d="M2 -1C18 -10 34 -18 52 -24" data-a="${a}" data-b="${a + 0.16}"/></g>`;
  return (
    `<svg class="rosa-svg rosa-divider" viewBox="0 0 1000 220" focusable="false">` +
    `<path class="ln st" pathLength="1" d="${left}" data-a="0" data-b="0.55"/>` +
    `<path class="ln st" pathLength="1" d="${right}" data-a="0" data-b="0.55"/>` +
    thorns.map((p, i) => t(...p, i, false) + t(...p, i, true)).join("") +
    leaf(250, 150, 1, 0.24) + leaf(750, 150, -1, 0.24) + leaf(430, 118, -1, 0.38) + leaf(570, 118, 1, 0.38) +
    `<svg x="420" y="-5" width="160" height="224" viewBox="0 0 200 280" overflow="visible">${rose(shift(OPEN, 0.45, 1), { stem: false }).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</svg>` +
    `</svg>`
  );
}

// 5: a black rose against an ember glow, petals falling as it passes.
function ember() {
  const falling = [
    [-30, 0.0], [24, 0.18], [-8, 0.36], [36, 0.5],
  ]
    .map(([x, d], i) => `<i class="r5-fall" style="--x:${x};--d:${d};--i:${i}"><svg viewBox="0 0 20 24"><path d="M10 0C18 6 20 16 10 24C0 16 2 6 10 0Z"/></svg></i>`)
    .join("");
  return `<div class="r5"><div class="r5-glow"></div>${rose(null, { cls: "r5-rose" })}${falling}</div>`;
}

const BUILD = {
  1: () => rose(OPEN, { cls: "r1" }),
  2: () => rose(DRAW, { cls: "r2" }),
  3: rose3d,
  4: divider,
  5: ember,
};

if (stage) {
  const asked = Number.parseInt(new URLSearchParams(location.search).get("rosa") ?? "", 10);
  const version = asked >= 1 && asked <= 5 ? asked : 1;
  stage.dataset.rosa = String(version);
  stage.querySelector(".rosa-inner").innerHTML = DEFS + BUILD[version]();

  const pieces = [...stage.querySelectorAll("[data-a]")].map((el) => ({
    el, a: Number(el.dataset.a), b: Number(el.dataset.b), last: -1,
  }));
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (n) => Math.min(1, Math.max(0, n));
  let frame = 0;

  const update = () => {
    frame = 0;
    const box = stage.getBoundingClientRect();
    const vh = innerHeight;
    if (box.bottom < -vh || box.top > vh * 2) return;
    let p = 1;
    let out = 1;
    if (!reduce.matches && root.dataset.motion !== "reduced") {
      // 0 when the stage enters at the bottom, 1 a little after it reaches the top.
      p =
        version === 4
          ? clamp((vh - box.top) / ((vh + box.height) / 2))
          : clamp((vh - box.top) / (vh + Math.max(0, box.height - vh) * 0.55));
      out = version === 4 ? 1 : clamp(box.bottom / (vh * 0.6));
    }
    stage.style.setProperty("--p", p.toFixed(4));
    stage.style.setProperty("--out", out.toFixed(3));
    for (const piece of pieces) {
      const q = clamp((p - piece.a) / (piece.b - piece.a || 1));
      if (Math.abs(q - piece.last) > 0.001) {
        piece.el.style.setProperty("--q", q.toFixed(4));
        piece.last = q;
      }
    }
  };
  const ask = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask, { passive: true });
  reduce.addEventListener?.("change", ask);
  new MutationObserver(ask).observe(root, { attributes: true, attributeFilter: ["data-motion", "data-theme"] });
  update();
}
