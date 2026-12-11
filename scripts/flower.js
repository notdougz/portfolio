// Uma presença que floresce: uma haste fina cresce na lateral direita conforme
// a leitura avança e, no contato, uma flor bordô desabrocha pétala por pétala.
// Módulo isolado: cria o próprio SVG, registra os próprios ScrollTriggers e
// desfaz tudo quando a mídia muda (reduced motion, troca de breakpoint) ou no HMR.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const NS = "http://www.w3.org/2000/svg";
const contact = document.querySelector("#contato");
const footer = document.querySelector(".site-footer");

function node(tag, attributes = {}, parent) {
  const element = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes))
    element.setAttribute(name, value);
  parent?.appendChild(element);
  return element;
}

// Pseudoaleatório determinístico: a mesma planta em toda visita.
function random(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

const r1 = (value) => Math.round(value * 10) / 10;

// Pétala vista de lado: base em (0, 0), sobe até -h, borda superior levemente
// curvada para fora, como uma pétala que começa a enrolar.
function petalPath(w, h) {
  return [
    `M0 0`,
    `C${r1(-w * 0.95)} ${r1(-h * 0.14)} ${r1(-w * 1.08)} ${r1(-h * 0.7)} ${r1(-w * 0.62)} ${r1(-h * 0.93)}`,
    `C${r1(-w * 0.34)} ${r1(-h * 1.04)} ${r1(-w * 0.12)} ${r1(-h * 0.98)} 0 ${r1(-h * 1.04)}`,
    `C${r1(w * 0.12)} ${r1(-h * 0.98)} ${r1(w * 0.34)} ${r1(-h * 1.04)} ${r1(w * 0.62)} ${r1(-h * 0.93)}`,
    `C${r1(w * 1.08)} ${r1(-h * 0.7)} ${r1(w * 0.95)} ${r1(-h * 0.14)} 0 0Z`,
  ].join(" ");
}

function lipPath(w, h) {
  // Borda enrolada só de um lado, como acontece em pétalas reais.
  return `M${r1(-w * 0.66)} ${r1(-h * 0.88)} Q${r1(-w * 0.2)} ${r1(-h * 0.99)} ${r1(w * 0.28)} ${r1(-h * 0.96)}`;
}

// Folha apontando para +x, com nervura central.
function leafPath(length) {
  const l = length;
  return `M0 0 C${r1(l * 0.28)} ${r1(-l * 0.3)} ${r1(l * 0.72)} ${r1(-l * 0.3)} ${l} 0 C${r1(l * 0.7)} ${r1(l * 0.22)} ${r1(l * 0.3)} ${r1(l * 0.25)} 0 0Z`;
}

function build(svg, compact) {
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.replaceChildren();
  const rand = random(compact ? 31 : 17);

  const defs = node("defs", {}, svg);
  const gradient = (id, stops) => {
    const element = node(
      "linearGradient",
      { id, x1: "0", y1: "1", x2: "0", y2: "0" },
      defs,
    );
    for (const [offset, color] of stops)
      node("stop", { offset, "stop-color": color }, element);
  };
  gradient("flower-petal-back", [
    ["0", "#1d0308"],
    ["1", "#4a0815"],
  ]);
  gradient("flower-petal", [
    ["0", "#2a040c"],
    ["0.55", "#540a1a"],
    ["1", "#7a1226"],
  ]);
  gradient("flower-petal-front", [
    ["0", "#2e050d"],
    ["0.6", "#5f0d1e"],
    ["1", "#87182d"],
  ]);
  gradient("flower-leaf", [
    ["0", "#132619"],
    ["1", "#2b4a33"],
  ]);
  const glow = node(
    "radialGradient",
    { id: "flower-glow", cx: "0.5", cy: "0.5", r: "0.5" },
    defs,
  );
  node(
    "stop",
    { offset: "0", "stop-color": "#7a1024", "stop-opacity": "0.22" },
    glow,
  );
  node(
    "stop",
    { offset: "1", "stop-color": "#7a1024", "stop-opacity": "0" },
    glow,
  );

  // Composição: a haste nasce abaixo da tela e sobe até a flor, logo abaixo do header.
  const scale = compact ? 0.48 : Math.min(1, width / 120);
  const headX = compact ? width - 16 : width * 0.56;
  const headY = Math.max(height * (compact ? 0.2 : 0.24), compact ? 120 : 150);
  const baseX = compact ? width - 9 : width * 0.5;
  const sway = compact ? 4 : 12 * scale;

  const segments = compact ? 4 : 6;
  const startY = height + 12;
  const stemTop = headY + 6 * scale;
  let d = `M${r1(baseX)} ${r1(startY)}`;
  let previousX = baseX;
  for (let index = 1; index <= segments; index++) {
    const t = index / segments;
    const y = startY + (stemTop - startY) * t;
    const x =
      index === segments
        ? headX
        : baseX + (index % 2 ? 1 : -1) * sway * (0.6 + rand() * 0.6);
    const step = (startY - stemTop) / segments;
    d += ` C${r1(previousX)} ${r1(y + step * 0.62)} ${r1(x)} ${r1(y + step * 0.38)} ${r1(x)} ${r1(y)}`;
    previousX = x;
  }

  const all = node("g", { class: "flower-vine__all" }, svg);
  const plant = node("g", { class: "flower-vine__plant" }, all);
  const stem = node(
    "path",
    {
      class: "flower-vine__stem",
      d,
      fill: "none",
      stroke: "#2f4f39",
      "stroke-width": compact ? 1.1 : 1.5,
      "stroke-linecap": "round",
    },
    plant,
  );
  const length = stem.getTotalLength();

  const pointAt = (t) => {
    const at = length * t;
    const a = stem.getPointAtLength(Math.max(0, at - 1));
    const b = stem.getPointAtLength(Math.min(length, at + 1));
    const p = stem.getPointAtLength(at);
    return {
      x: p.x,
      y: p.y,
      angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
    };
  };

  // Folhas alternadas, maiores no meio da haste. Ficam atrás da haste.
  const leafStops = compact
    ? [0.3, 0.52, 0.72]
    : [0.16, 0.29, 0.42, 0.55, 0.67, 0.79];
  const leaves = leafStops.map((t, index) => {
    const { x, y, angle } = pointAt(t);
    const side = index % 2 ? 1 : -1;
    const size =
      (compact ? 13 : 24 + Math.sin(t * Math.PI) * 10) * (compact ? 1 : scale);
    const open = angle + side * (52 + rand() * 14);
    const holder = node("g", {
      transform: `translate(${r1(x)} ${r1(y)}) rotate(${r1(open)})`,
    });
    plant.insertBefore(holder, stem);
    const leaf = node("g", { class: "flower-vine__leaf" }, holder);
    // Pecíolo curto, folha e nervura.
    node(
      "path",
      {
        d: `M0 0 L${r1(size * 0.16)} 0`,
        stroke: "#2f4f39",
        "stroke-width": 0.9,
      },
      leaf,
    );
    const blade = node(
      "g",
      { transform: `translate(${r1(size * 0.14)} 0)` },
      leaf,
    );
    node(
      "path",
      {
        d: leafPath(size),
        fill: "url(#flower-leaf)",
        stroke: "#36593f",
        "stroke-width": 0.5,
        "stroke-opacity": 0.8,
      },
      blade,
    );
    node(
      "path",
      {
        d: `M0 0 Q${r1(size * 0.5)} ${r1(-size * 0.04 * side)} ${r1(size * 0.92)} 0`,
        fill: "none",
        stroke: "#3f6a4b",
        "stroke-width": 0.5,
        "stroke-opacity": 0.7,
      },
      blade,
    );
    return { element: leaf, t, side };
  });

  // Espinhos discretos, curvados para cima.
  const thornStops = compact ? [0.4, 0.62] : [0.22, 0.35, 0.49, 0.61, 0.74];
  const thorns = thornStops.map((t, index) => {
    const { x, y, angle } = pointAt(t);
    const side = index % 2 ? -1 : 1;
    const s = compact ? 0.7 : scale;
    const holder = node(
      "g",
      {
        transform: `translate(${r1(x)} ${r1(y)}) rotate(${r1(angle + side * 90)})`,
      },
      plant,
    );
    const thorn = node(
      "path",
      {
        class: "flower-vine__thorn",
        d: `M0 ${r1(-2.2 * s)} Q${r1(3 * s)} ${r1(-0.6 * s)} ${r1(5.6 * s)} ${r1(-2.6 * s * side)} Q${r1(3 * s)} ${r1(1.4 * s)} 0 ${r1(2.2 * s)}Z`,
        fill: "#2f4f39",
      },
      holder,
    );
    return { element: thorn, t };
  });

  // Flor vista de perfil, levemente inclinada para fora do conteúdo.
  const s = compact ? 0.52 : scale;
  const head = node(
    "g",
    {
      transform: `translate(${r1(headX)} ${r1(headY)}) rotate(${compact ? -10 : -6}) scale(${r1(s * 100) / 100})`,
    },
    all,
  );
  const halo = node(
    "circle",
    {
      class: "flower-vine__glow",
      cx: 0,
      cy: -16,
      r: 46,
      fill: "url(#flower-glow)",
    },
    head,
  );
  const sepals = [-118, -64, 64, 118, 180].map((open, index) => {
    const holder = node("g", { transform: "translate(0 2)" }, head);
    const sepal = node(
      "path",
      {
        d: "M0 0 C-2.4 -5 -1.6 -11 0 -17 C1.6 -11 2.4 -5 0 0Z",
        fill: "#294733",
      },
      holder,
    );
    return { element: sepal, open: open + (index % 2 ? 6 : -6) };
  });
  node("ellipse", { cx: 0, cy: 3, rx: 4.2, ry: 3.4, fill: "#244030" }, head);

  // Ordem de pintura: fundo, laterais, botão central, frente.
  const petalSpecs = [
    { x: -9, y: 0, w: 13, h: 31, closed: -4, open: -18, fill: "back" },
    { x: 9, y: 0, w: 13, h: 31, closed: 4, open: 17, fill: "back" },
    { x: 0, y: -1, w: 14, h: 34, closed: 0, open: 2, fill: "back" },
    { x: -7, y: 1, w: 14, h: 27, closed: -7, open: -34, fill: "" },
    { x: 7, y: 1, w: 14, h: 27, closed: 7, open: 33, fill: "" },
    { x: 0, y: 0, w: 9, h: 27, closed: 0, open: 0, fill: "", bud: true },
    { x: -6, y: 3, w: 15, h: 21, closed: -9, open: -48, fill: "front" },
    { x: 6, y: 3, w: 15, h: 21, closed: 9, open: 47, fill: "front" },
    { x: 0, y: 4, w: 16, h: 16, closed: 0, open: 0, fill: "front", lip: true },
  ];
  const petals = petalSpecs.map((spec) => {
    const holder = node(
      "g",
      { transform: `translate(${spec.x} ${spec.y})` },
      head,
    );
    const petal = node("g", { class: "flower-vine__petal" }, holder);
    const id = spec.fill ? `flower-petal-${spec.fill}` : "flower-petal";
    node(
      "path",
      {
        d: petalPath(spec.w, spec.h),
        fill: `url(#${id})`,
        stroke: "#9a2238",
        "stroke-width": 0.4,
        "stroke-opacity": 0.4,
      },
      petal,
    );
    node(
      "path",
      {
        d: lipPath(spec.w, spec.h),
        fill: "none",
        stroke: "#a8304a",
        "stroke-width": 0.8,
        "stroke-opacity": 0.5,
        "stroke-linecap": "round",
      },
      petal,
    );
    if (spec.bud)
      node(
        "path",
        {
          d: "M-4 -19 Q-1 -23.5 3.2 -21 Q0.5 -18.5 -1.5 -20.5",
          fill: "none",
          stroke: "#a8304a",
          "stroke-width": 0.6,
          "stroke-opacity": 0.45,
        },
        petal,
      );
    return { element: petal, ...spec };
  });

  return { all, stem, length, leaves, thorns, head, halo, sepals, petals };
}

function animate(svg, parts, compact) {
  const { all, stem, length, leaves, thorns, head, halo, sepals, petals } =
    parts;
  // Uma linha quase imperceptível já está lá antes do primeiro scroll.
  const seed = 0.035;
  gsap.set(stem, {
    strokeDasharray: length,
    strokeDashoffset: length * (1 - seed),
  });

  const reach = (t) => Math.max(0, (t - seed) / (1 - seed));
  const growth = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: document.documentElement,
      start: 0,
      endTrigger: contact,
      end: "top bottom",
      scrub: 0.9,
      invalidateOnRefresh: true,
    },
  });
  growth.to(stem, { strokeDashoffset: 0, duration: 1 }, 0);
  for (const leaf of leaves) {
    // A folha nasce dobrada rente à haste e abre devagar.
    growth.fromTo(
      leaf.element,
      {
        opacity: 0,
        scaleX: 0.08,
        scaleY: 0.05,
        rotation: -leaf.side * 38,
        transformOrigin: "0% 50%",
      },
      {
        opacity: 1,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        duration: 0.11,
        ease: "power2.out",
      },
      reach(leaf.t) - 0.005,
    );
  }
  for (const thorn of thorns)
    growth.fromTo(
      thorn.element,
      { scale: 0, transformOrigin: "0% 50%" },
      { scale: 1, duration: 0.03, ease: "power1.out" },
      reach(thorn.t),
    );

  // Florescimento: sépalas cedem, o botão cresce e as pétalas se abrem uma a uma.
  const bloom = gsap.timeline({
    defaults: { ease: "sine.inOut" },
    scrollTrigger: {
      trigger: contact,
      start: compact ? "top 95%" : "top bottom",
      end: "clamp(top 30%)",
      scrub: 1.1,
      invalidateOnRefresh: true,
    },
  });
  // Nada da flor aparece antes de a haste chegar até ela.
  bloom.fromTo(head, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, 0);
  bloom.fromTo(
    halo,
    { opacity: 0, scale: 0.4, transformOrigin: "50% 50%" },
    { opacity: 1, scale: 1, duration: 1 },
    0.35,
  );
  sepals.forEach((sepal, index) =>
    bloom.fromTo(
      sepal.element,
      {
        rotation: sepal.open > 0 ? 8 : -8,
        scale: 0.4,
        transformOrigin: "50% 100%",
      },
      { rotation: sepal.open, scale: 1, duration: 0.55 },
      index * 0.03,
    ),
  );
  // Botão fechado: todas as pétalas juntas, estreitas, prontas para abrir.
  bloom.fromTo(
    petals.map((petal) => petal.element),
    {
      scale: 0,
      rotation: (index) => petals[index].closed,
      transformOrigin: "50% 100%",
    },
    {
      scale: 0.42,
      rotation: (index) => petals[index].closed,
      duration: 0.3,
      ease: "power1.out",
    },
    0.05,
  );
  petals.forEach((petal, index) => {
    const order = petal.bud
      ? 0
      : index < 3
        ? 1 + index * 0.4
        : 2 + index * 0.45;
    bloom.fromTo(
      petal.element,
      { rotation: petal.closed, scaleX: 0.42, scaleY: 0.42 },
      {
        rotation: petal.open,
        scaleX: 1,
        scaleY: petal.lip ? 0.92 : 1,
        duration: 0.9,
        ease: "sine.out",
        immediateRender: false,
      },
      0.36 + order * 0.16,
    );
  });

  // Finalização: depois do auge, a composição recua aos poucos no rodapé.
  const fade = gsap.fromTo(
    all,
    { opacity: 1 },
    {
      opacity: 0.45,
      ease: "none",
      scrollTrigger: {
        trigger: footer,
        start: "top bottom",
        end: "clamp(bottom bottom)",
        scrub: 0.6,
      },
    },
  );
  return [growth, bloom, fade];
}

const media = gsap.matchMedia();
if (contact)
  media.add(
    {
      // Um dos dois sempre vale: o matchMedia só chama a função quando alguma condição casa.
      wide: "(min-width: 761px)",
      narrow: "(max-width: 760px)",
      reduced: "(prefers-reduced-motion: reduce)",
    },
    (context) => {
      if (context.conditions.reduced) return;
      const compact = !context.conditions.wide;
      const svg = node("svg", {
        class: "flower-vine",
        "aria-hidden": "true",
        focusable: "false",
      });
      document.body.appendChild(svg);

      // A linha surge devagar, uma vez só, depois que a página abre.
      gsap.fromTo(
        svg,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 1.6, ease: "power2.out", delay: 0.6 },
      );

      let scene;
      let size = [0, 0];
      const setup = () => {
        scene?.revert();
        size = [svg.clientWidth, svg.clientHeight];
        scene = gsap.context(() => animate(svg, build(svg, compact), compact));
        ScrollTrigger.refresh();
      };
      setup();

      // Barras do navegador no celular mudam a altura sem mudar a composição.
      let timer;
      const resize = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          const [width, height] = size;
          if (
            svg.clientWidth !== width ||
            Math.abs(svg.clientHeight - height) > 120
          )
            setup();
        }, 200);
      };
      addEventListener("resize", resize);
      return () => {
        clearTimeout(timer);
        removeEventListener("resize", resize);
        scene?.revert();
        svg.remove();
      };
    },
  );

if (import.meta.hot) import.meta.hot.dispose(() => media.revert());
