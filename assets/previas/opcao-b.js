// Opção B, "Pôster".
(function () {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Títulos se enchem de tinta enquanto passam pela tela.
  const titles = [
    ...document.querySelectorAll("main h2:not(#hero-title):not(#contact-title)"),
  ];
  // Rosa: um traço contínuo que se desenha com a rolagem.
  const slot = document.querySelector(".rosa");
  if (slot) {
    slot.innerHTML = `<svg viewBox="0 0 100 170" aria-hidden="true">
      <path stroke="#8f1d30" d="M52 38c-5-6-15-2-13 6 2 7 14 8 18 0 5-10-6-19-17-15-12 5-14 21-4 29 11 9 30 4 34-10 4-15-8-29-24-29"/>
      <path stroke="#8f1d30" d="M32 34c-9 9-10 26 0 36 10 10 28 11 38 2 9-8 11-22 6-33"/>
      <path stroke="#6e1524" d="M30 50c-6 2-9 8-6 14M76 46c6 4 7 12 3 18"/>
      <path stroke="#3d5a46" d="M51 80c-3 22 2 44-2 84"/>
      <path stroke="#3d5a46" d="M50 120c-12-11-28-10-36-1 12 8 27 9 36 1zM51 104c9-8 22-8 29 0-9 6-21 7-29 0z"/>
      <path stroke="#3d5a46" d="M49 140l-5-3M52 92l5-2"/>
    </svg>`;
  }
  const strokes = slot ? [...slot.querySelectorAll("path")] : [];
  strokes.forEach((p) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = len;
    p.style.strokeDashoffset = reduced ? 0 : len;
    p.dataset.len = len;
  });

  function tick() {
    const vh = innerHeight;
    titles.forEach((h) => {
      const r = h.getBoundingClientRect();
      const t = (vh * 0.95 - r.top) / (vh * 0.55);
      h.style.setProperty("--fill", reduced ? 1.2 : Math.max(0, Math.min(1.2, t)));
    });
    if (slot && !reduced) {
      const r = slot.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.65)));
      strokes.forEach((p, i) => {
        // Cada traço começa um pouco depois do anterior.
        const local = Math.max(0, Math.min(1, t * 1.6 - i * 0.12));
        p.style.strokeDashoffset = p.dataset.len * (1 - local);
      });
    }
  }
  addEventListener("scroll", tick, { passive: true });
  addEventListener("resize", tick);
  tick();

  // Menu do celular: as três ações vão para dentro do menu.
  const nav = document.querySelector(".navigation");
  const resume = document.querySelector(".site-header .resume-link");
  const lang = document.querySelector(".site-header .language-switch");
  const theme = document.querySelector(".site-header .theme-toggle");
  if (nav && resume && lang && theme) {
    const extra = document.createElement("div");
    extra.className = "b-menu-extra";
    const t = document.createElement("button");
    t.type = "button";
    t.innerHTML = theme.querySelector(".theme-moon").innerHTML + "<span>Tema</span>";
    t.addEventListener("click", (e) => {
      e.stopPropagation();
      theme.click();
    });
    extra.append(resume.cloneNode(true), lang.cloneNode(true), t);
    nav.appendChild(extra);
  }
})();
