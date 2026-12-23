// Ensaio em memória. Não abre o SQLite e não escreve no navegador.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { blank, config, uid } from "../src/model.js";
import { terms, grant, transition, first, approved } from "../src/admission.js";
import { command, project } from "../src/world.js";
import { sample } from "../src/expedition.js";
import { pack, unpack } from "../src/archive.js";
const read = (k) => JSON.parse(readFileSync("public/data/" + k + ".json"));
const c = config(),
  w = {},
  db = {
    ...read("catalog"),
    version: c.version,
    wildSpecies: read("wildSpecies"),
    wildMoves: read("wild" + c.version),
  };
const gm = { id: uid(), name: "Mestre", gm: true, own: [] };
const draft = {
  ...blank(),
  name: "Yuri",
  outfit: "Jaqueta de viagem",
  sid: 767,
  initialForm: 767,
};
const player = { name: draft.name, id: uid(), own: [draft.id] };
const submitted = transition(
  null,
  { action: "submit", id: draft.id, draft, entry: terms(c) },
  player,
  c,
  db,
);
const approval = transition(
  submitted,
  { action: "decide", id: draft.id, status: approved, rev: submitted.rev },
  gm,
  c,
  db,
);
const yuri = grant(approval);
first(
  yuri,
  approval.draft,
  db,
  db.wildSpecies[767],
  read("learn" + Math.floor(767 / 12))[767],
);
const lia = { ...blank(), name: "Lia" },
  sheets = [yuri, lia],
  targets = [yuri.id];
const act = (op, args, user = gm) =>
  command(w, sheets, { op, ...args }, user, db, "A chegada");
const story = "O estranho comportamento dos Pokémon";
const area = { ...sample("Caverna rochosa"), enabled: true };
const place = uid(),
  id = uid();
act("entry", {
  targets,
  entry: {
    id: place,
    kind: "Local",
    region: "Eylinni",
    title: "Gruta da Lua",
    phase: "Descoberto",
    areas: [area],
  },
});
act("entry", {
  targets,
  entry: {
    id: uid(),
    kind: "Missão",
    title: story,
    phase: "Em andamento",
    placeId: place,
    objectives: [{ text: "Investigar a gruta" }],
    secret: "A origem dos ovos",
  },
});
act("entry", {
  targets: [...targets, lia.id],
  announce: true,
  entry: {
    id: uid(),
    kind: "Pista",
    title: "Som de passos",
    text: "Marcas no barro",
  },
});
act("expedition", { id, targets, area: area.id, place, revision: 1, limit: 6 });
act("formation", { id, person: yuri.id, ids: [yuri.team[0].id] }, player);
act("lock", { id });
act("exploreRoll", { id, face: 30 });
const mon = w.encounters[0].mon;
assert(!JSON.stringify(project(w, yuri.id)).includes(mon.id));
act("reveal", { id, full: true, seen: true });
act("capture", { id, person: yuri.id, ball: 4 });
for (const [sku, qty] of [
  [4, 5],
  [17, 3],
])
  act("reward", { id: uid(), kind: "Item", sku, qty, why: story, targets });
yuri.team[0].memories = [
  {
    id: uid(),
    title: "Primeira expedição",
    text: "Encontramos pegadas em Eylinni.",
    visibility: "Privada",
  },
];
act("journal", { person: yuri.id, text: "O grupo voltou da gruta." }, player);
const copy = unpack(pack({ world: w, config: c, sheets }));
assert.equal(copy.sheets[0].team[0].sid, 767);
assert.equal(copy.sheets[0].team[1].id, mon.id);
assert.equal(copy.sheets[0].team[0].memories.length, 1);
assert.deepEqual(yuri.bag, { 4: 5, 17: 3 });
assert.deepEqual(lia.bag, {});
assert.equal(project(w, lia.id).messages.length, 1);
assert(project(w, lia.id).entries.some((o) => o.kind === "Diário"));
for (const s of sheets)
  assert(!JSON.stringify(project(w, s.id)).includes("origem dos ovos"));
console.log(
  "OK · Yuri e Wimpod, missão em Eylinni, pista, captura, 5 Poké Bolas, 3 Poções, memória e diário",
);
