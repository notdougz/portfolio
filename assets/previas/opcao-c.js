// Opção C, "Matriz".
(function () {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const s = document.createElement("script");
  s.src = "/assets/previas/rosa.js";
  let rosa = null;
  s.onload = () => {
    rosa = window.rosaPixels();
    queue();
  };
  document.head.appendChild(s);

  const canvas = document.createElement("canvas");
  canvas.className = "c-matriz";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const GAP = 18;
  let w = 0,
    h = 0,
    dpr = 1;
  // A luz nasce atrás do avatar e depois segue o dedo ou o mouse.
  const light = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45 };
  let touched = false;

  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    queue();
  }
  const css = (n) =>
    getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  function draw() {
    raf = 0;
    light.x += (light.tx - light.x) * 0.12;
    light.y += (light.ty - light.y) * 0.12;
    ctx.clearRect(0, 0, w, h);
    const dot = css("--dot");
    const blue = css("--blue");
    const lx = light.x * w,
      ly = light.y * h,
      R = Math.max(220, Math.min(w, h) * 0.42);
    const offY = -(scrollY % GAP);
    for (let y = offY + GAP / 2; y < h; y += GAP) {
      for (let x = GAP / 2; x < w; x += GAP) {
        const d = Math.hypot(x - lx, y - ly);
        const k = Math.max(0, 1 - d / R);
        ctx.globalAlpha = 1;
        ctx.fillStyle = dot;
        ctx.fillRect(x - 1, y - 1, 2, 2);
        if (k > 0) {
          ctx.globalAlpha = k * k * 0.85;
          ctx.fillStyle = blue;
          ctx.fillRect(x - 1, y - 1, 2 + k * 1.5, 2 + k * 1.5);
        }
      }
    }
    // Rosa: pontos vermelhos que acendem quando o espaço dela cruza a tela.
    const slot = document.querySelector(".rosa-slot");
    if (rosa && slot) {
      const r = slot.getBoundingClientRect();
      if (r.bottom > 0 && r.top < h) {
        const mid = r.top + r.height / 2;
        const vis = reduced ? 1 : Math.max(0, 1 - Math.abs(mid - h / 2) / (h * 0.55));
        const cell = Math.min(12, r.height / 19);
        const ox = w / 2 - (15 * cell) / 2,
          oy = mid - (window.ROSA_MAPA.length * cell) / 2;
        rosa.forEach((p, i) => {
          // Acende de baixo para cima conforme a rosa chega ao centro.
          const order = 1 - p.y / window.ROSA_MAPA.length;
          const a = Math.max(0, Math.min(1, vis * 1.6 - order * 0.6));
          if (!a) return;
          ctx.globalAlpha = a;
          ctx.fillStyle = p.c;
          const sz = cell * 0.62;
          ctx.fillRect(ox + p.x * cell, oy + p.y * cell, sz, sz);
        });
      }
    }
    ctx.globalAlpha = 1;
    if (Math.abs(light.tx - light.x) > 0.002 || Math.abs(light.ty - light.y) > 0.002)
      queue();
  }
  let raf = 0;
  const queue = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };

  addEventListener("pointermove", (e) => {
    touched = true;
    light.tx = e.clientX / w;
    light.ty = e.clientY / h;
    queue();
  });
  addEventListener(
    "scroll",
    () => {
      // Sem mouse, a luz passeia devagar pela tela conforme a rolagem.
      if (!touched || matchMedia("(pointer: coarse)").matches) {
        light.tx = 0.5 + 0.32 * Math.sin(scrollY / 520);
        light.ty = 0.35 + 0.15 * Math.cos(scrollY / 700);
      }
      queue();
    },
    { passive: true },
  );
  addEventListener("resize", size);
  new MutationObserver(queue).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  size();

  // Celular: currículo flutuante; idioma vai para o menu.
  const resume = document.querySelector(".site-header .resume-link");
  const lang = document.querySelector(".site-header .language-switch");
  const nav = document.querySelector(".navigation");
  if (resume) {
    const cv = resume.cloneNode(true);
    cv.className = "c-cv";
    document.body.appendChild(cv);
    const show = () => cv.classList.toggle("show", scrollY > 300);
    addEventListener("scroll", show, { passive: true });
    show();
  }
  if (lang && nav && matchMedia("(max-width: 760px)").matches) {
    const l = document.createElement("a");
    l.href = lang.getAttribute("href");
    l.textContent = "English";
    nav.appendChild(l);
  }
})();
