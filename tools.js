import {
  createIcons,
  Map as Atlas,
  BookOpen,
  NotebookPen,
  Dices,
  ArrowUpRight,
} from "lucide";

export const pages = [
  "Atlas",
  "Pokédex",
  "Diário",
  "Rolador de dados",
  "Minha ficha",
];
const cards = [
  ["map", "Regiões e cidades"],
  ["book-open", "Registre seus encontros"],
  ["notebook-pen", "Anotações da jornada"],
  ["dices", "Faça seus testes"],
];

export function renderCards(root) {
  root.id = "cards";
  root.className =
    "grid grid-cols-2 gap-2.5 min-[601px]:gap-[18px] min-[901px]:grid-cols-4";
  root.innerHTML = cards
    .map(
      ([icon, description], i) =>
        `<button class="motion-safe:transition motion-safe:hover:-translate-y-1" data-page="${i}"><i data-lucide="${icon}"></i><i data-lucide="arrow-up-right"></i><b>${pages[i]}</b>${description}</button>`,
    )
    .join("");
  createIcons({
    root,
    icons: { Map: Atlas, BookOpen, NotebookPen, Dices, ArrowUpRight },
  });
}

export function renderDice(root) {
  root.innerHTML =
    '<p>Escolha um dado para rolar.</p><output aria-live="polite"></output>';
  const output = root.querySelector("output");
  for (const n of [4, 6, 8, 10, 12, 20, 100]) {
    const die = document.createElement("button");
    die.className = "outline";
    die.textContent = "d" + n;
    die.onclick = () =>
      (output.textContent =
        "d" + n + " → " + (1 + Math.floor(Math.random() * n)));
    root.append(die);
  }
}
