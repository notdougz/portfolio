import { defineConfig } from "vite";
import { cpSync, readFileSync } from "node:fs";

// Os dois idiomas moram no mesmo arquivo, lado a lado: [[português||English]].
// index.html e sites.html saem em português; en.html e en/sites.html, que são só um
// ponto de partida, saem em inglês.
const texts = /\[\[([\s\S]*?)\|\|([\s\S]*?)\]\]/g;
const pages = {
  "/index.html": ["index.html", false],
  "/en.html": ["index.html", true],
  "/sites.html": ["sites.html", false],
  "/en/sites.html": ["sites.html", true],
};
function translate(file, english) {
  const page = readFileSync(file, "utf8").replace(texts, (_, pt, en) =>
    (english ? en : pt).trim(),
  );
  const loose = page.search(/\[\[|\]\]/);
  if (loose !== -1)
    throw new Error(
      `${file}: falta fechar [[português||English]] perto de "${page.slice(loose, loose + 60)}"`,
    );
  return page;
}

export default defineConfig({
  plugins: [
    {
      name: "two-languages",
      transformIndexHtml: {
        order: "pre",
        handler(html, { path }) {
          if (pages[path]) return translate(...pages[path]);
        },
      },
      handleHotUpdate({ file, server }) {
        if (/\/(index|sites)\.html$/.test(file))
          server.ws.send({ type: "full-reload" });
      },
    },
    {
      // Preserve existing public asset URLs, including images selected by the gallery.
      name: "public-files",
      closeBundle() {
        cpSync("assets", "dist/assets", { recursive: true });
      },
    },
  ],
  build: {
    assetsDir: "bundles",
    rollupOptions: {
      input: {
        main: "index.html",
        english: "en.html",
        sites: "sites.html",
        sitesEnglish: "en/sites.html",
        notFound: "404.html",
      },
    },
  },
});
