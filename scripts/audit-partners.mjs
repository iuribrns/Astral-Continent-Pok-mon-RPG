import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { indexOfPartners, decision } from "../src/eligibility.js";
const { dex } = JSON.parse(readFileSync("public/data/catalog.json"));
const rows = indexOfPartners(dex);
assert.equal(rows.length, 1025);
for (const [i, r] of rows.entries()) {
  assert.equal(r.id, i + 1);
  assert.equal(r.allowed, !!r.forms.length);
  assert.equal(dex[r.root].chain, dex[r.id].chain);
  assert.equal(
    rows.filter((a) => dex[a.id].chain === dex[r.id].chain && !dex[a.id].prev)
      .length,
    [489, 490].includes(r.id) ? 2 : 1,
  );
  for (const f of dex[r.id].forms)
    assert.notEqual(decision(dex, r.id, f.id).reason, "Dados em verificação");
}
const allowed = rows.filter((x) => x.allowed);
assert.equal(allowed.filter((x) => x.traditional).length, 27);
const report = {
  version: 1,
  total: rows.length,
  eligible: allowed.length,
  excluded: rows.length - allowed.length,
  forms: allowed.flatMap((x) => x.forms).length,
};
console.log(report);
const raw = JSON.stringify({ ...report, rows }, null, 2) + "\n";
if (process.argv.includes("--write"))
  writeFileSync("public/data/partners.json", raw);
else
  assert.ok(
    readFileSync("public/data/partners.json", "utf8") === raw,
    "Atualize o índice com --write",
  );
