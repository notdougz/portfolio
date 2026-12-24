const english = document.documentElement.lang === "en";
const messages = {
  Copiar: "Copy",
  "Fechar galeria": "Close gallery",
  "Ampliar ou reduzir imagem": "Zoom in or out",
  "Imagem anterior": "Previous image",
  "Próxima imagem": "Next image",
  "Não foi possível carregar a imagem.": "The image could not be loaded.",
  "Ver código no GitHub ↗︎": "View source on GitHub ↗︎",
  "Abrir menu": "Open menu",
  "Fechar menu": "Close menu",
  "Ativar tema claro": "Switch to light theme",
  "Ativar tema escuro": "Switch to dark theme",
  "Pergunta do dia a dia, resposta da lista oficial":
    "An everyday question, answered from the official list",
  "Quando depende de regra, o carimbo diz qual":
    "When a rule applies, the stamp says which one",
  "A regra riscada no PDF e o que cada degrau da busca ganhou":
    "The rule struck out in the PDF, and what each step added to the search",
  "As 251 perguntas das provas, com os erros à mostra":
    "All 251 exam questions, mistakes included",
  "Os dois agentes na mesma batida": "Both agents in the same crash",
  "Um ponto para cada uma das 10 mil batidas":
    "One dot for each of the 10,000 crashes",
  "As proteções, tiradas uma a uma": "The safeguards, removed one by one",
  "Os discos aprendendo a chegar no alvo":
    "The discs learning to reach the target",
  "A sua vez de lançar": "Your turn to throw",
  "O que a rede acerta a cada rodada": "How the network improves each round",
  "Gestão de barbearia": "Barbershop management",
  "Agenda do dia": "The day's schedule",
  "Calendário de agendamentos": "Appointment calendar",
  "Gestão de clientes": "Customer management",
  "Gestão de serviços": "Service management",
  "Painel financeiro": "Financial dashboard",
  "Aviso de chegada por SMS": "Arrival notice by SMS",
  "Interface no celular": "Mobile interface",
  "Copiado ✓": "Copied ✓",
  "E-mail copiado para a área de transferência.": "Email copied to clipboard.",
  "Selecione e copie: doug.dev@hotmail.com":
    "Select and copy: doug.dev@hotmail.com",
};
export const t = (text) => (english ? messages[text] || text : text);
