// What the pointer touches answers from the point it came in. Under a word the
// touch runs to both sides and becomes a line, and the letters hop as it passes.
// On a button it spreads in squares, like the pixels of the logo, and the label
// changes color exactly where the paint is.
const WORDS =
  ".navigation > a, .launcher, .header-actions > .language-switch, .header-actions > .theme-toggle, .social-rail a, .hero-links a + a, .text-link, .project-picker button, .project-links a, .project-list a, .chooser button, .previous-toggle, .ai-more-label, .contact-section h2 a, .copy-email, .contact-social a, .back-to-top, .topbar-actions > :not([data-oi]), .foot a";
const BUTTONS =
  ".button, .resume-link, .project-navigation button, .life-drawer-close, [data-oi]";
const SQUARE = 6;
const STEPS = 22;
const still = matchMedia("(prefers-reduced-motion: reduce)");

// Pointer in and out, and the same for who arrives with the keyboard. One listener
// for the page, because the title of the contact is rebuilt when the fonts arrive.
function answer(selector, name, start, stop) {
  const listen = (type, on, isMine) =>
    document.addEventListener(type, (event) => {
      const element = event.target.closest?.(selector);
      if (
        !element ||
        element.contains(event.relatedTarget) ||
        on === element.classList.contains("is-touched") ||
        (on && element.matches(":disabled, [aria-disabled=true]")) ||
        !isMine(event, element)
      )
        return;
      // The name comes first, and reading the box makes the page draw with it: the
      // line has to exist, still closed, before it opens.
      element.classList.add(name);
      const box = element.getBoundingClientRect();
      element.classList.toggle("is-touched", on);
      (on ? start : stop)(
        element,
        box,
        event.clientX ?? box.x + box.width / 2,
        event.clientY ?? box.bottom,
      );
    });
  listen("pointerover", true, (event) => event.pointerType !== "touch");
  // A click moves the focus away, and the pointer may still be there.
  listen(
    "pointerout",
    false,
    (event, element) => !element.matches(":focus-visible"),
  );
  listen("focusin", true, (event) => event.target.matches(":focus-visible"));
  listen("focusout", false, (event, element) => !element.matches(":hover"));
}

/* Words */

// Each letter in its own box while they hop. The text comes back whole right after,
// so screen readers, copying and labels that change never see the pieces.
function split(element) {
  // The title of the contact is already in letters (animations.js).
  const ready = element.querySelectorAll("div[aria-hidden]");
  if (ready.length)
    return {
      letters: [...ready].filter((letter) => !letter.closest("[data-move]")),
      join: () => {},
    };
  const pieces = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode;
    // The arrows have their own move. A slide may be hidden as a whole.
    const hidden = text.parentElement.closest("[aria-hidden]");
    if (text.data.trim() && (!hidden || hidden.contains(element)))
      pieces.push([text, document.createElement("span")]);
  }
  for (const [text, label] of pieces) {
    label.className = "label";
    // Spaces stay outside the boxes, and a word never breaks in the middle.
    for (const part of text.data.split(/(\s+)/)) {
      if (!part.trim()) {
        label.append(part);
        continue;
      }
      const word = document.createElement("span");
      word.className = "word";
      for (const character of part) {
        const letter = document.createElement("span");
        letter.className = "letter";
        letter.textContent = character;
        word.append(letter);
      }
      label.append(word);
    }
    text.replaceWith(label);
  }
  return {
    letters: [...element.querySelectorAll(".letter")],
    join: () => pieces.forEach(([text, label]) => label.replaceWith(text)),
  };
}

const HOP = [
  { translate: "0 0", easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
  {
    translate: "0 max(-0.4em, -20px)",
    offset: 0.36,
    easing: "cubic-bezier(0.6, 0, 0.8, 0.4)",
  },
  { translate: "0 0", offset: 0.72 },
  { translate: "0 max(-0.08em, -4px)", offset: 0.86 },
  { translate: "0 0" },
];
const hops = new WeakMap();

async function hop(word, x) {
  if (still.matches || hops.has(word)) return;
  const { letters, join } = split(word);
  const boxes = letters.map((letter) => letter.getBoundingClientRect());
  const farthest = Math.max(...boxes.map((box) => Math.abs(box.x - x)), 1);
  // The wave takes the same time in a short word and in a long one.
  const pace = Math.min(1.6, 200 / farthest);
  const jumps = letters.map((letter, index) => {
    const { x: left, width } = boxes[index];
    return letter.animate(HOP, {
      duration: 440,
      delay: width ? Math.abs(left + width / 2 - x) * pace : 0,
    });
  });
  hops.set(word, jumps);
  await Promise.allSettled(jumps.map((jump) => jump.finished));
  join();
  hops.delete(word);
}

// The pointer is gone: letters still on the ground stay there.
function settle(word) {
  for (const jump of hops.get(word) ?? [])
    if (jump.currentTime < jump.effect.getTiming().delay) jump.cancel();
}

// The point where the line is born and where it goes back to. Halfway through, the
// line turns back to where it came from: another point would make it jump.
function lineFrom(word, box, x) {
  const moving = word
    .getAnimations({ subtree: true })
    .some(({ effect }) => effect.pseudoElement === "::after");
  if (!moving)
    word.style.setProperty(
      "--from",
      `${Math.min(Math.max(x - box.x, 0), box.width)}px`,
    );
}

// In the menu, an arrow says which way the page is about to go.
for (const link of document.querySelectorAll(".navigation > a")) {
  const label = document.createElement("span");
  label.append(...link.childNodes);
  const way = document.createElement("i");
  way.className = "way";
  way.ariaHidden = "true";
  link.append(label, way);
}

function pointTheWay(link) {
  const way = link.querySelector(".way");
  if (!way) return;
  const up = document.querySelector(link.hash).getBoundingClientRect().top < 0;
  way.textContent = up ? "↑" : "↓";
  if (!still.matches)
    way.animate([{ translate: up ? "0 12px" : "0 -12px", opacity: 0 }, {}], {
      duration: 380,
      delay: 110,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "backwards",
    });
}

answer(
  WORDS,
  "touch-word",
  (word, box, x) => {
    lineFrom(word, box, x);
    pointTheWay(word);
    hop(word, x);
  },
  (word, box, x) => {
    lineFrom(word, box, x);
    settle(word);
  },
);

/* Buttons */

// The squares painted at each step, from the touched point to the far corner.
// The front is uneven, so the paint looks spilled and not wiped.
function spill(width, height, x, y) {
  const columns = Math.ceil(width / SQUARE);
  const rows = Math.ceil(height / SQUARE);
  const far = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const turns = Array.from({ length: rows }, (_, row) =>
    Array.from(
      { length: columns },
      (_, column) =>
        (Math.hypot((column + 0.5) * SQUARE - x, (row + 0.5) * SQUARE - y) /
          far) *
          0.62 +
        Math.random() * 0.2,
    ),
  );
  return Array.from({ length: STEPS + 1 }, (_, step) => {
    let path = "M0 0";
    turns.forEach((row, line) => {
      let start = -1;
      for (let column = 0; column <= columns; column++) {
        const painted = row[column] < step / STEPS;
        if (painted && start < 0) start = column;
        if (!painted && start >= 0) {
          path += `M${start * SQUARE} ${line * SQUARE}H${column * SQUARE}v${SQUARE}H${start * SQUARE}z`;
          start = -1;
        }
      }
    });
    return { clipPath: `path("${path}")`, easing: "step-end" };
  });
}

const runs = new WeakMap();

function paint(button, x, y, painted) {
  const current = runs.get(button);
  // Halfway through, the paint just turns back.
  if (current?.playState === "running") {
    current.reverse();
    return;
  }
  let layer = button.querySelector(":scope > .paint");
  if (!layer) {
    layer = document.createElement("span");
    layer.className = "paint";
    layer.ariaHidden = "true";
    layer.append(...[...button.childNodes].map((node) => node.cloneNode(true)));
    button.append(layer);
  }
  const box = layer.getBoundingClientRect();
  const run = layer.animate(
    spill(box.width, box.height, x - box.x, y - box.y),
    {
      duration: still.matches ? 0 : painted ? 520 : 400,
      // Backwards, the curve has to be drawn backwards too: leaving starts fast.
      easing: painted
        ? "cubic-bezier(0.25, 0.5, 0.45, 1)"
        : "cubic-bezier(0.6, 0, 0.75, 0.45)",
      direction: painted ? "normal" : "reverse",
      fill: "both",
    },
  );
  run.onfinish = () => {
    if (!button.classList.contains("is-touched")) layer.remove();
  };
  runs.set(button, run);
}

answer(
  BUTTONS,
  "touch-paint",
  (button, box, x, y) => paint(button, x, y, true),
  (button, box, x, y) => paint(button, x, y, false),
);
