// Pétalas que acompanham a leitura, como um ornamento discreto.
// Uma pétala por seção, em três planos de profundidade (longe, foco, perto),
// e no fim da página as pétalas se juntam e formam uma flor.
// Tudo é guiado pelo scroll (scrub): nada roda em loop infinito.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "../styles/petals.css";

gsap.registerPlugin(ScrollTrigger);

const SVG_NS = "http://www.w3.org/2000/svg";
const VIEWBOX = "0 0 100 120";

// Três formas de pétala, com a base em (50, 116).
const SHAPES = [
  "M50 116C33 106 10 84 7 57C4 31 18 9 36 6C43 5 47 9 50 13C53 8 58 4 66 5C85 8 97 31 93 57C89 84 67 106 50 116Z",
  "M50 116C36 104 16 80 14 52C12 26 26 6 44 4C50 3 53 7 56 9C62 5 70 6 76 10C90 20 92 44 86 64C79 88 63 106 50 116Z",
  "M50 116C30 102 9 78 10 50C11 24 30 5 52 5C74 5 92 22 90 48C88 64 80 70 72 66C66 63 68 74 64 84C60 96 55 108 50 116Z",
];
const FOLD =
  "M90 48C88 64 80 70 72 66C66 63 68 74 64 84C70 76 74 72 80 70C86 66 89 58 90 48Z";
const VEIN = "M50 114C47 92 46 62 50 20C54 62 53 92 50 114Z";
const RIM = [
  "M11 50C9 30 20 10 36 7C43 6 47 10 50 14C53 9 58 5 66 6C84 9 94 30 91 52",
  "M16 48C15 26 27 8 44 5C50 4 53 8 56 10C63 6 71 7 77 12C89 22 90 42 86 60",
  "M12 46C13 24 31 7 52 7C73 7 89 23 88 46",
];

// Tons do vermelho profundo ao vinho, sempre mais escuros na base.
const TONES = {
  rubro: ["#24030a", "#5a0a18", "#8a1426", "#a51f33"],
  bordo: ["#1d0207", "#4a0812", "#741020", "#87192a"],
  vinho: ["#140105", "#350510", "#5a0b1a", "#6d1222"],
};

function defsMarkup() {
  const gradients = Object.entries(TONES)
    .map(
      ([name, [a, b, c, d]]) => `
      <radialGradient id="fl-${name}" cx="50%" cy="96%" r="105%" fx="50%" fy="100%">
        <stop offset="0" stop-color="${a}"/>
        <stop offset=".34" stop-color="${b}"/>
        <stop offset=".74" stop-color="${c}"/>
        <stop offset="1" stop-color="${d}"/>
      </radialGradient>`,
    )
    .join("");
  return `<svg class="fl-defs" aria-hidden="true" focusable="false"><defs>${gradients}
    <linearGradient id="fl-sheen" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#ff9aa6" stop-opacity="0"/>
      <stop offset=".55" stop-color="#ff9aa6" stop-opacity=".16"/>
      <stop offset="1" stop-color="#ff9aa6" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="fl-shade" cx="50%" cy="100%" r="60%">
      <stop offset="0" stop-color="#000" stop-opacity=".55"/>
      <stop offset="1" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
  </defs></svg>`;
}

function petalSvg(shape, tone, className = "") {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", VIEWBOX);
  svg.setAttribute("focusable", "false");
  if (className) svg.setAttribute("class", className);
  svg.innerHTML = `
    <path d="${SHAPES[shape]}" fill="url(#fl-${tone})"/>
    <path d="${SHAPES[shape]}" fill="url(#fl-shade)"/>
    <path d="${VEIN}" fill="url(#fl-sheen)"/>
    ${shape === 2 ? `<path d="${FOLD}" fill="#ff8f9c" fill-opacity=".14"/>` : ""}
    <path d="${RIM[shape]}" fill="none" stroke="#ff9eaa" stroke-opacity=".2" stroke-width="1.1" stroke-linecap="round"/>`;
  return svg;
}

// Cada plano tem tamanho, desfoque, opacidade e velocidade de parallax próprios:
// é isso que dá a sensação de câmera atravessando camadas.
const DEPTH = {
  far: { size: 0.5, opacity: 0.42, parallax: 0.45 },
  mid: { size: 0.9, opacity: 0.82, parallax: 1 },
  near: { size: 1.75, opacity: 0.5, parallax: 1.9 },
};

// Uma pétala por seção, posicionada nas margens que o conteúdo deixa livres.
// x e y são frações da tela; dx e dy, o deslocamento ao longo da seção.
const SECTION_PETALS = [
  {
    id: "inicio",
    depth: "far",
    x: 0.9,
    y: 0.26,
    dx: -0.04,
    dy: -0.35,
    rot: [-20, 70],
    tilt: 40,
    shape: 0,
    tone: "rubro",
    start: "top top",
    hero: true,
  },
  {
    id: "sobre",
    depth: "mid",
    x: 0.06,
    y: 0.72,
    dx: 0.08,
    dy: -0.5,
    rot: [30, -55],
    tilt: 70,
    shape: 1,
    tone: "bordo",
  },
  {
    id: "experiencia",
    depth: "near",
    x: 1.08,
    y: 0.18,
    dx: -1.25,
    dy: 0.42,
    rot: [-40, 120],
    tilt: 110,
    shape: 2,
    tone: "vinho",
    cross: true,
  },
  {
    id: "ia",
    depth: "far",
    x: 0.88,
    y: 0.2,
    dx: -0.52,
    dy: 0.34,
    rot: [10, -80],
    tilt: 60,
    shape: 0,
    tone: "rubro",
    approach: true,
  },
  {
    id: "projetos",
    depth: "far",
    x: 0.06,
    y: 0.84,
    dx: 0.05,
    dy: -0.4,
    rot: [0, 140],
    tilt: 90,
    shape: 1,
    tone: "bordo",
  },
  {
    id: "tecnologias",
    depth: "mid",
    x: 0.94,
    y: 0.4,
    dx: -0.06,
    dy: -0.45,
    rot: [-15, 75],
    tilt: 50,
    shape: 2,
    tone: "rubro",
  },
  {
    id: "formacao",
    depth: "near",
    x: 0.84,
    y: 1.12,
    dx: 0.3,
    dy: -1.3,
    rot: [60, -50],
    tilt: 90,
    shape: 0,
    tone: "bordo",
    cross: true,
  },
];
const MOBILE_KEEP = new Set(["inicio", "experiencia", "ia", "tecnologias"]);

// Flor vista de cima: o anel externo se abre e os internos giram em espiral,
// do vermelho mais vivo (fora) ao vinho (no miolo).
const FLOWER = [
  ...[0, 72, 144, 216, 288].map((a) => ({
    a,
    s: 1,
    r: 0.04,
    twist: 8,
    shape: 0,
    tone: "rubro",
  })),
  ...[36, 108, 180, 252, 324].map((a) => ({
    a,
    s: 0.82,
    r: 0.05,
    twist: 22,
    shape: 1,
    tone: "rubro",
  })),
  ...[10, 100, 190, 280].map((a) => ({
    a,
    s: 0.62,
    r: 0.07,
    twist: 48,
    shape: 0,
    tone: "bordo",
  })),
  ...[60, 180, 300].map((a) => ({
    a,
    s: 0.44,
    r: 0.08,
    twist: 72,
    shape: 2,
    tone: "bordo",
  })),
  ...[30, 210].map((a) => ({
    a,
    s: 0.3,
    r: 0.06,
    twist: 95,
    shape: 2,
    tone: "vinho",
  })),
];
const HEART =
  '<svg viewBox="-20 -20 40 40" focusable="false"><circle r="17" fill="url(#fl-vinho)"/>' +
  '<path d="M0 0c3-1 5 2 3 5-3 4-9 2-10-3-1-6 5-11 11-10 7 2 10 9 7 15" fill="none" stroke="#ff8f9c" stroke-opacity=".28" stroke-width="1.6" stroke-linecap="round"/></svg>';

// Aleatoriedade determinística: a mesma "dança" em toda visita.
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let layer;
let media;

function buildLayer() {
  layer = document.createElement("div");
  layer.className = "flower-petals";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = defsMarkup();
  document.body.append(layer);
}

function makePetal(config) {
  const petal = document.createElement("div");
  petal.className = `fl-petal fl-${config.depth}`;
  const motion = document.createElement("div");
  motion.className = "fl-motion";
  // Duas cópias sobrepostas, uma nítida e outra desfocada: trocar a opacidade
  // entre elas simula o foco da câmera sem animar filtros (mais leve).
  const soft = petalSvg(config.shape, config.tone, "fl-soft");
  const sharp = petalSvg(config.shape, config.tone, "fl-sharp");
  motion.append(soft, sharp);
  petal.append(motion);
  layer.append(petal);
  return { petal, motion, soft, sharp };
}

function sectionPetals({ isMobile, baseSize }) {
  const vw = () => innerWidth;
  const vh = () => innerHeight;
  const configs = SECTION_PETALS.filter(
    (c) => !isMobile || MOBILE_KEEP.has(c.id),
  );
  for (const config of configs) {
    const section = document.getElementById(config.id);
    if (!section) continue;
    const depth = DEPTH[config.depth];
    const size = Math.round(baseSize * depth.size);
    const { petal, motion, soft, sharp } = makePetal(config);
    // No celular as pétalas ficam mais perto das bordas e cruzam menos a tela.
    const edge = isMobile ? (config.x > 0.5 ? 0.97 : 0.03) : config.x;
    gsap.set(petal, {
      width: size,
      height: size * 1.2,
      left: () => edge * vw() - size / 2,
      top: () => config.y * vh() - size * 0.6,
    });
    const blurred = config.depth !== "mid";
    gsap.set(soft, { opacity: blurred ? 1 : 0 });
    gsap.set(sharp, { opacity: blurred ? 0 : 1 });

    const travel = depth.parallax * (isMobile ? 0.7 : 1);
    const dx = () => config.dx * vw() * (isMobile ? 0.5 : 1);
    const dy = () => config.dy * vh() * travel;
    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: config.start ?? "top bottom",
        end: "bottom top",
        scrub: 1.2,
        invalidateOnRefresh: true,
      },
    });
    // Trajeto em curva suave (não linear), com rotação e leve giro em 3D.
    timeline.fromTo(
      motion,
      { x: 0, y: 0, rotation: config.rot[0], rotationY: 0, rotationX: 0 },
      {
        keyframes: {
          x: [
            0,
            () => dx() * 0.35 + size * 0.15,
            () => dx() * 0.7 - size * 0.1,
            dx,
          ],
          y: [0, () => dy() * 0.3, () => dy() * 0.68, dy],
          rotationY: [0, config.tilt * 0.6, config.tilt * 0.3, config.tilt],
          rotationX: [0, 18, -12, 8],
          easeEach: "sine.inOut",
        },
        rotation: config.rot[1],
        duration: 1,
      },
      0,
    );

    const peak = depth.opacity * (isMobile ? 0.8 : 1);
    if (config.hero) {
      // Na abertura a pétala já está lá, e se despede conforme o scroll.
      gsap.set(motion, { autoAlpha: peak });
      timeline.to(motion, { autoAlpha: 0, duration: 0.4 }, 0.6);
      gsap.fromTo(
        petal,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 2.4, delay: 1.2, ease: "sine.out" },
      );
    } else if (config.approach) {
      // Vem do fundo, entra em foco ao se aproximar do título e se dissolve.
      timeline
        .fromTo(
          motion,
          { autoAlpha: 0, scale: 0.7 },
          { autoAlpha: peak + 0.3, scale: isMobile ? 1.2 : 1.9, duration: 0.6 },
          0,
        )
        .to(soft, { opacity: 0, duration: 0.35 }, 0.25)
        .to(sharp, { opacity: 1, duration: 0.35 }, 0.25)
        .to(
          motion,
          { autoAlpha: 0, scale: isMobile ? 1.5 : 2.4, duration: 0.25 },
          0.7,
        );
    } else {
      const fade = config.cross ? 0.15 : 0.22;
      timeline
        .fromTo(
          motion,
          { autoAlpha: 0 },
          { autoAlpha: peak, duration: fade },
          0,
        )
        .to(motion, { autoAlpha: 0, duration: fade }, 1 - fade);
    }
  }
}

function flower({ isMobile, baseSize, reduced }) {
  const contact = document.getElementById("contato");
  if (!contact) return;
  const random = seeded(1307);
  const flowerSize = Math.round(baseSize * (isMobile ? 1.1 : 1.15));
  const wrap = document.createElement("div");
  wrap.className = "fl-flower";
  layer.append(wrap);

  // Onde o título de contato estará quando o leitor chegar ao fim da página:
  // a flor se forma no espaço livre ao lado dele.
  const title = contact.querySelector("h2") ?? contact;
  const place = () => {
    const shift = scrollY - ScrollTrigger.maxScroll(window);
    const box = title.getBoundingClientRect();
    const half = flowerSize * 0.72;
    const width = document.documentElement.clientWidth;
    const x = isMobile
      ? width - half - 12
      : Math.min(width - half - 40, Math.max(box.right + half, width * 0.83));
    const y = isMobile
      ? box.top + shift - half
      : box.top + shift + box.height / 2;
    gsap.set(wrap, { left: x, top: Math.max(80 + half, y) });
  };
  place();

  const petals = FLOWER.map((item, index) => {
    const petal = document.createElement("div");
    petal.className = "fl-flower-petal";
    const width = flowerSize * 0.5 * item.s;
    const radians = ((item.a - 90) * Math.PI) / 180;
    gsap.set(petal, {
      width,
      height: width * 1.2,
      xPercent: -50,
      yPercent: -97,
      // A base sai um pouco do centro e gira: é o que cria a espiral da flor.
      left: Math.cos(radians) * flowerSize * item.r,
      top: Math.sin(radians) * flowerSize * item.r,
      rotation: item.a + item.twist,
      zIndex: index,
    });
    petal.append(petalSvg(item.shape, item.tone));
    wrap.append(petal);
    return petal;
  });
  const heart = document.createElement("div");
  heart.className = "fl-flower-heart";
  heart.innerHTML = HEART;
  gsap.set(heart, {
    width: flowerSize * 0.16,
    height: flowerSize * 0.16,
    xPercent: -50,
    yPercent: -50,
    zIndex: FLOWER.length,
  });
  wrap.append(heart);

  const range = {
    trigger: contact,
    start: () => ScrollTrigger.maxScroll(window) - innerHeight * 0.85,
    end: () => ScrollTrigger.maxScroll(window),
    invalidateOnRefresh: true,
    onRefresh: place,
  };

  if (reduced) {
    // Sem movimento: a flor já formada aparece apenas com uma troca de opacidade.
    gsap.set(wrap, { autoAlpha: 0 });
    ScrollTrigger.create({
      ...range,
      start: () => ScrollTrigger.maxScroll(window) - innerHeight * 0.4,
      onEnter: () => gsap.to(wrap, { autoAlpha: 0.9, duration: 0.8 }),
      onLeaveBack: () => gsap.to(wrap, { autoAlpha: 0, duration: 0.4 }),
    });
    return;
  }

  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { ...range, scrub: 1.4 },
  });
  // As pétalas chegam de fora, girando, e se encaixam do anel externo ao centro.
  petals.forEach((petal, index) => {
    const angle = random() * Math.PI * 2;
    const distance = (isMobile ? 0.45 : 0.6) + random() * 0.4;
    timeline.from(
      petal,
      {
        x: () => Math.cos(angle) * innerWidth * distance * 0.5,
        y: () =>
          Math.sin(angle) * innerHeight * distance * 0.6 - innerHeight * 0.2,
        rotation: `+=${(random() < 0.5 ? -1 : 1) * (120 + random() * 180)}`,
        scale: 0.5 + random() * 0.6,
        autoAlpha: 0,
        duration: 0.5,
        ease: "power2.out",
      },
      0.04 * index,
    );
  });
  timeline.from(heart, { scale: 0, autoAlpha: 0, duration: 0.2 }, 0.62);
  // Um último giro mínimo da flor inteira, como quem termina de desabrochar.
  timeline.fromTo(wrap, { rotation: -14 }, { rotation: 0, duration: 0.95 }, 0);
}

export function initPetals() {
  if (layer) return;
  buildLayer();
  media = gsap.matchMedia();
  media.add(
    {
      // Uma condição sempre verdadeira: o matchMedia só roda quando alguma casa.
      any: "all",
      reduced: "(prefers-reduced-motion: reduce)",
      mobile: "(max-width: 760px)",
    },
    (context) => {
      const { reduced, mobile } = context.conditions;
      const baseSize = mobile
        ? 70
        : Math.min(170, Math.max(110, innerWidth * 0.09));
      const options = { isMobile: mobile, baseSize, reduced };
      if (!reduced) sectionPetals(options);
      flower(options);
      // O matchMedia desfaz as animações; aqui saem os elementos criados.
      return () => {
        for (const node of layer.querySelectorAll(".fl-petal, .fl-flower"))
          node.remove();
      };
    },
  );
}

export function destroyPetals() {
  media?.revert();
  media = undefined;
  layer?.remove();
  layer = undefined;
}
