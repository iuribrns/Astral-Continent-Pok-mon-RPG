import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { effects } from "../src/effects.js";
const cache = new Map();
function read(key) {
  if (!cache.has(key))
    cache.set(key, JSON.parse(readFileSync("public/data/" + key + ".json")));
  return cache.get(key);
}
const page = (type, id, n = 60) => read(type + Math.floor(id / n))[id];
const { dex, groups, items, abilities } = read("catalog");
for (const id of Object.keys(abilities))
  if (+id < 10000) assert.ok(effects[id], id);
for (const s of Object.values(dex))
  for (const f of s.forms)
    for (const [id] of f.abilities) assert.ok(effects[id], f.slug);
const versions = {},
  species = {},
  learn = Object.fromEntries(Object.keys(groups).map((k) => [k, {}]));
for (const { id } of Object.values(items)) {
  const d = page("item", id);
  versions[id] = [
    ...new Set([
      ...Object.keys(d.flavor).map(Number),
      ...d.machines.map((r) => r[0]),
      ...d.prices.map((r) => r[0]),
    ]),
  ];
}
const visited = new Set();
for (const s of Object.values(dex)) {
  const { growth, friend, gender } = page("species", s.id, 25);
  species[s.id] = { growth, friend, gender };
  for (const { pid } of s.forms) {
    if (visited.has(pid)) continue;
    visited.add(pid);
    for (const [v, move, h, l] of page("learn", pid, 12))
      if (h === 1 && l > 0) (learn[v][pid] ??= []).push([l, move]);
  }
}
function emit(file, obj) {
  const path = "public/data/" + file + ".json",
    data = JSON.stringify(obj);
  if (process.argv.includes("--check"))
    assert.ok(readFileSync(path, "utf8") === data, file);
  else writeFileSync(path, data);
}
emit("itemVersions", versions);
emit("wildSpecies", species);
for (const [v, rows] of Object.entries(learn)) emit("wild" + v, rows);
console.log(
  Object.keys(versions).length,
  "itens,",
  Object.keys(species).length,
  "espécies,",
  Object.keys(groups).length,
  "versões,",
  Object.keys(abilities).length,
  "habilidades",
);
