import { uid } from "./model.js";
export function baseMon(f, nick = "", level = 5, origin = "Inicial") {
  const m = {
    id: uid(),
    sid: f.sid,
    fid: f.id,
    nick,
    level: Math.max(1, Math.min(100, Math.trunc(+level || 1))),
    origin,
    condition: "Normal",
    hp: 0,
    iv: Array(6).fill(0),
    ev: Array(6).fill(0),
    manual: Array(6).fill(""),
    mod: Array(6).fill(0),
    nature: 1,
    ability: f.abilities[0]?.[0] || 0,
    friend: 0,
    xp: 0,
    ball: "Poké Ball",
    capture: new Date().toISOString().slice(0, 10),
    moves: [],
    history: [],
    tera: f.types[0],
    dmax: 0,
    box: "",
    item: 0,
  };

  return m;
}
export function complete(m, d, rows, db, version) {
  m.growth = d.growth;
  m.xp = db.experience[d.growth]?.[m.level] ?? 0;
  m.friend = d.friend || 0;
  m.moves = [
    ...new Set(
      rows
        .filter((a) => a[2] === 1 && a[3] > 0)
        .map((a) => a[1])
        .reverse(),
    ),
  ]
    .slice(0, 4)
    .reverse()
    .map((id) => {
      const pp = db.moves[id].pp || 0;
      return { id, max: pp, pp };
    });
  m.rules = version;
  return m;
}
