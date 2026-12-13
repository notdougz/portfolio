// Projects play like slides inside a notebook: the screenshots slide within the
// screen (clipped by it) and the details beside it change with them.
const section = document.querySelector(".projects-section");
const viewport = document.querySelector(".project-viewport");
const grid = viewport.querySelector(".project-grid");
const previous = document.querySelector(".project-prev");
const next = document.querySelector(".project-next");
const progress = document.querySelector(".project-progress > span");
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
  // Off-screen slides still load, so one never slides in blank.
  image.querySelector("img")?.setAttribute("loading", "eager");
  track.append(image);
  return image;
});
viewport.insertBefore(stage, grid);
stage.append(laptop, grid);
section.classList.add("has-laptop");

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
    card.inert = !active;
    card.setAttribute("aria-hidden", String(!active));
    slides[i].inert = !active;
    slides[i].setAttribute("aria-hidden", String(!active));
  });
  current.textContent = String(index + 1).padStart(2, "0");
  total.textContent = String(cards.length).padStart(2, "0");
  progress.style.transform = `scaleX(${(index + 1) / cards.length})`;
  previous.disabled = index === 0;
  next.disabled = index === cards.length - 1;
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

// A horizontal swipe on the screen changes the slide on touch screens.
let swipe = null;
screen.addEventListener(
  "pointerdown",
  (event) => {
    if (event.pointerType === "mouse") return;
    swipe = { x: event.clientX, y: event.clientY };
  },
  { signal },
);
screen.addEventListener(
  "pointerup",
  (event) => {
    if (!swipe) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2)
      goTo(index + (dx < 0 ? 1 : -1));
  },
  { signal },
);
screen.addEventListener("pointercancel", () => (swipe = null), { signal });
// A swipe that started on a link must not also open it.
screen.addEventListener(
  "click",
  (event) => {
    if (event.detail === 0 || !screen.dataset.swiped) return;
    event.preventDefault();
    event.stopPropagation();
  },
  { capture: true, signal },
);
screen.addEventListener(
  "pointermove",
  (event) => {
    if (swipe && Math.abs(event.clientX - swipe.x) > 12)
      screen.dataset.swiped = "true";
  },
  { signal },
);
screen.addEventListener("pointerdown", () => delete screen.dataset.swiped, {
  signal,
});

document.addEventListener("portfolio:layout", () => goTo(0), {
  signal,
});
setProjectIndex(0);

// The WebGL notebook loads only as the section gets close. Without WebGL, or
// with reduced motion, the CSS notebook above stays.
const nearby = new IntersectionObserver(
  async ([entry]) => {
    if (!entry.isIntersecting) return;
    nearby.disconnect();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      const { mountLaptop3D } = await import("./laptop3d.js");
      laptop3d = mountLaptop3D({
        container: laptop,
        images: slides.map((slide) => slide.querySelector("img")),
        index,
        onScreenClick: () => slides[index].click(),
      });
      if (laptop3d) laptop.classList.add("has-3d");
    } catch {
      laptop3d = null;
    }
  },
  { rootMargin: "1400px 0px" },
);
nearby.observe(laptop);

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    listeners.abort();
    nearby.disconnect();
    laptop3d?.destroy();
  });
