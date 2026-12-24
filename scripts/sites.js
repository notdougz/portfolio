import "./visits.js";
import "./hover.js";
import "./showcase.js";
import {
  booth,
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
    mine: ["o meu negócio", "my business"],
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
    mine: ["a minha barbearia", "my barbershop"],
    title: [
      "Corte e barba com hora marcada",
      "Haircuts and beard trims by appointment",
    ],
    list: [
      ["Corte", "Barba", "Corte e barba"],
      ["Haircut", "Beard trim", "Haircut and beard trim"],
    ],
    button: ["Marcar horário", "Book a time"],
    message: [
      "Oi! Vi o site. Tem horário amanhã às 10h?",
      "Hi! I saw the website. Anything free tomorrow at 10?",
    ],
    brief: [
      "Quero mostrar os cortes, o horário e um botão para marcar.",
      "I want to show the haircuts, the hours and a button to book.",
    ],
  },
  padaria: {
    name: ["Padaria da Bia", "Bia's Bakery"],
    mine: ["a minha padaria", "my bakery"],
    hours: ["Abre amanhã às 6h", "Opens tomorrow at 6 am"],
    title: [
      "Pão quentinho de manhã e à tarde",
      "Warm bread, morning and afternoon",
    ],
    list: [
      ["Pães do dia", "Bolos", "Encomendas"],
      ["Today's bread", "Cakes", "Orders"],
    ],
    button: ["Fazer encomenda", "Place an order"],
    message: [
      "Oi! Vi o site. Vocês fazem um bolo para sábado?",
      "Hi! I saw the website. Could you make a cake for Saturday?",
    ],
    brief: [
      "Quero as fotos dos pães e um jeito fácil de encomendar.",
      "I want photos of the bread and an easy way to order.",
    ],
  },
  oficina: {
    name: ["Oficina do Beto", "Beto's Garage"],
    mine: ["a minha oficina", "my car repair shop"],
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
      "Quero mostrar os serviços, o endereço e um botão para agendar.",
      "I want to show the services, the address and a button to book.",
    ],
  },
  pet: {
    name: ["Pet da Praça", "Park Pet Shop"],
    mine: ["o meu pet shop", "my pet shop"],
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
      "Quero mostrar os serviços, as fotos e um botão para marcar.",
      "I want to show the services, the photos and a button to book.",
    ],
  },
};
const HOURS = ["Abre amanhã às 8h", "Opens tomorrow at 8 am"];
const say = (pair) => pair[english ? 1 : 0];
const DAY = english ? 12 : 24;
const WORDS = english ? ["OPEN", "CLOSED"] : ["ABERTO", "FECHADO"];

/* The visitor's business: a name, if they wrote one, and a trade. */
const mine = { name: "", trade: $("[name=trade]:checked").value };
const nameInputs = all("[data-name-input]");
const trades = all("[name=trade]");
const links = all("[data-oi]");
// Every link to WhatsApp carries the same first message.
const [chat, hello] = links[0].href.split("?text=");
let dirty = true;
// The name on the sign: the visitor's, as long as it has letters it can draw.
const signName = () =>
  letters(mine.name).length ? mine.name : say(TEXTS[mine.trade].name);
for (const phone of all(".phone"))
  phone.append($("#mini").content.cloneNode(true));
const lookScreen = $(".look-screen");
lookScreen.append($(".message").cloneNode(true));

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
  for (const element of all("[data-hours]"))
    element.textContent = say(texts.hours ?? HOURS);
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
  for (const element of all("[data-message]"))
    element.textContent = say(texts.message);
  // In the sample conversation, a name shows up once there is one to show.
  const example = mine.name || (mine.trade !== "geral" && name);
  $("[data-mine]").textContent = say(texts.mine);
  $("[data-example]").textContent = example ? `, ${example}` : "";
  $("[data-brief]").textContent = say(texts.brief);
  // The trade and the name chosen on the page go along in the WhatsApp message.
  const text = decodeURIComponent(hello)
    .replace(say(TEXTS.geral.mine), say(texts.mine))
    .replace(/\.$/, () => (mine.name ? `, ${mine.name}.` : "."));
  for (const link of links)
    link.href = `${chat}?text=${encodeURIComponent(text)}`;
  drawSmallShops();
  fitSearch();
  dirty = true;
}

/** What someone types at 11 pm to find this business. A long name takes the whole
    box, in smaller letters if it needs them. */
let query = "";
function fitSearch() {
  const name = mine.name || say(TEXTS[mine.trade].name);
  const box = typed.parentElement;
  box.style.fontSize = "";
  for (const text of [
    english ? `${name} open tomorrow?` : `${name} abre amanhã?`,
    name,
  ]) {
    typed.textContent = query = text;
    if (typed.offsetWidth <= box.clientWidth) return;
  }
  const size = parseFloat(getComputedStyle(box).fontSize);
  box.style.fontSize = `${(size * box.clientWidth) / typed.offsetWidth}px`;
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
      person: true,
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
for (const radio of trades)
  radio.addEventListener("change", () => {
    mine.trade = radio.value;
    fill();
  });
// The button of the drawn phone works too: it shows what arrives for the owner.
let quiet;
$(".mini-button", lookScreen).addEventListener("click", () => {
  lookScreen.classList.add("has-message");
  clearTimeout(quiet);
  quiet = setTimeout(() => lookScreen.classList.remove("has-message"), 5000);
});

/* The system: each key opens a part of it, on the screen and in the words. */
function openPart() {
  const { value } = $("[name=part]:checked");
  for (const part of all("[data-part]"))
    part.classList.toggle("is-on", part.dataset.part === value);
}
openPart();
for (const key of all("[name=part]")) key.addEventListener("change", openPart);
// The browser leaves hidden images for later. These must be ready before the first press.
new IntersectionObserver(
  ([{ isIntersecting }], observer) => {
    if (!isIntersecting) return;
    for (const image of all(".monitor img")) image.loading = "eager";
    observer.disconnect();
  },
  { rootMargin: "50%" },
).observe($(".system"));

/* The scenes. */
const story = $(".story");
const stage = $(".stage");
const stepsBox = $(".steps");
const steps = all(".step");
const showcase = $(".showcase");
const closing = $(".closing");
const signInput = $(".sign input");
const scenes = {
  story: { canvas: $(".stage .scene"), box: stage },
  closing: { canvas: $(".closing .scene"), box: closing },
};
const header = $(".topbar");
const headerKey = $(".topbar-key");
const storyPhone = $(".story-phone");
const typed = $(".typed span");
const bar = $(".bar");
// The words on one side and the shop on the other. The same rule as in the CSS.
const sideBySide = matchMedia(
  "(min-width: 1000px), (min-width: 600px) and (orientation: landscape)",
);
// Where each part of the story starts and ends.
const PARTS = [
  [0, 0.12],
  [0.12, 0.45],
  [0.45, 0.73],
  [0.73, 1.1],
];
// With reduced motion there is no in between: one still picture for each part.
const STILLS = [0, 0.36, 0.7, 1];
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
  const hero = steps[0].offsetTop + steps[0].offsetHeight;
  const room = wide
    ? height - 90
    : Math.min(height * (width > 600 ? 0.62 : 0.52), height - hero - 14);
  const px = Math.max(1, Math.floor(Math.min(across, room / 122) * dpr) / dpr);
  for (const scene of Object.values(scenes)) {
    // The street of the story goes on below the stage, for when the bar lifts it.
    const below = scene.box === stage ? bar.offsetHeight : 0;
    const columns = Math.ceil(scene.box.clientWidth / px);
    const rows = Math.ceil((scene.box.clientHeight + below) / px);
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
    Object.assign(scene, { px, columns, rows, ground, left, wide, height });
    for (const [name, value] of Object.entries({ px: 1, shop: left, ground }))
      scene.box.style.setProperty(`--${name}`, `${value * px}px`);
  }
  // On wide screens the phone stands on the sidewalk. On the others it comes from
  // behind the bar, up to the words above it, and sideways to the plate that says
  // that the shop is closed. The bar covers the drawn button: the real one is there.
  const { ground, left } = scenes.story;
  const words = steps.at(-1);
  const top = words.offsetTop + words.offsetHeight + 20;
  const phone = wide
    ? 62 * px
    : Math.min(
        (left + 80) * px - words.offsetLeft - 4,
        (height - bar.offsetHeight - top) / 1.78,
      );
  stage.style.setProperty("--phone", `${phone}px`);
  scenes.story.glow = Math.round((storyPhone.offsetLeft + phone / 2) / px);
  // "Write your name here" needs some room between the button and the shop.
  const free = (ground - 106) * px - hero;
  stage.style.setProperty("--free", `${free}px`);
  stage.classList.toggle("no-hint", !wide && free < 42);
  // The moon rises as far as the search box, if there is one above it.
  const box = steps[2].offsetTop + steps[2].offsetHeight + bar.offsetHeight;
  scenes.story.moon = wide
    ? ground - 126
    : clamp(Math.ceil(box / px) + 4, ground - 126, ground - 95);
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
  fitSearch();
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
  const { canvas, columns, rows, ground, left, wide, glow, ...place } =
    scenes.story;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, columns, rows);
  const dark = root.dataset.theme === "dark";
  const dusk = smooth(evening);
  const late = smooth(span(p, 0.35, 0.47));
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
  const rise = smooth(span(p, 0.39, 0.53));
  if (rise > 0)
    moon(
      ctx,
      left + (wide ? 146 : 138),
      Math.round(ground - 74 + rise * (place.moon - ground + 74)),
    );
  street(ctx, columns, ground, rows, dim);

  const shut = smooth(span(p, 0.17, 0.33));
  const open = Math.min(opening, 1 - shut);
  const site = smooth(span(p, 0.75, 0.86));
  clock(
    ctx,
    left + 131,
    ground,
    1080 + 300 * smooth(span(p, 0.36, 0.48)),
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
    person: p < PARTS[1][0],
  });
  light(ctx, glow, ground + 8, 74, 15, "#ffb95e", few(site) * 0.75);
  cat(ctx, left + 68, ground + 4, dim, time);
  if (p >= PARTS[1][0]) {
    const walk = span(p, 0.36, 0.56);
    const far = columns - left - 92 + 14;
    owner(ctx, left + 92 + Math.round(walk * far), ground + 4, {
      pose: walk > 0 ? "walk" : shut > 0.02 && shut < 0.98 ? "pull" : "stand",
      step: Math.floor((walk * far) / 5),
      night: dim,
      trade: mine.trade,
    });
  }

  stage.style.setProperty("--site", site.toFixed(4));
  stage.classList.toggle("has-message", p > 0.88);
  typed.textContent = query.slice(
    0,
    Math.round(query.length * span(p, 0.48, 0.61)),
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

/* Doug's counter, 120 pixels wide. The person is an image between two drawings. */
const counter = $(".counter");
const layers = all(".booth .scene").map((canvas) => {
  canvas.width = 120;
  canvas.height = 134;
  return canvas.getContext("2d");
});
function measureCounter() {
  const dpr = Math.min(devicePixelRatio || 1, 4);
  const room = Math.min(counter.clientWidth / 120, 5);
  // It may go a little over its column, to not lose a whole size for so little.
  const px = Math.floor(room * dpr + 0.3) / dpr;
  counter.style.setProperty("--px", `${px}px`);
}

/* The page's chrome: night colors on the header, and the bar on phones. */
const heroButton = $(".step .key");
function chrome() {
  const edge = header.offsetHeight / 2;
  const storyEnd = story.getBoundingClientRect().bottom;
  const inStory = storyEnd > edge;
  // Right after the story, the window of the demos is still in the same night.
  const nightEnd = showcase.getBoundingClientRect().bottom;
  const end = closing.getBoundingClientRect().top;
  header.classList.toggle(
    "night",
    inStory
      ? stage.classList.contains("night")
      : nightEnd > edge || end <= edge,
  );
  header.classList.toggle("is-solid", storyEnd < stage.offsetHeight - 8);
  // The button never shows up twice on the same screen.
  const calling = (inStory && shown === 0) || end < innerHeight * 0.6;
  header.classList.toggle("has-key", !calling);
  // On phones it stays at hand from the end of the first part to the closing.
  const up = inStory
    ? shown > 0 && !scenes.story.wide
    : end > innerHeight - bar.offsetHeight;
  bar.classList.toggle("is-up", up);
  // The street goes up with it, unless the browser has already made room for both.
  const floor = innerHeight - bar.offsetHeight;
  const lift = up ? Math.max(0, scenes.story.height - floor) : 0;
  stage.style.setProperty("--floor", `${floor}px`);
  stage.style.setProperty("--lift", `${-lift}px`);
  bar.classList.toggle("night", nightEnd > innerHeight - bar.offsetHeight);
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
      target = current =
        STILLS[PARTS.findLastIndex(([from]) => target >= from)];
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
  if (seen.has(counter) && (dirty || idle))
    booth(...layers, { night: root.dataset.theme === "dark" ? 1 : 0, time });
  if (dirty || idle) drawn = now;
  dirty = false;
}

fill();
measure();
for (const event of ["focus", "blur"])
  signInput.addEventListener(event, () => (dirty = true));
new ResizeObserver(measure).observe(stage);
new ResizeObserver(measure).observe(closing);
new ResizeObserver(measureCounter).observe(counter);
const watcher = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries)
    isIntersecting ? seen.add(target) : seen.delete(target);
  dirty = true;
});
watcher.observe(stage);
watcher.observe(closing);
watcher.observe(counter);
addEventListener("scroll", chrome, { passive: true });
addEventListener("resize", chrome);
heroButton.addEventListener("focus", () => {
  if (shown !== 0) scrollTo({ top: 0, behavior: "instant" });
});
requestAnimationFrame(frame);
requestAnimationFrame(chrome);

// What moves once, as it arrives: the keys 1, 2 and 3 go down, and Doug comes up from
// behind the counter.
const arrival = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      if (isIntersecting) {
        target.classList.add("has-arrived");
        arrival.unobserve(target);
      }
  },
  { rootMargin: "0px 0px -25% 0px" },
);
for (const step of all(".how-steps li, .chat li, .booth-person"))
  arrival.observe(step);
$("#year").textContent = new Date().getFullYear();
