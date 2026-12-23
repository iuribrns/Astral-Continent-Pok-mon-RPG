import { pack, unpack } from "../src/archive.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { backend } from "./api.js";
import { importSheet } from "./fixtures.js";
import { blank, uid, receive, migrateVariants } from "../src/model.js";
import { baseMon } from "../src/companion.js";
import { draw, effective, sample, finish } from "../src/expedition.js";
import { decision } from "../src/eligibility.js";
const db = JSON.parse(readFileSync("public/data/catalog.json"));
const cave = sample("Caverna rochosa");
const mon = (sid) => ({
  ...baseMon(db.dex[sid].forms[0]),
  hp: 8,
  moves: [{ id: 33, pp: 2, max: 5 }],
});
test("30 faces naturais, crítico com e sem pseudo, clima e tabela incompleta", () => {
  const rows = effective(cave, db);
  for (let face = 1; face <= 30; face++)
    assert.equal(
      draw(rows, face, "", () => 0).tier,
      [15, 23, 27, 30].findIndex((n) => face <= n),
    );
  assert.equal(draw(rows, 30, "", (n) => n - 1).row.sid, 443);
  assert.equal(draw(rows, 30, "", () => 0).row.sid, 447);
  assert.equal(decision(db.dex, 443).allowed, false);
  for (const f of [-1, 0, 0.5, 30.1, 31, "30", null])
    assert.throws(() => draw(rows, f));
  for (const name of [
    "Bosque nas copas",
    "Floresta úmida",
    "Praia de pedras",
  ]) {
    const a = sample(name);
    assert.equal(draw(effective(a, db), 30, "", () => 0).tier, 3);
    if (name === "Floresta úmida")
      assert.equal(
        draw(effective({ ...a, weather: "Chuva" }, db), 30, "", (n) => n - 1)
          .row.sid,
        704,
      );
  }
  assert.throws(
    () => effective({ ...cave, rows: rows.filter((r) => r.tier !== 3) }, db),
    /Muito raro/,
  );
  for (const sid of [150, 151, 793, 984, 443])
    assert.throws(() =>
      effective({ ...cave, rows: [...rows, { tier: 2, sid, weight: 1 }] }, db),
    );
});
test("Rastro muda peso para 2:1 apenas se há diferença real", () => {
  const a = sample("Floresta úmida");
  a.rows.push({ tier: 2, sid: 127, weight: 1 });
  const rows = effective(a, db);
  const ids = [0, 1, 2].map(
    (n) => draw(rows, 24, "cortes nas folhas", () => n).row.sid,
  );
  assert.deepEqual(ids, [123, 123, 127]);
  assert(!draw(rows, 15, "marcas no solo").spent);
  assert(!draw(rows, 24, "sem alvo").spent);
  assert(!draw(rows, 30, "cortes nas folhas").spent);
});
test("Exemplares brilhantes, coleção por espécie e migração repetida", () => {
  const s = blank();
  receive(s, mon(767), "Normal");
  assert(!s.dex[767].brilliant);
  for (let i = 0; i < 2; i++)
    receive(s, { ...mon(767), shiny: true }, "Brilhante");
  assert.equal(s.team.length, 3);
  assert.equal(Object.keys(s.dex).length, 1);
  delete s.dex[767].brilliant;
  migrateVariants(migrateVariants(s));
  assert.deepEqual(s.dex[767].brilliant.captured, [767]);
  assert.equal(s.dex[767].brilliant.state, 2);
  assert.equal(s.team.length, 3);
});
function setup() {
  const api = backend(":memory:", "start");
  const call = (auth, action, args = {}) =>
    api(auth, { request: uid(), action, ...args });
  const state = (t) => call(t, "state");
  const register = (name, code) =>
    call("", "register", { name, code, password: "senha-para-testes" }).token;
  const gm = register("Mestre", "start");
  function player(name, ids) {
    call(gm, "invite");
    const token = register(name, state(gm).invites[0].code);
    const s = { ...blank(), name };
    for (const id of ids) receive(s, mon(id), "Bolsa");
    importSheet(call, gm, token, s);
    return { s, token };
  }
  const a = player("Yuri", [767, 447, 1, 2, 3, 4, 5]),
    b = player("Lia", [10, 25]);
  const targets = [a.s.id, b.s.id];
  const action = (op, args = {}, token = gm) =>
    call(token, "world", { event: { op, ...args } });
  const area = { ...cave, enabled: true, chance: 100 };
  const second = { ...area, id: uid(), name: "Lago" };
  const place = {
    id: uid(),
    title: "Gruta",
    kind: "Local",
    areas: [area, second],
  };
  action("entry", { entry: place });
  function open(region = area) {
    const id = uid();
    action("expedition", {
      targets,
      id,
      place: place.id,
      area: region.id,
      revision: 1,
      limit: 2,
    });
    return id;
  }
  const world = () => state(gm).world;
  const lineup = (
    id,
    p,
    ids = p.s.team.slice(0, 2).map((m) => m.id),
    rev = 0,
  ) => action("formation", { id, ids, person: p.s.id, rev }, p.token);
  return {
    call,
    state,
    gm,
    a,
    b,
    action,
    area,
    open,
    world,
    second,
    lineup,
    place,
  };
}
test("Dois jogadores, bloqueio SQL, formação do PC, sigilo, captura única e reserva", () => {
  const { call, state, gm, a, b, action, open, world, lineup, place } = setup();
  const id = open();
  const first = a.s.team[0].id,
    other = a.s.team[6].id;
  assert.throws(() => lineup(id, a, [first, first]));
  assert.throws(() => lineup(id, a, [b.s.team[0].id]));
  assert.throws(() =>
    action("formation", { id, person: b.s.id, ids: [b.s.team[0].id] }, a.token),
  );
  lineup(id, a);
  assert.throws(() => action("lock", { id }));
  lineup(id, b);
  lineup(id, a, [other, first], 1);
  action("lock", { id });
  assert.throws(() => lineup(id, a));
  assert.throws(() => lineup(open(), a));
  const sheet = state(a.token).sheets[0];
  assert.throws(() =>
    call(a.token, "save", {
      sheet: { ...sheet, team: sheet.team.slice(0, 6) },
    }),
  );
  action("reopen", { id });
  lineup(id, a, [first, other], 2);
  action("lock", { id });
  assert.throws(() => action("exploreRoll", { id, face: 30 }, a.token));
  assert.throws(() => action("exploreRoll", { id, face: 0 }));
  action("entry", { entry: { ...place, rev: 1, areas: [] } });
  action("exploreRoll", { id, face: 29, mod: 1 });
  const get = () => world().encounters.find((e) => e.id === id);
  const e = get();
  assert.equal(e.mon.sid, 447);
  assert.equal(e.result.tier, 3);
  action("exploreRoll", { id, face: 30 });
  assert.deepEqual(get(), e);
  const data = state(a.token),
    projection = data.views[a.s.id].encounters.find((e) => e.id === id);
  assert(!projection.sid && !projection.result && !projection.expedition);
  assert(!JSON.stringify(data).includes(e.mon.id));
  assert(!data.sheets[0].dex[447].brilliant);
  assert.throws(() => action("capture", { id, person: b.s.id }));
  action("reveal", { id, full: true, seen: true });
  const updated = state(a.token).sheets[0];
  assert.equal(updated.dex[447].brilliant.state, 1);
  const turn = {
    id,
    turn: 1,
    hp: e.mon.hp,
    condition: "Normal",
    units: [
      {
        person: a.s.id,
        mon: other,
        previous: 8,
        hp: 7,
        condition: "Normal",
        move: 33,
        rev: updated.rev,
      },
    ],
  };
  action("turn", turn);
  assert.throws(() => action("turn", turn));
  action("capture", { id, person: a.s.id });
  assert.throws(() => action("capture", { id, person: b.s.id }));
  const s = state(a.token).sheets[0];
  assert.equal(s.team.length, 8);
  assert.equal(s.team.at(-1).id, e.mon.id);
  assert.equal(s.team.at(-1).face, 29);
  assert.equal(s.team.at(-1).box, s.boxes[0]);
  assert.equal(s.team[0].hp, 8);
  assert.equal(s.team[0].moves[0].pp, 2);
  assert.equal(s.team[6].hp, 7);
  assert.equal(s.team[6].moves[0].pp, 1);
  assert.equal(s.dex[447].brilliant.state, 2);
  assert.equal(state(b.token).sheets[0].dex[447].brilliant.state, 1);
  assert.equal(get().outcome, "Captura");
  assert(state(gm).world.encounters.length);
});
test("Limite por área e grupo, descarte, uso único e repetição digital", () => {
  const { action, open, world, second } = setup();
  for (let i = 0; i < 5; i++) {
    const id = open();
    action("exploreRoll", { id, face: 1 });
    action("reveal", { id, full: true });
    action("close", { id, dismiss: i === 0 });
    assert.throws(() => action("close", { id }));
  }
  const w = world(),
    t = Object.values(w.traces)[0];
  assert.equal(t.count, 3);
  assert.equal(t.history.length, 4);
  finish(w, w.encounters[0], {});
  assert.equal(t.history.length, 4);
  const next = open(second);
  action("exploreRoll", { id: next });
  const e = world().encounters[0];
  assert.equal(e.result.source, "Digital");
  assert(e.result.face >= 1 && e.result.face <= 30);
  action("exploreRoll", { id: next });
  assert.deepEqual(world().encounters[0], e);
  assert.deepEqual(
    Object.values(world().traces).map((t) => t.count),
    [3, 0],
  );
});
test("Correção documentada antes de revelar, faixas configuráveis e captura na reserva", () => {
  const { action, open, world, call, state, a, b, lineup } = setup();
  const id = open();
  lineup(id, a);
  lineup(id, b);
  action("lock", { id });
  action("exploreRoll", { id, face: 12 });
  const e = world().encounters[0];
  const edit = {
    id,
    nick: "Asa",
    behavior: "Curioso",
    clue: "Batidas",
    reason: "Ajuste narrativo",
    ability: e.mon.ability,
    item: 17,
    revision: 0,
  };
  action("amendWild", edit);
  assert.throws(() => action("amendWild", edit));
  assert.equal(world().encounters[0].corrections[0].author, "Mestre");
  assert(!JSON.stringify(state(a.token)).includes("Batidas"));
  action("reveal", { id, full: true });
  assert.throws(() => action("amendWild", { ...edit, revision: 1 }));
  action("capture", { id, person: b.s.id, reserve: true });
  const m = call(b.token, "state").sheets[0].team.at(-1);
  assert.equal(m.nick, "Asa");
  assert.equal(m.box, "Caixa 1");
  assert.equal(m.item, 17);
  assert.equal(
    draw(e.expedition.rows, 14, "", undefined, [12, 21, 26]).tier,
    1,
  );
  assert.throws(() => effective({ ...cave, bands: [10, 10, 30] }, db));
});
test("Cópia durante preparação e batalha, vagas em ordem e modelo privado", () => {
  const { a, b, gm, call, action, open, lineup, state, world } = setup();
  const id = open();
  const [m, n] = a.s.team;
  const t = { ids: [m.id], reserves: [n.id], order: [n.id, m.id] };
  const sheet = state(a.token).sheets[0];
  sheet.formations = [{ ...t, name: "Cavernas" }];
  call(a.token, "save", { sheet });
  const copy = () => ({
    config: state(gm).config,
    sheets: [state(a.token).sheets[0], state(b.token).sheets[0]],
    world: world(),
  });
  assert(!unpack(pack(copy())).world.encounters[0].mon);
  action("formation", { id, person: a.s.id, ...t }, a.token);
  lineup(id, b);
  action("lock", { id });
  action("exploreRoll", { id, face: 30 });
  const data = copy(),
    w = unpack(pack(data));
  assert.deepEqual(w.world.encounters[0].plan.teams[a.s.id].order, t.order);
  assert.equal(w.world.encounters[0].mon.id, data.world.encounters[0].mon.id);
  assert.equal(w.sheets[0].formations[0].name, "Cavernas");
  const shared = unpack(pack(data, false));
  assert(
    !shared.world &&
      !shared.sheets[0].formations &&
      !shared.sheets[0].lastFormation,
  );
  data.sheets[0].team.splice(1, 1);
  assert.throws(() => unpack(pack(data)), /Bolsa/);
});
test("O mural não transmite a equipe do NPC, objetivos secretos ou destinos desconhecidos", () => {
  const { a, b, action, state } = setup(),
    targets = [a.s.id, b.s.id],
    placeId = uid(),
    npcId = uid();
  action("entry", {
    entry: {
      id: placeId,
      kind: "Local",
      title: "Vale de Eylinni",
      phase: "Descoberto",
    },
    targets: [a.s.id],
  });
  action("entry", {
    entry: {
      id: npcId,
      kind: "NPC",
      title: "Professora",
      team: [mon(150)],
      placeId,
    },
    targets,
  });
  action("entry", {
    entry: {
      id: uid(),
      kind: "Missão",
      phase: "Disponível",
      title: "Rastros",
      placeId,
      npcId,
      objectives: [
        { text: "Seguir a trilha" },
        { text: "Ovos escondidos", hidden: true },
      ],
    },
    targets,
  });
  const entries = (p) => state(p.token).views[p.s.id].entries;
  assert.equal(entries(a)[0].related.length, 2);
  assert.equal(entries(b)[0].related.length, 1);
  assert(!JSON.stringify(entries(b)).includes(placeId));
  for (const p of [a, b]) {
    assert(!JSON.stringify(entries(p)).includes("Ovos escondidos"));
    assert(!JSON.stringify(entries(p)).includes('"sid":150'));
  }
});
