# Portfólio · Douglas Oliveira

Meu espaço para mostrar o que construo, por onde passei e o que me move dentro e fora da tecnologia. Sou desenvolvedor full-stack com foco em back-end e IA aplicada a produtos. O site está em **[techdoug.com](https://techdoug.com/)**, também [em inglês](https://techdoug.com/en).

## Rodando localmente

Requer Node.js 22.12+ ou 24 LTS.

```sh
npm ci
npm run dev
```

Para conferir a versão de produção:

```sh
npm run check
npm run build
npm run preview
```

O build fica em `dist/`. A Vercel publica a `main` e gera uma prévia para cada branch.

## Como foi feito

- **Base:** Vite, com HTML, CSS e JavaScript puros, sem framework.
- **Dois idiomas, um arquivo:** o texto em português e em inglês fica lado a lado em `index.html`, como `[[português||English]]`. O build monta as duas páginas e para se faltar fechar uma marcação.
- **Projetos:** as telas passam dentro de um notebook, que abre conforme a página rola. No computador ele é um modelo 3D (three.js), carregado depois da página. No celular é desenhado em CSS, para pesar menos. PhotoSwipe amplia as telas.
- **Movimento:** GSAP e ScrollTrigger ligam a linha do tempo, o retrato e a flor do fim à rolagem, e Lenis suaviza a rolagem com mouse. Quem pede menos movimento no sistema vê a página parada.
- **Demonstração de IA:** as conversas são roteiros de exemplo que rodam no navegador, com dados fictícios.
- **Visitas:** contadas pela Vercel, sem cookies.

## Onde está cada parte

| Caminho                                                            | Conteúdo                                                                        |
| :----------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| `index.html`                                                       | Conteúdo e estrutura nos dois idiomas (`en.html` é só o ponto de partida)       |
| `styles/`                                                          | Um arquivo por parte da página (`header.css`, `projects.css`…), reunidos em `style.css`, e as fontes em `fonts/` |
| `scripts/main.js`                                                  | Tema, menu, galerias e cópia do e-mail                                          |
| `scripts/animations.js`, `scripts/scroll.js`                       | Entradas, linha do tempo e rolagem                                              |
| `scripts/projects.js`, `scripts/laptop3d.js`, `scripts/gallery.js` | Notebook dos projetos e telas ampliadas                                         |
| `scripts/interactions.js`                                          | Atalhos (Ctrl K), demonstração de IA e teclas das tecnologias                   |
| `scripts/petals.js`                                                | Pétalas e flor do fim da página                                                 |
| `scripts/curtain.js`, `scripts/i18n.js`                            | Abertura, troca de idioma e textos dos scripts                                  |
| `scripts/visits.js`                                                | Contagem de visitas e de cliques nos contatos                                   |
| `assets/`                                                          | Imagens e currículos, no endereço em que são publicados                         |
| `public/`                                                          | Ícones, mapa do site e as páginas antigas, que levam às seções atuais           |
| `docs/content-sources.md`                                          | De onde veio cada informação do conteúdo                                        |

Ao atualizar experiências, revise também os dois currículos em `assets/`.

## Sobre o conteúdo visual

O avatar é uma ilustração criada a partir de fotos fornecidas por mim. As telas dos projetos são das aplicações reais. A composição visual teve como referência o [portfólio de Gabriel Machado](https://devmachado.com.br/); código, conteúdo e ilustração são próprios.

Se quiser conversar sobre o projeto ou sobre desenvolvimento full-stack e IA aplicada, me encontre no [LinkedIn](https://www.linkedin.com/in/douglas-oliveira-627088188/) ou por [e-mail](mailto:doug.dev@hotmail.com).
