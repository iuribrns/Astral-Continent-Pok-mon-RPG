import "@fontsource-variable/nunito";
import "@fontsource/press-start-2p";
import "./style.css";
import "./scene";
import {
  createIcons,
  Orbit,
  Compass,
  Contact,
  VolumeX,
  Volume2,
  ArrowRight,
  Map as Atlas,
  BookOpen,
  NotebookPen,
  Dices,
  ArrowUpRight,
} from "lucide";
const icons = {
  Orbit,
  Compass,
  Contact,
  VolumeX,
  Volume2,
  ArrowRight,
  Map: Atlas,
  BookOpen,
  NotebookPen,
  Dices,
  ArrowUpRight,
};
const $ = (s) => document.querySelector(s);
const pages = ["Atlas", "Pokédex", "Diário", "Rolador de dados", "Minha ficha"];
const fields = [
  ["Locais e rotas"],
  ["Espécies, tipos e descobertas"],
  ["Notas da sessão"],
  [],
  ["Treinador", "Equipe Pokémon", "Inventário e atributos"],
];
const cards = ["map", "book-open", "notebook-pen", "dices"];
$("#cards").innerHTML = cards
  .map(
    (icon, i) =>
      `<button data-page="${i}"><i data-lucide="${icon}"></i><i data-lucide="arrow-up-right"></i><b>${pages[i]}</b>${["Regiões e cidades", "Registre seus encontros", "Anotações da jornada", "Faça seus testes"][i]}</button>`,
  )
  .join("");
createIcons({ icons });
const modal = $("dialog"),
  body = $("#body");
$("#close").onclick = () => modal.close();
document.querySelectorAll("[data-page]").forEach(
  (btn) =>
    (btn.onclick = () => {
      const i = Number(btn.dataset.page);
      $("#title").textContent = pages[i];
      body.replaceChildren();
      if (i === 3) {
        body.innerHTML =
          '<p>Escolha um dado para rolar.</p><output aria-live="polite"></output>';
        for (let n of [4, 6, 8, 10, 12, 20, 100]) {
          let die = document.createElement("button");
          die.className = "outline";
          die.textContent = "d" + n;
          die.onclick = () =>
            ($("output").textContent =
              "d" + n + " → " + (1 + Math.floor(Math.random() * n)));
          body.append(die);
        }
      } else {
        const status = document.createElement("p");
        status.textContent = "Alterações salvas apenas neste navegador.";
        for (let name of fields[i]) {
          let label = document.createElement("label"),
            input = document.createElement(
              name === "Treinador" ? "input" : "textarea",
            );
          label.textContent = name;
          let key = "astral:" + name;
          input.value =
            localStorage.getItem(key) ??
            (i === 0
              ? "Vila Aurora — ponto de partida dos treinadores.\n\nLago Estelar — siga a margem leste até o cais.\n\nCastelo Astral — as torres guardam o antigo observatório."
              : "");
          input.oninput = () => {
            try {
              localStorage.setItem(key, input.value);
            } catch {
              status.textContent = "Não foi possível salvar neste navegador.";
            }
          };
          label.append(input);
          body.append(label);
        }
        body.append(status);
      }
      modal.showModal();
    }),
);
let ctx, timer;
$("#sound").onclick = async () => {
  if (timer) {
    clearInterval(timer);
    timer = null;
    await ctx.close();
  } else {
    ctx = new AudioContext();
    let k = 0;
    function note() {
      let o = ctx.createOscillator(),
        g = ctx.createGain(),
        t = ctx.currentTime;
      o.frequency.value = [196, 294, 370, 440, 247, 330, 392, 494][k++ % 8];
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.046, t + 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 5);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(t + 5);
    }
    note();
    timer = setInterval(note, 1050);
  }
  $("#sound").setAttribute("aria-pressed", !!timer);
  $("#sound").innerHTML =
    '<i data-lucide="' + (timer ? "volume-2" : "volume-x") + '"></i>';
  createIcons({ icons });
};
