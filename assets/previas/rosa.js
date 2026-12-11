// Rosa em pixel, compartilhada pelas três prévias. Cada letra é uma cor.
window.ROSA_MAPA = [
  "....DRRRD......",
  "..DRRHHRRRD....",
  ".DRHRRDRRHRD...",
  ".RHRDDRRDRHR...",
  ".RRDRRHRDRRR...",
  ".DRRDHRRDRRD...",
  "..DRRDDDRRD....",
  "...DRRRRRD.....",
  "....DDRDD......",
  "......g........",
  "......g...ll...",
  "......g.lll....",
  "...ll.gll......",
  "..lll.g........",
  "......g........",
  "......g........",
  "......g........",
];
window.ROSA_CORES = {
  H: "#b8283f",
  R: "#8f1d30",
  D: "#560c1a",
  g: "#2f4636",
  l: "#26392d",
};
window.rosaPixels = function () {
  const out = [];
  window.ROSA_MAPA.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== ".") out.push({ x, y, c: window.ROSA_CORES[c] });
    }),
  );
  return out;
};
