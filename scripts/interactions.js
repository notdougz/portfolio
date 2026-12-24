const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  root = document.documentElement,
  en = root.lang === "en",
  t = (p, e) => (en ? e : p);
const motion = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;
function add(parent, tag, cls, html = "") {
  const el = document.createElement(tag);
  el.className = cls;
  el.innerHTML = html;
  parent.append(el);
  return el;
}
function go(id) {
  const a = add(document.body, "a", "");
  a.href = "#" + id;
  a.click();
  a.remove();
}
const star =
  '<svg viewBox="0 0 9 9" aria-hidden="true"><path fill="currentColor" d="M4 0h1v2h1v1h1v1h2v1H7v1H6v1H5v2H4V7H3V6H2V5H0V4h2V3h1V2h1Z"/></svg>';
const avatar = $(".hero-portrait"),
  face = $(".avatar-float");
const field = add(avatar, "div", "bits");
for (let i = 0; i < 22; i++) {
  const el = add(field, "i", "", i % 5 === 0 ? star : "");
  el.style.cssText =
    "left:" +
    (i % 2 ? 83 + ((i * 31) % 28) : -10 + ((i * 31) % 30)) +
    "%;top:" +
    (6 + ((i * 17) % 74)) +
    "%;--d:" +
    -i * 0.42 +
    "s;--size:" +
    (i % 5 ? 4 + (i % 6) : 16) +
    "px";
}
const buddy = add(
  avatar,
  "button",
  "buddy",
  '<svg viewBox="0 0 32 28" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M4 2h16v2h3v3h2v15h-2v3H3v-3H1V7h1V4h2z"/><g fill="var(--bg)" class="eyes"><path d="M6 9h3v5H6zM16 9h3v5h-3z"/></g><path fill="none" stroke="var(--bg)" stroke-width="2" d="M9 17v2h7v-2"/><path class="wave" fill="currentColor" d="M26 20v-9h2v-1h2v2h2v5h-2v3z"/></svg>',
);
buddy.ariaLabel = t("Dar um oi ao Doug", "Say hi to Doug");
const hi = add(
  avatar,
  "div",
  "greeting-pop",
  t("Opa, tudo bem?", "Hey, how’s it going?"),
);
let greetTimer;
function greet() {
  clearTimeout(greetTimer);
  avatar.classList.add("hello");
  burst(buddy);
  greetTimer = setTimeout(() => avatar.classList.remove("hello"), 2200);
}
face.onclick = buddy.onclick = greet;
function burst(el) {
  if (!motion()) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    let a = i * 2.4,
      x = add(document.body, "i", "spark", star);
    x.style.left = r.x + r.width / 2 + "px";
    x.style.top = r.y + r.height / 2 + "px";
    x.animate(
      [
        { transform: "scale(0)" },
        {
          transform:
            "translate(" + Math.sin(a) * 60 + "px," + Math.cos(a) * 60 + "px)",
          opacity: 1,
          offset: 0.45,
        },
        {
          transform:
            "translate(" +
            Math.sin(a) * 140 +
            "px," +
            Math.cos(a) * 140 +
            "px) rotate(110deg)",
          opacity: 0,
        },
      ],
      { duration: 780 },
    ).finished.then(() => x.remove());
  }
}
window.addEventListener("pointermove", (e) => {
  if (!motion() || e.pointerType !== "mouse" || scrollY > innerHeight * 2)
    return;
  avatar.style.setProperty("--x", e.clientX / innerWidth - 0.5);
  avatar.style.setProperty("--y", e.clientY / innerHeight - 0.5);
});
function scatter() {
  const n = Math.min(1, scrollY / innerHeight);
  field.style.opacity = 1 - n;
  field.style.transform =
    "translateY(" + n * 140 + "px) scale(" + (1 + n * 0.6) + ")";
}
if (motion()) {
  addEventListener("scroll", scatter, { passive: true });
  scatter();
}
for (const b of all(".theme-toggle"))
  b.addEventListener(
    "click",
    () => {
      let r = b.getBoundingClientRect();
      root.style.setProperty(
        "--origin",
        (r.width ? r.x + r.width / 2 : innerWidth - 50) +
          "px " +
          (r.height ? r.y + r.height / 2 : 40) +
          "px",
      );
      root.classList.add("iris");
      setTimeout(() => root.classList.remove("iris"), 980);
    },
    true,
  );
const nav = $(".navigation"),
  marker = add(nav, "i", "nav-marker");
function locate() {
  const a = nav.querySelector(".active");
  marker.style.opacity = a ? 1 : 0;
  if (a) marker.style.translate = a.offsetLeft + a.offsetWidth / 2 + "px 0";
}
new MutationObserver(locate).observe(nav, {
  subtree: true,
  attributes: true,
  attributeFilter: ["class"],
});
window.addEventListener("resize", locate);
document.fonts.ready.then(locate);
const rail = $(".timeline-rail");
const mote = add(rail, "i", "mote", star);
// The scenarios are illustrative. All content stays in the browser.
const chat = $(".demo-chat"),
  heading = $("#ai-title"),
  example = $(".ai-example");
const scenarios = en
  ? [
      [
        "PDF",
        "From conversation to document",
        "Summarize this conversation as a PDF.",
        "Retrieve chat history",
        "Select a document tool",
        "Generate file in isolation",
        "Summary.pdf",
        "File created",
      ],
      [
        "Search",
        "Answers grounded in sources",
        "How long do I have to return an item?",
        "Check access to documents",
        "Find the returns policy",
        "Read section 3.2",
        "30 days",
        "Policy · §3.2",
      ],
      [
        "Agents",
        "Three agents, one delivery",
        "Prepare a release plan.",
        "Planner sets milestones",
        "Reviewer checks dependencies",
        "Writer assembles checklist",
        "Release.md",
        "Plan ready",
      ],
    ]
  : [
      [
        "PDF",
        "Como uma conversa vira um arquivo",
        "Pode gerar um resumo em PDF?",
        "Recuperar o histórico autorizado",
        "Selecionar a ferramenta de documentos",
        "Gerar o PDF em ambiente isolado",
        "Resumo.pdf",
        "Arquivo gerado",
      ],
      [
        "Busca",
        "Respostas com fontes",
        "Qual é o prazo de devolução?",
        "Verificar acesso aos documentos",
        "Buscar a política de devoluções",
        "Consultar o trecho 3.2",
        "30 dias",
        "Política · §3.2",
      ],
      [
        "Agentes",
        "Três agentes, uma entrega",
        "Monte um plano de lançamento.",
        "Planejamento define as etapas",
        "Revisão verifica as dependências",
        "Redação monta o checklist",
        "Plano.md",
        "Plano pronto",
      ],
    ];
chat.replaceChildren();
const chooser = add(chat, "div", "chooser");
const stage = add(chat, "div", "simulation");
stage.setAttribute("aria-live", "polite");
const options = scenarios.map((s, i) => {
  let b = add(chooser, "button", "", s[0]);
  b.onclick = () => run(i);
  return b;
});
const replay = add(chooser, "button", "replay", "↻");
replay.ariaLabel = t("Repetir simulação", "Replay simulation");
let selected = 0;
replay.onclick = () => run(selected);
function run(i) {
  selected = i;
  options.forEach((b, k) => b.setAttribute("aria-pressed", k === i));
  const [, title, prompt, ...rest] = scenarios[i];
  heading.textContent = title;
  stage.innerHTML =
    "<p>" +
    prompt +
    "</p><ol>" +
    rest
      .slice(0, 3)
      .map((line, k) => "<li><b>0" + (k + 1) + "</b>" + line + "</li>")
      .join("") +
    '</ol><div class="demo-result">' +
    star +
    "<strong>" +
    rest[3] +
    "</strong><span>" +
    rest[4] +
    "</span></div>";
  if (motion())
    stage.querySelectorAll("p,li,.demo-result").forEach((el, k) =>
      el.animate(
        k
          ? [
              { opacity: 0, transform: "translateY(14px)" },
              { opacity: 1, transform: "none" },
            ]
          : [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
        {
          duration: k ? 440 : 740,
          delay: k ? 480 + 340 * k : 0,
          easing: k ? "ease-out" : "steps(32)",
          fill: "backwards",
        },
      ),
    );
}
run(0);
new IntersectionObserver(
  ([v], observer) => {
    if (v.isIntersecting) {
      run(selected);
      observer.disconnect();
    }
  },
  { threshold: 0.3 },
).observe(example);
const drawer = $(".life-drawer"),
  disc = add(drawer, "div", "disc", "<div>" + star + "</div>");
disc.setAttribute("aria-hidden", "true");
// Where each technology shows up: a project, found by its title, or a job.
const projects = [
  [/^Meu plano cobre/, /^(MCP|Evals)$/],
  [/^Crash Test/, /^(Agentes de IA|AI agents|Tool calling)$/],
  [
    /barbearia|barbershop/i,
    /^(Python|Django|PostgreSQL|GitHub Actions|Railway)$/,
  ],
];
const jobs = [
  [
    "Humana AI",
    /^(LLMs|Roteamento de modelos|Model routing|TypeScript|React|Next\.js|Node\.js|Vitest|Playwright)$/,
  ],
  ["Appen Seguros", /^AdonisJS$/],
  ["techdoug", /^(Claude Code|OpenBot)$/],
];
const stack = $(".tech-groups"),
  info = add(stack, "div", "use-case");
stack.prepend(info);
info.setAttribute("aria-live", "polite");
const keys = all(".tech-item").map((li) => {
  const name = li.querySelector("span").textContent.trim(),
    key = li.querySelector(".tech-orb"),
    button = document.createElement("button");
  button.className = "tech-orb key";
  button.ariaLabel = name;
  button.append(...key.childNodes);
  key.replaceWith(button);
  button.onclick = (event) => {
    keys.forEach((k) => k.setAttribute("aria-pressed", k === button));
    const title = projects.find(([, names]) => names.test(name))?.[0];
    const titles = all(".project-card h3").map((h3) => h3.textContent.trim());
    const project = title ? titles.findIndex((text) => title.test(text)) : -1;
    const job = jobs.find(([, names]) => names.test(name))?.[0];
    info.replaceChildren();
    add(info, "strong", "").textContent = name;
    add(info, "span", "").textContent =
      titles[project] ??
      job ??
      li.closest(".tech-group").querySelector("h3").textContent;
    if (project >= 0 || job)
      add(
        info,
        "button",
        "",
        project >= 0
          ? t("Ver projeto ↑", "View project ↑")
          : t("Ver experiência ↑", "Experience ↑"),
      ).onclick = () => {
        if (project >= 0) all(".project-picker button")[project].click();
        go(project >= 0 ? "projetos" : "experiencia");
      };
    if (event.isTrusted && navigator.vibrate && motion()) navigator.vibrate(9);
  };
  return button;
});
keys[0].click();
// Shortcuts dialog.
const layer = add(document.body, "dialog", "palette");
layer.dataset.lenisPrevent = "";
const mac = /mac/i.test(
  navigator.userAgentData?.platform ?? navigator.platform,
);
const launch = add(
  $(".header-actions"),
  "button",
  "launcher",
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" data-move="look"><path d="M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0m-1.9 4.6L20 20"/></svg><kbd>' +
    (mac ? "⌘" : "Ctrl") +
    " K</kbd>",
);
$(".header-actions").prepend(launch);
launch.ariaLabel = t("Abrir atalhos", "Open shortcuts");
function close() {
  layer.close();
}
layer.addEventListener("close", () => {
  if (!layer.open) layer.replaceChildren();
});
layer.setAttribute("aria-label", launch.ariaLabel);
layer.onclick = (e) => {
  if (e.target === layer) close();
};
const commands = [
  [t("Ver projetos", "View projects"), () => go("projetos"), "01"],
  [t("Experimentar IA", "Try AI"), () => go("ia"), "02"],
  [t("Explorar tecnologias", "Explore stack"), () => go("tecnologias"), "03"],
  ["Ultimate Frisbee", () => $(".life-teaser").click(), "04"],
  [t("Currículo", "Resume"), () => $(".resume-link").click(), "PDF"],
  [
    t("Alternar tema", "Change theme"),
    () => $(".header-actions .theme-toggle").click(),
    "☼",
  ],
  [t("Contato", "Contact"), () => go("contato"), "@"],
  [
    "GitHub",
    () => window.open("https://github.com/notdougz", "_blank", "noopener"),
    "↗",
  ],
  [t("Voltar ao início", "Back to top"), () => go("inicio"), "↑"],
];
function search() {
  layer.innerHTML =
    '<input type="search" autofocus placeholder="' +
    t("O que você procura?", "What are you looking for?") +
    '"><div class="choices"></div><footer>↑ ↓　' +
    t("Navegar", "Navigate") +
    "　　 ↵　" +
    t("Abrir", "Open") +
    "　　 Esc　" +
    t("Fechar", "Close") +
    '</footer><button class="dismiss" aria-label="Esc">×</button>';
  layer.querySelector(".dismiss").onclick = close;
  layer.showModal();
  let input = layer.querySelector("input"),
    list = layer.querySelector(".choices"),
    idx,
    buttons;
  const fold = (x) =>
    x
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  function update() {
    idx = 0;
    list.innerHTML = "";
    buttons = commands
      .filter(([s]) => fold(s).includes(fold(input.value)))
      .map(([s, f, k]) => {
        let b = add(list, "button", "", "<i>" + k + "</i>" + s);
        b.onclick = () => {
          close();
          f();
        };
        return b;
      });
    if (!buttons.length)
      list.textContent = t("Nenhum atalho encontrado.", "No shortcuts found.");
    select(0);
  }
  function select(n) {
    if (!buttons.length) return;
    idx = (n + buttons.length) % buttons.length;
    buttons.forEach((b, i) => b.classList.toggle("chosen", i === idx));
    buttons[idx].scrollIntoView({ block: "nearest" });
  }
  input.oninput = update;
  input.onkeydown = (e) => {
    if (e.key === "Enter") buttons[idx]?.click();
    if (["ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      select(idx + (e.key === "ArrowUp" ? -1 : 1));
    }
  };
  update();
  input.focus();
}
launch.onclick = search;
launch.setAttribute("aria-keyshortcuts", "Control+k Meta+k");
let typed = "";
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (layer.open) close();
    else if (!$("dialog[open],.pswp")) search();
    return;
  }
  if (
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    e.key.length === 1 &&
    !$("dialog[open]") &&
    !e.target.closest("input,textarea,[contenteditable]")
  ) {
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === "doug") burst(launch);
  }
});
console.info(
  t(
    "%c✦ techdoug.  Ctrl + K  ·  digite doug",
    "%c✦ techdoug.  Ctrl + K  ·  type doug",
  ),
  "color:#086bbb;font-size:18px",
);
const favicon = $('link[rel="icon"]'),
  old = favicon.href;
launch.addEventListener("click", () => {
  if (motion()) {
    favicon.href = "/assets/pixel-star.svg";
    setTimeout(() => (favicon.href = old), 1000);
  }
});
