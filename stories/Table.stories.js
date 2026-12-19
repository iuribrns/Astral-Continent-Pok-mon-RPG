import { createApp } from "vue";
import Tags from "../src/Tags.vue";
import Art from "../src/Art.vue";
import { db, load } from "../src/state";
import { renderDice } from "../tools.js";
export default {
  title: "Astral/Caderno",
  loaders: [async () => ({ catalog: await load("catalog") })],
};
export const Especie = {
  args: { id: 767, shiny: false },
  argTypes: { id: { control: { type: "number", min: 1, max: 1025, step: 1 } } },
  render: ({ id, shiny }, { loaded }) => {
    db.value = loaded.catalog;
    const f = db.value.dex[id]?.forms[0];
    const area = document.createElement("article");
    area.className = "card tile";
    area.style.width = "230px";
    if (!f) return area;
    const img = document.createElement("div"),
      t = document.createElement("div");
    img.style.width = "100%";
    createApp(Art, { f, shiny }).mount(img);
    createApp(Tags, { list: f.types }).mount(t);
    area.append(img, f.name, t);
    return area;
  },
};
export const Dados = {
  render: () => {
    const area = document.createElement("article");
    area.className = "card stack";
    renderDice(area);
    return area;
  },
};
