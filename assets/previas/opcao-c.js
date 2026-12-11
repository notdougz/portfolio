/* Opção C · Matriz */
(function () {
  const base = (document.currentScript && document.currentScript.src || "").replace(/opcao-c\.js.*$/, "");
  const s = document.createElement("script");
  s.src = base + "rosa.js";
  s.onload = iniciarRosa;
  document.head.appendChild(s);
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function grade() {
    const cv = document.createElement("canvas");
    cv.className = "c-grade";
    cv.setAttribute("aria-hidden", "true");
    document.body.prepend(cv);
    const ctx = cv.getContext("2d");
    const GAP = 22;
    let w, h, dpr, px = -999, py = -999, alvoX = -999, alvoY = -999, fino = matchMedia("(pointer: fine)").matches;
    let cores = {};
    const lerCores = () => {
      const st = getComputedStyle(document.documentElement);
      const claro = document.documentElement.dataset.theme === "light";
      cores = { blue: st.getPropertyValue("--blue").trim() || "#70bdff", base: claro ? "20,30,45" : "168,179,194", a: claro ? 0.16 : 0.1 };
    };
    const tamanho = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      w = innerWidth; h = innerHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lerCores(); desenhar();
    };
    function desenhar() {
      ctx.clearRect(0, 0, w, h);
      const off = -(scrollY * 0.25) % GAP;
      const R = fino ? 170 : 140;
      for (let y = off; y < h + GAP; y += GAP) {
        for (let x = GAP / 2; x < w; x += GAP) {
          const d = Math.hypot(x - px, y - py);
          if (d < R) {
            const k = 1 - d / R, e = k * k;
            ctx.fillStyle = cores.blue;
            ctx.globalAlpha = 0.12 + e * 0.75;
            ctx.beginPath(); ctx.arc(x, y, 1 + e * 1.3, 0, 6.283); ctx.fill();
          } else {
            ctx.fillStyle = `rgba(${cores.base},${cores.a})`;
            ctx.globalAlpha = 1;
            ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    let pedido = false, anima = false;
    const passo = () => {
      pedido = false;
      px += (alvoX - px) * 0.22; py += (alvoY - py) * 0.22;
      desenhar();
      if (Math.abs(alvoX - px) + Math.abs(alvoY - py) > 0.5) pedir();
    };
    const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(passo); } };
    if (fino && !reduz) {
      addEventListener("pointermove", (e) => {
        if (px < -900) { px = e.clientX; py = e.clientY; }
        alvoX = e.clientX; alvoY = e.clientY; pedir();
      }, { passive: true });
      document.addEventListener("pointerleave", () => { alvoX = alvoY = -999; px = py = -999; pedir(); });
    } else if (!reduz) {
      // no toque a luz acompanha o dedo e depois descansa
      addEventListener("touchstart", (e) => { const t = e.touches[0]; px = alvoX = t.clientX; py = alvoY = t.clientY; pedir(); }, { passive: true });
      addEventListener("touchmove", (e) => { const t = e.touches[0]; alvoX = t.clientX; alvoY = t.clientY; pedir(); }, { passive: true });
    }
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", tamanho);
    new MutationObserver(() => { lerCores(); desenhar(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    tamanho();
  }

  function iniciarRosa() {
    const m = window.rosaMontar && window.rosaMontar();
    if (!m) return;
    const NS = "http://www.w3.org/2000/svg";
    const defs = m.svg.querySelector("defs");
    defs.insertAdjacentHTML("beforeend",
      '<pattern id="rg-pontos" width="3.4" height="3.4" patternUnits="userSpaceOnUse"><circle cx="1.7" cy="1.7" r="0" fill="#fff"/></pattern>' +
      '<mask id="rg-mascara" maskUnits="userSpaceOnUse" x="-20" y="-20" width="160" height="250"><rect x="-20" y="-20" width="160" height="250" fill="url(#rg-pontos)"/></mask>');
    const g = document.createElementNS(NS, "g");
    g.setAttribute("mask", "url(#rg-mascara)");
    for (const el of [...m.svg.children]) if (el.tagName !== "defs") g.appendChild(el);
    m.svg.appendChild(g);
    const ponto = defs.querySelector("#rg-pontos circle");
    const c = (v) => Math.min(1, Math.max(0, v));
    window.rosaProgresso(m.slot, (p) => {
      // os pontos crescem até virar superfície contínua
      const t = c(p / 0.9);
      ponto.setAttribute("r", (0.35 + t * t * 2.2).toFixed(3));
      m.rosa.style.setProperty("--glow", c((p - 0.55) / 0.45));
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", grade);
  else grade();
})();
