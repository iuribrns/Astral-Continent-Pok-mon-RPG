import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { backend } from "./api.js";
import { config, uid, blank } from "../src/model.js";
import {
  transition,
  terms,
  correct,
  rejected,
  approved,
} from "../src/admission.js";
import {
  decision,
  starters,
  pseudo,
  indexOfPartners,
} from "../src/eligibility.js";
const catalog = JSON.parse(readFileSync("public/data/catalog.json")),
  d = catalog.dex;
const forbidden = [
  5,
  6,
  448,
  25,
  768,
  ...pseudo,
  151,
  150,
  789,
  808,
  803,
  793,
  1006,
  1009,
];
test("Todos os primeiros estágios, bebês, formas regionais e grupos excluídos", () => {
  const rows = indexOfPartners(d);
  assert.equal(rows.filter((x) => x.allowed).length, 413);
  assert.equal(starters.length, 27);
  for (const id of [
    ...starters,
    767,
    722,
    447,
    172,
    175,
    848,
    610,
    133,
    696,
    214,
    778,
  ])
    assert(decision(d, id).allowed, d[id].name);
  for (const id of forbidden) assert(!decision(d, id).allowed, d[id].name);
  for (const id of [37, 570])
    assert(decision(d, id, d[id].forms[1].id).allowed);
  assert.equal(decision(d, 25).root, 172);
  assert.equal(decision(d, 6).root, 4);
  assert(!decision(d, 37, d[570].forms[1].id).allowed);
  assert.equal(
    decision({ 1: { ...d[1], prev: undefined } }, 1).reason,
    "Dados em verificação",
  );
  assert(
    !decision(d, 133, d[133].forms.find((f) => f.slug.includes("gmax")).id)
      .allowed,
  );
  for (const id of forbidden)
    assert(decision(d, id, undefined, "campaign").allowed);
});
function table() {
  const api = backend(":memory:", "local"),
    call = (t, action, args = {}) =>
      api(t, { action, request: uid(), ...args });
  const reg = (name, code) =>
    call("", "register", { name, code, password: "exemplo-seguro" }).token;
  const g = reg("Mestre", "local");
  const create = (name) => {
    call(g, "invite");
    return reg(name, call(g, "state").invites[0].code);
  };
  const p = create("Yuri"),
    b = create("Lia");
  const draft = {
    ...blank(),
    name: "Yuri",
    secret: "oculto",
    notes: "oculto",
    bio: "Pública",
    sid: 767,
    initialForm: 767,
    kit: "Treinador",
    bag: { 1: 999 },
    balance: 99999,
    badges: "Todas",
  };
  const id = draft.id,
    state = (t) => call(t, "state");
  const send = (rev = 0) =>
    call(p, "submit", {
      draft,
      id,
      rev,
      entry: terms(state(p).config, draft.kit),
    });
  const decide = (rev, status, reason = "") =>
    call(g, "decide", { id, rev, status, reason });
  return { call, g, p, b, draft, id, send, decide, state };
}
test("Regras mudam, comentários, reenvio, projeção privada e concessão única", () => {
  const { call, g, p, b, draft, id, send, decide, state } = table();
  assert.throws(() => call(p, "save", { sheet: draft }));
  for (const sid of forbidden) {
    draft.sid = sid;
    draft.initialForm = d[sid].forms[0].id;
    assert.throws(() => send());
  }
  draft.sid = draft.initialForm = 767;
  send();
  assert.equal(state(p).sheets.length, 0);
  assert.equal(state(b).submissions.length, 0);
  assert(!JSON.stringify(state(g)).includes("oculto"));
  assert.throws(() => call(p, "decide", { id, rev: 1, status: approved }));
  assert.throws(() => decide(1, correct));
  assert.throws(() => decide(1, rejected));
  const c = config();
  c.entry = { level: 13, balance: 200, badges: "Aurora", chance: 100 };
  call(g, "save", { config: c, rev: 0 });
  assert.throws(() => decide(1, approved));
  decide(1, correct, "Rever kit");
  assert.equal(state(p).submissions[0].history[1].reason, "Rever kit");
  draft.bio = "Revista";
  send(2);
  assert.throws(() => decide(1, approved));
  decide(3, approved);
  assert.throws(() => decide(3, approved));
  assert.throws(() => send(4));
  const [s] = state(p).sheets;
  assert.equal(s.id, id);
  assert.equal(s.secret, "oculto");
  assert.equal(s.balance, 3200);
  assert.equal(s.badges, "Aurora");
  assert.equal(s.bag[17], 3);
  assert(!s.bag[1]);
  assert.equal(s.team.length, 1);
  assert.equal(s.team[0].level, 13);
  assert(s.team[0].shiny);
  assert.equal(state(p).submissions[0].history.length, 4);
});
test("Recusar não entrega recursos. A escolha posterior continua restrita e única", () => {
  const t = table();
  t.send();
  t.decide(1, rejected, "Teste");
  assert.equal(t.state(t.p).sheets.length, 0);
  assert.throws(() => t.send(2));
  const { call, draft, p, id, send, decide, state } = table();
  draft.sid = draft.initialForm = 0;
  send();
  decide(1, approved);
  const s = state(p).sheets[0];
  assert.throws(() => call(p, "save", { sheet: { ...s, deferred: null } }));
  const first = (sid) =>
    call(p, "first", {
      id,
      rev: 1,
      draft: { sid, initialForm: d[sid].forms[0].id },
    });
  assert.throws(() => first(25));
  first(172);
  assert.throws(() => first(1));
  assert.equal(state(p).sheets[0].team[0].sid, 172);
  assert.equal(state(p).sheets[0].bag[17], 3);
});
test("Mesmo sorteio em revisões, sem valor exposto", () => {
  const c = config(),
    u = { name: "A", id: uid(), gm: true },
    draft = { ...blank(), name: "B" };
  const q = { action: "submit", id: draft.id, draft, entry: terms(c) };
  const a = transition(null, q, u, c, catalog),
    b = transition(
      a,
      { action: "decide", rev: 1, status: correct, reason: "História" },
      u,
      c,
      catalog,
    );
  assert.equal(transition(b, { ...q, rev: 2 }, u, c, catalog).roll, a.roll);
});
