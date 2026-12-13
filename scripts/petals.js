// Pétalas que acompanham a leitura, como um detalhe decorativo discreto.
// Poucas pétalas SVG, cada uma ligada a um trecho do scroll (sem loops infinitos).
// No fim da página, algumas pétalas se juntam e formam uma flor no alto de uma haste.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "../styles/petals.css";

gsap.registerPlugin(ScrollTrigger);

const SVG_NS = "http://www.w3.org/2000/svg";

// Formas em viewBox 0 0 100 120, com a base da pétala em (50, 118).
const SHAPES = {
  // Pétala aberta e arredondada, com a borda de cima levemente ondulada.
  open: {
    body: "M50 118C28 108 6 86 6 56 6 30 20 10 40 7c4 0 7 2 10 2s6-2 10-2c20 3 34 23 34 49 0 30-22 52-44 62Z",
    sheen:
      "M50 116C34 104 14 84 12 58 11 38 20 20 34 13 24 32 22 58 32 82c6 13 12 24 18 34Z",
    curl: "M40 7c4 0 7 2 10 2s6-2 10-2c10 1 19 7 25 16-9-6-20-8-35-8-12 0-21 2-29 6 6-8 12-13 19-14Z",
  },
  // Pétala mais estreita e curvada, como as do miolo.
  cupped: {
    body: "M50 118C36 104 20 80 20 54 20 28 34 8 52 6c18-2 32 16 30 44-2 30-18 54-32 68Z",
    sheen:
      "M50 116C40 102 26 80 26 56 26 36 34 20 46 12 38 32 36 58 42 82c2 12 5 24 8 34Z",
    curl: "M34 16c6-7 12-10 18-10 14-1 26 9 29 26-8-12-20-18-30-17-7 0-12 0-17 1Z",
  },
};

// Vermelho profundo, bordô e vinho.
const TONES = {
  rubro: ["#c0283a", "#8e1426", "#4a0812"],
  bordo: ["#a51d31", "#74101f", "#3c060f"],
  vinho: ["#8f1f35", "#5e0e22", "#2c040c"],
};

let defsReady = false;
function ensureDefs() {
  if (defsReady) return;
  defsReady = true;
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.classList.add("petal-defs");
  svg.innerHTML = `<defs>${Object.entries(TONES)
    .map(
      ([name, [light, mid, deep]]) => `
      <radialGradient id="petal-${name}" cx="46%" cy="34%" r="72%">
        <stop offset="0" stop-color="${light}"/>
        <stop offset=".55" stop-color="${mid}"/>
        <stop offset="1" stop-color="${deep}"/>
      </radialGradient>`,
    )
    .join("")}
      <linearGradient id="petal-base" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#1a0206" stop-opacity=".75"/>
        <stop offset=".42" stop-color="#1a0206" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="petal-sheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ff9aa6" stop-opacity=".22"/>
        <stop offset="1" stop-color="#ff9aa6" stop-opacity="0"/>
      </linearGradient>
    </defs>`;
  document.body.append(svg);
}

function petalSVG(shape = "open", tone = "bordo") {
  const { body, sheen, curl } = SHAPES[shape];
  return `<svg viewBox="0 0 100 120" aria-hidden="true" focusable="false">
    <path d="${body}" fill="url(#petal-${tone})"/>
    <path d="${body}" fill="url(#petal-base)"/>
    <path d="${sheen}" fill="url(#petal-sheen)"/>
    <path d="${curl}" fill="#ffb3bd" opacity=".12"/>
    <path d="${body}" fill="none" stroke="#1f0207" stroke-opacity=".35" stroke-width="1.2"/>
    <path d="M50 116C49 92 48 62 50 18" fill="none" stroke="#2a030a" stroke-opacity=".28" stroke-width=".9" stroke-linecap="round"/>
    <path d="M50 96C42 82 34 66 30 46M50 92c8-12 15-26 19-44" fill="none" stroke="#2a030a" stroke-opacity=".14" stroke-width=".6" stroke-linecap="round"/>
  </svg>`;
}

function createPetal(parent, { shape, tone, size, left, top, className = "" }) {
  const petal = document.createElement("div");
  petal.className = `petal ${className}`.trim();
  petal.style.setProperty("--petal-size", size);
  if (left !== undefined) petal.style.left = left;
  if (top !== undefined) petal.style.top = top;
  petal.innerHTML = petalSVG(shape, tone);
  parent.append(petal);
  return petal;
}

const vh = (value) => () => (innerHeight * value) / 100;
const vw = (value) => () => (innerWidth * value) / 100;

// As pétalas que viajam com a leitura. Cada uma só existe no seu trecho do scroll,
// então nunca há mais de duas ou três na tela ao mesmo tempo.
function wanderingPetals(layer, mobile) {
  const scale = mobile ? 0.62 : 1;
  const animations = [];
  const scrub = mobile ? 0.6 : 1.4;
  // No celular não há margem livre: as pétalas ficam mais translúcidas.
  const peak = mobile ? 0.6 : 1;

  // 1. Sobre: entra pela margem direita e sobe mais devagar que o texto (parallax).
  const about = document.querySelector(".about-section");
  if (about) {
    const petal = createPetal(layer, {
      shape: "open",
      tone: "bordo",
      size: `${64 * scale}px`,
      left: mobile ? "88%" : "92.5%",
      top: "62%",
    });
    animations.push(
      gsap
        .timeline({
          scrollTrigger: {
            trigger: about,
            start: "top 75%",
            end: "bottom top",
            scrub,
            invalidateOnRefresh: true,
          },
        })
        .fromTo(
          petal,
          { y: vh(22), x: 0, rotation: -18, rotationY: 0, autoAlpha: 0 },
          {
            y: vh(-8),
            x: vw(-1.5),
            rotation: 34,
            rotationY: 42,
            autoAlpha: 0.9 * peak,
            ease: "sine.out",
            duration: 0.45,
          },
        )
        .to(petal, {
          y: vh(-46),
          x: vw(1),
          rotation: 96,
          rotationY: -28,
          autoAlpha: 0,
          ease: "sine.in",
          duration: 0.55,
        }),
    );
  }

  // 2. Experiência: uma pétala menor cai pela margem esquerda, contra o scroll.
  const experience = document.querySelector(".experience-section");
  if (experience) {
    const petal = createPetal(layer, {
      shape: "cupped",
      tone: "vinho",
      size: `${46 * scale}px`,
      left: mobile ? "3%" : "3.2%",
      top: "16%",
    });
    animations.push(
      gsap
        .timeline({
          scrollTrigger: {
            trigger: experience,
            start: "top 60%",
            end: "center top",
            scrub,
            invalidateOnRefresh: true,
          },
        })
        .fromTo(
          petal,
          { y: vh(-6), x: 0, rotation: 140, rotationX: 0, autoAlpha: 0 },
          {
            y: vh(12),
            x: vw(0.8),
            rotation: 190,
            rotationX: 40,
            autoAlpha: 0.8 * peak,
            ease: "sine.inOut",
            duration: 0.3,
          },
        )
        .to(petal, {
          y: vh(34),
          x: vw(-0.6),
          rotation: 250,
          rotationX: 10,
          ease: "sine.inOut",
          duration: 0.45,
        })
        .to(petal, {
          y: vh(44),
          rotation: 280,
          autoAlpha: 0,
          ease: "power1.in",
          duration: 0.25,
        }),
    );
  }

  // 3. Entre a IA e os projetos: uma pétala atravessa a tela num arco longo.
  const crossing = document.querySelector(".projects-section");
  if (crossing) {
    const petal = createPetal(layer, {
      shape: "open",
      tone: "rubro",
      size: `${40 * scale}px`,
      left: "100%",
      top: mobile ? "30%" : "22%",
      className: "petal-crossing",
    });
    animations.push(
      gsap
        .timeline({
          scrollTrigger: {
            trigger: crossing,
            start: "top bottom",
            end: "top 15%",
            scrub: scrub * 1.4,
            invalidateOnRefresh: true,
          },
        })
        .fromTo(
          petal,
          { x: vw(4), y: 0, rotation: -40, rotationY: 0, autoAlpha: 0 },
          {
            keyframes: {
              x: [vw(4), vw(-30), vw(-62), vw(-108)],
              y: [0, vh(9), vh(5), vh(20)],
              rotation: [-40, 30, 120, 210],
              rotationY: [0, 50, -40, 30],
              autoAlpha: [0, 0.55 * peak, 0.55 * peak, 0],
              easeEach: "sine.inOut",
            },
            ease: "none",
          },
        ),
    );
  }

  // 4. Tecnologias: desce pela margem direita, devagar, girando sobre si mesma.
  const tech = document.querySelector(".tech-section");
  if (tech && !mobile) {
    const petal = createPetal(layer, {
      shape: "cupped",
      tone: "bordo",
      size: `${52 * scale}px`,
      left: "93%",
      top: "10%",
    });
    animations.push(
      gsap
        .timeline({
          scrollTrigger: {
            trigger: tech,
            start: "top 70%",
            end: "bottom 40%",
            scrub,
            invalidateOnRefresh: true,
          },
        })
        .fromTo(
          petal,
          { y: 0, x: 0, rotation: 20, rotationY: 0, autoAlpha: 0 },
          {
            y: vh(20),
            x: vw(-1.2),
            rotation: 70,
            rotationY: 48,
            autoAlpha: 0.85 * peak,
            ease: "sine.out",
            duration: 0.3,
          },
        )
        .to(petal, {
          y: vh(52),
          x: vw(0.6),
          rotation: 150,
          rotationY: -24,
          ease: "sine.inOut",
          duration: 0.45,
        })
        .to(petal, {
          y: vh(64),
          autoAlpha: 0,
          rotation: 175,
          ease: "power1.in",
          duration: 0.25,
        }),
    );
  }

  // 5. Formação: a pétala se aproxima do título, cresce, desfoca e some.
  const education = document.querySelector(".education-section");
  const educationTitle = education?.querySelector("h2");
  if (education && educationTitle) {
    const petal = createPetal(layer, {
      shape: "open",
      tone: "vinho",
      size: `${50 * scale}px`,
      left: mobile ? "78%" : "86%",
      top: "48%",
      className: "petal-approach",
    });
    // Distância até perto do título, medida a cada refresh.
    const toward = (axis) => () => {
      const box = petal.getBoundingClientRect();
      const title = educationTitle.getBoundingClientRect();
      const currentX = gsap.getProperty(petal, "x");
      const originX = box.left - currentX + box.width / 2;
      return axis === "x"
        ? Math.min(0, title.right + innerWidth * 0.04 - originX)
        : -innerHeight * 0.12;
    };
    animations.push(
      gsap
        .timeline({
          scrollTrigger: {
            trigger: education,
            start: "top 85%",
            end: "top 15%",
            scrub,
            invalidateOnRefresh: true,
          },
        })
        .fromTo(
          petal,
          {
            x: 0,
            y: vh(10),
            scale: 0.7,
            rotation: -10,
            rotationX: 0,
            autoAlpha: 0,
            filter: "blur(0px)",
          },
          {
            x: () => toward("x")() * 0.55,
            y: vh(-2),
            scale: 1,
            rotation: 24,
            rotationX: 25,
            autoAlpha: 0.9 * peak,
            ease: "sine.out",
            duration: 0.5,
          },
        )
        .to(petal, {
          x: toward("x"),
          y: toward("y"),
          scale: mobile ? 1.8 : 2.4,
          rotation: 62,
          rotationX: 60,
          autoAlpha: 0,
          filter: "blur(6px)",
          ease: "power2.in",
          duration: 0.5,
        }),
    );
  }

  return animations;
}

// A flor final, vista de lado: pétalas que se juntam no alto de uma haste com
// espinhos, segurada por uma mão estilizada. Tudo vetorial, na paleta das pétalas.
// Cada pétala parte da base da flor; x e y estão em frações do tamanho da pétala.
// prettier-ignore
const BLOOM = [
  { shape: "open", tone: "vinho", rotation: -58, sx: 0.8, sy: 0.78, x: -0.04, y: 0.06 },
  { shape: "open", tone: "vinho", rotation: 60, sx: 0.8, sy: 0.76, x: 0.04, y: 0.06 },
  { shape: "open", tone: "vinho", rotation: -28, sx: 0.95, sy: 1, x: -0.05, y: -0.02 },
  { shape: "open", tone: "vinho", rotation: 30, sx: 0.95, sy: 0.98, x: 0.05, y: -0.02 },
  { shape: "open", tone: "bordo", rotation: 2, sx: 1, sy: 1.08, x: 0, y: -0.06 },
  { shape: "cupped", tone: "bordo", rotation: -14, sx: 0.78, sy: 0.9, x: -0.03, y: -0.04 },
  { shape: "cupped", tone: "bordo", rotation: 16, sx: 0.78, sy: 0.88, x: 0.04, y: -0.04 },
  { shape: "cupped", tone: "rubro", rotation: -4, sx: 0.55, sy: 0.72, x: -0.02, y: -0.24 },
  { shape: "cupped", tone: "rubro", rotation: 8, sx: 0.45, sy: 0.6, x: 0.04, y: -0.3 },
  { shape: "open", tone: "bordo", rotation: -24, sx: 0.95, sy: 0.78, x: -0.06, y: 0.08 },
  { shape: "open", tone: "rubro", rotation: 24, sx: 0.95, sy: 0.76, x: 0.06, y: 0.08 },
  { shape: "open", tone: "rubro", rotation: -4, sx: 1, sy: 0.7, x: -0.02, y: 0.12 },
];

// Desenho da haste e da mão, em viewBox 0 0 200 340.
// A base da flor fica em (70, 92), o mesmo ponto usado no CSS.
const STEM = "M70 92C76 150 96 240 126 340";
// prettier-ignore
const THORNS = [
  [74, 128, -1], [79, 158, 1], [84, 186, -1], [96, 246, 1], [104, 272, -1], [112, 300, 1],
];
// Cada dedo: pontos das juntas, da articulação da mão até a ponta.
// prettier-ignore
const FINGERS = [
  { joints: [[146, 214], [114, 196], [102, 174], [95, 160], [91, 150]], open: 12 },
  { joints: [[149, 224], [118, 210], [96, 200], [81, 204], [77, 215]], open: 24 },
  { joints: [[150, 234], [120, 224], [100, 217], [86, 223], [83, 233]], open: 28 },
  { joints: [[149, 244], [121, 238], [105, 234], [94, 240], [92, 248]], open: 30 },
];
// prettier-ignore
const THUMB = [[154, 252], [132, 257], [114, 254], [102, 248]];
const WIDTHS = [5.4, 4.8, 4.1, 3.4];

const line = ([x1, y1], [x2, y2], width) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke-width="${width}"/>`;
const bones = (joints) =>
  joints
    .slice(1)
    .map((point, index) => line(joints[index], point, WIDTHS[index] ?? 3.4))
    .join("");
const knuckles = (joints, from = 1) =>
  joints
    .slice(from, -1)
    .map(
      ([x, y], index) =>
        `<circle cx="${x}" cy="${y}" r="${(WIDTHS[index + from] ?? 3.4) * 0.62}"/>`,
    )
    .join("");
// Osso com contorno: um traço escuro por baixo e o claro por cima.
const thicker = (inner) =>
  inner
    .replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${+w + 2}"`)
    .replace(/ r="([\d.]+)"/g, (_, r) => ` r="${+r + 1}"`);
const drawn = (inner) =>
  `<g class="ornament-outline">${thicker(inner)}</g><g class="ornament-bone">${inner}</g>`;

function ornamentSVG() {
  const thorns = THORNS.map(
    ([x, y, side]) =>
      `<path d="M${x} ${y - 3}L${x + side * 7} ${y - 6}L${x} ${y + 2}Z"/>`,
  ).join("");
  const fingers = FINGERS.map(
    ({ joints }) =>
      `<g class="ornament-finger">${drawn(bones(joints.slice(1)) + knuckles(joints.slice(1), 0))}</g>`,
  ).join("");
  const palm =
    FINGERS.map(({ joints }) => line(joints[0], joints[1], 5.8)).join("") +
    bones(THUMB) +
    knuckles(THUMB) +
    `<circle cx="156" cy="218" r="5.6"/><circle cx="158" cy="229" r="6"/><circle cx="157" cy="240" r="5.8"/><circle cx="167" cy="224" r="5.4"/><circle cx="168" cy="236" r="6"/><circle cx="164" cy="248" r="6.2"/>` +
    line([158, 256], [148, 340], 7.4) +
    line([170, 252], [166, 340], 6.4);
  return `<svg class="flower-ornament" viewBox="0 0 200 340" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="ornament-bone" gradientUnits="userSpaceOnUse" x1="90" y1="160" x2="170" y2="330">
        <stop offset="0" stop-color="#f3e2d9"/>
        <stop offset=".6" stop-color="#d9bcb1"/>
        <stop offset="1" stop-color="#9c7b74"/>
      </linearGradient>
      <linearGradient id="ornament-leaf" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#74101f"/>
        <stop offset="1" stop-color="#2c040c"/>
      </linearGradient>
    </defs>
    <g class="ornament-palm">${drawn(palm)}</g>
    <path class="ornament-stem" d="${STEM}" pathLength="1"/>
    <g class="ornament-thorns">${thorns}</g>
    <g class="ornament-leaves">
      <path d="M70 94c-7 1-15 7-19 15 8-1 15-6 19-15Z"/>
      <path d="M70 94c7 2 13 8 16 16-7-2-13-7-16-16Z"/>
      <path d="M77 140C62 128 44 128 32 136c12 10 30 13 45 4Z"/>
      <path d="M77 140C60 136 46 134 33 136" fill="none" stroke="#c0283a" stroke-opacity=".35" stroke-width=".8"/>
      <path d="M112 292c-14-9-30-9-42-2 12 9 29 10 42 2Z"/>
      <path d="M112 292c-14-3-28-3-41-2" fill="none" stroke="#c0283a" stroke-opacity=".35" stroke-width=".8"/>
    </g>
    ${fingers}
  </svg>`;
}

function buildFlower(contact, mobile) {
  const flower = document.createElement("div");
  flower.className = "petal-flower";
  flower.setAttribute("aria-hidden", "true");
  flower.innerHTML = ornamentSVG();
  const bloom = document.createElement("div");
  bloom.className = "flower-bloom";
  flower.append(bloom);
  const petals = BLOOM.map((spec) =>
    createPetal(bloom, {
      shape: spec.shape,
      tone: spec.tone,
      size: "var(--flower-petal)",
      className: "flower-petal",
    }),
  );
  contact.classList.add("has-petal-flower");
  contact.append(flower);
  // Posição final de cada pétala, em pixels a partir do tamanho atual.
  const placed = () => {
    const size = petals[0].offsetWidth;
    return BLOOM.map((spec) => ({
      x: spec.x * size,
      y: spec.y * size,
      rotation: spec.rotation,
      scaleX: spec.sx,
      scaleY: spec.sy,
    }));
  };
  const ornament = flower.querySelector(".flower-ornament");
  return {
    flower,
    petals,
    placed,
    mobile,
    stem: ornament.querySelector(".ornament-stem"),
    hand: ornament.querySelectorAll(".ornament-palm, .ornament-finger"),
    fingers: ornament.querySelectorAll(".ornament-finger"),
    details: ornament.querySelectorAll(".ornament-thorns, .ornament-leaves"),
  };
}

function animateFlower({
  flower,
  petals,
  placed,
  mobile,
  stem,
  hand,
  fingers,
  details,
}) {
  const spread = mobile ? 0.55 : 1;
  const target = placed();
  const scattered = (index) => {
    // Pontos de partida fixos (sem aleatoriedade): as pétalas chegam de cima,
    // como se caíssem das seções anteriores.
    const side = index % 2 ? 1 : -1;
    return {
      x: side * (60 + ((index * 37) % 140)) * spread,
      y: (-220 - ((index * 53) % 180)) * spread,
      rotation: target[index].rotation + side * (120 + ((index * 29) % 90)),
      scaleX: target[index].scaleX * 0.8,
      scaleY: target[index].scaleY * 0.8,
      autoAlpha: 0,
    };
  };
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: flower.parentElement,
      start: "top 85%",
      end: "max",
      scrub: mobile ? 0.6 : 1.2,
    },
  });
  // Primeiro a mão sobe e a haste se desenha; depois as pétalas formam a flor.
  timeline.fromTo(
    hand,
    { y: 26, autoAlpha: 0 },
    { y: 0, autoAlpha: 1, ease: "power2.out", duration: 0.35 },
    0,
  );
  timeline.fromTo(
    stem,
    { strokeDashoffset: 1 },
    { strokeDashoffset: 0, ease: "sine.inOut", duration: 0.45 },
    0.05,
  );
  timeline.fromTo(
    details,
    { autoAlpha: 0 },
    { autoAlpha: 1, ease: "sine.out", duration: 0.2, stagger: 0.08 },
    0.3,
  );
  // Os dedos se fecham em volta da haste.
  fingers.forEach((finger, index) => {
    const [x, y] = FINGERS[index].joints[1];
    timeline.fromTo(
      finger,
      { rotation: FINGERS[index].open, svgOrigin: `${x} ${y}` },
      {
        rotation: 0,
        svgOrigin: `${x} ${y}`,
        ease: "power2.out",
        duration: 0.35,
      },
      0.25 + index * 0.04,
    );
  });
  petals.forEach((petal, index) => {
    timeline.fromTo(
      petal,
      scattered(index),
      { ...target[index], autoAlpha: 1, ease: "power2.out", duration: 0.5 },
      0.35 + index * 0.045,
    );
  });
  // A composição inteira se endireita um pouco: um último respiro.
  timeline.fromTo(
    flower,
    { rotation: -5 },
    { rotation: 0, ease: "sine.out", duration: timeline.duration() },
    0,
  );
  return timeline;
}

function showFlowerStill({ petals, placed, stem, hand, details }) {
  // Movimento reduzido: só a flor pronta, sem trajetórias.
  const target = placed();
  petals.forEach((petal, index) =>
    gsap.set(petal, { ...target[index], autoAlpha: 1 }),
  );
  gsap.set(stem, { strokeDashoffset: 0 });
  gsap.set([...hand, ...details], { autoAlpha: 1 });
}

let media;

function init() {
  ensureDefs();
  media = gsap.matchMedia();
  media.add(
    {
      motion: "(prefers-reduced-motion: no-preference)",
      reduced: "(prefers-reduced-motion: reduce)",
      mobile: "(max-width: 759px)",
    },
    (context) => {
      const { motion, mobile } = context.conditions;
      const created = [];
      const contact = document.querySelector(".contact-section");
      let flowerParts;
      if (contact) {
        flowerParts = buildFlower(contact, mobile);
        created.push(flowerParts.flower);
      }
      if (motion) {
        const layer = document.createElement("div");
        layer.className = "petal-layer";
        layer.setAttribute("aria-hidden", "true");
        document.body.append(layer);
        created.push(layer);
        wanderingPetals(layer, mobile);
        if (flowerParts) animateFlower(flowerParts);
      } else if (flowerParts) {
        showFlowerStill(flowerParts);
      }
      return () => {
        // gsap.matchMedia reverte tweens e ScrollTriggers; aqui sai o DOM.
        created.forEach((node) => node.remove());
        contact?.classList.remove("has-petal-flower");
      };
    },
  );
}

init();

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    media?.revert();
    document.querySelector(".petal-defs")?.remove();
    defsReady = false;
  });
