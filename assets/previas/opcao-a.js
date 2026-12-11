// Opção A, "Teclas".
(function () {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const s = document.createElement("script");
  s.src = "/assets/previas/rosa.js";
  s.onload = montarRosa;
  document.head.appendChild(s);

  // Rosa: um pixel acende para cada passo de rolagem, de baixo para cima.
  function montarRosa() {
    const slot = document.querySelector(".rosa");
    if (!slot) return;
    const px = window.rosaPixels();
    px.sort((a, b) => b.y - a.y || a.x - b.x);
    slot.innerHTML =
      '<svg viewBox="0 0 15 ' + window.ROSA_MAPA.length + '" shape-rendering="crispEdges">' +
      px
        .map(
          (p) =>
            `<rect x="${p.x}" y="${p.y}" width="1" height="1" fill="${p.c}"/>`,
        )
        .join("") +
      "</svg>";
    const rects = [...slot.querySelectorAll("rect")];
    if (reduced) return rects.forEach((r) => r.classList.add("on"));
    const tick = () => {
      const r = slot.getBoundingClientRect();
      const vh = innerHeight;
      // 0 quando entra por baixo, 1 quando chega a 40% da tela.
      const t = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.6)));
      const n = Math.round(t * rects.length);
      rects.forEach((el, i) => el.classList.toggle("on", i < n));
    };
    addEventListener("scroll", tick, { passive: true });
    tick();
  }

  // Teclado das tecnologias: as teclas são "digitadas" quando aparecem.
  if (!reduced) {
    document.querySelectorAll(".tech-list").forEach((list) => {
      const io = new IntersectionObserver(
        (entries) => {
          if (!entries[0].isIntersecting) return;
          io.disconnect();
          [...list.children].forEach((k, i) => {
            setTimeout(() => k.classList.add("is-pressed"), i * 90);
            setTimeout(() => k.classList.remove("is-pressed"), i * 90 + 170);
          });
        },
        { threshold: 0.5 },
      );
      io.observe(list);
    });
  }

  // Dock do celular com as três teclas que saíram do topo.
  const resume = document.querySelector(".site-header .resume-link");
  const lang = document.querySelector(".site-header .language-switch");
  const theme = document.querySelector(".site-header .theme-toggle");
  if (resume && lang && theme) {
    const dock = document.createElement("nav");
    dock.className = "a-dock";
    dock.setAttribute("aria-label", "Ações rápidas");
    const r = resume.cloneNode(true);
    const l = lang.cloneNode(true);
    const t = document.createElement("button");
    t.type = "button";
    t.setAttribute("aria-label", theme.getAttribute("aria-label"));
    t.innerHTML = theme.querySelector(".theme-moon").innerHTML;
    t.addEventListener("click", () => theme.click());
    dock.append(r, l, t);
    document.body.appendChild(dock);
    const show = () => dock.classList.toggle("show", scrollY > 120);
    addEventListener("scroll", show, { passive: true });
    show();
  }
})();
