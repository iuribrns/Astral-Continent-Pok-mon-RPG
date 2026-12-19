import "./theme.js";
import "./scene";
import { animate } from "motion/mini";
import { renderDice, renderCards, pages } from "./tools.js";
import {
  createIcons,
  Orbit,
  Compass,
  Contact,
  VolumeX,
  Volume2,
  ArrowRight,
} from "lucide";
const icons = { Orbit, Compass, Contact, VolumeX, Volume2, ArrowRight };
const $ = (s) => document.querySelector(s);
const fields = [
  ["Locais e rotas"],
  ["Espécies, tipos e descobertas"],
  ["Notas da sessão"],
  [],
  ["Treinador", "Equipe Pokémon", "Inventário e atributos"],
];
createIcons({ icons });
renderCards($("#cards"));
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
        renderDice(body);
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
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        animate(
          modal,
          { opacity: [0, 1], transform: ["translateY(10px)", "translateY(0)"] },
          { duration: 0.18, ease: "easeOut" },
        );
      }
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
  createIcons({ root: $("#sound"), icons });
};
