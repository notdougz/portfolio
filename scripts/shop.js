// The pixel shop of /sites, drawn with rectangles on a small canvas that CSS scales
// up. Every measure here is in those big pixels; `ground` is the sidewalk line.

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const cache = new Map();
/** Color between two hex values, `t` from 0 to 1. */
export function mix(from, to, t) {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const key = from + to + Math.round(t * 60);
  let color = cache.get(key);
  if (!color) {
    const [a, b] = [rgb(from), rgb(to)];
    color = `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;
    cache.set(key, color);
  }
  return color;
}

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
/** Like `mix`, when the first color is already a mix of two others. */
function blend(color, to, t) {
  const from = color[0] === "#" ? rgb(color) : color.match(/\d+/g).map(Number);
  return `rgb(${rgb(to)
    .map((v, i) => Math.round(from[i] + (v - from[i]) * t))
    .join()})`;
}

/* Letters. Each glyph is one character per row, in base 32: the bits are pixels. */
const GLYPHS = {
  A: "ehhvhhh",
  B: "uhhuhhu",
  C: "ehggghe",
  D: "uhhhhhu",
  E: "vgguggv",
  F: "vgguggg",
  G: "fggjhhf",
  H: "hhhvhhh",
  I: "e44444e",
  J: "72222ic",
  K: "hikokih",
  L: "ggggggv",
  M: "hrllhhh",
  N: "hhpljhh",
  O: "ehhhhhe",
  P: "uhhuggg",
  Q: "ehhhlid",
  R: "uhhukih",
  S: "fgge11u",
  T: "v444444",
  U: "hhhhhhe",
  V: "hhhhha4",
  W: "hhhllla",
  X: "hha4ahh",
  Y: "hhha444",
  Z: "v1248gv",
  0: "ehjlphe",
  1: "4c4444e",
  2: "eh1248v",
  3: "v2421he",
  4: "26aiv22",
  5: "vgu11he",
  6: "68guhhe",
  7: "v124888",
  8: "ehhehhe",
  9: "ehhf12c",
  "&": "cik8lid",
  "-": "000e000",
  ".": "00000cc",
  ",": "0000c48",
  "'": "c480000",
  "!": "4444404",
  "?": "eh12404",
  "+": "044v440",
  "/": "01248g0",
  ":": "0cc0cc0",
};
// Marks sit above the letter, or below it for ç.
const MARKS = {
  "\u0301": [-3, "24"],
  "\u0300": [-3, "84"],
  "\u0302": [-3, "4a"],
  "\u0303": [-3, "di"],
  "\u0308": [-2, "a"],
  "\u0327": [7, "48"],
};
const SMALL = {
  A: "25755",
  B: "65656",
  C: "34443",
  D: "65556",
  E: "74647",
  F: "74644",
  H: "55755",
  L: "44447",
  N: "65555",
  O: "75557",
  P: "65644",
  R: "65655",
  S: "34216",
  T: "72222",
};

function glyph(ctx, rows, width, x, y, size) {
  [...rows].forEach((row, j) => {
    const bits = parseInt(row, 32);
    for (let i = 0; i < width; i++)
      if (bits & (1 << (width - 1 - i)))
        ctx.fillRect(x + i * size, y + j * size, size, size);
  });
}

/** Splits a name into letters the sign can draw; anything else becomes a space. */
export function letters(text) {
  const out = [];
  for (const char of text.toUpperCase().normalize("NFD")) {
    if (MARKS[char]) out.at(-1)?.marks.push(char);
    else if (GLYPHS[char]) out.push({ char, marks: [] });
    else if (out.length && out.at(-1).char !== " ")
      out.push({ char: " ", marks: [] });
  }
  while (out.at(-1)?.char === " ") out.pop();
  return out;
}

// Sizes for the sign: double, bold (each pixel twice, side by side) and plain.
const DOUBLE = { size: 2, step: 12, bold: 1 };
const BOLD = { size: 1, step: 7, bold: 2 };
const PLAIN = { size: 1, step: 6, bold: 1 };
const lineWidth = (line, { step, size }) => line.length * step - size;
export function writeLine(ctx, line, x, y, { size, step, bold }) {
  line.forEach(({ char, marks }, i) => {
    for (let copy = 0; copy < bold; copy++) {
      const left = x + i * step + copy;
      if (char !== " ") glyph(ctx, GLYPHS[char], 5, left, y, size);
      for (const mark of marks) {
        const [row, rows] = MARKS[mark];
        glyph(ctx, rows, 5, left, y + row * size, size);
      }
    }
  });
}

const LONGEST = 16;
/** One line as large as it fits, or two lines cut at the most even space. A name that
    is too long for the sign loses its last words, never half of one. */
function layout(name, width) {
  const all = letters(name);
  for (const type of [DOUBLE, BOLD])
    if (lineWidth(all, type) <= width) return { type, lines: [all] };
  const words = [[]];
  for (const letter of all)
    if (letter.char === " ") words.push([]);
    else words.at(-1).push(letter);
  const join = (list) =>
    list.flatMap((word, i) => (i ? [{ char: " ", marks: [] }, ...word] : word));
  const longest = (lines) => Math.max(...lines.map((line) => line.length));
  // One huge word is the only thing that breaks anywhere.
  let lines = [all.slice(0, LONGEST), all.slice(LONGEST, LONGEST * 2)];
  for (let count = words.length; count; count--) {
    const [even] = words
      .slice(0, count)
      .map((_, i) => [
        join(words.slice(0, i + 1)),
        join(words.slice(i + 1, count)),
      ])
      .sort((a, b) => longest(a) - longest(b));
    if (longest(even) > LONGEST) continue;
    lines = even;
    break;
  }
  lines = lines.filter((line) => line.length);
  const fits = lines.every((line) => lineWidth(line, BOLD) <= width);
  return { type: fits ? BOLD : PLAIN, lines };
}

function writeSmall(ctx, text, x, y) {
  [...text].forEach((char, i) => glyph(ctx, SMALL[char], 3, x + i * 4, y, 1));
  return text.length * 4 - 1;
}

/* Sprites. One letter per pixel, a dot for nothing. */
function sprite(ctx, rows, x, y, colors) {
  rows.forEach((row, j) => {
    let start = 0;
    for (let i = 1; i <= row.length; i++)
      if (row[i] !== row[start]) {
        if (row[start] !== ".") {
          ctx.fillStyle = colors[row[start]];
          ctx.fillRect(x + start, y + j, i - start, 1);
        }
        start = i;
      }
  });
}

const PLANT = [
  "...g...g..",
  "g..gg.gg.g",
  "gg.ggggg.g",
  ".gggggggg.",
  "..gggggg..",
  "...gggg...",
  "..pppppp..",
  "..pppppp..",
  "...pppp...",
  "...pppp...",
];
const CHAIR = [
  ".....rrrr.....",
  "....rrrrrr....",
  "....rrrrrr....",
  "....rrrrrr....",
  "....rrrrrr....",
  "....rrrrrr....",
  ".mm.rrrrrr.mm.",
  ".mmmmrrrrmmmm.",
  "..m.rrrrrr.m..",
  "..rrrrrrrrrr..",
  "..rrrrrrrrrr..",
  "....mmmmmm....",
  "......mm......",
  "......mm......",
  "....mmmmmm....",
  "...mmmmmmmm...",
];
const CAKE = [
  "......r.......",
  "......r.......",
  "..wwwwwwwwww..",
  ".wwwwwwwwwwww.",
  ".ppwpppwwpppw.",
  ".pppppppppppp.",
  ".cccccccccccc.",
  ".pppppppppppp.",
  ".cccccccccccc.",
  ".cccccccccccc.",
  "mmmmmmmmmmmmmm",
  "......mm......",
  "....mmmmmm....",
];
const ROLL = ["..bbbbb..", ".blbblbb.", "blbblbbbb", "bbbbbbbbb", ".ddddddd."];
const LOAF = [
  "..bbbbbbb..",
  ".bblbblbbb.",
  "bblbblbbbbb",
  "bbbbbbbbbbb",
  ".ddddddddd.",
  ".ddddddddd.",
];
const BASKET = [
  "..bb...bb...bb..",
  ".blbb.blbb.blbb.",
  ".bblb.bblb.bblb.",
  ".blbb.blbb.blbb.",
  ".bblb.bblb.bblb.",
  ".bbbb.bbbb.bbbb.",
  "kkkkkkkkkkkkkkkk",
  "kwkwkwkwkwkwkwkw",
  "wkwkwkwkwkwkwkwk",
  ".wkwkwkwkwkwkwk.",
  ".kkkkkkkkkkkkkk.",
];
const TIRE = [
  "...kkkkk...",
  "..kkkkkkk..",
  ".kkkmmmkkk.",
  "kkkmmwmmkkk",
  "kkkmwkwmkkk",
  "kkkmmwmmkkk",
  ".kkkmmmkkk.",
  "..kkkkkkk..",
  "...kkkkk...",
];
const CAR = [
  ".......rrrrrrrrrrrr.......",
  "......rbbbbbbbbbbbbr......",
  ".....rbbwbbbbbbbbbbbr.....",
  ".....rbwbbbbbbbbbbbbr.....",
  "....rrrrrrrrrrrrrrrrrr....",
  "..rrrrrrrrrrrrrrrrrrrrrr..",
  ".rrwwrrrkkkkkkkkkkrrrwwrr.",
  ".rwwwwrrkmkmkmkmkkrrwwwwr.",
  ".rrwwrrrkkkkkkkkkkrrrwwrr.",
  ".rrrrrrrrrrrrrrrrrrrrrrrr.",
  ".mmmmmmmmmmmmmmmmmmmmmmmm.",
  "..kkkk..............kkkk..",
  "..kkkk..............kkkk..",
];
const DOG = [
  "..dd......dd..",
  ".dddccccccddd.",
  ".ddccccccccdd.",
  ".ddckccccckdd.",
  "..dccccccccd..",
  "...ccckkccc...",
  "...cccccccc...",
  "....crrrrc....",
  "...cccccccc...",
  "..cccccccccc..",
  "..cccccccccc..",
  "..ccc.cc.ccc..",
];
const CAT = [
  "w...w......",
  "ww.ww......",
  "wwwww......",
  "wkwkw......",
  "wwpww......",
  ".wwww......",
  ".wwwww.....",
  ".wwwwwww...",
  ".wwwwwwww..",
  ".ww.wwwww..",
];

const CREAM = "#fff3e2";
/** What changes from one trade to the other: the awning, what is on display, and where
    the owner stands behind it, in the gap between things. */
export const TRADES = {
  geral: { awning: "#d4593c", shade: "#a63f28", owner: 58 },
  barbearia: { awning: "#b3322f", shade: "#84211f", owner: 60 },
  padaria: { awning: "#2f6fae", shade: "#22517f", owner: 37 },
  oficina: { awning: "#e0a21b", shade: "#a97610", owner: 46 },
  pet: { awning: "#2f8f6b", shade: "#1f684d", owner: 62 },
};

function display(ctx, trade, x, base, time) {
  const box = (color, dx, w, h, dy = 0) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + dx, base - h - dy, w, h);
  };
  const metal = "#8b6a45";
  if (trade === "barbearia") {
    box("#8b5a32", 5, 18, 17, 9);
    box("#cfe6f7", 6, 16, 15, 10);
    box("#ffffff", 9, 2, 9, 13);
    box("#ffffff", 13, 1, 9, 13);
    sprite(ctx, CHAIR, x + 27, base - 16, { r: "#b3322f", m: "#7d8794" });
    box("#8b5a32", 45, 11, 1, 18);
    box("#2f6fae", 46, 2, 5, 19);
    box("#f7f2e8", 49, 3, 4, 19);
    box("#b3322f", 53, 2, 6, 19);
  } else if (trade === "padaria") {
    const bread = { b: "#d98f45", l: "#f8dfae", d: "#a8622a" };
    box("#a86c3b", 0, 21, 1, 15);
    box("#a86c3b", 36, 23, 1, 15);
    sprite(ctx, ROLL, x + 1, base - 21, bread);
    sprite(ctx, ROLL, x + 11, base - 21, bread);
    sprite(ctx, LOAF, x + 37, base - 22, bread);
    sprite(ctx, ROLL, x + 49, base - 21, bread);
    box("#a86c3b", 18, 21, 5);
    box("#c98a4b", 18, 21, 1, 5);
    sprite(ctx, BASKET, x + 1, base - 11, {
      ...bread,
      k: "#7d4f26",
      w: "#b57f45",
    });
    sprite(ctx, CAKE, x + 42, base - 13, {
      r: "#c3262f",
      w: "#fffaf2",
      p: "#f28fb1",
      c: "#c98a4b",
      m: "#f7f2e8",
    });
  } else if (trade === "oficina") {
    box("#5e6b7a", 40, 16, 1, 17);
    for (const [dx, h] of [
      [42, 5],
      [45, 7],
      [49, 4],
      [52, 6],
    ])
      box("#39434f", dx, 1, h, 18);
    sprite(ctx, CAR, x + 4, base - 13, {
      r: "#2f6fae",
      b: "#bfe0f5",
      w: "#fffaf2",
      k: "#1d2530",
      m: "#8d99a8",
    });
    const tire = { k: "#1d2530", m: "#a7b2c0", w: "#e8edf3" };
    sprite(ctx, TIRE, x + 43, base - 9, tire);
    sprite(ctx, TIRE, x + 34, base - 27, tire);
  } else if (trade === "pet") {
    box("#8b5a32", 3, 22, 1, 15);
    box("#2f8f6b", 5, 7, 9, 16);
    box("#e0a21b", 14, 8, 8, 16);
    box(CREAM, 7, 3, 3, 19);
    box(CREAM, 17, 2, 3, 18);
    // The dog tilts its head now and then.
    const tilt = time % 6 > 5.2 ? 1 : 0;
    sprite(ctx, DOG, x + 31 + tilt, base - 12, {
      d: "#8a5633",
      c: "#d9a066",
      k: "#2b1d14",
      r: "#d4593c",
    });
    box("#2f6fae", 8, 14, 4);
    box("#174a7a", 10, 10, 1, 4);
  } else {
    box("#a86c3b", 3, 52, 1, 15);
    box("#2f6fae", 6, 9, 8, 16);
    box("#f7f2e8", 10, 1, 8, 16);
    box("#d4593c", 18, 7, 6, 16);
    box("#f7f2e8", 29, 5, 9, 16);
    box("#8fbf9f", 37, 8, 5, 16);
    box("#174a7a", 47, 6, 10, 16);
    sprite(ctx, PLANT, x + 5, base - 10, { g: "#3f8f5f", p: "#b5643c" });
    box("#c98a4b", 21, 15, 9);
    box("#a86c3b", 21, 15, 1, 9);
    box("#f7f2e8", 27, 2, 9);
    box("#2f6fae", 41, 12, 7);
    box("#f7f2e8", 41, 12, 1, 3);
    box(metal, 41, 12, 1, 7);
  }
}

/** The owner: behind the counter, pulling the door down, or walking home. */
function owner(ctx, x, ground, { pose, step = 0, night, trade }) {
  const dim = (color) => mix(color, "#0b1220", night * 0.45);
  const px = (color, dx, dy, w, h) => {
    ctx.fillStyle = dim(color);
    ctx.fillRect(x + dx, ground + dy, w, h);
  };
  const bob = pose === "walk" && step % 2 ? -1 : 0;
  const y = pose === "inside" ? 0 : -23 + bob;
  if (pose !== "inside") {
    // Legs: together, or one step apart.
    const spread = pose === "walk" ? [0, 2, 0, -2][step % 4] : 0;
    px("#22344d", 2 + Math.min(0, spread), y + 15, 3, 7 - bob);
    px("#22344d", 5 + Math.max(0, spread), y + 15, 3, 7 - bob);
    px("#0f1a29", 2 + Math.min(0, spread), y + 21 - bob, 4, 2);
    px("#0f1a29", 5 + Math.max(0, spread), y + 21 - bob, 4, 2);
  }
  px("#f1f4f8", 1, y + 7, 8, 8);
  px(TRADES[trade].awning, 2, y + 9, 6, 7);
  px("#a86f4c", 2, y + 1, 6, 6);
  px("#22160f", 1, y - 1, 7, 3);
  px("#22160f", 1, y + 1, 2, 3);
  px("#22160f", 6, y + 3, 1, 1);
  if (pose === "pull") {
    px("#f1f4f8", 8, y + 1, 2, 8);
    px("#a86f4c", 8, y - 1, 2, 2);
  } else if (pose !== "inside") {
    px("#e2e8f0", 4, y + 8, 2, 6);
    px("#a86f4c", 4, y + 14, 2, 1);
  }
}

/** Awning in stripes of 8, the color of the shop and cream, `away` from the light. */
export function stripes(ctx, x, y, count, { awning, shade }, away) {
  for (let i = 0; i < count; i++) {
    const colors = i % 2 ? [CREAM, "#e2cdb0"] : [awning, shade];
    const [face, fold] = colors.map((color) => mix(color, "#0b1220", away));
    const left = x + i * 8;
    ctx.fillStyle = face;
    ctx.fillRect(left, y, 8, 14);
    ctx.fillRect(left + 1, y + 14, 6, 1);
    ctx.fillRect(left + 2, y + 15, 4, 1);
    ctx.fillStyle = fold;
    ctx.fillRect(left, y, 8, 2);
    ctx.fillRect(left, y + 13, 8, 1);
  }
}

/** The whole shop, 120 wide with its awning and 106 tall. `x` is its left edge. */
export function shop(ctx, x, ground, state) {
  const {
    open = 1,
    lit = open,
    night = 0,
    glow = 0,
    name,
    caret,
    words = ["ABERTO", "FECHADO"],
    plate = 84,
    trade = "geral",
    time = 0,
    person,
  } = state;
  const at = (color, dx, dy, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + dx, ground + dy, w, h);
  };
  // At dusk everything turns a little blue on its way to the night colors.
  const dusk = 4 * night * (1 - night) * 0.55;
  const tone = (day, dark) =>
    dusk > 0.01
      ? blend(mix(day, dark, night), "#29507c", dusk)
      : mix(day, dark, night);
  const wall = tone("#c9d6e5", "#1d2a3c");
  const trim = tone("#93a8c1", "#2b3b51");
  const ink = tone("#142237", "#0a111b");

  // Front wall, roof edge and base.
  at(ink, 3, -101, 114, 101);
  at(wall, 4, -100, 112, 100);
  at(tone("#b3c3d6", "#182332"), 4, -100, 3, 100);
  at(tone("#dbe5f0", "#223147"), 113, -100, 3, 100);
  at(ink, 0, -106, 120, 6);
  at(trim, 1, -105, 118, 3);
  at(tone("#c9d6e5", "#3a4c66"), 1, -105, 118, 1);

  // Sign, with the visitor's business on it.
  at(ink, 9, -98, 102, 30);
  const board = mix(tone("#142237", "#0d1624"), "#3a2412", glow);
  at(board, 10, -97, 100, 28);
  at(mix(tone("#29405f", "#18253a"), "#6b4420", glow), 10, -97, 100, 1);
  // The sign is lit while the shop is open and it is already getting dark.
  const lamp = Math.max(glow, clamp(lit * night * 2.4));
  const letter = tone("#f1f4f8", "#64788f");
  ctx.fillStyle = lamp > 0.5 ? "#ffe9c2" : letter;
  const { type, lines } = layout(name, 96);
  const heights = lines.length > 1 ? [-92, -79] : [-83 - type.size * 3];
  lines.forEach((line, i) => {
    const left = 60 - Math.ceil(lineWidth(line, type) / 2);
    writeLine(ctx, line, x + left, ground + heights[i], type);
  });
  if (caret) {
    const right = 62 + Math.ceil(lineWidth(lines.at(-1) ?? [], type) / 2);
    at(
      "#70bdff",
      Math.min(right, 107),
      heights.at(-1) - 1,
      1,
      type.size * 7 + 2,
    );
  }

  // Shop window: a warm room, the display, the owner behind the counter.
  const dark = "#0f1826";
  const room = (color) => mix(dark, color, lit);
  at(ink, 10, -47, 66, 36);
  at(room("#ffd08a"), 12, -45, 62, 32);
  at(room("#ffdfa9"), 12, -45, 62, 9);
  at(room("#ffeecb"), 38, -45, 10, 5);
  if (lit > 0.4) {
    at("#7a4d29", 42, -45, 1, 3);
    at("#fff8e6", 40, -42, 5, 2);
    if (person)
      owner(ctx, x + TRADES[trade].owner, ground - 27, {
        pose: "inside",
        night: 0,
        trade,
      });
    display(ctx, trade, x + 14, ground - 13, time);
  }
  // Reflections on the glass.
  ctx.globalAlpha = 0.28;
  at("#ffffff", 17, -45, 3, 32);
  at("#ffffff", 22, -45, 1, 32);
  ctx.globalAlpha = 1;
  at(trim, 9, -13, 68, 2);
  at(tone("#b3c3d6", "#182332"), 11, -9, 64, 7);
  at(ink, 32, -9, 1, 7);
  at(ink, 53, -9, 1, 7);

  // Door.
  at(ink, 82, -49, 28, 49);
  at(tone("#3d5878", "#22324a"), 83, -48, 26, 47);
  at(room("#ffcf86"), 86, -45, 20, 32);
  at(room("#ffe2ad"), 86, -45, 20, 8);
  ctx.globalAlpha = 0.28;
  at("#ffffff", 89, -45, 2, 32);
  ctx.globalAlpha = 1;
  at("#ffcf86", 104, -24, 2, 6);
  at(tone("#2f4764", "#1a2739"), 86, -10, 20, 7);
  // "Open" hangs on the glass.
  if (open > 0.7) {
    const width = words[0].length * 4 + 3;
    at("#7a4d29", 96, -45, 1, 7);
    at("#142237", 96 - Math.floor(width / 2), -38, width, 9);
    ctx.fillStyle = "#ffe2ad";
    writeSmall(ctx, words[0], x + 98 - Math.floor(width / 2), ground - 36);
  }

  // Barber's pole: the stripes climb.
  if (trade === "barbearia") {
    at(ink, 77, -44, 5, 22);
    for (let row = 0; row < 18; row++) {
      const band = Math.floor((row + time * 5) / 3) % 3;
      at(["#b3322f", "#f7f2e8", "#2f6fae"][band], 78, -42 + row, 3, 1);
    }
  }

  // Rolling door: slats come down from under the awning.
  const drop = Math.round(clamp(1 - open) * 48);
  if (drop > 0) {
    at(ink, 7, -50, 106, drop + 1);
    for (let row = 0; row < drop; row++) {
      const slat = (drop - row) % 4;
      const color =
        slat === 0
          ? tone("#6f86a1", "#121b28")
          : slat === 3
            ? tone("#c0cede", "#33455d")
            : tone("#a2b4c9", "#273649");
      at(color, 8, -50 + row, 104, 1);
    }
    at(tone("#4a617d", "#3a4c66"), 8, -51 + drop, 104, 2);
    if (drop > 40) {
      const width = words[1].length * 4 + 3;
      at("#142237", plate - Math.floor(width / 2), -40, width, 9);
      ctx.fillStyle = tone("#cfe0f2", "#8ea3bb");
      writeSmall(
        ctx,
        words[1],
        x + plate + 2 - Math.floor(width / 2),
        ground - 38,
      );
    }
  }

  // Awning, over everything, with its shadow.
  ctx.globalAlpha = 0.35;
  at("#0a111b", 4, -50, 112, 4);
  ctx.globalAlpha = 1;
  const away = clamp((night - 0.35) / 0.65) * (1 - glow) * 0.62;
  stripes(ctx, x, ground - 66, 15, TRADES[trade], away);
}

/** Dotted light around a point, fading out in a 4 by 4 pattern. It has thousands of
    dots and rarely changes, so each one is drawn once and kept. */
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const lights = new Map();
export function light(ctx, cx, cy, rx, ry, color, strength) {
  if (strength <= 0) return;
  const key = [cx & 3, cy & 3, rx, ry, color, strength].join();
  let dots = lights.get(key);
  if (!dots) {
    if (lights.size > 11) lights.clear();
    dots = document.createElement("canvas");
    dots.width = rx * 2;
    dots.height = ry * 2;
    const paint = dots.getContext("2d");
    paint.fillStyle = color;
    for (let y = 0; y < ry * 2; y++)
      for (let x = 0; x < rx * 2; x++) {
        const far = Math.hypot((x - rx) / rx, (y - ry) / ry);
        const dot = ((cy - ry + y) & 3) * 4 + ((cx - rx + x) & 3);
        if ((1 - far) * strength * 16 > BAYER[dot] + 0.5)
          paint.fillRect(x, y, 1, 1);
      }
    lights.set(key, dots);
  }
  ctx.drawImage(dots, cx - rx, cy - ry);
}

/** Sidewalk, curb and road across the whole canvas. */
export function street(ctx, width, ground, height, night) {
  const row = (day, dark, y, h) => {
    ctx.fillStyle = mix(day, dark, night);
    ctx.fillRect(0, ground + y, width, h);
  };
  row("#dfe7f0", "#26344a", 0, 1);
  row("#cdd9e6", "#1a2535", 1, 6);
  ctx.fillStyle = mix("#b4c3d5", "#131c29", night);
  for (let x = 6; x < width; x += 18) ctx.fillRect(x, ground + 1, 1, 6);
  row("#93a8c1", "#2b3b51", 7, 2);
  row("#7f95af", "#0e1622", 9, height - ground - 9);
}

/** São Paulo's street clocks: a pole and a lit panel with the hour, of 24 or 12. */
export function clock(ctx, x, ground, minutes, night, time, turn = 24) {
  const ink = mix("#142237", "#3a4c66", night);
  const at = (color, dx, dy, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + dx, ground + dy, w, h);
  };
  at(ink, 17, -62, 3, 62);
  at(ink, 14, -3, 9, 3);
  at(ink, 0, -80, 37, 19);
  at("#0b1220", 2, -78, 33, 15);
  const m = Math.round(minutes);
  const hour = Math.floor(m / 60) % turn;
  const text =
    (turn === 24
      ? String(hour).padStart(2, "0")
      : String(hour || 12).padStart(2)) + String(m % 60).padStart(2, "0");
  ctx.fillStyle = "#70bdff";
  [4, 10, 20, 26].forEach((dx, i) => {
    if (text[i] !== " ") glyph(ctx, GLYPHS[text[i]], 5, x + dx, ground - 74, 1);
  });
  if (time % 1 < 0.6) {
    ctx.fillRect(x + 17, ground - 72, 1, 1);
    ctx.fillRect(x + 17, ground - 70, 1, 1);
  }
}

/** Crescent moon, from the brand's posts. */
export function moon(ctx, x, y) {
  ctx.fillStyle = "#cfe6fb";
  for (const [dx, dy, w] of [
    [4, 0, 5],
    [2, 1, 5],
    [1, 2, 5],
    [1, 3, 4],
    [0, 4, 5],
    [0, 5, 5],
    [0, 6, 5],
    [0, 7, 6],
    [1, 8, 6],
    [1, 9, 8],
    [2, 10, 9],
    [4, 11, 6],
  ])
    ctx.fillRect(x + dx, y + dy, w, 1);
}

export function cat(ctx, x, ground, night, time) {
  const body = mix("#fbfdff", "#8ea3bb", night);
  const eyes = time % 5 > 4.8 ? body : mix("#142237", "#c7e6ff", night);
  sprite(ctx, CAT, x, ground - 10, { w: body, k: eyes, p: "#e58fa6" });
  // The tail sways, slowly.
  ctx.fillStyle = body;
  const sway = Math.round(Math.sin(time * 1.6) * 1.4);
  ctx.fillRect(x + 8, ground - 2, 3, 1);
  ctx.fillRect(x + 10, ground - 5, 1, 4);
  ctx.fillRect(x + 10 + Math.max(0, sway), ground - 7, 1, 2);
  ctx.fillRect(x + 10 + sway, ground - 8, 1, 1);
}

/** Buildings behind the last scene. `on` turns their windows on, one by one, and
    `text` is the area of the words: buildings there stay below them. */
export function skyline(ctx, width, ground, on, text) {
  let x = -4;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  while (x < width) {
    const w = 16 + Math.floor(random() * 5) * 4;
    const most = x < text.right ? clamp(ground - text.bottom - 6, 0, 70) : 70;
    const h = Math.round(most * (0.35 + random() * 0.65));
    ctx.fillStyle = random() > 0.5 ? "#141d2b" : "#101824";
    ctx.fillRect(x, ground - h, w, h);
    for (let wy = ground - h + 5; wy < ground - 6; wy += 6)
      for (let wx = x + 4; wx < x + w - 4; wx += 6) {
        const turn = random();
        if (turn > 0.42) continue;
        ctx.fillStyle = turn / 0.42 < on ? "#4f8fc4" : "#1a2637";
        ctx.fillRect(wx, wy, 3, 2);
      }
    x += w + (random() > 0.6 ? 3 : 0);
  }
}

/** Doug's own counter, 120 by 134 with its piece of sidewalk. The person stands between
    the two drawings: what is on the wall, and what is in front. */
export function booth(back, front, { night, time }) {
  const tone = (day, dark) => mix(day, dark, night);
  let ctx = back;
  const at = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const ink = tone("#142237", "#0a111b");
  const trim = tone("#93a8c1", "#2b3b51");

  // A warm room, like in the other shops, with websites on the wall.
  at("#ffd08a", 12, 36, 96, 72);
  at("#ffdfa9", 12, 36, 96, 13);
  light(ctx, 60, 66, 48, 40, "#fff3d9", 0.95);
  const { barbearia, padaria, oficina, pet } = TRADES;
  for (const [x, y, { awning, shade }] of [
    [18, 48, barbearia],
    [18, 71, oficina],
    [81, 48, padaria],
    [81, 71, pet],
  ]) {
    at("#142237", x, y, 21, 19);
    at("#f7fafd", x + 1, y + 1, 19, 17);
    at("#c9d6e5", x + 1, y + 1, 19, 3);
    at("#53657a", x + 2, y + 2, 1, 1);
    at("#53657a", x + 4, y + 2, 1, 1);
    at(awning, x + 1, y + 4, 19, 6);
    at(shade, x + 1, y + 9, 19, 1);
    at("#93a8c1", x + 3, y + 12, 8, 1);
    at("#93a8c1", x + 3, y + 14, 6, 1);
    at(awning, x + 13, y + 12, 5, 3);
  }

  ctx = front;
  ctx.clearRect(0, 0, 120, 134);
  // Sidewalk, with the light of the window at night.
  at(tone("#dfe7f0", "#26344a"), 0, 127, 120, 1);
  at(tone("#cdd9e6", "#1a2535"), 0, 128, 120, 4);
  for (let x = 11; x < 120; x += 20)
    at(tone("#b4c3d5", "#131c29"), x, 128, 1, 4);
  at(trim, 0, 132, 120, 2);
  light(ctx, 60, 129, 58, 8, "#ffb95e", night * 0.45);
  // Roof edge, sign and the frame of the window.
  at(ink, 8, 0, 104, 6);
  at(trim, 9, 1, 102, 3);
  at(tone("#dbe5f0", "#3a4c66"), 9, 1, 102, 1);
  at(ink, 11, 6, 98, 32);
  at(ink, 11, 38, 2, 70);
  at(ink, 107, 38, 2, 70);
  at(tone("#142237", "#0d1624"), 12, 7, 96, 18);
  at(tone("#29405f", "#18253a"), 12, 7, 96, 1);
  ctx.fillStyle = tone("#f1f4f8", "#ffe9c2");
  writeLine(ctx, letters("techdoug"), 13, 9, DOUBLE);
  ctx.globalAlpha = 0.3;
  at("#0a111b", 13, 39, 94, 5);
  ctx.globalAlpha = 1;
  stripes(ctx, 8, 26, 13, { awning: "#086bbb", shade: "#074b82" }, 0);

  // Counter, with company.
  at(ink, 11, 112, 98, 15);
  at(tone("#c9d6e5", "#1d2a3c"), 12, 113, 96, 14);
  for (const x of [16, 46, 76]) at(tone("#b3c3d6", "#182332"), x, 117, 28, 7);
  at(ink, 8, 107, 104, 6);
  at(tone("#a86c3b", "#6b4420"), 9, 108, 102, 4);
  at(tone("#c98a4b", "#8b5a32"), 9, 108, 102, 1);
  sprite(ctx, PLANT, 15, 97, { g: "#3f8f5f", p: "#b5643c" });
  cat(ctx, 93, 107, 0, time);
}

export { owner };
