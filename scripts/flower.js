// Flower interlude: a layered botanical illustration, isolated from the rest
// of the page. A second, quieter figure lives only in the negative space: the
// silver halo around the bloom, the hollows under the lower petals and the
// leaves that curve beneath them.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const section = document.querySelector(".flower-interlude");
const stage = section?.querySelector(".flower-stage");
const NS = "http://www.w3.org/2000/svg";
const CX = 300;
const CY = 232;

// Deterministic jitter: the same organic bloom on every visit.
let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647 - 0.5;
};

// A cupped petal pointing up from the bloom centre, with a soft notch at its rim.
function petalPath(d0, d1, w) {
  const l = d1 - d0;
  const f = (n) => n.toFixed(1);
  return [
    `M${f(-0.3 * w)} ${f(-d0)}`,
    `C${f(-1.02 * w)} ${f(-(d0 + 0.32 * l))} ${f(-0.96 * w)} ${f(-d1)} ${f(-0.34 * w)} ${f(-d1)}`,
    `Q0 ${f(-d1 + 0.07 * l)} ${f(0.34 * w)} ${f(-d1)}`,
    `C${f(0.96 * w)} ${f(-d1)} ${f(1.02 * w)} ${f(-(d0 + 0.32 * l))} ${f(0.3 * w)} ${f(-d0)}`,
    "Z",
  ].join(" ");
}

// Outer ring first so inner petals overlap it; `depth` 0 is the outermost.
const rings = [
  { n: 7, d0: 36, d1: 146, w: 62, turn: 4 },
  { n: 6, d0: 28, d1: 121, w: 55, turn: 30 },
  { n: 6, d0: 20, d1: 97, w: 46, turn: 12 },
  { n: 5, d0: 13, d1: 73, w: 37, turn: 40 },
  { n: 4, d0: 8, d1: 51, w: 29, turn: 18 },
  { n: 3, d0: 3, d1: 32, w: 20, turn: 62 },
];

function buildPetals() {
  let markup = "";
  rings.forEach((ring, depth) => {
    for (let i = 0; i < ring.n; i++) {
      const angle = ring.turn + (360 / ring.n) * i + random() * 12;
      const stretch = 1 + random() * 0.14;
      const d1 = ring.d1 * stretch;
      const path = petalPath(ring.d0, d1, ring.w * (1 + random() * 0.1));
      const rad = (angle * Math.PI) / 180;
      // Petals open from their own base, not from the centre of the page.
      const ox = CX + Math.sin(rad) * ring.d0;
      const oy = CY - Math.cos(rad) * ring.d0 * 0.86;
      const fill = depth < 2 ? "fl-petal-outer" : "fl-petal-inner";
      markup += `<g class="fl-petal" data-depth="${depth}" data-origin="${ox.toFixed(1)} ${oy.toFixed(1)}">
        <g transform="translate(${CX} ${CY}) scale(1 0.86) rotate(${angle.toFixed(1)})">
          <path class="fl-petal-shadow" d="${path}" transform="translate(0 7) scale(1.05)"/>
          <path d="${path}" fill="url(#${fill})"/>
          <path class="fl-rim" d="${path}"/>
        </g>
      </g>`;
    }
  });
  return markup;
}

// Mirror a left-side path to the right side.
const mirror = (d) =>
  d.replace(
    /(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g,
    (_, x, y) => `${(600 - Number(x)).toFixed(1)} ${y}`,
  );

const hollow =
  "M196 360 C199 331 236 320 263 330 C285 339 289 368 281 392 C271 414 236 419 214 407 C198 398 193 380 196 360 Z";
const upperLeaf =
  "M292 452 C252 474 176 460 130 398 C190 388 254 408 292 452 Z";
const upperVein = "M290 450 C240 430 186 414 138 400";
const lowerLeaf =
  "M298 600 C252 602 210 562 198 500 C242 522 286 552 298 600 Z";
const lowerVein = "M296 596 C266 572 222 540 202 506";

function buildArt() {
  const seeds = Array.from({ length: 8 }, (_, i) => {
    const x = 233 + i * 17;
    return `<rect x="${x}" y="503" width="14" height="${i === 0 || i === 7 ? 26 : 32}" rx="6"/>`;
  }).join("");
  const thorns = [
    [301, 470, -1],
    [298, 566, 1],
    [303, 660, -1],
  ]
    .map(([x, y, s]) => `<path d="M${x} ${y} l${s * 12} -14 l${-s * 2} 18 Z"/>`)
    .join("");
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "flower-art");
  svg.setAttribute("viewBox", "0 0 600 760");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.innerHTML = `
    <defs>
      <radialGradient id="fl-glow" cx="50%" cy="44%" r="50%">
        <stop offset="0" style="stop-color:var(--fl-glow)"/>
        <stop offset="1" style="stop-color:var(--fl-glow);stop-opacity:0"/>
      </radialGradient>
      <linearGradient id="fl-petal-outer" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" style="stop-color:var(--fl-wine-deep)"/>
        <stop offset="0.55" style="stop-color:var(--fl-wine)"/>
        <stop offset="1" style="stop-color:var(--fl-wine-light)"/>
      </linearGradient>
      <linearGradient id="fl-petal-inner" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" style="stop-color:var(--fl-ink)"/>
        <stop offset="0.6" style="stop-color:var(--fl-wine-deep)"/>
        <stop offset="1" style="stop-color:var(--fl-wine)"/>
      </linearGradient>
      <radialGradient id="fl-heart" cx="${CX}" cy="${CY}" r="40" gradientUnits="userSpaceOnUse">
        <stop offset="0" style="stop-color:var(--fl-ink)"/>
        <stop offset="1" style="stop-color:var(--fl-ink);stop-opacity:0"/>
      </radialGradient>
      <linearGradient id="fl-silver" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" style="stop-color:var(--fl-silver-light)"/>
        <stop offset="0.5" style="stop-color:var(--fl-silver)"/>
        <stop offset="1" style="stop-color:var(--fl-silver-dark)"/>
      </linearGradient>
      <linearGradient id="fl-leaf" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style="stop-color:var(--fl-leaf-light)"/>
        <stop offset="1" style="stop-color:var(--fl-leaf)"/>
      </linearGradient>
      <radialGradient id="fl-hollow" cx="50%" cy="40%" r="60%">
        <stop offset="0" style="stop-color:var(--fl-ink)"/>
        <stop offset="0.55" style="stop-color:var(--fl-ink);stop-opacity:0.92"/>
        <stop offset="1" style="stop-color:var(--fl-ink);stop-opacity:0.25"/>
      </radialGradient>
      <radialGradient id="fl-shade" cx="50%" cy="50%" r="50%">
        <stop offset="0" style="stop-color:var(--fl-ink);stop-opacity:0.85"/>
        <stop offset="1" style="stop-color:var(--fl-ink);stop-opacity:0"/>
      </radialGradient>
      <radialGradient id="fl-sheen" cx="38%" cy="26%" r="42%">
        <stop offset="0" style="stop-color:var(--fl-sheen)"/>
        <stop offset="1" style="stop-color:var(--fl-sheen);stop-opacity:0"/>
      </radialGradient>
      <radialGradient id="fl-fade">
        <stop offset="0.35" stop-color="#fff"/>
        <stop offset="1" stop-color="#000"/>
      </radialGradient>
      <mask id="fl-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="760">
        <circle class="fl-reveal-circle" cx="${CX}" cy="340" r="330" fill="url(#fl-fade)"/>
      </mask>
    </defs>
    <g class="fl-comp">
      <ellipse class="fl-glow" cx="300" cy="340" rx="300" ry="360" fill="url(#fl-glow)"/>
      <g class="fl-under" mask="url(#fl-reveal)">
        <path class="fl-halo" fill="url(#fl-silver)" d="M138 330 C120 170 200 68 300 66 C400 68 480 170 462 330 C458 372 440 400 420 418 C408 450 392 478 380 500 L220 500 C208 478 192 450 180 418 C160 400 142 372 138 330 Z"/>
        <path class="fl-arc" d="M206 504 C200 560 232 614 300 622 C368 614 400 560 394 504"/>
        <g class="fl-seeds">${seeds}</g>
        <path class="fl-contour" d="M180 418 C160 400 142 372 138 330 C120 170 200 68 300 66 C400 68 480 170 462 330 C458 372 440 400 420 418"/>
        <g class="fl-hollows">
          <path class="fl-hollow" d="${hollow}" fill="url(#fl-hollow)"/>
          <path class="fl-hollow" d="${mirror(hollow)}" fill="url(#fl-hollow)"/>
          <path class="fl-notch" fill="url(#fl-hollow)" d="M300 420 C288 432 280 452 284 468 C290 474 296 472 300 466 C304 472 310 474 316 468 C320 452 312 432 300 420 Z"/>
        </g>
      </g>
      <g class="fl-botanic">
        <path class="fl-stem" d="M300 372 C305 450 293 520 302 600 C308 662 295 704 300 756"/>
        <g class="fl-thorns">${thorns}</g>
        <g class="fl-leaf" data-origin="298 600"><path d="${lowerLeaf}" fill="url(#fl-leaf)"/><path class="fl-vein" d="${lowerVein}"/></g>
        <g class="fl-leaf" data-origin="302 600"><path d="${mirror(lowerLeaf)}" fill="url(#fl-leaf)"/><path class="fl-vein" d="${mirror(lowerVein)}"/></g>
        <g class="fl-leaf" data-origin="292 452"><path d="${upperLeaf}" fill="url(#fl-leaf)"/><path class="fl-vein" d="${upperVein}"/><path class="fl-leaf-rim" d="M136 404 C190 392 250 410 290 450"/></g>
        <g class="fl-leaf" data-origin="308 452"><path d="${mirror(upperLeaf)}" fill="url(#fl-leaf)"/><path class="fl-vein" d="${mirror(upperVein)}"/><path class="fl-leaf-rim" d="${mirror("M136 404 C190 392 250 410 290 450")}"/></g>
      </g>
      <g class="fl-bloom">${buildPetals()}
        <circle class="fl-heart" cx="${CX}" cy="${CY}" r="40" fill="url(#fl-heart)"/>
        <path class="fl-core" d="M300 224 c9 -2 15 6 11 13 c-5 9 -19 7 -22 -3 c-4 -13 10 -24 24 -20"/>
      </g>
      <g class="fl-shade">
        <ellipse cx="238" cy="372" rx="62" ry="50" fill="url(#fl-shade)"/>
        <ellipse cx="362" cy="372" rx="62" ry="50" fill="url(#fl-shade)"/>
      </g>
      <ellipse class="fl-sheen" cx="300" cy="232" rx="150" ry="130" fill="url(#fl-sheen)"/>
    </g>`;
  return svg;
}

let media;

function init() {
  if (!section || !stage) return;
  const art = buildArt();
  stage.append(art);
  media = gsap.matchMedia();
  media.add("(prefers-reduced-motion: no-preference)", () => {
    section.classList.add("is-scrubbed");
    const q = gsap.utils.selector(art);
    const petals = q(".fl-petal").sort(
      (a, b) => b.dataset.depth - a.dataset.depth,
    );
    const lines = q(".fl-stem, .fl-contour, .fl-arc, .fl-vein");
    for (const line of lines) {
      const length = line.getTotalLength();
      gsap.set(line, { strokeDasharray: length, strokeDashoffset: length });
    }
    const origin = (_, el) => el.dataset.origin;
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: "top 70%",
        end: "bottom bottom",
        scrub: 0.8,
        // Measured after the pinned sections above, whose height changes.
        refreshPriority: -1,
      },
    });
    tl
      // 1. Empty stage, then only a faint wine glow.
      .from(q(".fl-glow"), { opacity: 0, duration: 1.4 }, 0.4)
      // 2. The bud appears and its petals open one by one, inside out.
      .from(
        petals,
        {
          opacity: 0,
          scale: 0.12,
          rotation: -22,
          svgOrigin: origin,
          duration: 1.1,
          stagger: 0.075,
          ease: "power2.out",
        },
        0.8,
      )
      .from(q(".fl-heart, .fl-core"), { opacity: 0, duration: 0.8 }, 0.9)
      .to(q(".fl-stem"), { strokeDashoffset: 0, duration: 1.6 }, 2.2)
      .from(q(".fl-thorns"), { opacity: 0, duration: 0.6 }, 3.2)
      .from(
        q(".fl-leaf"),
        {
          opacity: 0,
          scale: 0.2,
          svgOrigin: origin,
          duration: 1.2,
          stagger: 0.18,
          ease: "power2.out",
        },
        2.8,
      )
      .to(q(".fl-vein"), { strokeDashoffset: 0, duration: 1 }, 3.4)
      // 3. The hidden figure surfaces from the negative space around the bloom.
      .from(q(".fl-reveal-circle"), { attr: { r: 0 }, duration: 2.2 }, 4.2)
      .from(q(".fl-halo"), { opacity: 0, duration: 1.8 }, 4.2)
      .to(q(".fl-contour, .fl-arc"), { strokeDashoffset: 0, duration: 2 }, 4.5)
      .from(
        q(".fl-hollows > *"),
        {
          opacity: 0,
          scale: 0.8,
          transformOrigin: "50% 50%",
          duration: 1.4,
          stagger: 0.15,
        },
        4.8,
      )
      .from(q(".fl-seeds"), { opacity: 0, duration: 1.2 }, 5.4)
      .from(q(".fl-shade"), { opacity: 0, duration: 1.4 }, 5.2)
      // 4. Definition and depth: rims catch the light, the frame settles.
      .from(q(".fl-rim, .fl-leaf-rim"), { opacity: 0, duration: 1.2 }, 6.2)
      .from(q(".fl-sheen"), { opacity: 0, duration: 1.2 }, 6.4)
      .fromTo(
        q(".fl-comp"),
        { scale: 0.9 },
        { scale: 1, svgOrigin: "300 380", duration: 7.6 },
        0,
      )
      // 5. The bloom holds, then the whole composition dissolves.
      .to(q(".fl-under, .fl-shade"), { opacity: 0, duration: 1.2 }, 9.2)
      .to(
        q(".fl-comp"),
        {
          opacity: 0,
          scale: 1.05,
          svgOrigin: "300 380",
          duration: 1.6,
          ease: "power1.in",
        },
        9.6,
      );
    return () => section.classList.remove("is-scrubbed");
  });
  ScrollTrigger.refresh();
}

// The page above settles later (pinned projects, fonts, lazy images):
// re-measure once it does, so the scroll range matches the real layout.
const sync = () => ScrollTrigger.refresh();

init();
document.addEventListener("portfolio:projects-ready", sync);
addEventListener("load", sync, { once: true });

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    document.removeEventListener("portfolio:projects-ready", sync);
    removeEventListener("load", sync);
    media?.revert();
    stage?.querySelector(".flower-art")?.remove();
  });
