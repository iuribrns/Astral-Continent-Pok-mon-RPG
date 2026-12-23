import { calculate } from "./stats.ts";
function check(ok, message = "Reabra a rodada. Os participantes mudaram.") {
  if (!ok) throw Error(message);
}
function stage(list) {
  const stages = list ?? Array(7).fill(0);
  check(
    Array.isArray(stages) &&
      stages.length === 7 &&
      stages.every((v) => Number.isInteger(v) && Math.abs(v) <= 6),
    "Os estágios vão de −6 a +6.",
  );
  return [...stages];
}
function finishPower(m, db) {
  const f = db.dex[m.sid].forms.find((x) => x.id === m.fid);
  const gen = db.generations[m.rules] || 9;
  const base = [...f.stats];
  for (const [g, i, b] of [...f.past].sort((a, b) => b[0] - a[0]))
    if (g >= gen) base[i] = b;
  m.hp = Math.min(
    calculate(m, base, db.natures[m.nature], gen)[0],
    Math.ceil(m.hp / m.temp.scale),
  );
  delete m.temp;
}
export function endArena(e, sheets, db) {
  e.closed = true;
  for (const a of e.involved || []) {
    const s = sheets.find((s) => s.id === a.person);
    const m = s?.team.find((m) => m.id === a.mon);
    if (m?.temp) finishPower(m, db);
    if (s) s.spent = [];
  }
  delete e.arena;
}
export function round(e, q, sheets, w, db, session) {
  const units = q.units || (q.ally ? [q.ally] : []);
  check(
    Array.isArray(units) &&
      units.length <= 60 &&
      new Set(units.map((a) => a.mon)).size === units.length,
    "Combatente repetido ou inválido",
  );
  e.stages = stage(q.stages);
  e.fighters = [];
  e.involved ??= [];
  e.costs ??= [];
  e.guests ??= [];
  delete e.active;
  for (const a of units) {
    let s, m;
    if (a.npc) {
      s = w.entries.find(
        (x) => x.id === a.person && x.kind === "NPC" && !x.archived,
      );
      check(s && s.rev === a.rev);
      m = e.guests.find((x) => x.id === a.mon);
      if (!m) {
        const source = s.team.find((x) => x.id === a.mon);
        check(source);
        m = JSON.parse(JSON.stringify(source));
        e.guests.push(m);
      }
    } else {
      s = sheets.find((s) => s.id === a.person);
      check(s && e.targets.includes(s.id) && s.rev === a.rev);
      m = s.team.find(
        (m) =>
          m.id === a.mon &&
          (e.plan ? e.plan.teams[s.id]?.ids.includes(m.id) : !m.box),
      );
      if (!e.involved.some((v) => v.mon === a.mon))
        e.involved.push({ mon: a.mon, person: a.person });
    }
    check(
      m &&
        m.hp === a.previous &&
        Number.isInteger(a.hp) &&
        a.hp >= 0 &&
        a.hp <= 999999,
    );
    const label = a.npc ? "NPC" : s.name,
      partner = a.npc ? db.dex[m.sid].name : m.nick || db.dex[m.sid].name;
    const delta = a.hp - m.hp;
    m.hp = a.hp;
    m.condition = String(a.condition || "Normal");
    if (a.move) {
      const move = m.moves.find((move) => move.id === a.move);
      check(move?.pp > 0, "Golpe sem PP");
      move.pp--;
    }
    if (m.temp?.turns > 0 && !--m.temp.turns) finishPower(m, db);
    const line = [
      label,
      partner,
      (delta >= 0 ? "+" : "") + delta + " HP",
      a.move ? db.moves[a.move].name + " −1 PP" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    e.costs.unshift("Rodada " + e.turn + " · " + line);
    m.history.unshift(session + " · Rodada " + e.turn + " · " + line);
    const fighter = {
      name: label,
      partner,
      hp: m.hp,
      condition: m.hp ? m.condition : "Desmaiado",
      power: m.temp?.name,
      stages: stage(a.stages),
    };
    e.fighters.push(fighter);
    if (!a.npc) e.active = fighter;
  }
  e.lineup = units.map((a) => ({
    person: a.person,
    mon: a.mon,
    npc: !!a.npc,
    stages: stage(a.stages),
  }));
}
