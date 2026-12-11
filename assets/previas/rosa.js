// Rosa em pixel, compartilhada pelas três prévias. Cada letra é uma cor.
// Referência: Pombagira Rosa Caveira (Falange das Rosas). Preto com vermelho
// escuro, a rosa como símbolo; caule escuro com espinhos e uma pétala caindo.
window.ROSA_MAPA = [
  "....KDRRDK.....",
  "..KDRRHHRRDK...",
  ".KRHRRDDRRHRK..",
  ".DRHRDKKDRRHD..",
  ".DRRDRRHRDRRD..",
  ".KDRRDHRRDRDK..",
  "..KDRRDDDRDK...",
  "...KDRRRRDK....",
  "....KKDDKK.....",
  "......s.....p..",
  "......st.......",
  ".....ts..ll....",
  "......s.lll....",
  "...ll.sll......",
  "..lll.s........",
  "......st.......",
  ".....ts........",
  "......s........",
  "......s........",
];
window.ROSA_CORES = {
  H: "#a3192f",
  R: "#7a1022",
  D: "#4a0914",
  K: "#1c0408",
  p: "#6a0d1c",
  s: "#2b1a1e",
  t: "#4a0914",
  l: "#23191b",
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
