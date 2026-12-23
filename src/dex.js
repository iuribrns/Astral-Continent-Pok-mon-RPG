import { reactive } from "vue";
import { db, pretty, types } from "./state";
export const defaults = () => ({
  q: "",
  gen: 0,
  type: 0,
  second: 0,
  form: "",
  ability: 0,
  move: 0,
  evo: 0,
  special: "",
  state: -1,
  fav: false,
  limit: 30,
});
export const filters = reactive({
  ...defaults(),
  kind: "dex",
  personal: false,
  open: false,
});
export const methods = [
  "",
  "Nível",
  "Reprodução",
  "Tutor",
  "Máquina",
  "Evento Stadium",
  "Reprodução · Light Ball",
  "Purificação Colosseum",
  "Shadow XD",
  "Purificação XD",
  "Mudança de forma",
  "Zygarde Cube",
  "Treino",
  "Lembrar",
];
export function requirements(r) {
  const d = db.value;
  const maps = {
    trigger_item_id: "Usar",
    held_item_id: "Segurar",
    minimum_level: "Nível",
    minimum_happiness: "Amizade",
    minimum_beauty: "Beleza",
    minimum_affection: "Afeição",
    minimum_steps: "Passos",
    minimum_damage_taken: "Dano",
    minimum_move_count: "Usos",
    percentage_chance: "Chance %",
  };
  const out = [
    ["", "Subir de nível", "Troca", "Usar item"][r.evolution_trigger_id] ||
      pretty(d.triggers[r.evolution_trigger_id]),
  ];
  for (const [key, v] of Object.entries(r)) {
    if (key.endsWith("item_id")) out.push(maps[key] + " " + d.items[v]?.name);
    else if (maps[key]) out.push(maps[key] + " " + v);
    else if (key.endsWith("type_id"))
      out.push(
        (key === "party_type_id" ? "Tipo na equipe " : "Tipo do golpe ") +
          types[v],
      );
    else if (key.endsWith("species_id"))
      out.push(
        (key === "party_species_id" ? "Na equipe " : "Trocar por ") +
          d.dex[v]?.name,
      );
    else if (key.endsWith("move_id"))
      out.push(
        (key === "used_move_id" ? "Usar " : "Conhecer ") + d.moves[v]?.name,
      );
    else if (key === "location_id") out.push(pretty(d.locations[v]));
    else if (key === "region_id") out.push(pretty(d.regions[v]));
    else if (key === "gender_id") out.push(v === 1 ? "Fêmea" : "Macho");
    else if (key === "relative_physical_stats")
      out.push(["Atq < Def", "Atq = Def", "Atq > Def"][v + 1]);
    else if (key === "time_of_day")
      out.push({ day: "Dia", night: "Noite", dusk: "Crepúsculo" }[v] || v);
    else if (key !== "evolution_trigger_id" && key !== "version_group_id")
      out.push(key.replaceAll("_", " ") + " " + v);
  }
  return out.join(" · ");
}
export function pocket(i) {
  return (
    {
      10: "Evolução",
      24: "Tesouros",
      44: "Mega Pedras",
      46: "Cristais Z",
      51: "Ingredientes",
      53: "Ingredientes",
      54: "Materiais",
      52: "Fragmentos Tera",
      12: "Equipáveis",
      49: "Recursos especiais",
    }[i.category] ||
    (i.slug.includes("fossil")
      ? "Fósseis"
      : [
          "",
          "Outros",
          "Medicamentos",
          "Poké Bolas",
          "Máquinas",
          "Frutas",
          "Cartas",
          "Batalha",
          "Itens-chave",
        ][db.value.cats[i.category]?.pocket_id]) ||
    "Outros"
  );
}
const aliases = {
  17: "Poção",
  18: "Antídoto",
  132: "Fruta Oran",
  24: "Poção Máxima",
  25: "Hiperpoção",
  26: "Superpoção",
  4: "Poké Bola",
  28: "Reviver",
};
export const itemName = (i) => aliases[i.id] || i.name;
export const info = [
  "Forma temporária com pedra compatível e vínculo do treinador. Rayquaza usa Dragon Ascent.",
  "Consome o uso do encontro, com cristal e golpe compatíveis.",
  "Amplia o HP por três turnos conforme o nível Dynamax.",
  "Exige o fator individual e libera a forma e o golpe G-Max por três turnos.",
  "Muda o tipo defensivo e mantém os bônus ofensivos originais. Estelar preserva os tipos defensivos.",
  "Registre com o mestre condições de clima, habilidade, fusão, Ultraexplosão ou Reversão Primitiva.",
];
