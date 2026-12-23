import { defineConfig } from "vite";
import { cpSync, readFileSync } from "node:fs";

// Os dois idiomas moram em index.html, lado a lado: [[português||English]].
// index.html sai em português e en.html, que é só um ponto de partida, em inglês.
const texts = /\[\[([\s\S]*?)\|\|([\s\S]*?)\]\]/g;
function translate(english) {
  const page = readFileSync("index.html", "utf8").replace(texts, (_, pt, en) =>
    (english ? en : pt).trim(),
  );
  const loose = page.search(/\[\[|\]\]/);
  if (loose !== -1)
    throw new Error(
      `index.html: falta fechar [[português||English]] perto de "${page.slice(loose, loose + 60)}"`,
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
          if (path === "/index.html") return translate(false);
          if (path === "/en.html") return translate(true);
        },
      },
      handleHotUpdate({ file, server }) {
        if (file.endsWith("/index.html"))
          server.ws.send({ type: "full-reload" });
      },
    },
    {
      // Preserve existing public asset URLs, including images selected by the gallery.
      name: "public-files",
      closeBundle() {
        cpSync("assets", "dist/assets", { recursive: true });
        for (const file of [
          "404.html",
          "about.html",
          "projects.html",
          "curriculo.html",
          "robots.txt",
          "sitemap.xml",
        ])
          cpSync(file, `dist/${file}`);
      },
    },
  ],
  build: {
    assetsDir: "bundles",
    rollupOptions: { input: { main: "index.html", english: "en.html" } },
  },
});
