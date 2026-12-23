export const pseudo = [147, 246, 371, 374, 443, 633, 704, 782, 885, 996];
export const starters = [
  1, 4, 7, 152, 155, 158, 252, 255, 258, 387, 390, 393, 495, 498, 501, 650, 653,
  656, 722, 725, 728, 810, 813, 816, 906, 909, 912,
];
export const regional = (f) =>
  f.slug.match(/-(alola|galar|hisui|paldea)\b/)?.[1];
export const formName = (f) =>
  regional(f)
    ? f.name.replace(/^(Alolan|Galarian|Hisuian|Paldean) /, "") +
      " de " +
      { alola: "Alola", galar: "Galar", hisui: "Hisui", paldea: "Paldea" }[
        regional(f)
      ] +
      " · " +
      f.slug
    : f.name;
export function decision(dex, id, fid, context = "initial") {
  const deny = (reason, root) => ({ allowed: false, reason, root });
  const pending = deny("Dados em verificação");
  const s = dex[id];
  if (!s || s.id !== id || !s.forms?.length) return pending;
  const f = fid == null ? s.forms[0] : s.forms.find((x) => x.id === fid);
  if (!f || f.sid !== id) return deny("Forma incompatível com a espécie");
  if (context === "campaign")
    return { allowed: true, reason: "Catálogo nacional" };
  let x = s;
  const seen = new Set();
  while (x) {
    if (
      !x.chain ||
      x.chain !== s.chain ||
      seen.has(x.id) ||
      [x.baby, x.legend, x.myth].some((a) => ![0, 1].includes(a))
    )
      return pending;
    seen.add(x.id);
    if (x.prev === "") break;
    x = dex[x.prev];
  }
  if (!x) return pending;
  const root = x.id;
  if (pseudo.includes(root)) return deny("Família de pseudolendários", root);
  if ((id >= 793 && id <= 799) || (id >= 803 && id <= 806))
    return deny("Ultra Beast", root);
  if (
    (id >= 984 && id <= 995) ||
    (id >= 1005 && id <= 1010) ||
    (id >= 1020 && id <= 1023)
  )
    return deny("Pokémon Paradoxo", root);
  if (s.legend || x.legend) return deny("Pokémon lendário", root);
  if (s.myth || x.myth) return deny("Pokémon mítico", root);
  if (id !== root) return deny("Já possui pré-evolução", root);
  if (f.battle == null || f.mega == null || !f.slug) return pending;
  if (
    f.battle ||
    f.mega ||
    /gmax|totem|busted|eternamax|^minior-(?!.*meteor)/.test(f.slug)
  )
    return deny("Forma especial de batalha", root);
  return { allowed: true, reason: s.baby ? "Bebê" : "Primeiro estágio", root };
}
export function indexOfPartners(dex) {
  const all = Object.values(dex),
    parents = new Set(all.map((s) => s.prev));
  return all.map((s) => {
    const result = decision(dex, s.id);
    const forms = s.forms
      .filter((f) => decision(dex, s.id, f.id).allowed)
      .map(({ id, slug }) => ({ id, slug }));
    const single = !parents.has(s.id) && !s.prev;
    return {
      id: s.id,
      name: s.name,
      ...result,
      reason: result.allowed && single ? "Estágio único" : result.reason,
      single,
      baby: !!s.baby,
      traditional: starters.includes(s.id),
      forms,
    };
  });
}
