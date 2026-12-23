import { complete } from "./companion";
import { makeMon, detail, version, db, stats, form } from "./state";
export async function learnset(m) {
  const rows = await detail("learn", form(m.sid, m.fid).pid, 12);
  return (rows || [])
    .filter(
      ([v, id, h, l]) =>
        v === version.value && db.value.moves[id] && (h !== 1 || l <= m.level),
    )
    .sort((a, b) => a[2] - b[2] || a[3] - b[3]);
}
export async function prepare(...args) {
  const m = makeMon(...args);
  const [d, rows] = await Promise.all([
    detail("species", m.sid, 25),
    learnset(m),
  ]);
  return complete(m, d, rows, db.value, version.value);
}
const natureNames =
  "Forte Ousada Modesta Calma Tímida Solitária Dócil Suave Gentil Apressada Firme Travessa Envergonhada Cuidadosa Precipitada Alegre Leviana Relaxada Excêntrica Ingênua Corajosa Tranquila Quieta Atrevida Séria".split(
    " ",
  );
export function nature(n) {
  const a = n.increased_stat_id,
    b = n.decreased_stat_id;
  return (
    natureNames[n.id - 1] +
    " (" +
    n.identifier +
    ") · " +
    (a === b ? "neutra" : "↑ " + stats[a - 1] + " ↓ " + stats[b - 1])
  );
}
export const bonds = [
  "Desconfiança",
  "Familiaridade",
  "Companheirismo",
  "Amizade",
  "Lealdade",
  "Laço inquebrável",
];
