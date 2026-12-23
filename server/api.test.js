import { importSheet } from "./fixtures.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { backend } from "./api.js";
import { blank, config, item, uid, record } from "../src/model.js";
import { calculate, factor } from "../src/stats.ts";
const catalog = JSON.parse(readFileSync("public/data/catalog.json"));
test("1.025 espécies e artes padrão verificadas, ligações consistentes", () => {
  const data = JSON.parse(readFileSync("public/data/manifest.json"));
  assert.equal(
    data.entries.filter((x) => x.variant === "art" && x.default && x.verified)
      .length,
    1025,
  );
  assert.equal(Object.keys(catalog.dex).length, 1025);
  for (let i = 1; i <= 1025; i++) {
    const x = catalog.dex[i];
    assert.equal(x.id, i);
    assert.ok(x.forms[0].art);
    for (const f of x.forms) {
      assert.equal(f.sid, i);
      assert.equal(f.stats.length, 6);
      for (const [id] of f.abilities) assert.ok(catalog.abilities[id]);
    }
  }
  assert.equal(catalog.dex[1025].name, "Pecharunt");
  assert.equal(catalog.dex[6].forms.filter((a) => a.mega).length, 2);
  assert.equal(catalog.items[835].z.result, "Catastropika");
  assert.equal(catalog.dex[25].forms[0].gmax, "G-Max Volt Crash");
});
test("natureza, arredondamento, HP especial, manual e imunidade", () => {
  const m = {
    sid: 1,
    iv: Array(6).fill(31),
    ev: Array(6).fill(0),
    level: 50,
    mod: Array(6).fill(0),
    manual: Array(6).fill(""),
  };
  const n = { increased_stat_id: 2, decreased_stat_id: 3 };
  const base = catalog.dex[1].forms[0].stats;
  const v = calculate(m, base, n, 9);
  assert.deepEqual(v.slice(0, 3), [120, 75, 62]);
  m.manual[1] = 100;
  m.level = 100;
  m.sid = 292;
  assert.deepEqual(calculate(m, base, n, 9).slice(0, 2), [1, 100]);
  assert.equal(factor(catalog.chart, 13, [5, 11]), 0);
  assert.equal(factor(catalog.chart, 15, [16, 3]), 4);
});
test("isolamento, dois dispositivos, conflitos, convite, cancelamento e idempotência", () => {
  const api = backend(":memory:", "inicial");
  const call = (auth, action, body = {}) =>
    api(auth, { action, request: uid(), ...body });
  const password = "senha-de-teste";
  const a = call("", "register", {
    code: "inicial",
    name: "Ana",
    password,
  }).token;
  call(a, "invite");
  const code = call(a, "state").invites[0].code;
  const b = call("", "register", { code, name: "Bia", password }).token;
  assert.throws(() => call("", "register", { code, name: "Leo", password }));
  assert.throws(() => call(b, "invite"));
  assert.throws(() => call(b, "save", { config: config(), rev: 0 }));
  const x = blank(),
    y = blank();
  x.name = "Yuri";
  y.name = "Lua";
  y.notes = "SEGREDO";
  item(x, 17, 2, "Inicial");
  record(x, 767, 2, 767);
  importSheet(call, a, a, x);
  importSheet(call, a, b, y);
  assert.throws(() => call(a, "save", { sheet: { ...y, rev: 1 } }));
  assert.throws(() => call(b, "save", { sheet: { ...x, rev: 1 } }));
  assert(!JSON.stringify(call(a, "state")).includes("SEGREDO"));
  const a2 = call("", "login", { name: "Ana", password }).token;
  const get = (t) => call(t, "state").sheets[0];
  assert.equal(get(a2).dex[767].state, 2);
  assert.deepEqual(get(b).dex, {});
  const old = get(a2),
    next = get(a),
    request = uid();
  item(next, 17, -1, "Curar");
  call(a, "save", { sheet: next, request });
  call(a, "save", { sheet: next, request });
  assert.equal(get(a).bag[17], 1);
  assert.throws(() => call(a2, "save", { sheet: old }));
  const offer = () => {
    call(a, "trade", {
      src: x.id,
      dst: y.id,
      offer: { kind: "item", key: 17, qty: 1 },
    });
    return call(a, "state").trades[0].id;
  };
  const first = offer();
  call(b, "cancel", { id: first });
  assert.equal(get(a).bag[17], 1);
  const id = offer();
  assert.throws(() => call(a, "accept", { id }));
  call(b, "accept", { id });
  assert.equal(get(b).bag[17], 1);
  assert.equal(get(a).bag[17], undefined);
  assert.throws(() => call(b, "accept", { id }));
});
test("depósito, permissão de saque, recompensa, notas do mestre e revogação", () => {
  const api = backend(":memory:", "bootstrap");
  const call = (auth, action, body = {}) =>
    api(auth, { action, request: uid(), ...body });
  const password = "senha-de-teste";
  const gm = call("", "register", {
    code: "bootstrap",
    name: "Mestre",
    password,
  }).token;
  function invite() {
    call(gm, "invite");
    return call(gm, "state").invites[0].code;
  }
  const code = invite();
  call(gm, "revoke", { code });
  assert.throws(() =>
    call("", "register", { name: "Jogador", code, password }),
  );
  const player = call("", "register", {
    name: "Jogador",
    code: invite(),
    password,
  }).token;
  const s = blank();
  s.name = "Ana";
  item(s, 17, 2, "Início");
  importSheet(call, gm, player, s);
  const id = s.id;
  call(gm, "gmNotes", { body: "plano oculto" });
  const cfg = { ...config(), vault: true };
  call(gm, "save", { config: cfg, rev: 0 });
  call(player, "vault", { id, rev: 1, item: 17, delta: -1 });
  assert.equal(call(player, "state").vault[17], 1);
  assert.equal(call(player, "state").gmNotes, "");
  assert.throws(() =>
    call(player, "vault", { id, rev: 2, item: 17, delta: 1 }),
  );
  assert.throws(() =>
    call(player, "reward", {
      id,
      rev: 2,
      item: 0,
      delta: 100,
      reason: "Teste",
    }),
  );
  call(gm, "reward", { id, rev: 2, item: 0, delta: 100, reason: "Missão" });
  assert.equal(call(player, "state").sheets[0].balance, 100);
  call(gm, "save", { config: { ...cfg, withdraw: true }, rev: 1 });
  call(player, "vault", { id, rev: 3, item: 17, delta: 1 });
  assert.equal(call(player, "state").sheets[0].bag[17], 2);
  assert.equal(call(player, "state").vault[17], undefined);
});
