// Decorative flower between the education and contact sections: a layered SVG
// bloom whose heart reveals a faint silver figure through a mask as the reader
// scrolls. Isolated: it owns its markup, styles and ScrollTrigger, and undoes
// all of them in its cleanup.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "../styles/flower.css";

gsap.registerPlugin(ScrollTrigger);

// Rings of petals, outer to inner: count, length, width, angular offset.
const RINGS = [
  { count: 7, length: 150, width: 92, offset: 0 },
  { count: 6, length: 124, width: 82, offset: 26 },
  { count: 6, length: 98, width: 68, offset: 8 },
  { count: 5, length: 74, width: 54, offset: 40 },
  { count: 5, length: 52, width: 40, offset: 14 },
];
// The bud: the last petals, closed over the heart figure until the scroll opens them.
const BUD = { count: 4, length: 38, width: 36, offset: 30 };

// Base → edge colours per ring: the heart of the flower sits in deeper shadow.
const TONES = [
  ["#1e040b", "#4f0b1c", "#7c1a2f"],
  ["#1b030a", "#480a1a", "#72172b"],
  ["#170309", "#400918", "#681427"],
  ["#130207", "#370815", "#5c1122"],
  ["#100206", "#2f0712", "#50101e"],
  ["#0d0105", "#2a0610", "#4a0e1c"],
];

// Deterministic jitter so the bloom feels grown, not drawn with a compass.
const jitter = (seed, amount) =>
  ((Math.sin(seed * 12.9898) * 43758.5453) % 1) * amount;
const fixed = (value) => Math.round(value * 10) / 10;

function petalShape(l, w) {
  const p = (x, y) => `${fixed(x)},${fixed(y)}`;
  return [
    `M0,0`,
    `C${p(w * 0.62, -l * 0.08)} ${p(w, -l * 0.52)} ${p(w * 0.8, -l * 0.84)}`,
    `Q${p(w * 0.46, -l * 1.06)} ${p(0, -l * 0.96)}`,
    `Q${p(-w * 0.46, -l * 1.06)} ${p(-w * 0.8, -l * 0.84)}`,
    `C${p(-w, -l * 0.52)} ${p(-w * 0.62, -l * 0.08)} 0,0Z`,
  ].join(" ");
}

function petal(ring, index, { count, length, width, offset }, tone) {
  const seed = ring * 31 + index * 7 + 1;
  const angle = fixed((360 / count) * index + offset + jitter(seed, 5));
  const l = length * (1 + jitter(seed + 3, 0.07));
  const w = width * (1 + jitter(seed + 5, 0.08));
  const crease = `M0,${fixed(-l * 0.12)} Q${fixed(w * 0.12)},${fixed(-l * 0.5)} 0,${fixed(-l * 0.82)}`;
  const lip = `M${fixed(w * 0.78)},${fixed(-l * 0.85)} Q${fixed(w * 0.44)},${fixed(-l * 1.04)} 0,${fixed(-l * 0.95)} Q${fixed(-w * 0.44)},${fixed(-l * 1.04)} ${fixed(-w * 0.78)},${fixed(-l * 0.85)}`;
  return `<g transform="rotate(${angle})"><g class="flower-petal" data-ring="${ring}">
    <path class="flower-petal-body" d="${petalShape(l, w)}" fill="url(#flower-tone-${tone})"/>
    <path class="flower-detail flower-crease" d="${crease}"/>
    <path class="flower-detail flower-lip" d="${lip}"/>
  </g></g>`;
}

const ring = (spec, index, tone = index) =>
  Array.from({ length: spec.count }, (_, i) =>
    petal(index, i, spec, tone),
  ).join("");

// A ring of shadow between petal rings gives the bloom its depth.
const shade = (r) =>
  `<circle class="flower-shade" r="${r}" fill="url(#flower-shade)"/>`;

const gradients = TONES.map(
  (
    [base, mid, edge],
    i,
  ) => `<linearGradient id="flower-tone-${i}" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="${base}"/>
      <stop offset="0.55" stop-color="${mid}"/>
      <stop offset="1" stop-color="${edge}"/>
    </linearGradient>`,
).join("");

const leaf = (x, y, angle, flip = 1) => `
  <g transform="translate(${x} ${y}) rotate(${angle}) scale(1 ${flip})"><g class="flower-leaf">
    <path d="M0,0 C14,-20 48,-24 74,-6 C48,8 18,11 0,0Z" fill="url(#flower-leaf)"/>
    <path class="flower-detail flower-vein" d="M2,0 Q36,-8 70,-6 M22,-5 l10,-9 M38,-7 l10,-9 M22,-4 l11,6 M40,-6 l10,6"/>
  </g></g>`;

const SVG = `
<svg class="flower-art" viewBox="-240 -240 480 560" focusable="false" aria-hidden="true">
  <defs>
    ${gradients}
    <radialGradient id="flower-shade">
      <stop offset="0" stop-color="#0b0104" stop-opacity="0.7"/>
      <stop offset="0.7" stop-color="#0b0104" stop-opacity="0.25"/>
      <stop offset="1" stop-color="#0b0104" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="flower-glow">
      <stop offset="0" stop-color="#6e1226" stop-opacity="0.34"/>
      <stop offset="0.6" stop-color="#3a0814" stop-opacity="0.12"/>
      <stop offset="1" stop-color="#3a0814" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="flower-leaf" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#121a15"/>
      <stop offset="1" stop-color="#2e3d33"/>
    </linearGradient>
    <linearGradient id="flower-silver" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#d6d2cb"/>
      <stop offset="0.45" stop-color="#97928b"/>
      <stop offset="1" stop-color="#3f3c3a"/>
    </linearGradient>
    <radialGradient id="flower-socket">
      <stop offset="0" stop-color="#050102"/>
      <stop offset="1" stop-color="#2a0811"/>
    </radialGradient>
    <radialGradient id="flower-mask-fade">
      <stop offset="0.55" stop-color="#fff"/>
      <stop offset="1" stop-color="#000"/>
    </radialGradient>
    <mask id="flower-heart-mask" maskUnits="userSpaceOnUse" x="-90" y="-90" width="180" height="180">
      <circle class="flower-heart-reveal" r="62" fill="url(#flower-mask-fade)"/>
    </mask>
  </defs>

  <circle class="flower-glow" r="235" fill="url(#flower-glow)"/>
  <circle class="flower-frame" r="212"/>

  <g class="flower-stem-group">
    <path class="flower-stem" d="M-6,40 C-14,140 -46,222 -98,304"/>
    <path class="flower-thorns" d="M-21,150 l-9,-2 6,-6 M-38,214 l7,-6 2,8 M-64,262 l-9,-1 5,-7"/>
    ${leaf(-30, 176, -24)}
    ${leaf(-58, 244, 200, -1)}
  </g>

  <g class="flower-bloom">
    ${ring(RINGS[0], 0)}
    ${shade(128)}
    ${ring(RINGS[1], 1)}
    ${shade(104)}
    ${ring(RINGS[2], 2)}
    ${shade(80)}
    ${ring(RINGS[3], 3)}
    ${shade(58)}
    ${ring(RINGS[4], 4)}

    <g class="flower-heart" mask="url(#flower-heart-mask)">
      <g transform="translate(0 4) scale(0.62)">
        <path class="flower-heart-form" fill="url(#flower-silver)" d="M0,-60 C33,-60 50,-36 50,-8 C50,8 45,18 40,24 C38,30 36,36 30,40 L28,52 C20,58 10,60 0,60 C-10,60 -20,58 -28,52 L-30,40 C-36,36 -38,30 -40,24 C-45,18 -50,8 -50,-8 C-50,-36 -33,-60 0,-60Z"/>
        <g class="flower-heart-features">
          <path fill="url(#flower-socket)" d="M-30,0 C-30,-14 -20,-18 -10,-14 C-4,-11 -4,-2 -7,4 C-11,11 -22,12 -27,8 C-30,6 -30,3 -30,0Z"/>
          <path fill="url(#flower-socket)" d="M30,0 C30,-14 20,-18 10,-14 C4,-11 4,-2 7,4 C11,11 22,12 27,8 C30,6 30,3 30,0Z"/>
          <path fill="#1c060c" d="M0,12 C-3,17 -7,22 -5,26 C-3,28 -1,26 0,24 C1,26 3,28 5,26 C7,22 3,17 0,12Z"/>
          <path class="flower-heart-line" d="M-40,22 C-32,18 -24,20 -18,25 M40,22 C32,18 24,20 18,25 M-19,41 Q0,44 19,41 M-13,36 v10 M-6,37 v10 M0,37 v10 M6,37 v10 M13,36 v10"/>
        </g>
      </g>
    </g>

    <g class="flower-bud">${ring(BUD, 5)}</g>
  </g>
</svg>`;

export function mountFlower(host) {
  host.innerHTML = `<div class="flower-stage">${SVG}
  </div>`;

  const q = (selector) => host.querySelectorAll(selector);
  const media = gsap.matchMedia();

  media.add("(prefers-reduced-motion: no-preference)", () => {
    host.classList.add("is-scrolling");
    const stem = host.querySelector(".flower-stem");
    const frame = host.querySelector(".flower-frame");
    const stemLength = stem.getTotalLength();
    const frameLength = frame.getTotalLength();
    // Petals open outer ring first, then inward, one by one.
    const petals = [
      ...q(
        ".flower-bloom > g:not(.flower-heart):not(.flower-bud) .flower-petal",
      ),
    ];

    // Staggered tweens only render their first target up front, so the
    // hidden starting state of every staggered layer is set explicitly.
    gsap.set(q(".flower-leaf"), {
      scale: 0,
      opacity: 0,
      transformOrigin: "0% 70%",
    });
    gsap.set(petals, {
      scale: 0.15,
      opacity: 0,
      rotate: -18,
      transformOrigin: "50% 100%",
    });
    gsap.set(q(".flower-bud .flower-petal"), {
      scale: 0.2,
      opacity: 0,
      transformOrigin: "50% 100%",
    });

    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: host,
        start: "top 70%",
        end: "bottom bottom",
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });

    // 1. An empty screen, then a faint glow and the engraving plate.
    timeline
      .fromTo(
        q(".flower-glow"),
        { opacity: 0, scale: 0.6, svgOrigin: "0 0" },
        { opacity: 1, scale: 1, duration: 1.6 },
        0.4,
      )
      .fromTo(
        frame,
        { strokeDasharray: frameLength, strokeDashoffset: frameLength },
        { strokeDashoffset: 0, duration: 1.8 },
        0.5,
      )
      // 2. The flower surfaces: stem, leaves, then a closed bloom that slowly grows.
      .fromTo(
        stem,
        { strokeDasharray: stemLength, strokeDashoffset: stemLength },
        { strokeDashoffset: 0, duration: 1.4 },
        0.6,
      )
      .fromTo(
        q(".flower-thorns"),
        { opacity: 0 },
        { opacity: 1, duration: 0.6 },
        1.6,
      )
      .to(
        q(".flower-leaf"),
        { scale: 1, opacity: 1, duration: 0.9, stagger: 0.3 },
        1.1,
      )
      .fromTo(
        q(".flower-bloom"),
        { scale: 0.72, rotate: -14, svgOrigin: "0 0" },
        { scale: 0.92, rotate: 0, duration: 4, ease: "power1.out" },
        0.6,
      )
      // 3. Petals reveal themselves one at a time.
      .to(
        petals,
        {
          scale: 1,
          opacity: 1,
          rotate: 0,
          duration: 0.9,
          stagger: { each: 0.09 },
          ease: "power2.out",
        },
        1.1,
      )
      .fromTo(
        q(".flower-shade"),
        { opacity: 0 },
        { opacity: 0.55, duration: 2.6 },
        1.6,
      )
      .to(
        q(".flower-bud .flower-petal"),
        { scale: 1.05, opacity: 1, duration: 0.8, stagger: 0.12 },
        3.6,
      )
      // 4. The bud loosens and the heart figure surfaces through a widening mask.
      .fromTo(
        q(".flower-heart-reveal"),
        { attr: { r: 0 } },
        { attr: { r: 62 }, duration: 1.8, ease: "power1.inOut" },
        4.6,
      )
      .fromTo(
        q(".flower-heart"),
        { opacity: 0 },
        { opacity: 0.5, duration: 1.6 },
        4.6,
      )
      .to(
        q(".flower-bud .flower-petal"),
        {
          scale: 0.78,
          opacity: 0.5,
          rotate: 16,
          duration: 1.6,
          ease: "power1.inOut",
        },
        4.8,
      )
      // 5. Definition and depth: engraving lines, deeper shadows, full size.
      .fromTo(
        q(".flower-detail"),
        { opacity: 0 },
        { opacity: 1, duration: 1.4 },
        5.8,
      )
      .to(q(".flower-shade"), { opacity: 1, duration: 1.4 }, 5.8)
      .fromTo(
        q(".flower-heart-features"),
        { opacity: 0.4 },
        { opacity: 1, duration: 1.4 },
        5.8,
      )
      .to(
        q(".flower-bloom"),
        { scale: 1, duration: 1.4, ease: "power1.inOut" },
        5.8,
      )
      // 6. The flower holds for a moment. 7. Then it fades away.
      .to(
        q(".flower-art"),
        { opacity: 0, scale: 1.06, y: -24, duration: 1.6, ease: "power1.in" },
        8.6,
      );

    return () => {
      timeline.scrollTrigger?.kill();
      timeline.kill();
      host.classList.remove("is-scrolling");
    };
  });

  return () => {
    media.revert();
    host.replaceChildren();
  };
}

const host = document.querySelector("[data-flower]");
let cleanup;
if (host) {
  cleanup = mountFlower(host);
  // The taller scroll track changes the page height: re-measure later triggers.
  ScrollTrigger.refresh();
}

if (import.meta.hot) import.meta.hot.dispose(() => cleanup?.());
