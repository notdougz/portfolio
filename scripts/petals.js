// Pétalas que acompanham a leitura, como um detalhe decorativo discreto.
// Poucas pétalas ilustradas (assets/flor), cada uma ligada a um trecho do scroll.
// No fim da página, as pétalas se juntam e uma flor se abre no alto de uma haste.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "../styles/petals.css";

gsap.registerPlugin(ScrollTrigger);

// Três desenhos de pétala; forma e tom escolhem o desenho, o lado e o brilho.
const PETAL_ART = { rubro: 1, bordo: 2, vinho: 3 };
const PETAL_RATIO = { 1: 150 / 162, 2: 151 / 129, 3: 113 / 166 };
const PETAL_GLOW = { rubro: 1, bordo: 0.9, vinho: 0.8 };

function createPetal(parent, { shape, tone, size, left, top, className = "" }) {
  const art = PETAL_ART[tone] ?? 1;
  const petal = document.createElement("div");
  petal.className = `petal ${className}`.trim();
  petal.style.setProperty("--petal-size", size);
  petal.style.aspectRatio = PETAL_RATIO[art];
  if (left !== undefined) petal.style.left = left;
  if (top !== undefined) petal.style.top = top;
  const image = new Image();
  image.src = `assets/flor/petala-${art}.webp`;
  image.alt = "";
  image.decoding = "async";
  image.draggable = false;
  image.style.filter = `brightness(${PETAL_GLOW[tone] ?? 1})`;
  if (shape === "cupped") image.style.scale = "-1 1";
  petal.append(image);
  parent.append(petal);
  return petal;
}

const vh = (value) => () => (innerHeight * value) / 100;
const vw = (value) => () => (innerWidth * value) / 100;

// Margens livres ao lado do texto. À direita, o meio do respiro da página (ou rente
// ao texto, quando ele é estreito); à esquerda, por fora dos ícones sociais.
const MARGIN = {
  left: "calc(2.4% + 8px - var(--petal-size))",
  right:
    "max(100% - var(--gutter), 100% - (var(--gutter) + var(--petal-size)) / 2)",
};

// Um trecho da página por onde uma pétala passa entre os textos. Sobe junto com eles,
// não ocupa espaço e corta o que sai pelas bordas da tela.
function createStrip(next, name) {
  const strip = document.createElement("div");
  strip.className = `petal-strip petal-strip-${name}`;
  strip.setAttribute("aria-hidden", "true");
  next.before(strip);
  return strip;
}

// As pétalas que viajam com a leitura. Cada uma só existe no seu trecho do scroll,
// então nunca há mais de três na tela ao mesmo tempo.
function wanderingPetals(layer, mobile) {
  const scale = mobile ? 0.6 : 1;
  const animations = [];
  const scrub = mobile ? 0.6 : 1.4;
  // No celular não há margem livre: as pétalas ficam mais translúcidas.
  const peak = mobile ? 0.7 : 1;

  // 1. Sobre: entra pela margem direita e sobe mais devagar que o texto (parallax).
  const about = document.querySelector(".about-section");
  if (about) {
    const petal = createPetal(layer, {
      shape: "open",
      tone: "bordo",
      size: `${64 * scale}px`,
      left: mobile ? "94%" : MARGIN.right,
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
            x: vw(-0.5),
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
      // No celular a trilha da experiência ocupa a margem esquerda.
      left: mobile ? "93%" : MARGIN.left,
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
            x: vw(0.3),
            rotation: 190,
            rotationX: 40,
            autoAlpha: 0.8 * peak,
            ease: "sine.inOut",
            duration: 0.3,
          },
        )
        .to(petal, {
          y: vh(34),
          x: vw(-0.3),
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

  // 3. Entre a IA e os projetos: uma pétala atravessa a tela num arco longo, pelo vão
  // acima da faixa de tecnologias.
  const band = document.querySelector(".stack-marquee");
  if (band) {
    const strip = createStrip(band, "crossing");
    const arc = (ratio) => () => strip.clientHeight * ratio;
    const petal = createPetal(strip, {
      shape: "open",
      tone: "rubro",
      size: `${40 * scale}px`,
      left: "100%",
      top: "calc(50% - var(--petal-size) / 2)",
      className: "petal-crossing",
    });
    animations.push(
      gsap
        .timeline({
          scrollTrigger: {
            trigger: band,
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
              y: [0, arc(0.18), arc(-0.18), arc(0.18)],
              rotation: [-40, 30, 120, 210],
              rotationY: [0, 50, -40, 30],
              autoAlpha: [0, 0.85 * peak, 0.85 * peak, 0],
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
      left: MARGIN.right,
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
            x: vw(-0.5),
            rotation: 70,
            rotationY: 48,
            autoAlpha: 0.85 * peak,
            ease: "sine.out",
            duration: 0.3,
          },
        )
        .to(petal, {
          y: vh(52),
          x: vw(0.3),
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

  // 5. Formação: a pétala se aproxima do título, cresce, desfoca e some. No celular
  // não há espaço livre ao lado dele.
  const education = document.querySelector(".education-section");
  const educationTitle = education?.querySelector("h2");
  if (educationTitle && !mobile) {
    const strip = createStrip(
      education.querySelector(".education-heading"),
      "approach",
    );
    const petal = createPetal(strip, {
      shape: "open",
      tone: "vinho",
      size: `${50 * scale}px`,
      left: "86%",
      top: "0%",
      className: "petal-approach",
    });
    // Distância até perto do título, medida a cada refresh.
    const toward = () => {
      const target = educationTitle.offsetLeft + educationTitle.offsetWidth;
      return Math.min(0, target + innerWidth * 0.04 - petal.offsetLeft);
    };
    // Na altura do meio do título, um pouco acima ou abaixo.
    const beside = (shift) => () =>
      educationTitle.offsetTop -
      strip.offsetTop +
      (educationTitle.offsetHeight - petal.offsetHeight) / 2 +
      shift;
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
            y: beside(34),
            scale: 0.7,
            rotation: -10,
            rotationX: 0,
            autoAlpha: 0,
            filter: "blur(0px)",
          },
          {
            x: () => toward() * 0.55,
            y: beside(-12),
            scale: 1,
            rotation: 24,
            rotationX: 25,
            autoAlpha: 0.9 * peak,
            ease: "sine.out",
            duration: 0.5,
          },
        )
        .to(petal, {
          x: toward,
          y: beside(0),
          scale: 2,
          rotation: 62,
          rotationX: 60,
          autoAlpha: 0,
          filter: "blur(6px)",
          ease: "power2.in",
          duration: 0.5,
        }),
    );
  }

  // Mais algumas pétalas que descem devagar pelas margens, com parallax.
  // prettier-ignore
  const drifters = [
    { selector: ".about-section", shape: "cupped", tone: "rubro", size: 40, side: "left", from: 10, to: 80, spin: -180 },
    { selector: ".experience-section", shape: "open", tone: "bordo", size: 38, side: "right", from: 30, to: 90, spin: -140, desktop: true },
    { selector: ".ai-section", shape: "open", tone: "rubro", size: 48, side: "right", from: -10, to: 70, spin: 160 },
    { selector: ".ai-section", shape: "cupped", tone: "vinho", size: 34, side: "left", from: 20, to: 95, spin: 220, desktop: true },
    { selector: ".projects-section", shape: "open", tone: "bordo", size: 42, side: "right", from: 5, to: 75, spin: -200, desktop: true },
    { selector: ".tech-section", shape: "open", tone: "rubro", size: 36, side: "left", from: 0, to: 70, spin: 170 },
    { selector: ".education-section", shape: "cupped", tone: "rubro", size: 42, side: "left", from: -20, to: 60, spin: 200 },
    { selector: ".education-section", shape: "open", tone: "vinho", size: 34, side: "right", from: 10, to: 85, spin: -160 },
  ];
  drifters.forEach(
    ({ selector, shape, tone, size, side, from, to, spin, desktop }) => {
      const section = document.querySelector(selector);
      if (!section || (desktop && mobile)) return;
      const petal = createPetal(layer, {
        shape,
        tone,
        size: `${size * scale}px`,
        // No celular as pétalas ficam rentes à borda, quase fora da tela, sem cobrir o texto.
        left: mobile ? (side === "right" ? "95%" : "-3%") : MARGIN[side],
        top: "0%",
      });
      animations.push(
        gsap.fromTo(
          petal,
          { y: vh(from), x: 0, rotation: 0, rotationY: 0, autoAlpha: 0 },
          {
            keyframes: {
              y: [vh(from), vh((from + to) / 2), vh(to)],
              x: [0, vw(-0.5), vw(0.3)],
              rotation: [0, spin * 0.55, spin],
              rotationY: [0, 55, -20],
              autoAlpha: [0, 0.8 * peak, 0],
              easeEach: "sine.inOut",
            },
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top 80%",
              end: "bottom 20%",
              scrub,
              invalidateOnRefresh: true,
            },
          },
        ),
      );
    },
  );

  return animations;
}

// Pétalas que caem conforme a leitura avança: cada trecho rolado solta uma pétala
// no alto da tela, num ponto sorteado. Parada, a página não solta nenhuma. Ao
// cair, a pétala desvia dos textos: quando passa sobre uma letra, fica mais clara e
// é empurrada com suavidade para a margem mais próxima, se couber ali.
const TEXT_SELECTOR =
  "h1, h2, h3, h4, p, li, a, button, figcaption, summary, dt, dd, label, .project-card, .laptop-screen, .experience-date, .about-facts, .demo-result, .use-case";

function fallingPetals(layer, mobile) {
  const max = mobile ? 3 : 4;
  const every = mobile ? 650 : 520;
  const tones = ["rubro", "bordo", "vinho"];
  const random = gsap.utils.random;
  const active = [];
  let travelled = 0;
  let lastScroll = scrollY;
  let stopped = false;
  let count = 0;

  // Onde começa e termina a linha de texto sob o ponto. O bloco costuma sobrar ao
  // lado dela, e ali a pétala pode passar. Botões e imagens valem inteiros.
  const range = document.createRange();
  function textBoxAt(x, y) {
    const hit = document.elementFromPoint(x, y)?.closest(TEXT_SELECTOR);
    if (!hit || hit.closest(".petal-layer, .site-header")) return null;
    if (hit.matches("a, button, .tech-item, .laptop-screen"))
      return hit.getBoundingClientRect();
    const gap = 6;
    let left = Infinity;
    let right = -Infinity;
    const texts = document.createTreeWalker(hit, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      range.selectNode(texts.currentNode);
      for (const line of range.getClientRects()) {
        if (y < line.top - gap || y > line.bottom + gap) continue;
        left = Math.min(left, line.left);
        right = Math.max(right, line.right);
      }
    }
    return x > left - gap && x < right + gap ? { left, right } : null;
  }

  // Procura no meio da pétala e nos dois lados logo abaixo, para ela clarear e
  // desviar antes de tocar na letra.
  function textUnder({ x, y, swayX, size }) {
    const left = x + swayX;
    return (
      textBoxAt(left + size * 0.5, y + size * 0.5) ||
      textBoxAt(left + size * 0.1, y + size * 1.3) ||
      textBoxAt(left + size * 0.9, y + size * 1.3)
    );
  }

  function spawn() {
    const size = random(mobile ? 20 : 26, mobile ? 30 : 40);
    const petal = createPetal(layer, {
      shape: count % 2 ? "open" : "cupped",
      tone: tones[count++ % 3],
      size: `${size}px`,
      left: "0%",
      top: "0%",
      className: "petal-falling",
    });
    active.push({
      petal,
      size,
      x: random(0.05, 0.95) * innerWidth,
      y: -size * 1.5,
      push: 0,
      fall: random(42, 70),
      sway: random(14, 30),
      phase: random(0, Math.PI * 2),
      turn: random(30, 80) * (Math.random() < 0.5 ? -1 : 1),
      angle: random(0, 360),
      alpha: 0,
      age: 0,
    });
  }

  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate() {
      travelled += Math.abs(scrollY - lastScroll);
      lastScroll = scrollY;
      if (travelled < every) return;
      travelled = 0;
      if (active.length < max) spawn();
    },
  });

  const peak = mobile ? 0.5 : 0.6;
  const tick = (time, deltaMs) => {
    if (stopped || !active.length) return;
    const dt = Math.min(deltaMs, 50) / 1000;
    // Primeiro todas as leituras (onde há texto sob cada pétala), depois todas
    // as escritas: misturar as duas obrigava o navegador a recalcular o estilo
    // da página a cada pétala, em todo quadro.
    for (const p of active) {
      p.age += dt;
      p.y += p.fall * dt;
      p.swayX = Math.sin(p.age * 1.3 + p.phase) * p.sway;
      p.frame = (p.frame ?? 0) + 1;
      if (p.frame % 4 === 0) p.box = textUnder(p);
      p.overText = !!p.box;
    }
    for (let i = active.length - 1; i >= 0; i--) {
      const p = active[i];
      // Desvio dos textos: empurra a pétala para fora da letra sob ela.
      if (p.box) {
        const toLeft = p.x + p.swayX - p.box.left;
        const toRight = p.box.right - (p.x + p.swayX);
        const target = toLeft < toRight ? -1 : 1;
        // Sem espaço ao lado, como no celular, ela só clareia e segue caindo.
        const margin = target < 0 ? p.box.left : innerWidth - p.box.right;
        if (margin > p.size + p.sway * 2) p.push += target * 160 * dt;
        p.push = gsap.utils.clamp(-90, 90, p.push);
      } else p.push *= 0.97;
      // O balanço também precisa caber na tela.
      p.x = gsap.utils.clamp(
        p.sway - p.size * 0.2,
        innerWidth - p.sway - p.size * 0.8,
        p.x + p.push * dt,
      );
      p.angle += p.turn * dt;
      const goal = p.overText ? peak * 0.35 : peak;
      p.alpha += (goal - p.alpha) * Math.min(1, dt * (p.overText ? 10 : 3));
      p.set ??= {
        x: gsap.quickSetter(p.petal, "x", "px"),
        y: gsap.quickSetter(p.petal, "y", "px"),
        rotation: gsap.quickSetter(p.petal, "rotation", "deg"),
        rotationY: gsap.quickSetter(p.petal, "rotationY", "deg"),
        opacity: gsap.quickSetter(p.petal, "opacity"),
      };
      p.set.x(p.x + p.swayX);
      p.set.y(p.y);
      p.set.rotation(p.angle);
      p.set.rotationY(Math.sin(p.age * 1.7 + p.phase) * 55);
      p.set.opacity(p.alpha);
      if (p.y > innerHeight + p.size * 2) {
        p.petal.remove();
        active.splice(i, 1);
      }
    }
  };
  gsap.ticker.add(tick);
  // A queda roda fora do gsap.matchMedia, então para aqui à mão.
  return () => {
    stopped = true;
    gsap.ticker.remove(tick);
    active.forEach((p) => p.petal.remove());
  };
}

// As pétalas reagem à velocidade da rolagem: giram e balançam mais quando a
// página corre rápido e voltam ao normal quando ela para.
function reactToSpeed(mobile) {
  const inner = [
    ...document.querySelectorAll(
      ".petal-layer .petal img, .petal-strip img, .flower-rain img",
    ),
  ];
  if (!inner.length) return;
  const limit = mobile ? 18 : 32;
  const turn = inner.map((el) =>
    gsap.quickTo(el, "rotation", { duration: 0.9, ease: "power3.out" }),
  );
  const lift = inner.map((el) =>
    gsap.quickTo(el, "yPercent", { duration: 0.9, ease: "power3.out" }),
  );
  const settle = gsap.delayedCall(0.18, () => {
    turn.forEach((to) => to(0));
    lift.forEach((to) => to(0));
  });
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate(self) {
      const speed = gsap.utils.clamp(-1, 1, self.getVelocity() / 2600);
      turn.forEach((to, index) => to(speed * limit * (index % 2 ? 1 : -1)));
      lift.forEach((to) => to(-speed * 40));
      settle.restart(true);
    },
  });
}

// A flor final: uma ilustração em camadas (assets/flor) com a flor no alto de uma
// haste com espinhos. Quando o contato entra na tela, a haste cresce, as folhas se
// abrem, pétalas caem até o alto da haste e a flor se abre ali; então uma mão vem
// de baixo e segura a haste. Depois tudo continua vivo: a flor balança, as
// folhas tremem e pétalas caem devagar sobre ela.
// Posição de cada camada em % do quadro (proporção 1342 x 2150).
// prettier-ignore
const ART = {
  haste: { left: 32.24, top: 34.23, width: 19.12, height: 63.86 },
  "folha-1": { left: 40.39, top: 30.33, width: 38.99, height: 22.7 },
  "folha-2": { left: 6.06, top: 30.79, width: 34.19, height: 21.3 },
  mao: { left: 30.55, top: 52.6, width: 69.0, height: 47.16 },
  flor: { left: 6.44, top: 0.28, width: 68.85, height: 36.23 },
  "petala-1": { left: 72.31, top: 22.19, width: 12.74, height: 8.6 },
  "petala-2": { left: -2.21, top: 25.3, width: 12.82, height: 6.84 },
  "petala-3": { left: -3.03, top: 11.26, width: 9.61, height: 8.84 },
};
// Centro da flor, em % do quadro.
const BLOOM_CENTER = { x: 40.9, y: 18.4 };
// Pétalas que caem e se juntam onde a flor vai abrir.
// prettier-ignore
const GATHER = [
  ["open", "rubro"], ["cupped", "bordo"], ["open", "vinho"], ["open", "bordo"],
  ["cupped", "rubro"], ["cupped", "vinho"], ["open", "rubro"], ["cupped", "bordo"],
  ["open", "vinho"], ["cupped", "rubro"],
];
// Pétalas que continuam caindo sobre a flor: posição de partida (% do quadro),
// desvio lateral, tamanho, duração em segundos e se passam na frente dela.
// prettier-ignore
const RAIN = [
  { shape: "open", tone: "rubro", x: 18, drift: -26, size: 0.15, time: 6.4, front: true },
  { shape: "cupped", tone: "bordo", x: 62, drift: 22, size: 0.12, time: 7.6, front: false },
  { shape: "open", tone: "vinho", x: 40, drift: -14, size: 0.1, time: 5.6, front: false },
  { shape: "cupped", tone: "rubro", x: 80, drift: 18, size: 0.14, time: 8.2, front: true },
  { shape: "open", tone: "bordo", x: -4, drift: 20, size: 0.11, time: 7, front: false },
  { shape: "cupped", tone: "vinho", x: 52, drift: -30, size: 0.13, time: 6, front: true },
  { shape: "open", tone: "rubro", x: 30, drift: 30, size: 0.09, time: 8.8, front: false },
  { shape: "open", tone: "bordo", x: 96, drift: -24, size: 0.12, time: 6.8, front: true },
];

function artImage(file) {
  const image = new Image();
  image.loading = "lazy";
  image.src = `assets/flor/${file}.webp`;
  image.alt = "";
  image.decoding = "async";
  image.draggable = false;
  return image;
}

function artLayer(parent, name) {
  const box = ART[name];
  const layer = document.createElement("div");
  layer.className = `flower-art flower-art-${name.replace(/-\d$/, "")}`;
  for (const side of ["left", "top", "width", "height"])
    layer.style[side] = `${box[side]}%`;
  layer.append(artImage(name));
  parent.append(layer);
  return layer;
}

function buildFlower(contact, mobile) {
  const flower = document.createElement("div");
  flower.className = "petal-flower";
  flower.setAttribute("aria-hidden", "true");
  const rainSpecs = mobile ? RAIN.slice(0, 5) : RAIN;
  const rainPetal = (spec) =>
    createPetal(flower, {
      shape: spec.shape,
      tone: spec.tone,
      size: `calc(var(--flower-size) * ${spec.size})`,
      left: `${spec.x}%`,
      top: "-12%",
      className: "flower-rain",
    });
  const rain = [];
  rainSpecs.forEach(
    (spec) => !spec.front && rain.push([rainPetal(spec), spec]),
  );
  // Tudo o que a mão segura balança junto, em volta do ponto onde ela aperta.
  const top = document.createElement("div");
  top.className = "flower-top";
  flower.append(top);
  const stem = artLayer(top, "haste");
  const leaves = [artLayer(top, "folha-1"), artLayer(top, "folha-2")];
  const gather = GATHER.map(([shape, tone]) =>
    createPetal(top, {
      shape,
      tone,
      size: "calc(var(--flower-size) * 0.17)",
      left: `${BLOOM_CENTER.x - 8.5}%`,
      top: `${BLOOM_CENTER.y - 6}%`,
      className: "flower-gather",
    }),
  );
  const bloom = artLayer(top, "flor");
  const loose = ["petala-1", "petala-2", "petala-3"].map((name) =>
    artLayer(top, name),
  );
  const hand = artLayer(flower, "mao");
  rainSpecs.forEach((spec) => spec.front && rain.push([rainPetal(spec), spec]));
  contact.classList.add("has-petal-flower");
  contact.append(flower);
  return {
    flower,
    mobile,
    top,
    stem,
    leaves,
    hand,
    gather,
    bloom,
    loose,
    rain,
  };
}

// Movimento contínuo, bem leve, depois que a flor está montada.
function keepAlive({ flower, top, leaves, hand, bloom, loose, rain }) {
  const life = gsap.timeline({ paused: true });
  const loop = { repeat: -1, yoyo: true, ease: "sine.inOut" };
  life.fromTo(
    top,
    { rotation: -1.6 },
    { rotation: 1.8, duration: 4.2, ...loop },
    0,
  );
  life.fromTo(
    hand,
    { rotation: 0.9, y: 0 },
    { rotation: -0.8, y: -3, duration: 4.2, ...loop },
    0,
  );
  life.fromTo(
    bloom,
    { scale: 1, rotation: -1.5 },
    { scale: 1.03, rotation: 2, duration: 3.1, ...loop },
    0,
  );
  leaves.forEach((leaf, index) =>
    life.fromTo(
      leaf,
      { rotation: index ? 3 : -3 },
      { rotation: index ? -4 : 4, duration: 2.3 + index * 0.5, ...loop },
      0,
    ),
  );
  loose.forEach((petal, index) =>
    life.fromTo(
      petal,
      { y: 0, rotation: 0 },
      {
        y: index % 2 ? -6 : 7,
        rotation: index % 2 ? 10 : -12,
        duration: 2.8 + index * 0.6,
        ...loop,
      },
      0,
    ),
  );
  // Pétalas caindo sobre a flor, uma depois da outra, sem parar.
  rain.forEach(([petal, spec], index) => {
    const fall = () => flower.offsetHeight * 0.92;
    const side = () => (flower.offsetWidth * spec.drift) / 100;
    life.fromTo(
      petal,
      {
        x: 0,
        y: 0,
        rotation: index * 47,
        rotationY: 0,
        rotationX: 0,
        autoAlpha: 0,
      },
      {
        keyframes: {
          x: [0, () => side() * 0.7, () => side() * 0.3, side],
          y: [0, () => fall() * 0.3, () => fall() * 0.65, fall],
          rotation: [
            index * 47,
            index * 47 + 90,
            index * 47 + 150,
            index * 47 + 260,
          ],
          rotationY: [0, 60, -40, 30],
          rotationX: [0, 30, 60, 20],
          autoAlpha: [0, 1, 1, 0],
          easeEach: "sine.inOut",
        },
        ease: "none",
        duration: spec.time,
        repeat: -1,
        repeatDelay: 0.6 + (index % 3) * 0.7,
      },
      index * 0.9,
    );
  });
  return life;
}

function animateFlower(parts) {
  const {
    flower,
    mobile,
    top,
    stem,
    leaves,
    hand,
    gather,
    bloom,
    loose,
    rain,
  } = parts;
  const spread = mobile ? 0.5 : 1;
  gsap.set(
    rain.map(([petal]) => petal),
    { autoAlpha: 0 },
  );
  const life = keepAlive(parts);
  const intro = gsap.timeline({
    paused: true,
    onComplete: () => life.play(),
  });
  // A haste cresce de baixo para cima, balançando um pouco enquanto sobe.
  intro.fromTo(
    stem,
    { clipPath: "inset(100% 0% 0% 0%)" },
    { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.inOut", duration: 0.9 },
    0,
  );
  intro.fromTo(
    top,
    { rotation: -6 },
    { rotation: 2.5, ease: "sine.inOut", duration: 1.6 },
    0,
  );
  // As folhas se abrem a partir da haste.
  leaves.forEach((leaf, index) =>
    intro.fromTo(
      leaf,
      { scale: 0, rotation: index ? 70 : -70, autoAlpha: 0 },
      {
        scale: 1,
        rotation: index ? 3 : -3,
        autoAlpha: 1,
        ease: "back.out(1.8)",
        duration: 0.7,
      },
      0.55 + index * 0.14,
    ),
  );
  // As pétalas chegam de cima, de pontos fixos, e se juntam no alto da haste.
  gather.forEach((petal, index) => {
    const side = index % 2 ? 1 : -1;
    const fromX = side * (70 + ((index * 37) % 150)) * spread;
    const fromY = (-240 - ((index * 53) % 190)) * spread;
    const fromTurn = side * (120 + ((index * 29) % 100));
    intro.fromTo(
      petal,
      {
        x: fromX,
        y: fromY,
        rotation: fromTurn,
        rotationY: 0,
        scale: 1,
        autoAlpha: 0,
      },
      {
        keyframes: {
          x: [fromX, side * 14 * spread, 0],
          y: [fromY, -40 * spread, 0],
          rotation: [fromTurn, side * 40, index * 45],
          rotationY: [0, 50, 0],
          scale: [1, 0.9, 0.35],
          autoAlpha: [0, 1, 0],
          easeEach: "sine.inOut",
        },
        ease: "none",
        duration: 1.1,
      },
      0.6 + index * 0.07,
    );
  });
  // A flor se abre do miolo para fora, girando até o lugar.
  intro.fromTo(
    bloom,
    {
      scale: 0.15,
      rotation: -80,
      autoAlpha: 0,
      clipPath: "circle(10% at 50% 52%)",
    },
    {
      scale: 1,
      rotation: -1.5,
      autoAlpha: 1,
      clipPath: "circle(85% at 50% 52%)",
      ease: "back.out(1.5)",
      duration: 1,
    },
    1.45,
  );
  // Já aberta, a flor solta três pétalas, que param ao lado dela.
  loose.forEach((petal, index) => {
    const box = ART[`petala-${index + 1}`];
    const toCenter = (axis, size, start) => () =>
      ((BLOOM_CENTER[axis] - start - size / 2) / 100) *
      (axis === "x" ? flower.offsetWidth : flower.offsetHeight);
    intro.fromTo(
      petal,
      {
        x: toCenter("x", box.width, box.left),
        y: toCenter("y", box.height, box.top),
        rotation: index % 2 ? 200 : -200,
        scale: 0.3,
        autoAlpha: 0,
      },
      {
        x: 0,
        y: 0,
        rotation: 0,
        scale: 1,
        autoAlpha: 1,
        ease: "power2.out",
        duration: 0.7,
      },
      2.0 + index * 0.12,
    );
  });
  // Então a mão vem de baixo, pela direita, desacelerando até a haste: cada eixo
  // com sua própria curva, para o caminho sair em arco e não em linha reta.
  const reach = 2.2;
  intro.fromTo(
    hand,
    { autoAlpha: 0 },
    { autoAlpha: 1, duration: 0.35, ease: "none" },
    reach,
  );
  intro.fromTo(
    hand,
    { xPercent: 42 },
    { xPercent: 0, duration: 1.5, ease: "power2.out" },
    reach,
  );
  intro.fromTo(
    hand,
    { yPercent: 70 },
    { yPercent: 0, duration: 1.5, ease: "power4.out" },
    reach,
  );
  intro.fromTo(
    hand,
    { rotation: 24 },
    { rotation: 0, duration: 1.6, ease: "power3.out" },
    reach,
  );
  // Ao segurar, um aperto leve: a mão encolhe um pouco e a flor balança.
  const grip = reach + 1.15;
  intro.to(
    hand,
    { scale: 0.975, rotation: -1.2, duration: 0.25, ease: "sine.out" },
    grip,
  );
  intro.to(
    hand,
    { scale: 1, rotation: 0.9, duration: 0.9, ease: "sine.inOut" },
    grip + 0.25,
  );
  intro.to(
    top,
    { rotation: -3, x: 2, duration: 0.3, ease: "sine.out" },
    grip + 0.05,
  );
  intro.to(
    top,
    { rotation: -1.6, x: 0, duration: 1.1, ease: "sine.inOut" },
    grip + 0.35,
  );
  intro.progress(0);
  // Entra quando o contato aparece, volta se a página sobe, e só se mexe à vista.
  ScrollTrigger.create({
    trigger: flower.parentElement,
    start: "top 72%",
    end: "bottom top",
    // Monta uma vez só: subir um pouco a página não desmonta a flor.
    once: true,
    onEnter: () => intro.play(),
  });
  ScrollTrigger.create({
    trigger: flower.parentElement,
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => {
      if (!self.isActive) life.pause();
      else if (intro.progress() === 1) life.play();
    },
  });
  // A flor inteira se inclina um pouco com a velocidade da rolagem. No celular,
  // a rolagem por inércia dá picos de velocidade e a flor tombava de uma vez.
  if (mobile) return;
  const lean = gsap.quickTo(flower, "rotation", {
    duration: 0.8,
    ease: "power3.out",
  });
  const rest = gsap.delayedCall(0.2, () => lean(0));
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate(self) {
      lean(gsap.utils.clamp(-1, 1, self.getVelocity() / 2600) * -5);
      rest.restart(true);
    },
  });
}

let media;

function init() {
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
      let stopFalling;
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
        created.push(...document.querySelectorAll(".petal-strip"));
        stopFalling = fallingPetals(layer, mobile);
        if (flowerParts) animateFlower(flowerParts);
        reactToSpeed(mobile);
      }
      // Movimento reduzido: a flor já aparece pronta, sem trajetórias.
      return () => {
        stopFalling?.();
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
  });
