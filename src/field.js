import { reactive } from "vue";
import { app, gm, db, scope, sheet } from "./state";
import { rule } from "./policy";
import { effects } from "./effects";
const memory = new Map();
export function fieldState(area, guest, initial) {
  const key = scope() + ":" + (guest ? "guest" : sheet.value?.id) + ":" + area;
  if (!memory.has(key)) memory.set(key, reactive(initial()));
  return memory.get(key);
}
export const canAbility = () =>
  gm.value || rule(app.config, app.user?.id, "Atributos") !== "Bloqueado";
export const effect = (id) =>
  effects[id] ||
  db.value.abilities[id]?.summary ||
  "Efeito sem descrição na fonte.";
export const uses = [
  "",
  "Contável",
  "Consumível",
  "Fora de batalha",
  "Em batalha",
  "Equipável",
  "Equipado · passivo",
  "Equipado · ativo",
  "Subsolo",
];
export function quantities(s, id) {
  const equipped = s?.team.filter((m) => m.item === id) || [],
    bag = s?.bag[id] || 0;
  return { equipped, bag, total: bag + equipped.length };
}
