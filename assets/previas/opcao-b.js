/* Opção B · Constelação */
(function () {
  const base = (document.currentScript && document.currentScript.src || "").replace(/opcao-b\.js.*$/, "");
  const s = document.createElement("script");
  s.src = base + "rosa.js";
  s.onload = iniciarRosa;
  document.head.appendChild(s);

  const pares = [
    ["Python", "FastAPI"], ["Python", "Django"], ["FastAPI", "PostgreSQL"], ["Django", "PostgreSQL"],
    ["PostgreSQL", "MySQL"], ["Node.js", "AdonisJS"], ["AdonisJS", "MySQL"],
    ["React", "Next.js"], ["TypeScript", "React"], ["TypeScript", "JavaScript"], ["JavaScript", "HTML5"], ["HTML5", "CSS"],
    ["Vitest", "Playwright"], ["Docker", "GitHub Actions"], ["Git", "GitHub Actions"],
    ["Node.js", "TypeScript", 1], ["Python", "Pytest", 1], ["TypeScript", "Vitest", 1], ["FastAPI", "Docker", 1], ["Next.js", "Playwright", 1],
  ];
  const NS = "http://www.w3.org/2000/svg";

  function montarMapa() {
    const grupos = document.querySelector(".tech-section .tech-groups");
    if (!grupos) return;
    const itens = new Map();
    for (const li of grupos.querySelectorAll(".tech-item")) itens.set(li.querySelector("span").textContent.trim(), li);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "b-mapa");
    svg.setAttribute("aria-hidden", "true");
    grupos.prepend(svg);
    let arestas = [];
    let progresso = 0;

    const centro = (li, ref) => {
      const o = li.querySelector(".tech-orb").getBoundingClientRect();
      return [o.left + o.width / 2 - ref.left, o.top + o.height / 2 - ref.top, o.width / 2];
    };
    function desenhar() {
      svg.innerHTML = "";
      arestas = [];
      const ref = grupos.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${ref.width} ${ref.height}`);
      const estreito = innerWidth <= 760;
      pares.forEach(([a, b, cruza], k) => {
        if (cruza && estreito) return;
        const A = itens.get(a), B = itens.get(b);
        if (!A || !B) return;
        let [x1, y1, r1] = centro(A, ref), [x2, y2, r2] = centro(B, ref);
        const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
        // começa e termina na borda da bolinha
        x1 += (dx / L) * r1; y1 += (dy / L) * r1; x2 -= (dx / L) * r2; y2 -= (dy / L) * r2;
        const curva = (k % 2 ? 1 : -1) * Math.min(46, L * 0.18);
        const cx = (x1 + x2) / 2 - (dy / L) * curva, cy = (y1 + y2) / 2 + (dx / L) * curva;
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
        svg.appendChild(p);
        p.style.setProperty("--len", Math.ceil(p.getTotalLength()));
        arestas.push({ p, a, b, k });
        if (k % 3 === 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const c = document.createElementNS(NS, "circle");
          c.setAttribute("r", "2.2");
          const mov = document.createElementNS(NS, "animateMotion");
          mov.setAttribute("dur", `${3.2 + (k % 4) * 0.6}s`);
          mov.setAttribute("repeatCount", "indefinite");
          mov.setAttribute("begin", `${(k % 5) * 0.7}s`);
          mov.setAttribute("path", p.getAttribute("d"));
          c.appendChild(mov);
          svg.appendChild(c);
        }
      });
      aplicar();
    }
    function aplicar() {
      arestas.forEach(({ p }, i) => {
        const t = Math.min(1, Math.max(0, (progresso - i * 0.025) / 0.45));
        p.style.setProperty("--p", t.toFixed(3));
      });
      svg.style.setProperty("--pulso", progresso >= 1 ? 0.9 : 0);
    }
    const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pedido = false;
    const medir = () => {
      pedido = false;
      const r = grupos.getBoundingClientRect();
      const p = reduz ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.9 - r.top) / (innerHeight * 0.55)));
      if (p !== progresso) { progresso = Math.max(progresso, p); aplicar(); }
    };
    addEventListener("scroll", () => { if (!pedido) { pedido = true; requestAnimationFrame(medir); } }, { passive: true });
    let t;
    const redesenhar = () => { clearTimeout(t); t = setTimeout(desenhar, 150); };
    addEventListener("resize", redesenhar);
    new ResizeObserver(redesenhar).observe(grupos);
    for (const img of grupos.querySelectorAll("img")) if (!img.complete) img.addEventListener("load", redesenhar, { once: true });
    setTimeout(desenhar, 300);
    setTimeout(desenhar, 2000);
    medir();

    // passar o mouse (ou tocar) numa tecnologia acende as ligações dela
    const focar = (nome) => {
      svg.classList.toggle("foco", !!nome);
      for (const li of itens.values()) li.classList.remove("b-ligado", "b-centro");
      arestas.forEach(({ p, a, b }) => {
        const on = nome && (a === nome || b === nome);
        p.classList.toggle("on", !!on);
        if (on) { itens.get(a).classList.add("b-ligado"); itens.get(b).classList.add("b-ligado"); }
      });
      if (nome) itens.get(nome).classList.add("b-ligado", "b-centro");
    };
    for (const [nome, li] of itens) {
      li.addEventListener("pointerenter", () => focar(nome));
      li.addEventListener("pointerleave", () => focar(null));
    }
  }

  function iniciarRosa() {
    const m = window.rosaMontar && window.rosaMontar();
    if (!m) return;
    const linhas = [...m.svg.querySelectorAll(".r-line")];
    const solidos = [...m.svg.querySelectorAll(".r-fill")];
    const c = (v) => Math.min(1, Math.max(0, v));
    linhas.forEach((el) => {
      if (!el.getAttribute("stroke") || el.getAttribute("stroke") === "none") el.setAttribute("stroke", "#7a1022");
      el.dataset.sw = el.getAttribute("stroke-width") || "1";
    });
    window.rosaProgresso(m.slot, (p) => {
      linhas.forEach((el, i) => {
        const L = parseFloat(el.style.getPropertyValue("--len"));
        const t = c((p - i * 0.025) / 0.5);
        el.style.strokeDashoffset = (1 - t) * L;
        // durante o desenho o traço fica vermelho e mais visível
        el.style.strokeWidth = p < 0.7 ? Math.max(1.2, +el.dataset.sw) : el.dataset.sw;
        el.style.stroke = p < 0.7 ? "#b3203a" : "";
        el.style.fillOpacity = c((p - 0.55) / 0.4);
      });
      solidos.forEach((el) => { el.style.opacity = c((p - 0.6) / 0.35); });
      m.rosa.style.setProperty("--glow", c((p - 0.6) / 0.4));
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montarMapa);
  else montarMapa();
})();
