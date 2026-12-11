// Uma flor bordô, vista de cima, que desabrocha com o scroll na passagem entre
// "Formação" e "Contato". Puramente decorativa: fica fora da árvore de
// acessibilidade e não recebe cliques.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "../styles/flower.css";

gsap.registerPlugin(ScrollTrigger);

const SVG = "http://www.w3.org/2000/svg";
const PETALS = 26;
const GOLDEN_ANGLE = 137.508;

// Determinístico: a mesma flor em todo carregamento, sem parecer simétrica.
let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const jitter = (amount) => (random() * 2 - 1) * amount;
const round = (value) => Math.round(value * 100) / 100;

function element(name, attributes = {}, parent) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes))
    node.setAttribute(key, value);
  parent?.append(node);
  return node;
}

// Contorno de uma pétala com a base no centro (0, 0) e a ponta em -length.
// A borda superior tem um pequeno recorte, como nas pétalas reais.
function petalPath(length, width) {
  const L = length;
  const w = width / 2;
  const p = (x, y) => `${round(x)},${round(y)}`;
  const a = 1 + jitter(0.08);
  const b = 1 + jitter(0.08);
  const notch = 0.95 + jitter(0.015);
  const outline = [
    `M0,0`,
    `C${p(-w * 0.42, -L * 0.1)} ${p(-w * 1.05 * a, -L * 0.42)} ${p(-w * 0.96 * a, -L * 0.74)}`,
    `C${p(-w * 0.86 * a, -L * 0.98)} ${p(-w * 0.36, -L * 1.04)} ${p(-w * 0.06, -L * 0.97)}`,
    `Q${p(0, -L * notch)} ${p(w * 0.08, -L * 0.97)}`,
    `C${p(w * 0.4, -L * 1.05)} ${p(w * 0.9 * b, -L * 0.96)} ${p(w * 0.98 * b, -L * 0.71)}`,
    `C${p(w * 1.04 * b, -L * 0.4)} ${p(w * 0.44, -L * 0.1)} 0,0Z`,
  ].join("");
  // A borda enrolada da pétala, que pega a luz.
  const rim = [
    `M${p(-w * 0.96 * a, -L * 0.74)}`,
    `C${p(-w * 0.86 * a, -L * 0.98)} ${p(-w * 0.36, -L * 1.04)} ${p(-w * 0.06, -L * 0.97)}`,
    `Q${p(0, -L * notch)} ${p(w * 0.08, -L * 0.97)}`,
    `C${p(w * 0.4, -L * 1.05)} ${p(w * 0.9 * b, -L * 0.96)} ${p(w * 0.98 * b, -L * 0.71)}`,
  ].join("");
  // A dobra onde a pétala se curva para fora: dá volume sem filtros.
  const fold = `M${p(-w * 0.7, -L * 0.6)}Q${p(jitter(w * 0.1), -L * 0.47)} ${p(w * 0.7, -L * 0.58)}`;
  return { outline, rim, fold };
}

function gradient(defs, id, stops) {
  const node = element(
    "linearGradient",
    { id, x1: "0", y1: "1", x2: "0", y2: "0" },
    defs,
  );
  for (const [offset, color] of stops)
    element("stop", { offset, "stop-color": color }, node);
}

function buildFlower() {
  const figure = document.createElement("div");
  figure.className = "flower-bloom";
  figure.setAttribute("aria-hidden", "true");

  const svg = element("svg", {
    viewBox: "-100 -100 200 200",
    focusable: "false",
  });
  figure.append(svg);
  const defs = element("defs", {}, svg);
  // Três tons: pétalas voltadas para a luz (alto, à esquerda) ficam mais claras.
  gradient(defs, "flower-lit", [
    ["0", "#1d0206"],
    ["0.4", "#5a0717"],
    ["0.8", "#86122a"],
    ["1", "#a32038"],
  ]);
  gradient(defs, "flower-mid", [
    ["0", "#160105"],
    ["0.45", "#4c0513"],
    ["0.82", "#6f0c20"],
    ["1", "#88162c"],
  ]);
  gradient(defs, "flower-shade", [
    ["0", "#100003"],
    ["0.5", "#36030d"],
    ["0.86", "#540818"],
    ["1", "#681024"],
  ]);
  const glow = element(
    "radialGradient",
    { id: "flower-heart", cx: "0", cy: "0", r: "0.5" },
    defs,
  );
  element(
    "stop",
    { offset: "0", "stop-color": "#0d0003", "stop-opacity": "0.95" },
    glow,
  );
  element(
    "stop",
    { offset: "1", "stop-color": "#0d0003", "stop-opacity": "0" },
    glow,
  );

  const flower = element("g", { class: "flower-head" }, svg);
  const petals = [];
  // Da pétala externa (atrás) para a interna (na frente).
  for (let index = PETALS - 1; index >= 0; index--) {
    const progress = index / (PETALS - 1);
    const length = 16 + 78 * Math.pow(progress, 0.85) + jitter(2.5);
    // Internas: largas e curtas, abraçando o centro. Externas: mais soltas.
    const width = length * (1.32 - progress * 0.42) + jitter(3);
    const angle = (index * GOLDEN_ANGLE + jitter(6)) % 360;
    // Luz vinda do alto à esquerda (cerca de -135°).
    const facing = Math.cos(((angle - 315) * Math.PI) / 180);
    const tone = facing > 0.35 ? "lit" : facing < -0.35 ? "shade" : "mid";

    const holder = element(
      "g",
      { transform: `rotate(${round(angle)})` },
      flower,
    );
    const petal = element("g", { class: "flower-petal" }, holder);
    const shape = petalPath(length, width);
    // Sombra que a pétala projeta sobre as de trás.
    element(
      "path",
      {
        d: shape.outline,
        fill: "#0a0002",
        "fill-opacity": "0.35",
        stroke: "#0a0002",
        "stroke-opacity": "0.18",
        "stroke-width": String(round(2 + progress * 3)),
        "stroke-linejoin": "round",
        transform: "translate(0 -1.2) scale(1.03)",
      },
      petal,
    );
    element(
      "path",
      {
        d: shape.outline,
        fill: `url(#flower-${tone})`,
        stroke: "#1c0206",
        "stroke-width": "0.7",
        "stroke-opacity": "0.55",
      },
      petal,
    );
    element(
      "path",
      {
        d: shape.fold,
        fill: "none",
        stroke: "#160105",
        "stroke-width": "1.1",
        "stroke-opacity": "0.28",
        "stroke-linecap": "round",
      },
      petal,
    );
    element(
      "path",
      {
        d: shape.rim,
        fill: "none",
        stroke: tone === "shade" ? "#8e2034" : "#c4425a",
        "stroke-width": String(round(0.6 + progress * 0.9)),
        "stroke-opacity": tone === "lit" ? "0.7" : "0.42",
        "stroke-linecap": "round",
      },
      petal,
    );
    petals.unshift({ petal, progress });
  }
  // O coração da flor: uma espiral fechada e escura.
  const heart = element("g", { class: "flower-core" }, flower);
  element("circle", { r: "15", fill: "url(#flower-heart)" }, heart);
  element(
    "path",
    {
      d: "M0.5,-0.5C2.5,0.5 1.5,3 -0.8,3C-4,3 -4.5,-1.5 -2,-3.8C1,-6.5 6,-4.5 6.6,-0.4C7.3,4.6 2.6,8 -2,7.6C-7.6,7.1 -10.2,1.6 -8.8,-3.6",
      fill: "none",
      stroke: "#a32038",
      "stroke-width": "0.9",
      "stroke-opacity": "0.55",
      "stroke-linecap": "round",
    },
    heart,
  );

  return {
    figure,
    flower,
    heart,
    petals: petals.map(({ petal }) => petal),
    progress: petals.map(({ progress }) => progress),
  };
}

const host = document.querySelector(".education-section");
const media = gsap.matchMedia();
let parts;

if (host && document.querySelector("#contato")) {
  parts = buildFlower();
  host.classList.add("flower-bloom-host");
  host.append(parts.figure);
  const { figure, flower, heart, petals, progress } = parts;
  // GSAP anima estados simples; um único render por quadro escreve os
  // atributos transform do SVG, sempre em torno do centro da flor.
  const head = { rotation: -28, scale: 0.55 };
  const core = { scale: 0, opacity: 0 };
  const states = petals.map((_, index) => ({
    rotation: -70 + progress[index] * 20,
    scaleX: 0.22,
    scaleY: 0.08,
    opacity: 0,
  }));
  const render = () => {
    flower.setAttribute(
      "transform",
      `rotate(${round(head.rotation)}) scale(${round(head.scale * 1000) / 1000})`,
    );
    heart.setAttribute("transform", `scale(${round(core.scale)})`);
    heart.setAttribute("opacity", round(core.opacity));
    petals.forEach((petal, index) => {
      const state = states[index];
      petal.setAttribute(
        "transform",
        `rotate(${round(state.rotation)}) scale(${round(state.scaleX)} ${round(state.scaleY)})`,
      );
      petal.setAttribute("opacity", round(state.opacity));
    });
  };

  const initial = {
    head: { ...head },
    core: { ...core },
    states: states.map((state) => ({ ...state })),
  };
  const reset = () => {
    Object.assign(head, initial.head);
    Object.assign(core, initial.core);
    initial.states.forEach((state, index) =>
      Object.assign(states[index], state),
    );
  };

  media.add("(prefers-reduced-motion: no-preference)", () => {
    reset();
    render();
    gsap.set(figure, { autoAlpha: 0 });

    // Unidades de tempo arbitrárias: o scroll define o ritmo real.
    const bloom = gsap.timeline({
      defaults: { ease: "none" },
      onUpdate: render,
      scrollTrigger: {
        trigger: figure,
        start: "top bottom",
        end: "clamp(bottom top)",
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });
    // Toda a flor gira devagar enquanto o scroll avança.
    bloom.to(head, { rotation: 34, duration: 10 }, 0);
    // A flor surge do quase invisível, com um pequeno botão.
    bloom.to(figure, { autoAlpha: 1, duration: 1.2 }, 0);
    bloom.to(
      core,
      { scale: 1, opacity: 1, duration: 1.4, ease: "power2.out" },
      0.2,
    );
    // As pétalas aparecem uma a uma, do centro para fora, ainda fechadas.
    states.forEach((state, index) =>
      bloom.to(
        state,
        {
          opacity: 1,
          scaleX: 0.42,
          scaleY: 0.36,
          rotation: -42 + progress[index] * 12,
          duration: 0.9,
          ease: "power1.out",
        },
        0.5 + progress[index] * 2.9,
      ),
    );
    // Depois se abrem: as externas primeiro, como numa flor de verdade.
    states.forEach((state, index) =>
      bloom.to(
        state,
        {
          scaleX: 1,
          scaleY: 1,
          rotation: 0,
          duration: 2.4,
          ease: "sine.inOut",
        },
        3.6 + (1 - progress[index]) * 1.6,
      ),
    );
    bloom.to(head, { scale: 1, duration: 4, ease: "sine.inOut" }, 3.4);
    // Totalmente aberta, permanece um instante e então se despede.
    bloom.to(figure, { autoAlpha: 0, duration: 1.4, ease: "sine.in" }, 8.6);
    bloom.to(head, { scale: 1.05, duration: 1.4, ease: "sine.in" }, 8.6);

    return () => {
      reset();
      gsap.set(figure, { clearProps: "opacity,visibility" });
    };
  });
  // Sem animação: a flor aparece já aberta e imóvel.
  media.add("(prefers-reduced-motion: reduce)", () => {
    Object.assign(head, { rotation: 18, scale: 1 });
    Object.assign(core, { scale: 1, opacity: 1 });
    for (const state of states)
      Object.assign(state, { rotation: 0, scaleX: 1, scaleY: 1, opacity: 1 });
    render();
    figure.classList.add("is-still");
    return () => figure.classList.remove("is-still");
  });
}

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    media.revert();
    parts?.figure.remove();
    host?.classList.remove("flower-bloom-host");
  });
