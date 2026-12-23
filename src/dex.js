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
// Termos de busca da mesa. O nome original permanece no catálogo.
const aliases = {
  1: "Bola Mestra",
  2: "Ultra Bola",
  3: "Grande Bola",
  4: "Poké Bola",
  5: "Bola Safári",
  6: "Bola Rede",
  7: "Bola Mergulho",
  8: "Bola Ninho",
  9: "Bola Repetição",
  10: "Bola Tempo",
  11: "Bola Luxo",
  12: "Bola Premier",
  13: "Bola Crepúsculo",
  14: "Bola Cura",
  15: "Bola Rápida",
  16: "Bola Estima",
  17: "Poção",
  18: "Antídoto",
  19: "Cura de queimadura",
  20: "Cura de congelamento",
  21: "Despertador",
  22: "Cura de paralisia",
  23: "Restauração total",
  24: "Poção Máxima",
  25: "Hiperpoção",
  26: "Superpoção",
  27: "Cura total",
  28: "Reviver",
  29: "Reviver máximo",
  30: "Água fresca",
  31: "Refrigerante",
  32: "Limonada",
  33: "Leite Moomoo",
  34: "Pó de energia",
  35: "Raiz de energia",
  36: "Pó de cura",
  37: "Erva de reviver",
  38: "Éter",
  39: "Éter máximo",
  40: "Elixir",
  41: "Elixir máximo",
  42: "Biscoito de lava",
  43: "Suco de fruta",
  44: "Cinza sagrada",
  45: "HP extra",
  46: "Proteína",
  47: "Ferro",
  48: "Carboidrato",
  49: "Cálcio",
  50: "Doce raro",
  51: "Aumento de PP",
  52: "Zinco",
  53: "PP máximo",
  57: "Ataque X",
  58: "Defesa X",
  59: "Velocidade X",
  60: "Precisão X",
  61: "Ataque Especial X",
  62: "Defesa Especial X",
  63: "Boneca Pokémon",
  76: "Super repelente",
  77: "Repelente máximo",
  78: "Corda de fuga",
  79: "Repelente",
  80: "Pedra do Sol",
  81: "Pedra da Lua",
  82: "Pedra de Fogo",
  83: "Pedra do Trovão",
  84: "Pedra da Água",
  85: "Pedra da Folha",
  86: "Cogumelo pequeno",
  87: "Cogumelo grande",
  88: "Pérola",
  89: "Pérola grande",
  90: "Poeira estelar",
  91: "Pedaço de estrela",
  92: "Pepita",
  93: "Escama de coração",
  94: "Mel",
  99: "Fóssil de raiz",
  100: "Fóssil de garra",
  101: "Fóssil hélice",
  102: "Fóssil cúpula",
  103: "Âmbar antigo",
  104: "Fóssil de armadura",
  105: "Fóssil de crânio",
  106: "Osso raro",
  107: "Pedra brilhante",
  108: "Pedra do crepúsculo",
  109: "Pedra da alvorada",
  110: "Pedra oval",
  "ice-stone": "Pedra de Gelo",
  leftovers: "Restos de comida",
  "exp-share": "Compartilhar experiência",
  "lucky-egg": "Ovo da sorte",
  "life-orb": "Orbe da vida",
  "metal-coat": "Revestimento metálico",
  "kings-rock": "Pedra do rei",
  "dragon-scale": "Escama de dragão",
  "soothe-bell": "Sino calmante",
  everstone: "Pedra eterna",
  "focus-sash": "Faixa de foco",
  "choice-scarf": "Cachecol da escolha",
  "choice-band": "Faixa da escolha",
  "choice-specs": "Óculos da escolha",
  eviolite: "Eviolita",
  "ability-capsule": "Cápsula de habilidade",
  "ability-patch": "Adesivo de habilidade",
  "bottle-cap": "Tampinha",
  "gold-bottle-cap": "Tampinha dourada",
};
export function itemName(i) {
  return (
    aliases[i.id] ||
    aliases[i.slug] ||
    i.name
      .replace(/^(.+) Berry$/, "Fruta $1")
      .replace(/^(.+) Ball$/, "Bola $1")
      .replace(/^(.+) Fossil$/, "Fóssil $1")
      .replace(/^(.+) Mint$/, "Menta $1")
      .replace(/^(.+) Feather$/, "Pena $1")
      .replace(/^(.+) Candy$/, "Doce $1")
      .replace(/^(.+) Tera Shard$/, "Fragmento Tera $1")
  );
}
export const info = [
  "Forma temporária com pedra compatível e vínculo do treinador. Rayquaza usa Dragon Ascent.",
  "Consome o uso do encontro, com cristal e golpe compatíveis.",
  "Amplia o HP por três turnos conforme o nível Dynamax.",
  "Exige o fator individual e libera a forma e o golpe G-Max por três turnos.",
  "Muda o tipo defensivo e mantém os bônus ofensivos originais. Estelar preserva os tipos defensivos.",
  "Registre com o mestre condições de clima, habilidade, fusão, Ultraexplosão ou Reversão Primitiva.",
];
