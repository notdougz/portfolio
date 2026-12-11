// Pétalas que acompanham a leitura, como um detalhe decorativo discreto.
// Poucas pétalas SVG, cada uma ligada a um trecho do scroll (sem loops infinitos).
// No fim da página, algumas pétalas se juntam e formam uma pequena flor.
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

// Disposição das pétalas da flor vista de cima: anéis de fora para dentro.
const ring = (count, offset, scale, shape, tone) =>
  Array.from({ length: count }, (_, index) => ({
    angle: offset + (360 / count) * index,
    scale,
    shape,
    tone,
  }));
const FLOWER = [
  ...ring(5, 0, 1, "open", "vinho"),
  ...ring(5, 36, 0.8, "open", "bordo"),
  ...ring(4, 15, 0.6, "cupped", "bordo"),
  ...ring(3, 50, 0.42, "cupped", "rubro"),
  ...ring(3, 110, 0.27, "cupped", "bordo"),
];

function buildFlower(contact, mobile) {
  const flower = document.createElement("div");
  flower.className = "petal-flower";
  flower.setAttribute("aria-hidden", "true");
  const petals = FLOWER.map((spec) =>
    createPetal(flower, {
      shape: spec.shape,
      tone: spec.tone,
      size: "var(--flower-petal)",
      className: "flower-petal",
    }),
  );
  const heart = document.createElement("span");
  heart.className = "flower-heart";
  // O miolo fechado: um botão escuro com a espiral das pétalas mais novas.
  heart.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 10c0-1 1.5-1.2 2-.2.8 1.6-1 3-2.6 2.6C7 12 7 8.6 9 7.6c3-1.4 5.6 1 5.4 3.8-.2 3.4-4 5-6.8 3.6" fill="none" stroke="#c0283a" stroke-opacity=".75" stroke-width="1.1" stroke-linecap="round"/></svg>`;
  flower.append(heart);
  contact.classList.add("has-petal-flower");
  contact.append(flower);
  // Posição final de cada pétala: girada em torno do centro, a partir da base.
  const placed = FLOWER.map((spec) => ({
    rotation: spec.angle,
    scale: spec.scale,
  }));
  return { flower, petals, heart, placed, mobile };
}

function animateFlower({ flower, petals, heart, placed, mobile }) {
  const spread = mobile ? 0.55 : 1;
  const scattered = (index) => {
    // Pontos de partida fixos (sem aleatoriedade): as pétalas chegam de cima,
    // como se caíssem das seções anteriores.
    const side = index % 2 ? 1 : -1;
    return {
      x: side * (60 + ((index * 37) % 140)) * spread,
      y: (-220 - ((index * 53) % 180)) * spread,
      rotation: placed[index].rotation + side * (120 + ((index * 29) % 90)),
      scale: placed[index].scale * 0.8,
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
  petals.forEach((petal, index) => {
    timeline.fromTo(
      petal,
      scattered(index),
      {
        x: 0,
        y: 0,
        rotation: placed[index].rotation,
        scale: placed[index].scale,
        autoAlpha: 1,
        ease: "power2.out",
        duration: 0.5,
      },
      index * 0.045,
    );
  });
  timeline.fromTo(
    heart,
    { scale: 0, autoAlpha: 0 },
    { scale: 1, autoAlpha: 1, ease: "back.out(2)", duration: 0.25 },
    ">-0.2",
  );
  // A flor inteira gira um pouco enquanto se fecha: um último respiro.
  timeline.fromTo(
    flower,
    { rotation: -24 },
    { rotation: 0, ease: "sine.out", duration: timeline.duration() },
    0,
  );
  return timeline;
}

function showFlowerStill({ petals, heart, placed }) {
  // Movimento reduzido: só a flor pronta, sem trajetórias.
  petals.forEach((petal, index) =>
    gsap.set(petal, {
      rotation: placed[index].rotation,
      scale: placed[index].scale,
      autoAlpha: 1,
    }),
  );
  gsap.set(heart, { autoAlpha: 1, scale: 1 });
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
