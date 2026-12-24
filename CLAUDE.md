# Portfólio techdoug.com

Site pessoal em Vite, com HTML, CSS e JavaScript puros. Merge na `main` publica em produção: só com o ok do Doug para aquele PR.

O Doug define objetivo, limites e aceite. O caminho é de quem implementa.

## Aceite

- `npm run check` e `npm run build` passam, uma vez no fim.
- Mudança de conteúdo vale nos dois idiomas. Eles ficam lado a lado em `index.html`, como `[[português||English]]`; o `en.html` é montado no build.
- Mudança visual conferida em 1366 e 390 de largura, nos temas claro e escuro.
- Animação fluida, sem atrapalhar a leitura e respeitando `prefers-reduced-motion`.

## Cuidados

- Script novo em `scripts/` precisa entrar na lista de `npm run check`, no `package.json`.
- `npm run format` reescreve os HTML inteiros. Não rode em PR pequeno.
- Commits e PRs em português.
