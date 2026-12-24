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
