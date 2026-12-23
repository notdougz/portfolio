import "./visits.js";
import {
  cat,
  clock,
  letters,
  light,
  mix,
  moon,
  owner,
  shop,
  skyline,
  street,
} from "./shop.js";

const root = document.documentElement;
const english = root.lang === "en";
const $ = (selector, from = document) => from.querySelector(selector);
const all = (selector, from = document) => [...from.querySelectorAll(selector)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const updateMotion = () =>
  (root.dataset.motion = reduced.matches ? "reduced" : "full");
updateMotion();
reduced.addEventListener("change", updateMotion);
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
/** How far `p` is between two points of the story, from 0 to 1. */
const span = (p, from, to) => clamp((p - from) / (to - from));
const smooth = (t) => t * t * (3 - 2 * t);

/* Theme. The same choice as the rest of the site. */
const themeButton = $(".theme-toggle");
function setTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === "dark";
  themeButton.setAttribute(
    "aria-label",
    english
      ? `Switch to ${dark ? "light" : "dark"} theme`
      : `Ativar tema ${dark ? "claro" : "escuro"}`,
  );
  $('meta[name="theme-color"]').content = dark ? "#080b10" : "#f3f6fa";
}
setTheme(root.dataset.theme);
themeButton.addEventListener("click", () => {
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  const change = () => {
    setTheme(theme);
    dirty = true;
  };
  if (document.startViewTransition && !reduced.matches)
    document.startViewTransition(change);
  else change();
  try {
    localStorage.setItem("douglas-theme", theme);
  } catch {
    /* Storage may be disabled. */
  }
});

/* What each trade shows, in Portuguese and English. */
const TEXTS = {
  geral: {
    name: ["Seu negócio", "Your shop"],
    search: ["loja perto de mim", "shops near me"],
    title: [
      "Tudo o que a gente faz, em um lugar só",
      "All we do, in one place",
    ],
    list: [
      ["O que a gente faz", "Fotos do trabalho", "Como chegar"],
      ["What we do", "Photos of our work", "How to get here"],
    ],
    button: ["Chamar no WhatsApp", "Message on WhatsApp"],
    message: [
      "Oi! Vi o site de vocês. Posso passar aí amanhã cedo?",
      "Hi! I saw your website. Can I come by tomorrow morning?",
    ],
    brief: [
      "Quero mostrar as fotos, o horário e o meu WhatsApp.",
      "I want to show the photos, the hours and my WhatsApp.",
    ],
  },
  barbearia: {
    name: ["Barbearia da Vila", "Village Barbers"],
    search: ["barbearia aberta amanhã", "barbershop open tomorrow"],
    title: [
      "Corte e barba com hora marcada",
      "Haircuts and beards by appointment",
    ],
    list: [
      ["Corte", "Barba", "Corte e barba"],
      ["Haircut", "Beard", "Haircut and beard"],
    ],
    button: ["Marcar horário", "Book a time"],
    message: [
      "Oi! Vi o site. Tem horário amanhã às 10h?",
      "Hi! I saw the website. Anything free tomorrow at 10?",
    ],
    brief: [
      "É uma barbearia. Quero os cortes, o horário e um botão para marcar.",
      "It's a barbershop. I want the haircuts, the hours and a button to book.",
    ],
  },
  confeitaria: {
    name: ["Doces da Bia", "Bia's Bakery"],
    search: ["bolo para sábado", "birthday cake for saturday"],
    title: ["Bolo de festa feito no dia", "Party cakes baked the same day"],
    list: [
      ["Bolos de festa", "Docinhos", "Encomendas"],
      ["Party cakes", "Sweets", "Custom orders"],
    ],
    button: ["Fazer encomenda", "Place an order"],
    message: [
      "Oi! Vi o site. Vocês fazem um bolo para sábado?",
      "Hi! I saw the website. Could you make a cake for Saturday?",
    ],
    brief: [
      "Faço bolo de encomenda. Quero as fotos e um jeito fácil de pedir.",
      "I make cakes to order. I want the photos and an easy way to order.",
    ],
  },
  oficina: {
    name: ["Oficina do Beto", "Beto's Garage"],
    search: ["oficina para revisão", "car service near me"],
    title: [
      "Revisão explicada, peça por peça",
      "Car service, explained part by part",
    ],
    list: [
      ["Freios", "Suspensão", "Troca de óleo"],
      ["Brakes", "Suspension", "Oil change"],
    ],
    button: ["Agendar revisão", "Book a service"],
    message: [
      "Oi! Vi o site. Posso levar o carro amanhã cedo?",
      "Hi! I saw the website. Can I bring the car in tomorrow?",
    ],
    brief: [
      "É uma oficina. Quero os serviços, o endereço e um botão para agendar.",
      "It's a garage. I want the services, the address and a button to book.",
    ],
  },
  pet: {
    name: ["Pet da Praça", "Park Pet Shop"],
    search: ["banho e tosa perto de mim", "dog grooming near me"],
    title: ["Banho e tosa sem correria", "Grooming without the rush"],
    list: [
      ["Banho", "Tosa", "Ração em casa"],
      ["Bath", "Grooming", "Pet food delivery"],
    ],
    button: ["Marcar banho", "Book a bath"],
    message: [
      "Oi! Vi o site. Tem banho para amanhã à tarde?",
      "Hi! I saw the website. Any baths free tomorrow afternoon?",
    ],
    brief: [
      "É um pet shop. Quero os serviços, as fotos e um botão para marcar.",
      "It's a pet shop. I want the services, the photos and a button to book.",
    ],
  },
};
const HOURS = ["Abre amanhã às 8h", "Opens tomorrow at 8 am"];
const say = (pair) => pair[english ? 1 : 0];
const DAY = english ? 12 : 24;
const WORDS = english ? ["OPEN", "CLOSED"] : ["ABERTO", "FECHADO"];

/* The visitor's business: a name, if they wrote one, and a trade. */
const mine = { name: "", trade: "geral" };
const nameInputs = all("[data-name-input]");
const links = all("[data-oi]").map((link) => [link, link.href]);
let dirty = true;
// The name on the sign: the visitor's, as long as it has letters it can draw.
const signName = () =>
  letters(mine.name).length ? mine.name : say(TEXTS[mine.trade].name);

for (const phone of all(".phone"))
  phone.append($("#mini").content.cloneNode(true));

function fill() {
  const texts = TEXTS[mine.trade];
  const name = mine.name || say(texts.name);
  for (const element of all("[data-name]")) element.textContent = name;
  for (const input of nameInputs) {
    if (input.value.trim() !== mine.name) input.value = mine.name;
    input.placeholder = say(texts.name);
  }
  for (const phone of all(".phone")) phone.dataset.trade = mine.trade;
  for (const element of all("[data-title]"))
    element.textContent = say(texts.title);
  for (const element of all("[data-hours]")) element.textContent = say(HOURS);
  for (const element of all("[data-button]"))
    element.textContent = say(texts.button);
  for (const list of all("[data-list]"))
    list.replaceChildren(
      ...say(texts.list).map((text) => {
        const item = document.createElement("li");
        item.textContent = text;
        return item;
      }),
    );
  // In the sample conversation, a name shows up once there is one to show.
  const example = mine.name || (mine.trade !== "geral" && name);
  $("[data-example]").textContent = example ? `, ${example}` : "";
  $("[data-message]").textContent = say(texts.message);
  $("[data-brief]").textContent = say(texts.brief);
  for (const button of all("[data-trade][aria-pressed]"))
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.trade === mine.trade),
    );
  // A name typed on the page goes along in the WhatsApp message.
  for (const [link, href] of links)
    link.href = mine.name
      ? href.replace(/\.$/, `${encodeURIComponent(`, ${mine.name}`)}.`)
      : href;
  drawSmallShops();
  dirty = true;
}

/** The shop as the "photo" of the website: always open, seen from the awning down. */
function drawSmallShops() {
  for (const canvas of all(".mini-shop, .chat-shop")) {
    canvas.width = 132;
    canvas.height = 70;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = getComputedStyle(canvas).backgroundColor;
    ctx.fillRect(0, 0, 132, 70);
    street(ctx, 132, 66, 70, 0);
    shop(ctx, 6, 66, {
      name: signName(),
      trade: mine.trade,
      words: WORDS,
      person: { pose: "inside", x: 15 },
    });
  }
}

for (const input of nameInputs) {
  input.addEventListener("input", () => {
    mine.name = input.value.replace(/\s+/g, " ").trim();
    for (const other of nameInputs)
      if (other !== input) other.value = input.value;
    fill();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") input.blur();
  });
}
for (const button of all("[data-trade][aria-pressed]"))
  button.addEventListener("click", () => {
    const { trade } = button.dataset;
    mine.trade = mine.trade === trade ? "geral" : trade;
    fill();
  });

/* The scenes. */
const story = $(".story");
const stage = $(".stage");
const stepsBox = $(".steps");
const steps = all(".step");
const closing = $(".closing");
const signInput = $(".sign input");
const scenes = {
  story: { canvas: $(".stage .scene"), box: stage },
  closing: { canvas: $(".closing .scene"), box: closing },
};
const header = $(".topbar");
const headerKey = $(".topbar-key");
const storyPhone = $(".story-phone");
const typed = $(".typed");
// The words on one side and the shop on the other. The same rule as in the CSS.
const sideBySide = matchMedia(
  "(min-width: 1000px), (min-width: 600px) and (orientation: landscape)",
);
// Where each part of the story starts and ends. Between the second and the third
// there are no words: the hours go by and the owner walks home.
const PARTS = [
  [0, 0.15],
  [0.15, 0.37],
  [0.45, 0.7],
  [0.7, 1.1],
];
const partAt = (p) => PARTS.findIndex(([from, to]) => p >= from && p < to);

/** One drawn pixel is a whole number of screen pixels, so edges stay sharp. */
function measure() {
  const wide = sideBySide.matches;
  const width = stage.clientWidth;
  // The words fit the screen with the browser bars open; the stage is taller, so
  // that no gap shows under it when they hide.
  const height = stepsBox.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 4);
  const across = width / (wide ? 316 : 170);
  const room = wide ? height - 90 : height * (width > 600 ? 0.62 : 0.52);
  const px = Math.max(1, Math.floor(Math.min(across, room / 122) * dpr) / dpr);
  for (const scene of Object.values(scenes)) {
    const columns = Math.ceil(scene.box.clientWidth / px);
    const rows = Math.ceil(scene.box.clientHeight / px);
    scene.canvas.width = columns;
    scene.canvas.height = rows;
    scene.canvas.style.width = `${columns * px}px`;
    scene.canvas.style.height = `${rows * px}px`;
    const floor = scene.box === stage ? Math.ceil(height / px) : rows;
    const ground = floor - (wide ? 14 : 12);
    // On wide screens the shop takes the right side; the clock ends near the edge.
    const left = wide
      ? Math.round(columns - 176 - Math.max(0, (columns - 330) * 0.35))
      : Math.max(3, Math.round((columns - 165) / 2) + 1);
    Object.assign(scene, { px, columns, rows, ground, left, wide });
    for (const [name, value] of Object.entries({ px: 1, shop: left, ground }))
      scene.box.style.setProperty(`--${name}`, `${value * px}px`);
  }
  // The phone stands on the sidewalk. On narrow screens it goes up to the words
  // above it, and sideways to the plate that says that the shop is closed.
  const { ground, left } = scenes.story;
  const words = steps.at(-1);
  const top = words.offsetTop + words.offsetHeight + 20;
  const bottom = (ground + 7) * px;
  const phone = wide
    ? 62 * px
    : Math.min((left + 80) * px - words.offsetLeft - 4, (bottom - top) / 2.02);
  const message = wide
    ? (ground - 130) * px
    : Math.max(top - 8, bottom - phone * 2.02 - 64);
  stage.style.setProperty("--phone", `${phone}px`);
  stage.style.setProperty("--message", `${message}px`);
  scenes.story.glow = Math.round((storyPhone.offsetLeft + phone / 2) / px);
  // The buildings at the end stay below the words.
  const copy = $(".closing-copy");
  const { offsetTop, offsetHeight } = copy.lastElementChild;
  scenes.closing.text = {
    right: (copy.offsetLeft + copy.offsetWidth) / px,
    bottom: (copy.offsetTop + offsetTop + offsetHeight) / px,
  };
  header.style.setProperty(
    "--key",
    `${headerKey.offsetWidth && headerKey.offsetWidth + 10}px`,
  );
  dirty = true;
}

let shown;
let current = 0;
// 0 by day, 1 in the evening. The scroll only calls it: the sky changes at its own
// pace, and never stops halfway, where no text would be readable.
let evening = 0;
let opening = reduced.matches ? 1 : 0;
let started = 0;

function progress() {
  const box = story.getBoundingClientRect();
  return clamp(-box.top / (box.height - stage.offsetHeight));
}

function drawStory(p, time) {
  const { canvas, columns, rows, ground, left, wide, glow } = scenes.story;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, columns, rows);
  const dark = root.dataset.theme === "dark";
  const dusk = smooth(evening);
  const late = smooth(span(p, 0.34, 0.46));
  const dim = dark ? 0.5 + late / 2 : (dusk + late) / 2;
  // From day to evening the sky goes through blue, not through gray.
  const sky = late
    ? mix("#15304b", "#080b10", late)
    : dark
      ? mix("#12283f", "#15304b", dusk)
      : dusk < 0.5
        ? mix("#f3f6fa", "#6fa3d3", dusk * 2)
        : mix("#6fa3d3", "#15304b", dusk * 2 - 1);
  stage.style.backgroundColor = sky;

  // Dotted glow of the horizon, only behind the shop. Few steps are enough for it.
  const few = (t) => Math.round(t * 16) / 16;
  const horizon = mix(
    mix("#cfe4f8", "#1f4a75", dark ? 1 : few(dusk)),
    "#122438",
    few(late),
  );
  light(ctx, left + 80, ground, wide ? 118 : 104, 74, horizon, 0.85);
  const rise = smooth(span(p, 0.38, 0.52));
  if (rise > 0)
    moon(ctx, left + (wide ? 146 : 138), Math.round(ground - 74 - rise * 52));
  street(ctx, columns, ground, rows, dim);

  const shut = smooth(span(p, 0.18, 0.33));
  const open = Math.min(opening, 1 - shut);
  const site = smooth(span(p, 0.72, 0.84));
  clock(
    ctx,
    left + 131,
    ground,
    1080 + 300 * smooth(span(p, 0.35, 0.47)),
    dim,
    time,
    DAY,
  );
  const typing = document.activeElement === signInput;
  shop(ctx, left, ground, {
    open,
    lit: smooth(span(open, 0.05, 0.6)),
    night: dim,
    // While someone types, the sign shows exactly what was typed.
    name: (typing && signInput.value) || signName(),
    caret: typing ? time % 1 < 0.6 : p < 0.1 && !mine.name && time % 1 < 0.6,
    words: WORDS,
    plate: wide ? 84 : 95,
    trade: mine.trade,
    time,
    person: p < 0.15 ? { pose: "inside", x: 58 } : null,
  });
  light(ctx, glow, ground + 8, 74, 15, "#ffb95e", few(site) * 0.75);
  cat(ctx, left + 68, ground + 4, dim, time);
  if (p >= 0.15) {
    const walk = span(p, 0.35, 0.54);
    const far = columns - left - 92 + 14;
    owner(ctx, left + 92 + Math.round(walk * far), ground + 4, {
      pose: walk > 0 ? "walk" : shut > 0.02 && shut < 0.98 ? "pull" : "stand",
      step: Math.floor((walk * far) / 5),
      night: dim,
      trade: mine.trade,
    });
  }

  stage.style.setProperty("--site", site.toFixed(4));
  stage.classList.toggle("has-message", p > 0.87);
  const query = say(TEXTS[mine.trade].search);
  typed.textContent = query.slice(
    0,
    Math.round(query.length * span(p, 0.47, 0.6)),
  );
  const part = partAt(p);
  const night = dark || dusk > 0.4;
  if (part === shown && night === stage.classList.contains("night")) return;
  shown = part;
  steps.forEach((element, i) => {
    element.classList.toggle("is-active", i === part);
    element.classList.toggle("is-past", p >= PARTS[i][1]);
  });
  stage.classList.toggle("is-first", part === 0);
  stage.classList.toggle("night", night);
  chrome();
}

function drawClosing(p, time) {
  const { canvas, columns, rows, ground, left, wide, text } = scenes.closing;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, columns, rows);
  skyline(ctx, columns, ground, p, text);
  // On short phones, the moon comes down to stay clear of the words.
  moon(
    ctx,
    left + (wide ? 146 : 138),
    Math.round(Math.max(ground - 122, wide ? 0 : text.bottom + 5)),
  );
  street(ctx, columns, ground, rows, 1);
  light(ctx, left + 60, ground + 6, 88, 20, "#ffb95e", 0.9);
  clock(ctx, left + 131, ground, 180, 1, time, DAY);
  shop(ctx, left, ground, {
    night: 1,
    glow: 1,
    name: signName(),
    words: WORDS,
    trade: mine.trade,
    time,
  });
  cat(ctx, left + 68, ground + 4, 1, time);
}

/* The page's chrome: night colors on the header, and the bar on phones. */
const bar = $(".bar");
const heroButton = $(".step .key");
function chrome() {
  const edge = header.offsetHeight / 2;
  const storyEnd = story.getBoundingClientRect().bottom;
  const inStory = storyEnd > edge;
  const end = closing.getBoundingClientRect().top;
  header.classList.toggle(
    "night",
    inStory ? stage.classList.contains("night") : end <= edge,
  );
  header.classList.toggle("is-solid", storyEnd < stage.offsetHeight - 8);
  // The button never shows up twice on the same screen.
  const calling = (inStory && shown === 0) || end < innerHeight * 0.6;
  header.classList.toggle("has-key", !calling);
  bar.hidden = inStory || end < innerHeight * 0.75;
}

let last = 0;
let drawn = 0;
let seen = new Set();
function frame(now) {
  requestAnimationFrame(frame);
  const step = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!seen.size) return;
  const time = reduced.matches ? 0.2 : now / 1000;
  // Small movements (the cat, the clock) need few frames; scrolling needs all.
  const idle = now - drawn > 110;
  if (seen.has(stage)) {
    let target = progress();
    if (reduced.matches) {
      const i = PARTS.findLastIndex(([from]) => target >= from);
      target = current = [0, 0.34, 0.66, 1][i];
    }
    if (opening < 1) {
      started ||= now;
      opening = smooth(span(now - started, 250, 1350));
      dirty = true;
    }
    const gap = target - current;
    current =
      Math.abs(gap) < 0.0004
        ? target
        : current + gap * (1 - Math.exp(-step * 10));
    const goal = current < PARTS[1][0] ? 0 : 1;
    if (evening !== goal) {
      evening = reduced.matches
        ? goal
        : clamp(evening + (Math.sign(goal - evening) * step) / 0.7);
      dirty = true;
    }
    if (gap || dirty || idle) drawStory(current, time);
  }
  if (seen.has(closing) && (dirty || idle)) {
    const box = closing.getBoundingClientRect();
    drawClosing(
      reduced.matches
        ? 1
        : span(innerHeight - box.top, box.height * 0.3, box.height),
      time,
    );
  }
  if (dirty || idle) drawn = now;
  dirty = false;
}

fill();
measure();
for (const event of ["focus", "blur"])
  signInput.addEventListener(event, () => (dirty = true));
new ResizeObserver(measure).observe(stage);
new ResizeObserver(measure).observe(closing);
const watcher = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries)
    isIntersecting ? seen.add(target) : seen.delete(target);
  dirty = true;
});
watcher.observe(stage);
watcher.observe(closing);
addEventListener("scroll", chrome, { passive: true });
addEventListener("resize", chrome);
heroButton.addEventListener("focus", () => {
  if (shown !== 0) scrollTo({ top: 0, behavior: "instant" });
});
requestAnimationFrame(frame);
requestAnimationFrame(chrome);

// The keys 1, 2 and 3 go down once, as each step arrives.
const press = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      if (isIntersecting) {
        target.classList.add("is-pressed");
        press.unobserve(target);
      }
  },
  { rootMargin: "0px 0px -25% 0px" },
);
for (const step of all(".how-steps li, .chat li")) press.observe(step);
$("#year").textContent = new Date().getFullYear();
