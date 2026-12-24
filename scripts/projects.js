// Projects play like slides inside a notebook: the screenshots slide within the
// screen (clipped by it) and the details beside it change with them.
const section = document.querySelector(".projects-section");
const viewport = document.querySelector(".project-viewport");
const grid = viewport.querySelector(".project-grid");
const previous = document.querySelector(".project-prev");
const next = document.querySelector(".project-next");
const current = document.querySelector("#project-current");
const total = document.querySelector("#project-total");
const listeners = new AbortController();
const { signal } = listeners;
const cards = [...grid.querySelectorAll(".project-card")];

// Built here so the page without scripts keeps the plain list of cards.
const stage = document.createElement("div");
stage.className = "project-stage";
const laptop = document.createElement("div");
laptop.className = "project-laptop";
laptop.innerHTML =
  '<div class="laptop-body"><div class="laptop-lid"><div class="laptop-screen"><div class="laptop-track"></div></div></div><div class="laptop-deck" aria-hidden="true"><span class="laptop-keys"></span><span class="laptop-pad"></span></div></div><span class="laptop-shadow" aria-hidden="true"></span>';
const screen = laptop.querySelector(".laptop-screen");
const track = laptop.querySelector(".laptop-track");
const slides = cards.map((card) => {
  const image = card.querySelector(".project-image");
  image.classList.add("laptop-slide");
  track.append(image);
  return image;
});
viewport.insertBefore(stage, grid);
stage.append(laptop, grid);
// One arrow at each side of the screen, after the picture in the reading order.
laptop.append(section.querySelector(".project-navigation"));
section.classList.add("has-laptop");

const english = document.documentElement.lang === "en";
const picker = document.createElement("div");
picker.className = "project-picker";
picker.setAttribute("role", "group");
picker.setAttribute(
  "aria-label",
  english ? "Choose a project" : "Escolha um projeto",
);
const shortcuts = cards.map((card, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = card.dataset.tab;
  button.addEventListener("click", () => goTo(i), { signal });
  picker.append(button);
  return button;
});
section.querySelector(".section-heading").append(picker);

let index = 0;
let laptop3d = null;

function setProjectIndex(value) {
  const target = Math.max(0, Math.min(cards.length - 1, value));
  const changed = target !== index;
  laptop3d?.setIndex(target, index);
  index = target;
  track.style.setProperty("--slide", index);
  cards.forEach((card, i) => {
    const active = i === index;
    card.classList.toggle("is-active", active);
    shortcuts[i].setAttribute("aria-pressed", String(active));
    card.inert = !active;
    card.setAttribute("aria-hidden", String(!active));
    slides[i].inert = !active;
    slides[i].setAttribute("aria-hidden", String(!active));
  });
  current.textContent = String(index + 1).padStart(2, "0");
  total.textContent = String(cards.length).padStart(2, "0");
  // Not `disabled`: at the end the arrow would drop the focus of who uses the keyboard.
  previous.setAttribute("aria-disabled", String(index === 0));
  next.setAttribute("aria-disabled", String(index === cards.length - 1));
  return changed;
}

function goTo(value) {
  setProjectIndex(value);
}

previous.addEventListener("click", () => goTo(index - 1), { signal });
next.addEventListener("click", () => goTo(index + 1), { signal });
viewport.addEventListener(
  "keydown",
  (event) => {
    // Links, gallery buttons and future form controls retain their own keys.
    if (
      event.target !== viewport ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      goTo(index + (event.key === "ArrowRight" ? 1 : -1));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      goTo(event.key === "Home" ? 0 : cards.length - 1);
    }
  },
  { signal },
);

// A horizontal swipe anywhere on the notebook or the details changes the slide on
// touch screens. The stage only lets the browser pan vertically (touch-action),
// so the gesture is not taken over by the page scroll.
let swipe = null;
const endSwipe = (x, y) => {
  if (!swipe) return;
  const dx = x - swipe.x;
  const dy = y - swipe.y;
  swipe = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    stage.dataset.swiped = "true";
    goTo(index + (dx < 0 ? 1 : -1));
  }
};
stage.addEventListener(
  "pointerdown",
  (event) => {
    delete stage.dataset.swiped;
    if (event.pointerType === "mouse") return;
    swipe = {
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
    };
  },
  { signal },
);
stage.addEventListener(
  "pointermove",
  (event) => {
    if (!swipe) return;
    swipe.lastX = event.clientX;
    swipe.lastY = event.clientY;
  },
  { signal },
);
stage.addEventListener(
  "pointerup",
  (event) => endSwipe(event.clientX, event.clientY),
  { signal },
);
// If the browser still cancels the pointer, judge the gesture by its last position.
stage.addEventListener(
  "pointercancel",
  () => swipe && endSwipe(swipe.lastX, swipe.lastY),
  { signal },
);
// A swipe must not also open the project or follow a link.
stage.addEventListener(
  "click",
  (event) => {
    if (!stage.dataset.swiped) return;
    delete stage.dataset.swiped;
    event.preventDefault();
    event.stopPropagation();
  },
  { capture: true, signal },
);

document.addEventListener("portfolio:layout", () => goTo(0), {
  signal,
});
setProjectIndex(0);

// The WebGL notebook loads in a quiet moment after the page has loaded, or as
// the section gets close, whichever comes first, so its setup never competes
// with the scroll. Phones and upright tablets keep the CSS notebook, which has
// the same entrance and spares them 560 KB of code; so do pages without WebGL or
// with reduced motion.
const wide = matchMedia("(min-width: 1000px)");
let mounting = false;
async function mountNotebook() {
  if (mounting || !wide.matches) return;
  mounting = true;
  loadSlides();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    const { mountLaptop3D } = await import("./laptop3d.js");
    laptop3d = mountLaptop3D({
      container: laptop,
      images: slides.map((slide) => slide.querySelector("img")),
      index,
      onScreenClick: () => slides[index].click(),
    });
    if (await laptop3d?.ready) laptop.classList.add("has-3d");
  } catch {
    laptop3d = null;
  }
}
// Off-screen slides load together, so one never slides in blank.
function loadSlides() {
  for (const slide of slides)
    slide.querySelector("img")?.setAttribute("loading", "eager");
}
const nearby = new IntersectionObserver(
  ([entry]) => {
    if (!entry.isIntersecting) return;
    nearby.disconnect();
    loadSlides();
    mountNotebook();
  },
  { rootMargin: "1400px 0px" },
);
nearby.observe(laptop);
const whenIdle = (callback) =>
  window.requestIdleCallback
    ? requestIdleCallback(callback, { timeout: 3000 })
    : setTimeout(callback, 1200);
wide.addEventListener("change", mountNotebook, { signal });
if (document.readyState === "complete") whenIdle(mountNotebook);
else addEventListener("load", () => whenIdle(mountNotebook), { once: true });

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    listeners.abort();
    nearby.disconnect();
    laptop3d?.destroy();
  });
