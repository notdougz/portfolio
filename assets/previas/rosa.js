/* Rosa compartilhada pelas 3 prévias: SVG desenhado à mão, revelado pela rolagem. */
(function () {
  const svg = `
<svg class="rosa-svg" viewBox="0 0 120 210" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="rg-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#a3192f" stop-opacity=".42"/>
      <stop offset="1" stop-color="#a3192f" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rg-back" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6a0d1c"/><stop offset="1" stop-color="#2e0409"/>
    </linearGradient>
    <linearGradient id="rg-cup" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9a1830"/><stop offset=".55" stop-color="#6e0d1d"/><stop offset="1" stop-color="#3a0610"/>
    </linearGradient>
    <linearGradient id="rg-inner" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#c0263f"/><stop offset="1" stop-color="#7a1022"/>
    </linearGradient>
    <linearGradient id="rg-left" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#a81d36"/><stop offset="1" stop-color="#560a17"/>
    </linearGradient>
    <linearGradient id="rg-right" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8a1428"/><stop offset="1" stop-color="#40070f"/>
    </linearGradient>
    <linearGradient id="rg-leaf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2a1f22"/><stop offset="1" stop-color="#120c0d"/>
    </linearGradient>
  </defs>
  <ellipse class="r-glow" cx="60" cy="60" rx="58" ry="52" fill="url(#rg-glow)"/>
  <g class="r-haste">
    <path class="r-line r-stem" d="M60 100 C57 128 64 150 59 176 C57 188 60 198 61 208" fill="none" stroke="#1d1416" stroke-width="3.6" stroke-linecap="round"/>
    <path class="r-fill r-thorn" d="M59.5 124 l-7 -5 l7.6 1.4 z M61.6 152 l7.4 -4 l-6.8 3.2 z M58.6 184 l-6.6 -4.2 l6.9 1.6 z" fill="#1d1416"/>
    <path class="r-line r-leaf" d="M60.5 160 C70 146 88 140 102 143 C96 156 80 166 60.5 160 Z" fill="url(#rg-leaf)" stroke="#2c2225" stroke-width="1"/>
    <path class="r-line r-vein" d="M62 159.5 C74 153 86 148 99 144.5" fill="none" stroke="#3a2d30" stroke-width=".9"/>
    <path class="r-line r-leaf" d="M59 136 C50 126 34 124 24 128 C30 138 44 142 59 136 Z" fill="url(#rg-leaf)" stroke="#2c2225" stroke-width="1"/>
    <path class="r-line r-vein" d="M57.5 135.4 C48 131 37 129 27 128.6" fill="none" stroke="#3a2d30" stroke-width=".9"/>
  </g>
  <g class="r-flor">
    <path class="r-line r-petal" data-i="0" d="M23 60 C17 34 36 15 57 20 C63 11 86 12 95 30 C102 42 100 54 97 60 C88 47 75 42 60 44 C45 42 32 47 23 60 Z" fill="url(#rg-back)" stroke="#2a050a" stroke-width=".8"/>
    <path class="r-line r-petal" data-i="1" d="M23 60 C23 86 42 101 60 101 C78 101 97 86 97 60 C87 73 75 78 60 78 C45 78 33 73 23 60 Z" fill="url(#rg-cup)" stroke="#2a050a" stroke-width=".8"/>
    <path class="r-line r-petal" data-i="2" d="M33 57 C32 40 45 30 60 33 C75 30 88 40 87 57 C81 66 71 70 60 70 C49 70 39 66 33 57 Z" fill="url(#rg-inner)" stroke="#4a0914" stroke-width=".8"/>
    <path class="r-line r-petal" data-i="3" d="M41 52 C42 41 51 36 60 38 C70 36 79 42 78 52 C72 47 66 46 60 47 C53 46 47 48 41 52 Z" fill="#5c0b18" stroke="#3d0610" stroke-width=".8"/>
    <path class="r-line r-spiral" d="M60 41 C50 41 47 51 53 56 C59 61 70 57 68 49 C66.6 44 59.5 45.5 60.2 50.5" fill="none" stroke="#2e0409" stroke-width="2" stroke-linecap="round"/>
    <path class="r-line r-petal" data-i="4" d="M23 60 C27 77 41 89 60 91 C51 81 46 70 47 60 C38 64 29 64 23 60 Z" fill="url(#rg-left)" stroke="#3d0610" stroke-width=".8"/>
    <path class="r-line r-petal" data-i="5" d="M97 60 C93 77 79 89 60 91 C69 81 74 70 73 60 C82 64 91 64 97 60 Z" fill="url(#rg-right)" stroke="#2a050a" stroke-width=".8"/>
    <path class="r-line r-brilho" d="M27 58 C33 70 44 78 55 82 M36 50 C40 42 48 37 56 36" fill="none" stroke="#d6435b" stroke-opacity=".5" stroke-width="1.1" stroke-linecap="round"/>
    <path class="r-fill r-sepala" d="M52 98 L41 108 L55 101 Z M68 98 L80 107 L65 101 Z M60 100 L58 111 L62 101 Z" fill="#1d1416"/>
  </g>
</svg>`;
  window.rosaSVG = () => svg;

  /* Progresso 0 → 1 enquanto a rosa atravessa a tela (entra embaixo, chega ao meio). */
  window.rosaProgresso = function (el, cb) {
    const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduz) { cb(1); return; }
    let ultimo = -1, pedido = false;
    const medir = () => {
      pedido = false;
      const r = el.getBoundingClientRect(), vh = innerHeight;
      const inicio = vh * 0.98, fim = vh * 0.42;
      const centro = r.top + r.height * 0.5;
      const p = Math.min(1, Math.max(0, (inicio - centro) / (inicio - fim)));
      if (Math.abs(p - ultimo) > 0.002) { ultimo = p; cb(p); }
    };
    const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(medir); } };
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    medir();
  };

  /* Preparo comum: põe o SVG no slot e mede o comprimento de cada traço. */
  window.rosaMontar = function () {
    const slot = document.querySelector(".rosa-slot");
    const alvo = slot && slot.querySelector(".rosa");
    if (!alvo) return null;
    if (!slot.id) slot.id = "rosa";
    alvo.innerHTML = svg;
    for (const p of alvo.querySelectorAll(".r-line")) {
      const L = Math.ceil(p.getTotalLength());
      p.style.setProperty("--len", L);
    }
    return { slot, rosa: alvo, svg: alvo.querySelector("svg") };
  };
})();
