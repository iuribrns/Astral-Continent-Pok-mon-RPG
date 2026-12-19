import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const cache = new Map();
function read(k) {
  if (!cache.has(k))
    cache.set(k, JSON.parse(readFileSync("public/data/" + k + ".json")));
  return cache.get(k);
}
const entry = (key, id, n = 60) => read(key + Math.floor(id / n))[id];
const { dex, groups, moves, abilities, items, methods } = read("catalog");
const { summary } = read("report");
const pids = new Set();
let total = 0;
assert.equal(Object.keys(dex).length, 1025);
for (let i = 1; i <= 1025; i++) {
  const s = dex[i];
  assert.equal(s.id, i);
  assert.ok(entry("species", s.id, 25));
  assert.ok(s.forms[0].art);
  for (const f of s.forms) {
    if (pids.has(f.pid)) continue;
    pids.add(f.pid);
    for (const [v, id, method, , tm] of entry("learn", f.pid, 12)) {
      assert.ok(
        groups[v] && moves[id] && methods[method] && (!tm || items[tm]),
        JSON.stringify({ pid: f.pid, v, id, method, tm }),
      );
      total++;
    }
  }
}
for (const [key, table] of Object.entries({
  move: moves,
  ability: abilities,
  item: items,
})) {
  for (const id of Object.keys(table)) assert.ok(entry(key, id));
}
assert.equal(total, summary.Aprendizados);
assert.equal(pids.size, summary.Variedades);
console.log("Referências e arquivos verificados", summary);
