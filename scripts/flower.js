// A quiet scroll-driven floral illustration between "Formação" and
// "Contato". Isolated module: it builds its own SVG, owns its own triggers and
// reverts everything on cleanup. With reduced motion the finished composition
// is shown still.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const SVG_NS = "http://www.w3.org/2000/svg";
const FLOWER = { x: 318, y: 236 };

// Small deterministic jitter so every petal is slightly different, always the same.
let seed = 7;
const jitter = (amount) => {
  seed = (seed * 16807) % 2147483647;
  return ((seed / 2147483647) * 2 - 1) * amount;
};
const n = (value) => Math.round(value * 10) / 10;

// A cupped petal with a soft notch, base at the origin, tip pointing up.
function petalPath(l, w) {
  const a = 1 + jitter(0.06);
  const b = 1 + jitter(0.06);
  return [
    "M0 0",
    `C${n(-w * 0.95 * a)} ${n(-l * 0.18)} ${n(-w * 1.08 * a)} ${n(-l * 0.74)} ${n(-w * 0.56)} ${n(-l * 0.96)}`,
    `C${n(-w * 0.3)} ${n(-l * 1.06 * b)} ${n(-w * 0.1)} ${n(-l * 0.93)} 0 ${n(-l * 0.97)}`,
    `C${n(w * 0.12)} ${n(-l * 0.94)} ${n(w * 0.32)} ${n(-l * 1.07 * a)} ${n(w * 0.58)} ${n(-l * 0.95)}`,
    `C${n(w * 1.08 * b)} ${n(-l * 0.74)} ${n(w * 0.95 * b)} ${n(-l * 0.18)} 0 0Z`,
  ].join("");
}
// The rolled lip along the top of a petal and a faint central vein.
const lipPath = (l, w) =>
  `M${n(-w * 0.62)} ${n(-l * 0.9)}C${n(-w * 0.32)} ${n(-l * 1)} ${n(w * 0.3)} ${n(-l * 1.01)} ${n(w * 0.62)} ${n(-l * 0.89)}`;
const veinPath = (l, w) =>
  `M0 ${n(-l * 0.12)}Q${n(w * 0.12)} ${n(-l * 0.5)} 0 ${n(-l * 0.84)}`;

function petals() {
  // Outer rings first; inner rings sit higher, which reads as a deep cup.
  const rings = [
    { count: 7, l: 150, w: 92, lift: 0, turn: 8, fill: "fl-petal-outer" },
    { count: 6, l: 122, w: 80, lift: -8, turn: 34, fill: "fl-petal-mid" },
    { count: 5, l: 94, w: 66, lift: -15, turn: 4, fill: "fl-petal-mid" },
    { count: 4, l: 66, w: 52, lift: -22, turn: 50, fill: "fl-petal-inner" },
  ];
  let markup = "";
  for (const ring of rings)
    for (let k = 0; k < ring.count; k += 1) {
      const angle = n((k * 360) / ring.count + ring.turn + jitter(9));
      markup += `<g class="fl-petal"><g transform="translate(0 ${ring.lift}) rotate(${angle})"><path d="${petalPath(ring.l, ring.w)}" fill="url(#${ring.fill})" stroke="#0a0003" stroke-width=".9" stroke-opacity=".75"/><path class="fl-ink" d="${lipPath(ring.l, ring.w)}" stroke="#8f2538" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".8"/><path class="fl-ink" d="${veinPath(ring.l, ring.w)}" stroke="#1a0206" stroke-width="1.1" fill="none" opacity=".55"/></g></g>`;
    }
  // The heart: a tight whorl turning on itself.
  for (let k = 0; k < 7; k += 1) {
    const l = 46 - k * 4.6;
    const w = 40 - k * 4;
    markup += `<g class="fl-petal"><g transform="translate(0 ${-26 - k * 1.5}) rotate(${n(k * 137.5 + 20)})"><path d="${petalPath(l, w)}" fill="url(#fl-petal-heart)" stroke="#0a0003" stroke-width=".8" stroke-opacity=".75"/><path class="fl-ink" d="${lipPath(l, w)}" stroke="#9a2a3e" stroke-width="1" fill="none" stroke-linecap="round" opacity=".8"/></g></g>`;
  }
  return markup;
}

// Leaf pointing along +x, base at the origin.
function leaf(x, y, angle, length, width, flip = 1) {
  const l = length;
  const w = width * flip;
  const veins = [0.28, 0.46, 0.64]
    .map(
      (t) =>
        `M${n(l * t)} ${n(-w * 0.02)}Q${n(l * (t + 0.08))} ${n(-w * 0.32)} ${n(l * (t + 0.2))} ${n(-w * 0.44)}M${n(l * t)} ${n(w * 0.02)}Q${n(l * (t + 0.08))} ${n(w * 0.3)} ${n(l * (t + 0.18))} ${n(w * 0.42)}`,
    )
    .join("");
  return `<g class="fl-leaf" data-x="${x}" data-y="${y}"><g transform="translate(${x} ${y}) rotate(${angle})"><path d="M0 0C${n(l * 0.25)} ${n(-w * 0.9)} ${n(l * 0.7)} ${n(-w * 0.75)} ${l} ${n(-w * 0.08)}C${n(l * 0.72)} ${n(w * 0.62)} ${n(l * 0.28)} ${n(w * 0.78)} 0 0Z" fill="url(#fl-leaf)"/><path class="fl-ink" d="M2 0Q${n(l * 0.5)} ${n(-w * 0.12)} ${n(l * 0.96)} ${n(-w * 0.08)}${veins}" stroke="#56664f" stroke-width=".9" fill="none" opacity=".7"/></g></g>`;
}

function artwork() {
  return `
<svg class="flower-art" viewBox="0 0 600 820" xmlns="${SVG_NS}" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="fl-halo"><stop offset="0" stop-color="#4a0815" stop-opacity=".38"/><stop offset=".55" stop-color="#3a0712" stop-opacity=".14"/><stop offset="1" stop-color="#3a0712" stop-opacity="0"/></radialGradient>
    <radialGradient id="fl-pool"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".6" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="fl-light"><stop offset="0" stop-color="#fff" stop-opacity=".82"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="fl-core"><stop offset="0" stop-color="#0d0103" stop-opacity=".9"/><stop offset="1" stop-color="#0d0103" stop-opacity="0"/></radialGradient>
    <linearGradient id="fl-petal-outer" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0c0103"/><stop offset=".5" stop-color="#330512"/><stop offset="1" stop-color="#561020"/></linearGradient>
    <linearGradient id="fl-petal-mid" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#120105"/><stop offset=".55" stop-color="#440a1b"/><stop offset="1" stop-color="#6a1427"/></linearGradient>
    <linearGradient id="fl-petal-inner" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#160206"/><stop offset=".6" stop-color="#520f21"/><stop offset="1" stop-color="#7b1a2e"/></linearGradient>
    <linearGradient id="fl-petal-heart" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0e0103"/><stop offset=".7" stop-color="#4a0c1c"/><stop offset="1" stop-color="#74182b"/></linearGradient>
    <linearGradient id="fl-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#151c16"/><stop offset=".6" stop-color="#26332a"/><stop offset="1" stop-color="#344235"/></linearGradient>
    <linearGradient id="fl-stem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3a2d"/><stop offset="1" stop-color="#111712"/></linearGradient>
    <linearGradient id="fl-bone" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#a29f97"/><stop offset=".45" stop-color="#6d6a64"/><stop offset="1" stop-color="#262522"/></linearGradient>
    <linearGradient id="fl-jaw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#77746d"/><stop offset="1" stop-color="#22211f"/></linearGradient>
    <mask id="fl-skull-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="820"><circle class="fl-skull-light" cx="232" cy="640" r="150" fill="url(#fl-light)"/></mask>
  </defs>
  <g class="fl-composition">
    <ellipse class="fl-halo" cx="${FLOWER.x}" cy="${FLOWER.y + 10}" rx="270" ry="240" fill="url(#fl-halo)"/>
    <ellipse class="fl-pool" cx="236" cy="680" rx="190" ry="120" fill="url(#fl-pool)"/>
    <g class="fl-skull" mask="url(#fl-skull-mask)" opacity=".78">
      <g transform="translate(150 586) rotate(-14 60 60) scale(1.08)">
        <path d="M30 84C12 76 4 52 13 33 23 12 49 1 72 5 95 9 108 26 110 44c1 6-1 10 2 14l1 4c3 6 5 10 3 14-4 2-6 4-5 8 1 6-3 10-9 11H84c-6 0-10-4-14-8-10 2-22 2-30 0Z" fill="url(#fl-bone)"/>
        <path d="M74 97c6 3 16 3 26 2 5 1 7 6 4 11-9 5-22 5-30 0-4-4-5-9 0-13Z" fill="url(#fl-jaw)"/>
        <path d="M80 50c7-5 18-4 23 2 3 6 0 14-7 16-8 2-16-2-18-8-1-4 0-7 2-10Z" fill="#0f0e0d"/>
        <path d="M110 66c3 3 4 7 3 11l-6-1c0-4 1-7 3-10Z" fill="#141312"/>
        <g class="fl-ink" fill="none" stroke-linecap="round">
          <path d="M70 84c-2-6 2-12 10-13 8-1 16 1 22 5" stroke="#3a3834" stroke-width="1.4"/>
          <path d="M36 30C54 19 80 21 96 40" stroke="#d3d0c8" stroke-width="1" opacity=".55"/>
          <path d="M44 14c4 4 2 8 7 10 5 2 4 6 9 7" stroke="#55524c" stroke-width=".9" opacity=".7"/>
          <path d="M86 96v4M92 96v4.5M98 95.5v4" stroke="#2e2c29" stroke-width="1.1"/>
          <path d="M28 82c6-6 8-14 6-22" stroke="#3a3834" stroke-width="1" opacity=".6"/>
        </g>
      </g>
    </g>
    <path class="fl-stem" d="M${FLOWER.x} ${FLOWER.y + 70}C${FLOWER.x - 6} ${FLOWER.y + 160} ${FLOWER.x + 14} ${FLOWER.y + 230} ${FLOWER.x - 6} ${FLOWER.y + 320}S${FLOWER.x - 22} ${FLOWER.y + 480} ${FLOWER.x - 30} ${FLOWER.y + 570}" stroke="url(#fl-stem)" stroke-width="7" fill="none" stroke-linecap="round"/>
    <g class="fl-thorns" fill="#1c241d">
      <path d="M321 370l11-9-7 13Z"/><path d="M313 444l-12-6 13 1Z"/><path d="M308 520l12-8-8 13Z"/><path d="M297 610l-12-4 12-1Z"/>
    </g>
    ${leaf(316, 400, 205, 128, 44)}
    ${leaf(310, 488, -18, 118, 40, -1)}
    ${leaf(298, 692, 192, 104, 34, -1)}
    <g class="fl-sepals" fill="#1f2a21">
      <path d="M318 300c-24 8-44 22-60 40 22-6 42-16 60-30Z"/><path d="M320 300c22 10 40 24 54 44-20-8-38-20-54-34Z"/><path d="M318 302c-4 18-4 34 0 52 4-18 5-34 2-52Z"/>
    </g>
    <g class="fl-bloom" transform="translate(${FLOWER.x} ${FLOWER.y}) scale(1 .8)">
      ${petals()}
      <ellipse class="fl-depth" cx="0" cy="-30" rx="46" ry="38" fill="url(#fl-core)"/>
    </g>
    <g class="fl-fall" opacity="0"><path d="${petalPath(34, 22)}" fill="url(#fl-petal-mid)" transform="translate(370 330) rotate(150)"/></g>
  </g>
</svg>`;
}

let cleanup = () => {};

export function mountFlower(host) {
  const stage = host.querySelector(".flower-stage");
  if (!stage || stage.firstElementChild) return;
  stage.innerHTML = artwork();
  const svg = stage.firstElementChild;
  const media = gsap.matchMedia();
  media.add("(prefers-reduced-motion: no-preference)", () => {
    const q = gsap.utils.selector(svg);
    const stem = q(".fl-stem")[0];
    const stemLength = stem.getTotalLength();
    const petalGroups = q(".fl-petal").reverse(); // heart first, then outward
    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: host,
        start: "top 65%",
        end: "bottom bottom",
        scrub: 0.8,
      },
    });
    // 1. An empty, dark stage; 2. the flower begins to appear.
    timeline
      .from(
        q(".fl-halo"),
        {
          opacity: 0,
          scale: 0.6,
          svgOrigin: `${FLOWER.x} ${FLOWER.y}`,
          duration: 18,
        },
        4,
      )
      .fromTo(
        stem,
        { strokeDasharray: stemLength, strokeDashoffset: stemLength },
        { strokeDashoffset: 0, duration: 20 },
        6,
      )
      .from(
        q(".fl-sepals path"),
        {
          opacity: 0,
          scale: 0.4,
          svgOrigin: `${FLOWER.x} ${FLOWER.y + 66}`,
          stagger: 1.5,
          duration: 6,
        },
        12,
      )
      // 3. Petals unfold one by one, from the heart outward.
      .from(
        petalGroups,
        {
          opacity: 0,
          scale: 0.25,
          rotation: -28,
          svgOrigin: "0 0",
          duration: 7,
          stagger: 1.15,
          ease: "power2.out",
        },
        9,
      )
      .from(q(".fl-thorns path"), { opacity: 0, duration: 3, stagger: 1 }, 30)
      // 4. The skull surfaces from the shadow beside the stem.
      .from(q(".fl-pool"), { opacity: 0, duration: 12 }, 40)
      .fromTo(
        q(".fl-skull-light"),
        { attr: { r: 0 } },
        { attr: { r: 150 }, duration: 18, ease: "power1.inOut" },
        44,
      )
      .from(q(".fl-skull > g"), { y: 14, duration: 18, ease: "power1.out" }, 44)
      // 5. Definition and depth: engraved lines and the shadow at the heart.
      .from(q(".fl-ink"), { opacity: 0, duration: 10, stagger: 0.08 }, 56)
      .from(q(".fl-depth"), { opacity: 0, duration: 10 }, 58)
      .to(
        q(".fl-composition"),
        { scale: 1.035, svgOrigin: "300 420", duration: 14 },
        58,
      )
      // 6. A pause: the flower holds the screen. 7. One petal falls, all fades.
      .to(q(".fl-fall"), { opacity: 1, duration: 3 }, 80)
      .to(
        q(".fl-fall"),
        {
          x: -110,
          y: 300,
          rotation: -70,
          svgOrigin: "370 330",
          duration: 18,
          ease: "sine.in",
        },
        80,
      )
      .to(
        q(".fl-composition"),
        { opacity: 0, scale: 1.08, duration: 16, ease: "power1.in" },
        86,
      );
    q(".fl-leaf").forEach((leafGroup, index) =>
      timeline.from(
        leafGroup,
        {
          opacity: 0,
          scale: 0.3,
          rotation: -12,
          svgOrigin: `${leafGroup.dataset.x} ${leafGroup.dataset.y}`,
          duration: 9,
          ease: "power1.out",
        },
        26 + index * 3,
      ),
    );
    return () => timeline.scrollTrigger?.kill();
  });
  cleanup = () => {
    media.revert();
    stage.replaceChildren();
  };
}

const host = document.querySelector("[data-flower]");
let observer;
if (host) {
  // Build only when the reader gets near; nothing is painted before that.
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      mountFlower(host);
      ScrollTrigger.refresh();
    },
    { rootMargin: "100% 0px" },
  );
  observer.observe(host);
}

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    observer?.disconnect();
    cleanup();
  });
