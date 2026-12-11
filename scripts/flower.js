// Flor vinho que desabrocha no canto da seção de contato conforme o scroll
// avança, e some suavemente no fim da página.
// Módulo isolado: cria o próprio elemento, não altera textos nem estilos do
// site e desfaz tudo em `destroyFlower()`.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createFlower } from "./flower-art.js";
import "../styles/flower.css";

gsap.registerPlugin(ScrollTrigger);

// Abertura final de cada camada (0 = botão, 1 = máximo do modelo). A flor fica
// no ponto em que ainda guarda o miolo em taça, que é o mais elegante.
const OPEN = [0.6, 0.78, 0.8, 0.86];

let media;
let holder;

function build(section) {
  holder = document.createElement("div");
  holder.className = "flower-bloom";
  holder.setAttribute("aria-hidden", "true");
  section.classList.add("has-flower");
  section.prepend(holder);
  return createFlower(holder, { id: "flor" });
}

function bloomTimeline(flower) {
  const { glow, stem, petals, sepals, state, layer } = flower;
  const render = () => flower.render();
  const stemLength = stem.getTotalLength();
  const outer = [...layer(3), ...layer(2)];
  const heart = [...layer(0), ...layer(1)];

  Object.assign(state, {
    scale: 0.5,
    rotation: -14,
    y: 18,
    leafA: 0,
    leafB: 0,
  });
  gsap.set(stem, { strokeDasharray: stemLength, strokeDashoffset: stemLength });
  gsap.set(flower.thorns, { opacity: 0 });
  gsap.set(glow, { opacity: 0 });
  gsap.set(holder, { autoAlpha: 0 });

  const tl = gsap.timeline({ defaults: { ease: "none" }, onUpdate: render });
  // 1. Quase invisível: o caule cresce e um botão pequeno aparece.
  tl.to(holder, { autoAlpha: 1, duration: 0.6 }, 0)
    .to(stem, { strokeDashoffset: 0, duration: 1.6, ease: "power1.out" }, 0)
    .to(flower.thorns, { opacity: 1, duration: 0.6 }, 1)
    .to(state, { leafA: 1, duration: 1, ease: "power2.out" }, 1.1)
    .to(state, { leafB: 1, duration: 1, ease: "power2.out" }, 1.5)
    .to(sepals, { appear: 1, duration: 0.8, stagger: 0.05 }, 0.2)
    .to(
      heart,
      { appear: 1, duration: 0.9, stagger: 0.04, ease: "power1.out" },
      0.3,
    )
    .to(state, { scale: 0.68, y: 8, duration: 1.4, ease: "power1.out" }, 0)
    // 2. As pétalas de fora surgem uma a uma, ainda fechadas sobre o botão.
    .to(
      outer,
      { appear: 1, duration: 0.7, stagger: 0.12, ease: "power1.out" },
      1,
    )
    .to(state, { scale: 0.82, rotation: -8, y: 0, duration: 1.8 }, 1.4)
    // 3. Abertura de fora para dentro, como numa flor de verdade.
    .to(
      sepals,
      { open: 1, duration: 1.8, stagger: 0.08, ease: "power1.inOut" },
      2.6,
    )
    .to(
      layer(3),
      { open: OPEN[3], duration: 2.6, stagger: 0.12, ease: "power1.inOut" },
      2.8,
    )
    .to(
      layer(2),
      { open: OPEN[2], duration: 2.4, stagger: 0.12, ease: "power1.inOut" },
      3.4,
    )
    .to(
      layer(1),
      { open: OPEN[1], duration: 2.2, stagger: 0.1, ease: "power1.inOut" },
      4.1,
    )
    .to(
      layer(0),
      { open: OPEN[0], duration: 2, stagger: 0.1, ease: "power1.inOut" },
      4.7,
    )
    // 4. Ganha volume, profundidade e definição.
    .to(state, { definition: 1, duration: 4, ease: "power1.inOut" }, 2.6)
    .to(glow, { opacity: 1, duration: 3.5 }, 3)
    .to(
      state,
      { scale: 1, rotation: -4, duration: 4, ease: "power1.inOut" },
      3.2,
    )
    // 5. Totalmente aberta, fica um instante.
    .to({}, { duration: 1.6 }, 7.2)
    // 6. E some suavemente.
    .to(holder, { autoAlpha: 0, duration: 1.4, ease: "power1.in" }, 8.8)
    .to(state, { y: -14, scale: 1.04, duration: 1.4, ease: "power1.in" }, 8.8);
  render();
  return { tl, petals };
}

export function initFlower() {
  const section = document.querySelector("#contato");
  if (!section || media) return;
  media = gsap.matchMedia();
  media.add(
    {
      motion: "(prefers-reduced-motion: no-preference)",
      reduced: "(prefers-reduced-motion: reduce)",
    },
    ({ conditions }) => {
      const flower = build(section);
      if (conditions.reduced) {
        // Sem movimento: a flor já aberta, parada, como uma ilustração.
        [3, 2, 1, 0].forEach((n) =>
          flower
            .layer(n)
            .forEach((p) => Object.assign(p, { appear: 1, open: OPEN[n] })),
        );
        flower.sepals.forEach((p) => Object.assign(p, { appear: 1, open: 1 }));
        flower.state.definition = 1;
        flower.state.rotation = -4;
        flower.render();
        holder.classList.add("is-still");
      } else {
        const { tl } = bloomTimeline(flower);
        ScrollTrigger.create({
          animation: tl,
          trigger: section,
          start: "top 85%",
          end: "max",
          scrub: 0.8,
          invalidateOnRefresh: true,
        });
      }
      return () => {
        holder?.remove();
        holder = null;
        section.classList.remove("has-flower");
      };
    },
  );
}

export function destroyFlower() {
  media?.revert();
  media = undefined;
}

if (import.meta.hot) import.meta.hot.dispose(destroyFlower);
