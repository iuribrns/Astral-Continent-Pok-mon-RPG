import { renderCards, renderDice } from "../tools.js";

export default { title: "Astral/Ferramentas da mesa" };

export const Atalhos = {
  render: () => {
    const area = document.createElement("article");
    area.innerHTML = "<h2>Ferramentas da mesa</h2><div></div>";
    renderCards(area.querySelector("div"));
    return area;
  },
};
export const Dados = {
  render: () => {
    const dialog = document.createElement("dialog");
    dialog.open = true;
    dialog.setAttribute("aria-label", "Rolador de dados");
    renderDice(dialog);
    return dialog;
  },
};
