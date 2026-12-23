import { importSheet } from "./fixtures.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { backend } from "./api.js";
import { uid, blank, config } from "../src/model.js";
export function group() {
  const api = backend(":memory:", "start");
  const call = (auth, action, args = {}) =>
    api(auth, { request: uid(), action, ...args });
  const register = (name, code) =>
    call("", "register", { name, code, password: "teste-local-ficticio" })
      .token;
  const gm = register("Mestre", "start");
  function invite(name) {
    call(gm, "invite");
    return register(name, call(gm, "state").invites[0].code);
  }
  const a = invite("A"),
    b = invite("B");
  const s = {
      ...blank(),
      name: "Yuri",
      notes: "confidencial",
      balance: 3000,
      bag: { 4: 5 },
    },
    t = { ...blank(), name: "Lia" };
  importSheet(call, gm, a, s);
  importSheet(call, gm, b, t);
  return { gm, a, b, call, s, t };
}
test("Importação idempotente, aprovação, bloqueio e mesa isolada", () => {
  const { gm, a, b, call, s } = group();
  call(a, "import", { sheets: [s] });
  const state = () => call(a, "state");
  assert.equal(state().sheets.length, 1);
  const c = config();
  c.permissions = {
    all: { Saldo: "Exige aprovação", "Acrescentar itens": "Bloqueado" },
  };
  call(gm, "save", { config: c, rev: 0 });
  const sheet = state().sheets[0];
  sheet.balance++;
  assert(call(a, "save", { sheet }).queued);
  const admin = call(gm, "state");
  assert(!JSON.stringify(admin).includes("confidencial"));
  const review = { id: admin.requests[0].id, reason: "Ajuste", accept: true };
  assert.throws(() => call(b, "review", review));
  call(gm, "review", review);
  assert.throws(() => call(gm, "review", review));
  assert.equal(state().sheets[0].balance, 3001);
  assert.throws(() =>
    call(a, "save", { sheet: { ...state().sheets[0], bag: { 4: 8 } } }),
  );
  assert.throws(() => group().call(a, "state"));
  call(gm, "access", { id: state().user.id, mode: "block" });
  assert.throws(state);
});
test("Pista seletiva, segredo, captura única, recibo, correção, missão e última unidade", () => {
  const { gm, a, b, call, s, t } = group(),
    tgt = [s.id, t.id];
  const send = (token, op, params) =>
    call(token, "world", { event: { op, ...params } });
  const state = (token) => call(token, "state");
  const id = uid(),
    mon = {
      id: uid(),
      sid: 767,
      fid: 767,
      nick: "Wimpod secreto",
      level: 5,
      hp: 18,
      friend: 70,
      nature: 1,
      iv: Array(6).fill(0),
      mod: Array(6).fill(0),
      ev: Array(6).fill(0),
      manual: Array(6).fill(""),
      moves: [{ id: 33, pp: 4, max: 5 }],
      history: [],
      box: "",
      condition: "Normal",
      item: 0,
    };
  send(gm, "prepare", { id, mon, clue: "Uma sombra" });
  send(gm, "reveal", { id, targets: [s.id] });
  assert(!JSON.stringify(state(a)).includes("Wimpod secreto"));
  assert(!JSON.stringify(state(a)).includes('"sid":767'));
  assert(!JSON.stringify(state(b)).includes("Uma sombra"));
  assert.throws(() => send(b, "capture", { id, person: t.id }));
  send(gm, "reveal", { id, targets: tgt, seen: true, full: true });
  send(gm, "capture", { id, person: s.id, consume: true, ball: 4 });
  assert.throws(() => send(gm, "capture", { id, person: t.id }));
  assert.equal(state(a).sheets[0].bag[4], 4);
  assert.equal(state(a).sheets[0].team[0].id, mon.id);
  const next = uid();
  send(gm, "prepare", { id: next, mon: { ...mon, id: uid() } });
  send(gm, "reveal", { id: next, targets: [s.id], full: true });
  const turn = {
    id: next,
    turn: 1,
    hp: 10,
    condition: "Normal",
    move: 33,
    ally: {
      person: s.id,
      rev: state(a).sheets[0].rev,
      mon: mon.id,
      previous: mon.hp,
      hp: 9,
      condition: "Sono",
      move: 33,
    },
  };
  send(gm, "turn", turn);
  assert.throws(() => send(gm, "turn", turn));
  assert.equal(state(a).sheets[0].team[0].moves[0].pp, 3);
  assert.equal(state(a).sheets[0].team[0].hp, 9);
  send(gm, "close", { id: next });
  const reward = {
    id: uid(),
    targets: tgt,
    why: "Teste",
    kind: "Moedas",
    qty: 250,
  };
  send(gm, "reward", reward);
  assert.throws(() => send(gm, "reward", reward));
  const msg = state(a).views[s.id].messages[0];
  send(a, "read", { id: msg.id, person: s.id });
  send(a, "read", { id: msg.id, person: s.id });
  assert.equal(state(a).sheets[0].balance, 3250);
  const shop = {
    id: uid(),
    kind: "Loja",
    sku: 17,
    title: "Feira",
    stock: 1,
    price: 100,
    sell: 20,
    secret: "PROIBIDO",
  };
  send(gm, "entry", { entry: shop, targets: tgt });
  send(a, "buy", { person: s.id, id: shop.id, price: 100, qty: 1 });
  assert.throws(() =>
    send(b, "buy", { person: t.id, id: shop.id, price: 100, qty: 1 }),
  );
  assert.equal(state(b).sheets[0].balance, 250);
  const mission = {
    id: uid(),
    title: "Teste",
    kind: "Missão",
    phase: "Concluída",
    bonus: 100,
  };
  send(gm, "entry", { entry: mission, targets: tgt });
  send(gm, "entry", { entry: { ...mission, rev: 1 }, targets: tgt });
  assert.equal(state(b).sheets[0].balance, 350);
  send(gm, "undo", { id: uid(), original: reward.id, why: "Correção" });
  assert.equal(state(b).sheets[0].balance, 100);
  send(gm, "entry", {
    entry: {
      id: uid(),
      kind: "Local",
      title: "PROIBIDO",
      phase: "Rumor",
      x: 34,
      y: 45,
      clue: "Uma porta",
    },
    targets: tgt,
  });
  assert(!JSON.stringify(state(a)).includes("PROIBIDO"));
  assert(!JSON.stringify(state(gm)).includes("confidencial"));
});
test("Passaporte com 14 insígnias distintas e relógio visível", () => {
  const { gm, s, a, call } = group();
  const send = (event) => call(gm, "world", { event });
  const badge = (n) =>
    send({
      id: uid(),
      op: "reward",
      targets: [s.id],
      kind: "Insígnia",
      label: "Ginásio " + n,
      qty: 1,
      why: "Prova",
    });
  for (let i = 1; i <= 14; i++) badge(i);
  assert.throws(() => badge(14));
  assert.throws(() => badge(15));
  send({
    op: "clock",
    clock: { day: 2, hour: "19:00", region: "Eylinni", weather: "Chuva" },
  });
  const state = call(a, "state");
  assert.equal(state.views[s.id].clock.weather, "Chuva");
  assert.equal(state.sheets[0].honors.Insígnia.length, 14);
});
test("Cópia administrativa preserva saldos e omite anotações pessoais", async () => {
  const { gm, a, call } = group();
  const { unpack } = await import("../src/archive.js");
  assert.throws(() => call(a, "exportCampaign"));
  const data = call(gm, "exportCampaign");
  assert(!JSON.stringify(data).includes("confidencial"));
  assert.equal(
    unpack(data).sheets.find((s) => s.name === "Yuri").balance,
    3000,
  );
});
test("Cartão de equipe opcional e dados do mestre com destinatário", () => {
  const { gm, a, b, s, call } = group();
  const c = config();
  c.permissions = { all: { "Ver fichas compartilhadas": "Livre" } };
  call(gm, "save", { config: c, rev: 0 });
  const state = (token) => call(token, "state");
  assert.deepEqual(state(b).players.find((p) => p.id === s.id).group, []);
  assert(!JSON.stringify(state(b)).includes("confidencial"));
  call(gm, "world", {
    event: { op: "dice", faces: 20, mod: 3, targets: [s.id] },
  });
  assert(JSON.stringify(state(a)).includes("Rolagem do mestre"));
  assert(!JSON.stringify(state(b)).includes("Rolagem do mestre"));
});
test("Lote de selvagens, NPC privado, estágios, PP e fechamento", () => {
  const { call, gm, s, a, b } = group();
  const run = (op, values) => call(gm, "world", { event: { op, ...values } });
  const state = (t) => call(t, "state");
  const wild = () => ({
    id: uid(),
    sid: 150,
    fid: 150,
    level: 20,
    hp: 48,
    nature: 1,
    iv: Array(6).fill(0),
    ev: Array(6).fill(0),
    mod: Array(6).fill(0),
    manual: Array(6).fill(""),
    moves: [{ id: 33, pp: 4, max: 5 }],
    condition: "Normal",
    item: 0,
    box: "",
    history: [],
  });
  const list = [wild(), wild()];
  run("batch", { list });
  assert.equal(state(gm).world.encounters.length, 2);
  assert.throws(() => run("batch", { list: [wild(), list[0]] }));
  assert.equal(state(gm).world.encounters.length, 2);
  const targets = [s.id];
  for (const { id } of list) run("reveal", { id, targets, full: true });
  run("capture", { id: list[0].id, person: s.id });
  const id = list[1].id;
  const npc = {
    kind: "NPC",
    title: "Líder oculto",
    id: uid(),
    secret: "SEGREDO",
    team: [wild(), wild()],
    hidden: true,
  };
  run("entry", { entry: npc });
  const unit = {
    mon: npc.team[0].id,
    npc: true,
    person: npc.id,
    rev: 1,
    hp: 20,
    previous: 48,
    condition: "Sono",
    move: 33,
    stages: [1, 0, 0, 0, 0, 0, 0],
  };
  const player = {
    ...unit,
    npc: false,
    person: s.id,
    mon: list[0].id,
    rev: state(a).sheets[0].rev,
  };
  const turn = {
    id,
    turn: 1,
    hp: 40,
    condition: "Normal",
    units: [unit, player],
  };
  assert.throws(() => run("turn", { ...turn, units: [player, player] }));
  run("turn", turn);
  assert.throws(() => run("turn", turn));
  const data = state(a),
    room = data.views[s.id].encounters[0];
  assert.equal(room.fighters.length, 2);
  assert.equal(room.fighters[0].stages[0], 1);
  assert(!JSON.stringify(data).includes("Líder oculto"));
  assert(!JSON.stringify(data).includes(npc.team[1].id));
  assert(!JSON.stringify(state(b)).includes("SEGREDO"));
  assert.equal(data.sheets[0].team[0].moves[0].pp, 3);
  assert.equal(state(gm).world.entries[0].team[0].moves[0].pp, 4);
  run("close", { id });
  assert.equal(state(a).views[s.id].encounters.length, 0);
});
