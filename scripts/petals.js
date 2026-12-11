// Pétalas vermelhas que acompanham a leitura, como um ornamento discreto. Tudo é dirigido pelo scroll (scrub): nada roda em loop, nada
// se move quando a página está parada. Módulo isolado: não toca no layout e
// remove o que criou quando a mídia muda ou o módulo é descartado.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "../styles/petals.css";

gsap.registerPlugin(ScrollTrigger);

const DEFS = `<defs><radialGradient id="pg-body" cx="50%" cy="100%" r="105%" fx="50%" fy="98%"><stop offset="0" stop-color="#1f0207"/><stop offset=".28" stop-color="#4a0712"/><stop offset=".62" stop-color="#6e0b1b"/><stop offset=".88" stop-color="#8a1224"/><stop offset="1" stop-color="#9e1c31"/></radialGradient><linearGradient id="pg-fold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#120005" stop-opacity=".55"/><stop offset=".7" stop-color="#120005" stop-opacity=".12"/><stop offset="1" stop-color="#120005" stop-opacity="0"/></linearGradient><linearGradient id="pg-sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0485c" stop-opacity=".38"/><stop offset="1" stop-color="#e0485c" stop-opacity="0"/></linearGradient><linearGradient id="pg-under" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a31c31"/><stop offset=".55" stop-color="#6e0c1c"/><stop offset="1" stop-color="#3a040e"/></linearGradient><radialGradient id="pg-glow" cx="58%" cy="38%" r="42%"><stop offset="0" stop-color="#ff6b7d" stop-opacity=".22"/><stop offset="1" stop-color="#ff6b7d" stop-opacity="0"/></radialGradient><symbol id="petal-round" viewBox="0 0 100 120"><path fill="url(#pg-body)" d="M50 118C28 106 4 80 6 50 8 22 26 4 42 8c4 1 6 4 8 7 2-3 4-6 8-7 16-4 36 14 36 42 0 30-22 56-44 68Z"/><path fill="url(#pg-glow)" d="M50 118C28 106 4 80 6 50 8 22 26 4 42 8c4 1 6 4 8 7 2-3 4-6 8-7 16-4 36 14 36 42 0 30-22 56-44 68Z"/><path fill="url(#pg-fold)" d="M50 118C28 106 4 80 6 50 8 22 26 4 42 8c-8 14-12 34-8 56 3 20 9 38 16 54Z"/><path fill="url(#pg-sheen)" d="M58 8c16-4 36 14 36 42-6-16-18-30-36-34-3-1-5-3-8-1 2-3 4-6 8-7Z"/><path fill="none" stroke="#1a0206" stroke-opacity=".28" stroke-width=".7" stroke-linecap="round" d="M50 116C46 84 44 52 50 22M50 112C40 88 30 62 24 36M50 112C60 88 70 62 76 38"/></symbol><symbol id="petal-long" viewBox="0 0 100 120"><path fill="url(#pg-body)" d="M52 119C34 104 16 78 18 48 20 20 36 2 52 4c18 2 32 22 30 50-2 30-14 52-30 65Z"/><path fill="url(#pg-glow)" d="M52 119C34 104 16 78 18 48 20 20 36 2 52 4c18 2 32 22 30 50-2 30-14 52-30 65Z"/><path fill="url(#pg-fold)" d="M52 119C34 104 16 78 18 48 20 20 36 2 52 4c-10 16-12 40-8 62 3 22 6 38 8 53Z"/><path fill="url(#pg-sheen)" d="M52 4c18 2 32 22 30 50-6-18-14-34-30-40Z"/><path fill="none" stroke="#1a0206" stroke-opacity=".26" stroke-width=".7" stroke-linecap="round" d="M52 117C50 86 50 50 54 16M52 112C42 86 34 58 32 30"/></symbol><symbol id="petal-curl" viewBox="0 0 100 120"><path fill="url(#pg-body)" d="M50 118C26 104 4 78 8 48 12 20 30 6 46 10c2 1 3 2 4 4 2-2 3-3 6-4 18-4 34 16 34 40 0 30-18 54-40 68Z"/><path fill="url(#pg-glow)" d="M50 118C26 104 4 78 8 48 12 20 30 6 46 10c2 1 3 2 4 4 2-2 3-3 6-4 18-4 34 16 34 40 0 30-18 54-40 68Z"/><path fill="url(#pg-fold)" d="M50 118C26 104 4 78 8 48 12 20 30 6 46 10c-10 16-14 38-8 60 3 18 8 34 12 48Z"/><path fill="url(#pg-under)" d="M90 50c0-10-3-19-8-26-6 6-16 10-20 20-3 8 2 14 10 14 8 0 15-2 18-8Z"/><path fill="none" stroke="#e0485c" stroke-opacity=".45" stroke-width="1.1" stroke-linecap="round" d="M82 24c-6 6-16 10-20 20-3 8 2 14 10 14"/><path fill="none" stroke="#1a0206" stroke-opacity=".28" stroke-width=".7" stroke-linecap="round" d="M50 116C46 86 44 54 50 24M50 110C40 86 30 62 26 38"/></symbol></defs>`;

const vw = (n) => () => (innerWidth * n) / 100;
const vh = (n) => () => (innerHeight * n) / 100;
const at = (x, y, extra = {}) => ({ x: vw(x), y: vh(y), ...extra });

// Cada voo pertence a um trecho da página e evita o texto: as pétalas moram
// nas margens e só cruzam o conteúdo de passagem, rápidas e translúcidas.
const FLIGHTS = {
  desktop: [
    {
      // Início: sobe devagar na margem direita, mais lenta que a página.
      shape: "round",
      size: 44,
      trigger: "#inicio",
      start: "top top",
      end: "clamp(bottom top)",
      peak: 0.9,
      path: [
        at(95, 82, { rotation: -12, rotationY: 0 }),
        at(93.5, 58, { rotation: -34, rotationY: 28 }),
        at(94.5, 30, { rotation: -58, rotationY: 8 }),
      ],
    },
    {
      // Sobre: atravessa a tela em diagonal, girando como se caísse com o vento.
      shape: "curl",
      size: 38,
      trigger: "#sobre",
      start: "top 55%",
      end: "clamp(bottom 15%)",
      peak: 0.82,
      path: [
        at(-4, 6, { rotation: -30, rotationY: 0, scale: 0.9 }),
        at(28, 26, { rotation: 20, rotationY: 150 }),
        at(52, 44, { rotation: 70, rotationY: 260, scale: 1 }),
        at(80, 70, { rotation: 120, rotationY: 400 }),
        at(104, 92, { rotation: 160, rotationY: 520, scale: 0.92 }),
      ],
    },
    {
      // Experiência: parallax lento na margem direita.
      shape: "long",
      size: 34,
      trigger: "#experiencia",
      start: "top 70%",
      end: "clamp(bottom top)",
      peak: 0.75,
      path: [
        at(95.5, 92, { rotation: 18, rotationY: 0 }),
        at(94, 52, { rotation: -6, rotationY: 34 }),
        at(95.5, 10, { rotation: -30, rotationY: 12 }),
      ],
    },
    {
      // IA aplicada: uma pétala se aproxima do título, cresce e se desfaz.
      shape: "round",
      size: 40,
      trigger: "#ia",
      start: "top 80%",
      end: "clamp(top 5%)",
      peak: 0.92,
      approach: true,
      path: [
        at(3.5, 50, { rotation: -20, rotationY: 0, scale: 0.7 }),
        at(5, 32, { rotation: 6, rotationY: 30, scale: 1.25 }),
        at(14, 18, { rotation: 24, rotationY: 50, scale: 2.8 }),
      ],
    },
    {
      // Projetos: cruza o alto da tela, acima dos cards, enquanto a seção trava.
      shape: "long",
      size: 32,
      trigger: "#projetos",
      start: "top 30%",
      end: "clamp(top -90%)",
      peak: 0.7,
      path: [
        at(104, 10, { rotation: 40, rotationY: 0 }),
        at(70, 18, { rotation: -10, rotationY: -140 }),
        at(34, 14, { rotation: -60, rotationY: -260 }),
        at(-4, 24, { rotation: -100, rotationY: -380 }),
      ],
    },
    {
      // Tecnologias: parallax na margem esquerda, acima dos ícones sociais.
      shape: "curl",
      size: 36,
      trigger: "#tecnologias",
      start: "top 75%",
      end: "clamp(bottom 20%)",
      peak: 0.78,
      path: [
        at(3.2, 60, { rotation: -24, rotationY: 0 }),
        at(4.4, 34, { rotation: 4, rotationY: -30 }),
        at(3, 6, { rotation: 30, rotationY: -6 }),
      ],
    },
    {
      // Formação: sobe em diagonal, levada por uma corrente de ar.
      shape: "round",
      size: 36,
      trigger: "#formacao",
      start: "top 75%",
      end: "clamp(bottom 10%)",
      peak: 0.8,
      path: [
        at(-4, 78, { rotation: 30, rotationY: 0 }),
        at(30, 60, { rotation: -10, rotationY: 130 }),
        at(66, 40, { rotation: -50, rotationY: 250 }),
        at(104, 22, { rotation: -90, rotationY: 380 }),
      ],
    },
  ],
  mobile: [
    {
      shape: "round",
      size: 28,
      trigger: "#inicio",
      start: "top top",
      end: "clamp(bottom top)",
      peak: 0.85,
      path: [
        at(92, 86, { rotation: -12, rotationY: 0 }),
        at(90, 60, { rotation: -34, rotationY: 28 }),
        at(92, 32, { rotation: -58, rotationY: 8 }),
      ],
    },
    {
      shape: "curl",
      size: 26,
      trigger: "#sobre",
      start: "top 50%",
      end: "clamp(bottom top)",
      peak: 0.75,
      path: [
        at(-8, 10, { rotation: -30, rotationY: 0 }),
        at(40, 40, { rotation: 40, rotationY: 200 }),
        at(108, 80, { rotation: 140, rotationY: 440 }),
      ],
    },
    {
      shape: "round",
      size: 28,
      trigger: "#ia",
      start: "top 85%",
      end: "clamp(top 10%)",
      peak: 0.85,
      approach: true,
      path: [
        at(90, 44, { rotation: 20, rotationY: 0, scale: 0.7 }),
        at(80, 30, { rotation: -6, rotationY: -30, scale: 1.2 }),
        at(68, 20, { rotation: -24, rotationY: -50, scale: 2.6 }),
      ],
    },
    {
      shape: "long",
      size: 24,
      trigger: "#formacao",
      start: "top 80%",
      end: "clamp(bottom 10%)",
      peak: 0.72,
      path: [
        at(-8, 76, { rotation: 30, rotationY: 0 }),
        at(48, 52, { rotation: -20, rotationY: 180 }),
        at(108, 26, { rotation: -90, rotationY: 380 }),
      ],
    },
  ],
};

// A flor final, vista de cima: anel externo, anel interno, miolo e botão.
const FLOWER = [
  ...[0, 72, 144, 216, 288].map((angle, i) => ({
    shape: i % 2 ? "curl" : "round",
    width: 0.46,
    angle: angle + 18,
  })),
  ...[0, 72, 144, 216, 288].map((angle) => ({
    shape: "round",
    width: 0.36,
    angle: angle + 54,
    cup: 0.9,
  })),
  ...[10, 100, 190, 280].map((angle) => ({
    shape: "long",
    width: 0.25,
    angle,
    cup: 0.78,
  })),
];

function petal(shape, className) {
  const element = document.createElement("div");
  element.className = className;
  element.innerHTML = `<svg viewBox="0 0 100 120" focusable="false"><use href="#petal-${shape}"></use></svg>`;
  return element;
}

function createLayer() {
  const layer = document.createElement("div");
  layer.className = "petal-layer";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = `<svg class="petal-defs" width="0" height="0">${DEFS}</svg>`;
  document.body.append(layer);
  return layer;
}

// O palco da flor acompanha o documento, ao lado do título de contato.
function createFlower(small) {
  const contact = document.querySelector("#contato");
  if (!contact) return null;
  const stage = document.createElement("div");
  stage.className = "petal-stage";
  stage.setAttribute("aria-hidden", "true");
  const flower = document.createElement("div");
  flower.className = "petal-flower";
  const shade = (size) => {
    const element = document.createElement("div");
    element.className = "petal-flower-shade";
    element.style.setProperty("--s", size);
    flower.append(element);
  };
  shade(1.2);
  const petals = FLOWER.map((item, index) => {
    // Sombras entre os anéis dão profundidade ao miolo.
    if (index === 5) shade(0.78);
    if (index === 10) shade(0.52);
    const element = petal(item.shape, "petal-flower-petal");
    element.style.setProperty("--w", item.width);
    gsap.set(element, {
      rotation: item.angle,
      scaleY: item.cup ?? 1,
      transformOrigin: "50% 100%",
      transformPerspective: 400,
    });
    flower.append(element);
    return { element, ...item };
  });
  const bud = document.createElement("div");
  bud.className = "petal-flower-bud";
  flower.append(bud);
  stage.append(flower);
  document.body.append(stage);

  const place = () => {
    const size = small
      ? 76
      : Math.round(Math.min(176, Math.max(110, innerWidth * 0.12)));
    const gutter = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--gutter"),
    );
    const top = contact.getBoundingClientRect().top + scrollY;
    const title = contact.querySelector("h2");
    const titleBox = title?.getBoundingClientRect();
    const reach = 420;
    // Desktop: à direita do título. Celular: no respiro acima dele.
    const centerY = small
      ? top + 42
      : titleBox
        ? titleBox.top + scrollY + titleBox.height / 2
        : top + 160;
    const right = small ? 22 + size / 2 : (gutter || 64) + size / 2 + 8;
    stage.style.top = `${Math.round(top - reach)}px`;
    stage.style.height = `${Math.round(centerY - top + reach + size)}px`;
    flower.style.width = flower.style.height = `${size}px`;
    flower.style.left = `${Math.round(document.documentElement.clientWidth - right - size / 2)}px`;
    flower.style.top = `${Math.round(centerY - (top - reach) - size / 2)}px`;
  };
  place();
  return { stage, flower, petals, bud, place };
}

function seeded(index) {
  const value = Math.sin(index * 91.7 + 13.3) * 43758.5453;
  return value - Math.floor(value);
}

function flight(layer, config) {
  const element = petal(config.shape, "petal");
  element.style.setProperty("--size", `${config.size}px`);
  layer.append(element);
  const [first, ...rest] = config.path;
  gsap.set(element, {
    ...first,
    xPercent: -50,
    yPercent: -50,
    opacity: 0,
    transformPerspective: 520,
  });
  const timeline = gsap.timeline({
    defaults: { ease: "sine.inOut" },
    scrollTrigger: {
      trigger: config.trigger,
      start: config.start,
      end: config.end,
      scrub: 1.1,
      invalidateOnRefresh: true,
    },
  });
  const segment = 1 / rest.length;
  rest.forEach((point, index) =>
    timeline.to(element, { ...point, duration: segment }, index * segment),
  );
  timeline.to(
    element,
    { opacity: config.peak, duration: 0.16, ease: "power1.out" },
    0,
  );
  if (config.approach) {
    // Aproxima-se de quem lê, perde o foco e some antes de tocar o texto.
    timeline.fromTo(
      element,
      { filter: "blur(0px)" },
      { filter: "blur(5px)", duration: 0.42, ease: "power1.in" },
      0.58,
    );
    timeline.to(element, { opacity: 0, duration: 0.3, ease: "power1.in" }, 0.7);
  } else {
    timeline.to(
      element,
      { opacity: 0, duration: 0.16, ease: "power1.in" },
      0.84,
    );
  }
}

function assemble(flower) {
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: "#contato",
      start: "top 85%",
      end: "max",
      scrub: 1.2,
      invalidateOnRefresh: true,
    },
  });
  flower.petals.forEach(({ element, angle, cup = 1 }, index) => {
    // Chegam do alto e da esquerda, como pétalas que vinham caindo pela página.
    const drift = 0.7 + seeded(index) * 1.4;
    const direction = (200 + seeded(index + 7) * 70) * (Math.PI / 180);
    timeline.fromTo(
      element,
      {
        x: () => Math.cos(direction) * flower.flower.offsetWidth * drift,
        y: () => Math.sin(direction) * flower.flower.offsetWidth * drift,
        rotation: angle + (seeded(index + 3) - 0.5) * 240,
        rotationY: 70 + seeded(index + 5) * 60,
        scale: 0.55,
        opacity: 0,
      },
      {
        x: 0,
        y: 0,
        rotation: angle,
        rotationY: 0,
        scale: 1,
        scaleY: cup,
        opacity: 1,
        duration: 0.42,
        ease: "power2.out",
      },
      index * 0.034,
    );
  });
  timeline.fromTo(
    flower.bud,
    { scale: 0.2, rotation: -90, opacity: 0 },
    { scale: 1, rotation: 0, opacity: 1, duration: 0.28, ease: "power2.out" },
    0.62,
  );
  // Fecha com a flor inteira assentada, um leve giro de conclusão.
  timeline.fromTo(
    flower.flower,
    { rotation: -24 },
    { rotation: 0, duration: 1, ease: "none" },
    0,
  );
}

const media = gsap.matchMedia();
media.add(
  {
    motion: "(prefers-reduced-motion: no-preference)",
    small: "(max-width: 760px)",
    // Sempre verdadeira: o GSAP só executa quando alguma condição casa.
    any: "all",
  },
  (context) => {
    const { motion, small } = context.conditions;
    const layer = createLayer();
    const flower = createFlower(small);
    if (motion) {
      for (const config of small ? FLIGHTS.mobile : FLIGHTS.desktop)
        flight(layer, config);
      if (flower) assemble(flower);
    } else if (flower) {
      // Movimento reduzido: só a flor, já formada e parada.
      flower.stage.classList.add("is-still");
    }
    const place = () => flower?.place();
    ScrollTrigger.addEventListener("refreshInit", place);
    return () => {
      ScrollTrigger.removeEventListener("refreshInit", place);
      layer.remove();
      flower?.stage.remove();
    };
  },
);
ScrollTrigger.refresh();

if (import.meta.hot) import.meta.hot.dispose(() => media.revert());
