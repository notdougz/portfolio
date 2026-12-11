/* Opção A · Teclas */
(function () {
  const base = (document.currentScript && document.currentScript.src || "").replace(/opcao-a\.js.*$/, "");
  const s = document.createElement("script");
  s.src = base + "rosa.js";
  s.onload = iniciarRosa;
  document.head.appendChild(s);

  const teclas = [
    { ic: "python", x: "10%", y: "24%", d: 26, r: "-8deg", s: 1.05 },
    { ic: "typescript", x: "80%", y: "16%", d: 18, r: "7deg", s: .92 },
    { ic: "react", x: "86%", y: "52%", d: 30, r: "-5deg", s: 1.12 },
    { ic: "fastapi", x: "4%", y: "58%", d: 22, r: "6deg", s: .88, pc: 1 },
    { ic: "docker", x: "70%", y: "74%", d: 14, r: "9deg", s: .78, atras: 1, pc: 1 },
    { ic: "nodedotjs", x: "20%", y: "80%", d: 12, r: "-10deg", s: .82, atras: 1 },
  ];

  function montarTeclas() {
    const fig = document.querySelector(".hero-portrait");
    if (!fig) return;
    const caixa = document.createElement("div");
    caixa.className = "a-teclas";
    caixa.setAttribute("aria-hidden", "true");
    teclas.forEach((t, i) => {
      const el = document.createElement("div");
      el.className = "a-tecla" + (t.atras ? " atras" : "") + (t.pc ? " so-pc" : "");
      el.style.cssText = `--x:${t.x};--y:${t.y};--d:${t.d / 26};--r:${t.r};--s:${t.s};--i:${i};--t:${6 + (i % 3) * 1.4}s`;
      el.innerHTML = `<span><img src="${base.replace(/previas\/$/, "")}icons/${t.ic}.svg" alt="" width="34" height="34" decoding="async"></span>`;
      caixa.appendChild(el);
    });
    fig.appendChild(caixa);

    const visto = sessionStorage.getItem("intro-seen");
    setTimeout(() => caixa.classList.add("on"), visto ? 500 : 2600);

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let mx = 0, my = 0, pedido = false;
    const aplicar = () => {
      pedido = false;
      caixa.style.setProperty("--mx", mx.toFixed(2));
      caixa.style.setProperty("--my", my.toFixed(2));
      caixa.style.setProperty("--sy", (-Math.min(scrollY, innerHeight) / 14).toFixed(2));
    };
    const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(aplicar); } };
    if (matchMedia("(pointer: fine)").matches) {
      addEventListener("pointermove", (e) => {
        mx = (e.clientX / innerWidth - 0.5) * -28;
        my = (e.clientY / innerHeight - 0.5) * -20;
        pedir();
      }, { passive: true });
    }
    addEventListener("scroll", pedir, { passive: true });
  }

  function iniciarRosa() {
    const m = window.rosaMontar && window.rosaMontar();
    if (!m) return;
    const petalas = [...m.svg.querySelectorAll(".r-petal")];
    const extra = [...m.svg.querySelectorAll(".r-spiral, .r-brilho, .r-sepala")];
    const haste = [...m.svg.querySelectorAll(".r-haste .r-line")];
    const espinhos = m.svg.querySelector(".r-thorn");
    const c = (v) => Math.min(1, Math.max(0, v));
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    window.rosaProgresso(m.slot, (p) => {
      const h = ease(c(p / 0.55));
      haste.forEach((el) => { el.style.strokeDashoffset = (1 - h) * parseFloat(el.style.getPropertyValue("--len")); });
      haste.forEach((el) => { if (el.classList.contains("r-leaf")) el.style.fillOpacity = c((p - 0.35) / 0.3); });
      espinhos.style.opacity = c((p - 0.3) / 0.3);
      petalas.forEach((el) => {
        const i = +el.dataset.i;
        const t = ease(c((p - 0.18 - i * 0.07) / 0.42));
        el.style.opacity = t;
        el.style.transform = `scale(${0.35 + 0.65 * t}) rotate(${(1 - t) * (i % 2 ? 24 : -24)}deg)`;
      });
      extra.forEach((el) => {
        const t = ease(c((p - 0.62) / 0.3));
        el.style.opacity = t;
        el.style.transform = `scale(${0.6 + 0.4 * t})`;
      });
      m.rosa.style.setProperty("--glow", c((p - 0.5) / 0.5));
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montarTeclas);
  else montarTeclas();
})();
