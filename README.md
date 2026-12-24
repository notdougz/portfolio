# Portfólio · Douglas Oliveira

Meu espaço para mostrar o que construo, por onde passei e o que me move dentro e fora da tecnologia. Sou desenvolvedor especializado em IA: agentes, LLMs e os produtos em volta deles. O site está em **[techdoug.com](https://techdoug.com/)**, também [em inglês](https://techdoug.com/en). Para quem tem um negócio, há uma página só sobre os sites que eu faço: **[techdoug.com/sites](https://techdoug.com/sites)**.

Os projetos que aparecem nele:

- **[Meu plano cobre?](https://cobre.techdoug.com)** diz se o plano de saúde é obrigado a cobrir um procedimento, na página e dentro do Claude ([código](https://github.com/notdougz/meu-plano-cobre)).
- **[Crash Test](https://crashtest.techdoug.com)** bate em dois agentes de propósito, para mostrar por que um quebra e o outro não ([código](https://github.com/notdougz/agent-crash-test)).
- **[Flick](https://flick.techdoug.com)** treina uma rede neural no navegador para lançar um disco de frisbee ([código](https://github.com/notdougz/flick)).
- **Gestão de barbearia** foi o sistema de agenda, clientes e caixa que fiz para um cliente em 2025 ([código](https://github.com/notdougz/projeto-barbearia)).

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
- **Dois idiomas, um arquivo:** o texto em português e em inglês fica lado a lado em `index.html` e em `sites.html`, como `[[português||English]]`. O build monta as páginas dos dois idiomas e para se faltar fechar uma marcação.
- **Projetos:** as telas passam dentro de um notebook, que abre conforme a página rola. No computador ele é um modelo 3D (three.js), carregado depois da página. No celular é desenhado em CSS, para pesar menos. As setas ficam dos dois lados da tela, e PhotoSwipe amplia as imagens.
- **Movimento:** GSAP e ScrollTrigger ligam a linha do tempo, o retrato e a flor do fim à rolagem, e Lenis suaviza a rolagem com mouse. Quem pede menos movimento no sistema vê a página parada.
- **Demonstração de IA:** as conversas são roteiros de exemplo que rodam no navegador, com dados fictícios.
- **Página de sites:** a loja em pixel é desenhada num canvas pequeno, sem imagens, e mostra o nome que a pessoa escreve na placa. A rolagem leva das 18h às 23h: a loja fecha e o site continua aceso.
- **Vitrine de sites:** em `/sites`, seis sites de demonstração passam em vídeo numa vitrine acesa à noite. Foram filmados funcionando, quadro a quadro, com nomes e fotos inventados. O vídeo só é baixado quando a vitrine chega na tela, e a porta de enrolar cobre a troca de um para o outro.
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
| `sites.html`, `styles/sites.css`, `scripts/sites.js`               | Página para donos de negócio (`en/sites.html` é só o ponto de partida)          |
| `scripts/shop.js`                                                  | Desenho da loja, da rua e do relógio dessa página                               |
| `scripts/showcase.js`, `assets/demos/`                             | Vitrine dos sites de demonstração e os vídeos que passam nela                   |
| `scripts/curtain.js`, `scripts/i18n.js`                            | Abertura, troca de idioma e textos dos scripts                                  |
| `scripts/visits.js`                                                | Contagem de visitas e de cliques nos contatos                                   |
| `assets/`                                                          | Imagens e currículos, no endereço em que são publicados                         |
| `public/`                                                          | Ícones, mapa do site e as páginas antigas, que levam às seções atuais           |
| `docs/content-sources.md`                                          | De onde veio cada informação do conteúdo                                        |

Ao atualizar experiências, revise também os dois currículos em `assets/`.

## Sobre o conteúdo visual

O avatar é uma ilustração criada a partir de fotos fornecidas por mim. As telas dos projetos são das aplicações reais. A composição visual teve como referência o [portfólio de Gabriel Machado](https://devmachado.com.br/); código, conteúdo e ilustração são próprios.

Se quiser conversar sobre o projeto ou sobre IA aplicada, me encontre no [LinkedIn](https://www.linkedin.com/in/douglas-oliveira-627088188/) ou por [e-mail](mailto:doug.dev@hotmail.com).
