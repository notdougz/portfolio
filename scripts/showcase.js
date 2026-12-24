// The shop window of /sites: demo websites on film, behind a rolling door. The wall,
// the awning and the street are drawn in the same big pixels as the shop of the story.
import {
  BAYER,
  cat,
  letters,
  light,
  mix,
  street,
  stripes,
  writeLine,
} from "./shop.js";

const $ = (selector, from = document) => from.querySelector(selector);
const all = (selector, from = document) => [...from.querySelectorAll(selector)];
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const english = document.documentElement.lang === "en";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const glide = () => (reduced.matches ? "auto" : "smooth");
const wide = matchMedia("(min-width: 1000px)");
// Phones have films of their own, taller. The same rule as in the posters.
const tall = matchMedia("(max-width: 760px) and (orientation: portrait)");

const section = $(".showcase");
const frontage = $(".window");
const glass = $(".glass");
const button = $(".demo-play");
const strip = $(".demo-keys");
const keys = all("[name=demo]");
const figures = all("figure", glass);
const about = $(".demo-about");
const abouts = all("div", about);
const names = abouts.map((about) => $("h3", about).textContent);
const lines = abouts.map((about) => all("[data-from]", about));
const count = keys.length;

// Each awning takes the colors of the website in the window.
const AWNINGS = [
  { awning: "#d62f2f", shade: "#9a1d1d" },
  { awning: "#d9a441", shade: "#a17422" },
  { awning: "#ff4f93", shade: "#c22a68" },
  { awning: "#17a7b8", shade: "#0f7480" },
  { awning: "#34c98a", shade: "#1f8a5c" },
  { awning: "#f2a81d", shade: "#b67810" },
];

/* The drawing. Every measure is in big pixels, counted from the glass. */
const ROOF = 5;
const AWNING = 14;
const SIDE = 11;
const BASE = 10;
const INK = "#0a111b";
const TRIM = "#2b3b51";
const scene = $(".scene", section).getContext("2d");
const awning = $(".awning").getContext("2d");
const door = $(".door").getContext("2d");
const canvas = (width, height) => {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  return element.getContext("2d");
};
let place;
// What the street shows of the window: a small copy, its reflection and its color.
let copy, wet, dots, glow, halo;
const sample = canvas(8, 4);
let tint = [255, 214, 150];
let turn = 0;

function measure() {
  const dpr = Math.min(devicePixelRatio || 1, 4);
  const style = getComputedStyle(section);
  const size = (name, from = style) => parseFloat(from[name]);
  const screen = size("height", getComputedStyle(section, "::before"));
  const ratio = tall.matches ? 4 / 5 : 16 / 9;
  const whole = section.clientWidth;
  const room = wide.matches
    ? (whole - size("paddingLeft") - size("paddingRight")) * 0.745 -
      size("columnGap")
    : whole - 14;
  // One drawn pixel is a whole number of screen pixels, so edges stay sharp.
  const px =
    Math.max(
      1,
      Math.round(
        (Math.min(room, screen * 1.2) / (tall.matches ? 182 : 280)) * dpr,
      ),
    ) / dpr;
  section.style.setProperty("--px", `${px}px`);
  // The glass fits on the screen with its awning and the street, or on phones with the
  // keys and the line above it, between the header and the button.
  const above = ROOF + AWNING;
  const words = frontage.offsetTop - strip.offsetTop;
  const free = wide.matches
    ? screen - 64 - (above + BASE + 23) * px
    : screen - 64 - $(".bar").offsetHeight - words - 4 * px;
  const across = Math.min(
    wide.matches ? room - 2 * SIDE * px : room,
    Math.max(free, tall.matches ? 340 : 260) * ratio,
  );
  // An odd number of stripes, so that the awning ends in the same color.
  const odd = Math.floor((across / px + 16) / 8);
  const w = (odd - (odd % 2 ? 0 : 1)) * 8 - 16;
  const h = Math.round(w / ratio);
  // The street takes about half of what is left, if the words above it let it.
  let ground = 26;
  if (wide.matches) {
    const text =
      about.offsetTop +
      about.firstElementChild.offsetHeight -
      $(".showcase-copy").offsetTop;
    const left = (screen - 64) / px - BASE;
    ground = Math.min(
      22 + clamp((left - above - h - 22) * 0.55, 0, 34),
      left - (text + 12) / px,
    );
    ground = Math.max(22, Math.floor(ground));
  }
  for (const [name, value] of Object.entries({
    "--words": words,
    "--glass-w": w * px,
    "--glass-h": h * px,
    "--ground": (BASE + ground) * px,
  }))
    section.style.setProperty(name, `${value}px`);
  // On phones the tab of the header goes past the title when it has to, so that the
  // keys, the line and the whole film are on the screen. Lying down, only the film fits.
  const end = frontage.offsetTop + (h + 4) * px + $(".bar").offsetHeight;
  const starts = [strip.offsetTop, frontage.offsetTop - above * px];
  const start = starts.find((y) => end - y + 68 < screen + 40) ?? starts[1];
  const skip = clamp(end - screen, 0, start - 68);
  section.style.setProperty("--skip", `${wide.matches ? 0 : skip}px`);

  // The canvas starts just before the section, so that its pixels meet the glass.
  const x = Math.ceil(frontage.offsetLeft / px);
  const y = Math.ceil(frontage.offsetTop / px);
  const left = frontage.offsetLeft - x * px;
  const top = frontage.offsetTop - y * px;
  const columns = Math.ceil((section.clientWidth - left) / px);
  const rows = Math.ceil((section.clientHeight - top) / px);
  place = { x, y, w, h, columns, rows, ground: y + h + BASE, deep: ground };
  scene.canvas.width = columns;
  scene.canvas.height = rows;
  Object.assign(scene.canvas.style, {
    left: `${left}px`,
    top: `${top}px`,
    width: `${columns * px}px`,
    height: `${rows * px}px`,
  });
  awning.canvas.width = w + 2 * SIDE;
  awning.canvas.height = ROOF + AWNING + 7;
  door.canvas.width = w;
  door.canvas.height = h;

  copy = canvas(w, 48);
  const reach = 16;
  wet = canvas(w + 2 * reach, ground);
  wet.reach = reach;
  // Dots that thin out with the distance, in the same 4 by 4 pattern as the lamps.
  dots = canvas(w + 2 * reach, ground);
  light(dots, (w >> 1) + reach, 0, (w * 0.62) | 0, ground, "#fff", 1.9);
  glow = around(w + 2 * SIDE, h + ROOF + AWNING, wide.matches ? 28 : 7);
  halo = canvas(glow.canvas.width, glow.canvas.height);

  paintDoor();
  paintAwning();
  draw(performance.now() / 1000);
}

/** Light all around the front of the shop, in the same dots as the lamps. It goes up
    more than to the sides, where the words are. */
function around(w, h, up) {
  const side = wide.matches ? 9 : 15;
  const ctx = canvas(w + 2 * side, h + 2 * up);
  Object.assign(ctx, { side, up, fillStyle: "#fff" });
  for (let y = 0; y < h + up; y++)
    for (let x = 0; x < w + 2 * side; x++) {
      const far = Math.hypot(
        Math.max(side - x, 0, x + 1 - side - w) / side,
        Math.max(up - y, 0) / up,
      );
      if (
        (1 - Math.min(1, far)) ** 1.5 * 9 >
        BAYER[(y & 3) * 4 + (x & 3)] + 0.5
      )
        ctx.fillRect(x, y, 1, 1);
    }
  return ctx;
}

/** The door, in slats, with the name of the shop painted on it. */
function paintDoor() {
  const { w, h } = place;
  const row = (color, y, height = 1) => {
    door.fillStyle = color;
    door.fillRect(0, y, w, height);
  };
  row("#273649", 0, h);
  for (let y = h % 6; y < h; y += 6) row("#33455d", y + 4);
  // The largest letters that fit, in as few lines as they need.
  const words = names[wanted].split(" ").map(letters);
  const space = { char: " ", marks: [] };
  const ways = [[words]];
  for (let i = 1; i < words.length; i++) {
    ways.push([words.slice(0, i), words.slice(i)]);
    for (let j = i + 1; j < words.length; j++)
      ways.push([words.slice(0, i), words.slice(i, j), words.slice(j)]);
  }
  let best = { size: 0 };
  for (const way of ways) {
    const text = way.map((part) =>
      part.flatMap((word, i) => (i ? [space, ...word] : word)),
    );
    const longest = Math.max(...text.map((line) => line.length));
    const size = Math.floor(
      Math.min((w * 0.84) / (longest * 6 - 1), (h * 0.62) / (text.length * 11)),
    );
    if (size > best.size) best = { size, text };
  }
  const { size, text } = best;
  door.fillStyle = "#a9bdd3";
  text.forEach((line, i) =>
    writeLine(
      door,
      line,
      (w - (line.length * 6 - 1) * size) >> 1,
      Math.round(h * 0.48 + (i - text.length / 2) * 11 * size + 2 * size),
      { size, step: 6 * size, bold: 1 },
    ),
  );
  for (let y = h % 6; y < h; y += 6) row("#121b28", y);
  row("#3a4c66", h - 4, 4);
  row(INK, h - 5);
  door.fillStyle = INK;
  door.fillRect((w >> 1) - 9, h - 3, 18, 2);
}

/** The edge of the roof and the awning, over the top of the glass. */
let dressed = 1;
let before = 0;
function paintAwning() {
  const { w } = place;
  const { width, height } = awning.canvas;
  awning.clearRect(0, 0, width, height);
  awning.fillStyle = "rgba(10, 17, 27, 0.35)";
  awning.fillRect(SIDE - 2, ROOF + AWNING, w + 4, 5);
  const stripe = (i) =>
    stripes(awning, SIDE - 8, ROOF, (w + 16) / 8, AWNINGS[i], 0.12);
  stripe(before);
  // From one color to the other, while the door is down.
  if (dressed > 0) {
    awning.globalAlpha = dressed;
    stripe(shown);
    awning.globalAlpha = 1;
  }
  awning.fillStyle = INK;
  awning.fillRect(0, 0, width, ROOF + 1);
  awning.fillStyle = TRIM;
  awning.fillRect(1, 1, width - 2, 3);
  awning.fillStyle = "#3a4c66";
  awning.fillRect(1, 1, width - 2, 1);
}

function draw(time) {
  const { x, y, w, h, columns, rows, ground, deep } = place;
  const at = (color, dx, dy, width, height) => {
    scene.fillStyle = color;
    scene.fillRect(x + dx, y + dy, width, height);
  };
  const source = films[shown]?.videoWidth
    ? films[shown]
    : $("img", figures[shown]);
  const lit = source.videoWidth || source.naturalWidth ? open : 0;

  // The window as the street sees it now, with the door that covers part of it.
  copy.fillStyle = "#1b2736";
  copy.fillRect(0, 0, w, 48);
  if (lit) copy.drawImage(source, 0, 0, w, 48);
  copy.fillRect(0, 0, w, Math.round(48 * (1 - lit)));
  // The light takes the hue of the film, and is always bright enough to be a light.
  if (lit && turn++ % 3 === 0) {
    sample.drawImage(copy.canvas, 0, 0, 8, 4);
    const sum = [0, 0, 0];
    sample.getImageData(0, 0, 8, 4).data.forEach((value, i) => {
      if (i % 4 < 3) sum[i % 4] += value / 32;
    });
    const gain = 215 / Math.max(60, ...sum);
    tint = tint.map((value, i) => value + (sum[i] * gain - value) * 0.45);
  }
  const lamp = `rgb(${tint.map(Math.round).join()})`;

  scene.clearRect(0, 0, columns, rows);
  if (lit) {
    halo.globalCompositeOperation = "copy";
    halo.drawImage(glow.canvas, 0, 0);
    halo.globalCompositeOperation = "source-in";
    halo.fillStyle = lamp;
    halo.fillRect(0, 0, halo.canvas.width, halo.canvas.height);
    scene.globalAlpha = 0.4 * lit;
    scene.drawImage(
      halo.canvas,
      x - SIDE - glow.side,
      y - ROOF - AWNING - glow.up,
    );
    scene.globalAlpha = 1;
  }
  street(scene, columns, ground, rows, 1);

  // On the wet street the window shows up upside down, and shakes a little.
  if (lit) {
    const { reach } = wet;
    wet.globalCompositeOperation = "source-over";
    wet.clearRect(0, 0, w + 2 * reach, deep);
    for (let row = 0; row < deep; row++) {
      const from = 47 - Math.floor((row / deep) * 47);
      const far = Math.round((row / deep) * reach);
      const shake =
        row > 8 ? Math.round(Math.sin(row * 1.1 + time * 2.4) * (row / 15)) : 0;
      wet.drawImage(
        copy.canvas,
        0,
        from,
        w,
        1,
        reach - far + shake,
        row,
        w + 2 * far,
        1,
      );
    }
    wet.globalCompositeOperation = "destination-in";
    wet.drawImage(dots.canvas, 0, 0);
    scene.globalAlpha = 0.85;
    scene.drawImage(wet.canvas, x - reach, ground);
    scene.globalAlpha = 1;
  }

  // Wall, frame of the glass and what holds it.
  at(INK, -8, -AWNING, w + 16, h + AWNING + BASE);
  at("#1d2a3c", -7, -AWNING, w + 14, h + AWNING + BASE);
  at("#182332", -7, -AWNING, 2, h + AWNING + BASE);
  at("#223147", w + 5, -AWNING, 2, h + AWNING + BASE);
  at(INK, -2, -2, w + 4, h + 4);
  at(TRIM, -4, h + 2, w + 8, 2);
  if (lit) {
    scene.globalAlpha = 0.55 * lit;
    at(lamp, -2, h + 2, w + 4, 1);
    scene.globalAlpha = 1;
  }
  at("#182332", -2, h + 5, w + 4, 4);
  for (let dx = 38; dx < w; dx += 42) at("#1d2a3c", dx, h + 5, 2, 4);

  cat(scene, x + 6, ground + 4, 1, time);
}

/* The films. Each one is made when it is needed, and the next one a little before. */
const films = [];
const address = (i) =>
  `/assets/demos/${keys[i].value}${tall.matches ? "-celular" : ""}.mp4`;
function film(i) {
  if (films[i]) return films[i];
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.disableRemotePlayback = true;
  video.tabIndex = -1;
  video.src = address(i);
  video.addEventListener("ended", () => {
    if (i !== shown) return;
    if (reduced.matches) halt();
    // The one that someone picked plays again. Otherwise it moves on to the next one,
    // and stops when all of them were seen.
    else if (chosen) show(shown);
    else {
      if (shown === count - 1) halt();
      show((shown + 1) % count);
    }
  });
  figures[i].append(video);
  return (films[i] = video);
}

let shown = 0;
let wanted = 0;
let chosen = false;
// Whether the film should be running, and whether the visitor can see it.
const calm = () => reduced.matches || navigator.connection?.saveData;
let playing = !calm();
let near = false;
// The door: 0 closed, 1 open. It goes from one to the other in its own time.
let open = playing ? 0 : 1;
let move = null;
let since = 0;

function label() {
  glass.classList.toggle("is-playing", playing);
  glass.classList.toggle(
    "is-started",
    playing || films[shown]?.currentTime > 0.1,
  );
  button.setAttribute(
    "aria-label",
    english
      ? `${playing ? "Pause" : "Play"} the video: ${names[wanted]}`
      : `${playing ? "Pausar" : "Tocar"} o vídeo: ${names[wanted]}`,
  );
}
function halt() {
  playing = false;
  films[shown]?.pause();
  label();
}
function run() {
  const video = film(shown);
  if (!playing || !near || document.hidden) return video.pause();
  video.play().catch((error) => {
    // Some phones, when saving battery, only play what the visitor asks for.
    if (error.name === "NotAllowedError") halt();
  });
}

/** Puts a website in the window: down goes the door, and up again on the new one. */
function show(i) {
  wanted = i;
  keys[i].checked = true;
  // In the row that slides, the key of the website comes to the middle.
  const key = keys[i].parentElement;
  strip.scrollTo({
    left: key.offsetLeft - (strip.clientWidth - key.offsetWidth) / 2,
    behavior: glide(),
  });
  label();
  if (reduced.matches || !place) return swap();
  paintDoor();
  if (move?.to === 0) return;
  move = { from: open, to: 0, start: 0, time: 380 * open + 1 };
}
function swap() {
  films[shown]?.pause();
  if (shown !== wanted) {
    before = shown;
    dressed = reduced.matches ? 1 : 0;
    for (const line of lines[shown]) line.classList.remove("is-on");
  }
  shown = wanted;
  for (const [i, figure] of figures.entries()) {
    figure.classList.toggle("is-on", i === shown);
    abouts[i].classList.toggle("is-on", i === shown);
    keys[i].parentElement.style.removeProperty("--done");
    // The films already seen give their memory back.
    if (i !== shown && films[i]) {
      films[i].removeAttribute("src");
      films[i].load();
      films[i].remove();
      delete films[i];
    }
  }
  if (films[shown]) films[shown].currentTime = 0;
  if (playing) run();
  label();
  if (place) paintAwning();
  tell(0);
  since = performance.now();
}
/** The line that explains what is on the film right now. */
function tell(time) {
  // There is none over the name that closes the film.
  const on =
    time < abouts[shown].dataset.until
      ? lines[shown].findLastIndex(({ dataset }) => time >= dataset.from)
      : -1;
  lines[shown].forEach((line, i) => line.classList.toggle("is-on", i === on));
}

// It falls and shakes once at the end; it goes up slowly, then fast, then slowly.
const fall = (t) =>
  t < 0.72 ? (t / 0.72) ** 2 : 1 - 0.035 * Math.sin(((t - 0.72) / 0.28) * 3.14);
const rise = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
function slide(now) {
  if (move) {
    move.start ||= now;
    const t = clamp((now - move.start) / move.time);
    open = move.from + (move.to - move.from) * (move.to ? rise(t) : fall(t));
    if (t === 1) {
      const closed = move.to === 0;
      move = null;
      if (closed) swap();
    }
  } else if (open < 1) {
    // It waits for the film, but never for long.
    const waited = now - since;
    const video = films[shown];
    const running = video?.currentTime > 0.1;
    const ready = !playing || running || video?.readyState > 2;
    if (near && waited > (ready ? 620 : 5000)) {
      move = { from: open, to: 1, start: now, time: 760 };
      // It has been running behind the door: some phones only load it that way.
      if (running) video.currentTime = 0;
    }
  }
  if (dressed < 1) {
    dressed = clamp((now - since) / 420);
    paintAwning();
  }
  door.canvas.style.transform = `translateY(${-100 * open}%)`;
}

let drawn = 0;
let visible = false;
function frame(now) {
  if (!visible) return;
  requestAnimationFrame(frame);
  slide(now);
  const video = films[shown];
  if (video?.duration && open > 0) {
    const done = video.currentTime / video.duration;
    keys[shown].parentElement.style.setProperty("--done", done.toFixed(4));
    tell(video.currentTime);
    if (done > 0.4 && playing && near && !chosen && shown < count - 1)
      film(shown + 1);
  }
  // The street needs fewer frames than the film.
  if (now - drawn < (move ? 32 : 80)) return;
  drawn = now;
  draw(reduced.matches ? 0 : now / 1000);
}

for (const [i, key] of keys.entries())
  key.addEventListener("change", () => {
    chosen = true;
    if (!calm()) playing = true;
    // Some phones only let a film start inside the tap that asked for it.
    if (playing)
      film(i)
        .play()
        .catch(() => {});
    show(i);
    // On phones the window is under the keys, and may be out of sight.
    requestAnimationFrame(() =>
      frontage.scrollIntoView({ block: "nearest", behavior: glide() }),
    );
  });
// Anywhere on the glass works, and the button is there for the keyboard.
glass.addEventListener("click", () => {
  playing = !playing;
  label();
  run();
});
tall.addEventListener("change", () => {
  for (const [i, video] of films.entries()) {
    if (!video) continue;
    const time = video.currentTime;
    video.src = address(i);
    video.currentTime = time;
  }
  if (films[shown]) run();
});
document.addEventListener("visibilitychange", () => films[shown] && run());
// Back from another page, the browser may bring this one as it was, but stopped.
addEventListener("pageshow", (event) => {
  if (event.persisted && films[shown]) run();
});

new ResizeObserver(() => requestAnimationFrame(measure)).observe(section);
// The page only glides for its own tab: as a style of the page, it would also glide on
// every reload, and could stop in the wrong place.
$(".topbar-demos").addEventListener("click", () => {
  const { style } = document.documentElement;
  style.scrollBehavior = glide();
  setTimeout(() => style.removeProperty("scroll-behavior"), 100);
});
measure();
document.fonts.ready.then(measure);
new IntersectionObserver(
  ([{ isIntersecting }]) => {
    if (isIntersecting && playing) run();
    if (isIntersecting === visible) return;
    visible = isIntersecting;
    if (visible) requestAnimationFrame(frame);
  },
  { rootMargin: "60% 0px" },
).observe(section);
new IntersectionObserver(
  ([{ intersectionRatio }]) => {
    if (near === intersectionRatio >= 0.45) return;
    near = !near;
    since = Math.max(since, performance.now() - 300);
    if (films[shown] || playing) run();
  },
  { threshold: [0, 0.45, 1] },
).observe(glass);
label();
tell(0);
