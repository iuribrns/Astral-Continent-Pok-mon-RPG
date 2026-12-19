export const actions = [
  "Cadastrar Pokémon",
  "Saldo",
  "Acrescentar itens",
  "Atributos",
  "Nível",
  "Evoluir",
  "Trocas",
  "Consultar Nacional",
  "Ver fichas compartilhadas",
  "Importar ficha",
];
export const rule = (c, id, key) =>
  c.permissions?.[id]?.[key] ||
  c.permissions?.all?.[key] ||
  (key === "Ver fichas compartilhadas" ? "Bloqueado" : "Livre");
export function changes(old, s) {
  const keys = new Set();
  for (const power of s.spent) if (!old?.spent.includes(power)) keys.add(power);
  if ((old?.balance || 0) !== s.balance) keys.add("Saldo");
  if (Object.entries(s.bag).some(([k, v]) => v > (old?.bag[k] || 0)))
    keys.add("Acrescentar itens");
  for (const m of s.team) {
    const a = old?.team.find((a) => a.id === m.id);
    if (!a) keys.add("Cadastrar Pokémon");
    else {
      if (a.level !== m.level || a.xp !== m.xp) keys.add("Nível");
      if (a.sid !== m.sid || a.fid !== m.fid) keys.add("Evoluir");
      if (
        ["iv", "ev", "nature", "manual", "mod", "ability", "friend"].some(
          (k) => JSON.stringify(m[k]) !== JSON.stringify(a[k]),
        )
      )
        keys.add("Atributos");
    }
    if (m.temp && (!a?.temp || a.temp.name !== m.temp.name))
      keys.add(m.temp.name);
  }
  return [...keys];
}
