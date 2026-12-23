import { uid } from "./model.js";
import { baseMon, complete } from "./companion.js";
import { decision, pseudo } from "./eligibility.js";
import { calculate } from "./stats.ts";
export const tiers = [
  "Comum",
  "Incomum",
  "Raro",
  "Muito raro",
  "Pseudolendário",
];
export const examples = {
  "Caverna rochosa": [41, 74, 95, 447, 443],
  "Floresta úmida": [10, 285, 123, 214, 704],
  "Bosque nas copas": [163, 190, 587, 566],
  "Praia de pedras": [278, 767, 222, 131],
  "Ruínas metálicas": [81, 599, 436, 479, 374],
};
export function sample(name) {
  return {
    id: uid(),
    name,
    biome: name,
    min: 5,
    max: 10,
    period: "Dia",
    weather: "Limpo",
    progress: 0,
    chance: 0.0244,
    bands: [15, 23, 27],
    tracks: true,
    enabled: false,
    rows: examples[name].map((sid, tier) => ({
      sid,
      tier,
      weight: 1,
      weather: sid === 704 ? "Chuva" : "",
      trait: [
        "marcas no solo",
        "perto da água",
        "cortes nas folhas",
        "nas sombras",
        "",
      ][tier],
    })),
  };
}
function check(v, msg = "Operação indisponível") {
  if (!v) throw Error(msg);
}
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
export function effective(a, db) {
  const [c, u, r] = a.bands || [15, 23, 27];
  check(
    integer(c, 1, 26) && integer(u, c + 1, 27) && integer(r, u + 1, 28),
    "Os limites de faixa precisam crescer de 1 a 28.",
  );
  check(
    a.name?.trim() &&
      integer(a.min, 1, 100) &&
      integer(a.max, a.min, 100) &&
      Number.isFinite(a.chance) &&
      a.chance >= 0 &&
      a.chance <= 100 &&
      integer(a.progress, 0, 99999),
    "Confira o nome, os níveis, o brilho e a progressão",
  );
  const rows = [];
  for (const r of a.rows) {
    check(
      integer(r.weight, 1, 100000) && integer(r.tier, 0, 4),
      "Use pesos inteiros de 1 a 100000 e uma raridade válida",
    );
    const s = db.dex[r.sid],
      f = r.fid ? s?.forms.find((f) => f.id === r.fid) : s?.forms[0],
      d = decision(db.dex, r.sid, f?.id);
    check(
      f &&
        !f.battle &&
        !f.mega &&
        (d.allowed ||
          d.reason === "Já possui pré-evolução" ||
          pseudo.includes(d.root)) &&
        pseudo.includes(d.root) === (r.tier === 4),
      "Confira espécie, forma e faixa de " + (s?.name || r.sid),
    );
    const min = Math.max(a.min, r.min || 1),
      max = Math.min(a.max, r.max || 100);
    if (
      min > max ||
      (r.weather && r.weather !== a.weather) ||
      (r.period && r.period !== a.period) ||
      r.progress > a.progress
    )
      continue;
    check(integer(min, 1, 100) && integer(max, min, 100), "Níveis inválidos");
    rows.push({ ...r, min, max, fid: f.id });
  }
  for (let i = 0; i < 4; i++)
    check(
      rows.some((r) => r.tier === i),
      "Falta candidato na faixa " + tiers[i],
    );
  return rows;
}
export function randomInt(n) {
  check(integer(n, 1, 2 ** 32));
  let x;
  do {
    x = crypto.getRandomValues(new Uint32Array(1))[0];
  } while (x >= Math.floor(2 ** 32 / n) * n);
  return x % n;
}
export function draw(
  rows,
  face,
  hint = "",
  rng = randomInt,
  bands = [15, 23, 27],
) {
  check(integer(face, 1, 30), "Escolha uma face inteira de 1 a 30");
  const tier =
    face <= bands[0]
      ? 0
      : face <= bands[1]
        ? 1
        : face <= bands[2]
          ? 2
          : face === 30 && rows.some((r) => r.tier === 4) && rng(2)
            ? 4
            : 3;
  const group = rows.filter((r) => r.tier === tier);
  const match = (r) => r.trait === hint;
  const spent = !!hint && group.some(match) && !group.every(match);
  const weights = group.map((r) => r.weight * (spent && match(r) ? 2 : 1));
  let index = rng(weights.reduce((a, b) => a + b, 0));
  const row = group.find((_, i) => (index -= weights[i]) < 0);
  return { face, tier, hint, spent, weights, row };
}
function generate(e, db) {
  const { row: r } = e.result,
    a = e.expedition,
    f = db.dex[r.sid].forms.find((f) => f.id === r.fid);
  const m = baseMon(f, "", r.min + randomInt(r.max - r.min + 1), "Exploração");
  const learn = (db.wildMoves[f.pid] || [])
    .filter(([l]) => l <= m.level)
    .sort(([a], [b]) => a - b)
    .map(([l, id]) => [a.version, id, 1, l]);
  complete(m, db.wildSpecies[r.sid], learn, db, a.version);
  const gender = db.wildSpecies[r.sid].gender;
  m.sex =
    gender === -1 ? "Sem gênero" : randomInt(8) < gender ? "Fêmea" : "Macho";
  m.behavior = ["Agressivo", "Assustado", "Curioso", "Dormindo", "Territorial"][
    randomInt(5)
  ];
  m.shiny = randomInt(1000000) < Math.round(a.chance * 10000);
  m.iv = m.iv.map(() => randomInt(32));
  m.nature = randomInt(25) + 1;
  const options = f.abilities.filter(([, hidden]) => !hidden);
  if (options.length) m.ability = options[randomInt(options.length)][0];
  const stats = [...f.stats],
    gen = db.generations[a.version];
  for (const [g, i, b] of [...f.past].sort((a, b) => b[0] - a[0]))
    if (g >= gen) stats[i] = b;
  m.hp = calculate(m, stats, db.natures[m.nature], gen)[0];
  return m;
}
const roster = (t) => [...t.ids, ...t.reserves];
function validate(t, s, limit) {
  check(
    t &&
      Array.isArray(t.ids) &&
      Array.isArray(t.reserves) &&
      t.ids.length > 0 &&
      roster(t).length <= limit,
    "Confira as vagas da equipe de " + s.name,
  );
  const all = roster(t);
  check(
    new Set(all).size === all.length &&
      all.every((id) => s.team.some((m) => m.id === id)),
    "Exemplar repetido ou fora da Bolsa",
  );
}
export function locks(w, sheets) {
  const slots = new Map();
  for (const e of w.encounters || [])
    if (e.plan?.locked && !e.closed) {
      for (const person of e.targets) {
        const s = sheets.find((x) => x.id === person),
          t = e.plan.teams[person];
        check(s, "Personagem em batalha");
        validate(t, s, e.plan.limit);
        roster(t).forEach((id, i) => {
          check(!slots.has(id), "Pokémon já está em outra batalha");
          slots.set(id, [e.id, person, i, id]);
        });
      }
    }
  return slots;
}
export function publicPlan(w, e, id) {
  if (!e.plan) return {};
  const a = e.expedition,
    t = a?.tracks && w.traces?.[a.key];
  return {
    area: e.area,
    plan: {
      limit: e.plan.limit,
      locked: e.plan.locked,
      team: e.plan.teams[id],
    },
    marks: t ? t.count : null,
    hints: t?.count === 3 && !e.result ? a.hints : [],
    indication: t?.last,
  };
}
export function finish(w, e, q) {
  const a = e.expedition;
  e.outcome = e.winner
    ? "Captura"
    : q.dismiss || !e.full
      ? "Dispensado"
      : "Concluído";
  if (
    !a?.tracks ||
    e.result?.tier !== 0 ||
    e.outcome === "Dispensado" ||
    e.awarded
  )
    return;
  const t = w.traces[a.key];
  t.count = Math.min(3, t.count + 1);
  t.last = String(q.indication || "Pegadas recentes");
  t.history.push({ id: e.id, count: t.count, description: t.last });
  e.awarded = true;
}
export const ops = [
  "expedition",
  "plan",
  "formation",
  "lock",
  "reopen",
  "exploreRoll",
  "amendWild",
];
export function expedition({
  w,
  sheets,
  e,
  q,
  actor,
  db,
  targets,
  owner,
  now,
  send,
}) {
  const { op, id } = q;
  if (op === "formation") {
    const s = owner();
    check(
      e?.plan && !e.plan.locked && e.targets.includes(s.id),
      "Formação indisponível",
    );
    const teams = e.plan.teams,
      rev = teams[s.id]?.rev || 0;
    check((q.rev || 0) === rev, "Formação alterada. Reabra a última seleção.");
    const t = { ids: q.ids, reserves: q.reserves || [], rev: rev + 1 };
    if (q.order) {
      check(
        Array.isArray(q.order) &&
          q.order.length <= 6 &&
          JSON.stringify(q.order.filter((k) => !t.reserves.includes(k))) ===
            JSON.stringify(t.ids) &&
          JSON.stringify(q.order.filter((k) => t.reserves.includes(k))) ===
            JSON.stringify(t.reserves),
      );
      t.order = q.order;
    }
    validate(t, s, e.plan.limit);
    const active = locks(w, sheets);
    check(!roster(t).some((id) => active.has(id)), "Exemplar em outra batalha");
    teams[s.id] = t;
    s.lastFormation = t;
    return;
  }
  check(actor.gm);
  if (op === "expedition" || op === "plan") {
    check(
      targets.length && integer(q.limit, 1, 6),
      "Selecione os participantes e o limite de 1 a 6",
    );
    if (op === "expedition") {
      check(
        typeof id === "string" && id && !w.encounters.some((x) => x.id === id),
        "Tentativa já registrada",
      );
      const place = w.entries.find(
        (x) => x.id === q.place && x.kind === "Local" && !x.archived,
      );
      const a = place?.areas?.find((x) => x.id === q.area && x.enabled);
      check(a, "Selecione uma área habilitada");
      check(q.revision === place.rev, "Confira a tabela atualizada");
      const rows = effective(a, db);
      const key = JSON.stringify([
        place.id,
        a.id,
        ...targets.map((s) => s.id).sort(),
      ]);
      const hints = [
        ...new Set(rows.map((r) => r.trait).filter(Boolean)),
      ].slice(0, 2);
      const frozen = {
        ...a,
        key,
        hints,
        rows,
        version: db.version,
        revision: place.rev,
      };
      e = {
        id,
        expedition: JSON.parse(JSON.stringify(frozen)),
        area: [place.region, place.title, a.name, a.weather, a.period]
          .filter(Boolean)
          .join(" · "),
        turn: 1,
        log: [],
        clue: "",
        ...now,
      };
      if (a.tracks) (w.traces ??= {})[key] ??= { count: 0, history: [] };
      w.encounters.unshift(e);
    } else {
      check(e && !e.plan && !e.full && e.turn === 1);
      e.area = String(q.area || "Encontro narrativo");
    }
    e.targets = targets.map((s) => s.id);
    e.plan = { limit: q.limit, teams: {}, locked: false };
    for (const s of targets) send(s, "Montar equipe", e.area);
    return;
  }
  check(e?.plan);
  if (op === "amendWild") {
    check(
      e.mon &&
        !e.revealed &&
        q.reason?.trim() &&
        q.revision === (e.corrections?.length || 0),
      "Antes da revelação, informe o motivo e confira a prévia.",
    );
    const { nick, behavior, ability, item, clue } = q;
    check(
      db.dex[e.mon.sid].forms
        .find((f) => f.id === e.mon.fid)
        .abilities.some(([id]) => id === ability) &&
        (!item || db.items[item]),
    );
    check(
      [nick, behavior, clue, q.reason].every(
        (s) => typeof s === "string" && s.length <= 500,
      ),
    );
    (e.corrections ??= []).push({
      author: actor.name,
      time: new Date().toISOString(),
      reason: q.reason,
      previous: {
        nick: e.mon.nick,
        behavior: e.mon.behavior,
        ability: e.mon.ability,
        item: e.mon.item,
        clue: e.clue,
      },
    });
    Object.assign(e.mon, { nick, behavior, ability, item });
    e.clue = clue;
  } else if (op === "lock") {
    check(!e.plan.locked);
    e.plan.locked = true;
    locks(w, sheets);
  } else if (op === "reopen") {
    check(e.plan.locked);
    e.plan.locked = false;
  } else {
    const a = e.expedition;
    check(a);
    if (e.result) return;
    const t = a.tracks && w.traces[a.key];
    if (q.hint)
      check(t?.count === 3 && a.hints.includes(q.hint), "Pista indisponível");
    const physical = q.face !== undefined;
    e.result = {
      ...draw(
        a.rows,
        physical ? q.face : randomInt(30) + 1,
        q.hint,
        randomInt,
        a.bands,
      ),
      source: physical ? "Dado físico" : "Digital",
      author: actor.name,
      time: new Date().toISOString(),
    };
    e.mon = generate(e, db);
    if (e.result.spent) {
      t.count = 0;
      t.history.push({ id, count: 0, hint: q.hint });
    }
  }
}
