import { z } from "zod";
import { decision } from "./eligibility.js";
import { blank, receive, sheetSchema } from "./model.js";
import { baseMon, complete } from "./companion.js";
import { calculate } from "./stats.ts";

export const defaults = { level: 5, balance: 0, badges: "", chance: 0 };
export const samples = ["Treinador", "Pesquisador", "Explorador"].map(
  (name, i) => ({
    name,
    enabled: true,
    balance: 3000,
    bag: {
      4: [5, 3, 5][i],
      17: [3, 2, 4][i],
      18: [1, 2, 2][i],
      132: [2, 5, 3][i],
    },
  }),
);
export const kits = (c) =>
  c.allowStart === false ? [] : (c.kits ?? samples).filter((k) => k.enabled);
const money = z.number().int().min(0).max(999999999);
const rules = z.object({
  version: money,
  level: z.number().int().min(1).max(100),
  chance: z.number().min(0).max(100),
  balance: money,
  badges: z.string(),
  kit: z.string(),
  bag: z.record(z.string().regex(/^\d+$/), money.min(1)),
});
export function terms(c, kit = "") {
  const k = kits(c).find((k) => k.name === kit);
  if (kit && !k)
    throw Error("O kit foi retirado. Escolha outro na etapa Jornada.");
  check(
    kit || c.allowStart === false || !c.requireKit,
    "Escolha um kit na etapa Jornada.",
  );
  const r = { ...defaults, ...c.entry };
  check(
    new Set(
      r.badges
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    ).size <= 14,
    "Use até 14 insígnias.",
  );
  return rules.parse({
    ...r,
    version: c.version,
    balance: c.allowStart === false ? 0 : r.balance + (k?.balance || 0),
    kit,
    bag: k?.bag || {},
  });
}
const creative =
  "id name photo source gallery main square last alias birthday height weight gender outfit hometown age pronouns region city job appearance bio personality goals fears links skills notes secret extra sid initialForm nick kit".split(
    " ",
  );
const shared =
  "name age photo bio personality goals sid initialForm nick kit".split(" ");
const pick = (s, fields) =>
  Object.fromEntries(
    fields.filter((k) => Object.hasOwn(s, k)).map((k) => [k, s[k]]),
  );
export const publicReview = (a) => ({
  ...a,
  draft: pick(a.draft, shared),
  roll: undefined,
});
export const waiting = "Aguardando aprovação",
  correct = "Alterações solicitadas",
  approved = "Aprovada",
  rejected = "Recusada";
function check(ok, message = "Acesso negado") {
  if (!ok) throw Error(message);
}
export function validateChoice(d, db) {
  if (d.sid === 0 || d.sid === undefined) {
    check(!d.initialForm, "Escolha a espécie");
    return;
  }
  const r = decision(db.dex, d.sid, d.initialForm);
  check(r.allowed, r.reason);
  check(typeof (d.nick ?? "") === "string");
}
export function transition(old, q, user, c, db) {
  const { action, id, rev = 0 } = q;
  check(action === "submit" || action === "decide");
  check((old?.rev || 0) === rev, "Revisão desatualizada. Reabra a fila.");
  let a;
  if (action === "submit") {
    check(!old || (old.owner === user.id && old.status === correct));
    const d = pick(q.draft, creative);
    check(d.id === id);
    validateChoice(d, db);
    if (d.sid && !d.initialForm) d.initialForm = db.dex[d.sid].forms[0].id;
    for (const key of shared)
      if (!["sid", "initialForm"].includes(key))
        check(
          d[key] == null || typeof d[key] === "string",
          "Campo compartilhado inválido",
        );
    sheetSchema.parse({ ...blank(), ...d });
    const entry = terms(c, d.kit);
    check(
      JSON.stringify(q.entry) === JSON.stringify(entry),
      "As regras mudaram. Confira os recursos e envie novamente.",
    );
    a = {
      id,
      owner: user.id,
      status: waiting,
      draft: d,
      entry,
      roll:
        old?.roll ?? crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296,
    };
  } else {
    check(
      user.gm &&
        old?.status === waiting &&
        [approved, rejected, correct].includes(q.status),
      "Pedido indisponível",
    );
    check(
      q.status === approved || q.reason?.trim(),
      "Escreva um comentário para o jogador.",
    );
    if (q.status === approved) {
      validateChoice(old.draft, db);
      check(!changed(old, c), "As regras mudaram. Solicite nova revisão.");
    }
    a = { ...old, status: q.status };
  }
  a.rev = rev + 1;
  a.history = [
    ...(old?.history || []),
    {
      author: user.name,
      at: Date.now(),
      rev: a.rev,
      status: a.status,
      reason:
        action === "submit"
          ? ""
          : String(q.reason || "")
              .trim()
              .slice(0, 1000),
    },
  ];
  return a;
}
export function changed(a, c) {
  try {
    return JSON.stringify(terms(c, a.draft.kit)) !== JSON.stringify(a.entry);
  } catch {
    return true;
  }
}
export function grant(a) {
  const { level, balance, badges, bag, chance, version } = a.entry;
  const initial = [
    ...new Set(
      badges
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
  return {
    ...blank(),
    ...a.draft,
    balance,
    badges,
    ...(initial.length ? { honors: { Insígnia: initial } } : {}),
    bag: { ...bag },
    deferred: { level, version, shiny: a.roll * 100 < chance },
    log: ["Entrada aprovada · " + (a.draft.kit || "Sem kit")],
  };
}
export function first(s, d, db, details, rows) {
  check(s.deferred && !s.team.length && d.sid, "Escolha indisponível");
  validateChoice(d, db);
  const { version, level, shiny } = s.deferred,
    f = db.dex[d.sid].forms.find((f) => f.id === d.initialForm);
  const m = baseMon(f, d.nick, level);
  const gen = db.generations[version],
    stats = [...f.stats];
  for (const [g, i, b] of [...f.past].sort((a, b) => b[0] - a[0]))
    if (g >= gen) stats[i] = b;
  m.hp = calculate(m, stats, db.natures[m.nature], gen)[0];
  m.shiny = shiny;
  complete(
    m,
    details,
    (rows || [])
      .filter(
        ([v, id, h, l]) =>
          v === version && db.moves[id] && h === 1 && l <= level,
      )
      .sort((a, b) => a[3] - b[3]),
    db,
    version,
  );
  receive(s, m, "Parceiro inicial");
}
