// Counts visits, plus the clicks that matter (résumé, WhatsApp and e-mail), with
// Vercel Web Analytics: no cookies and nothing that identifies the visitor.
// The free plan has no custom events, so each click counts as a view of a made-up
// page, such as /clique/whatsapp, or /clique/sites/whatsapp on the page for
// business owners. Only the live site counts.
const CLICKS = {
  curriculo: 'a[href$=".pdf"]',
  whatsapp: 'a[href*="wa.me"]',
  email: 'a[href^="mailto:"], .copy-email',
};

if (location.hostname === "techdoug.com") {
  const page = location.pathname.endsWith("/sites") ? "sites/" : "";
  window.va = (...entry) => (window.vaq ??= []).push(entry);
  const script = document.createElement("script");
  script.src = "/_vercel/insights/script.js";
  document.head.append(script);
  document.addEventListener("click", ({ target }) => {
    for (const [name, selector] of Object.entries(CLICKS)) {
      const path = `/clique/${page}${name}`;
      if (target.closest(selector))
        window.va("pageview", { route: path, path });
    }
  });
}
