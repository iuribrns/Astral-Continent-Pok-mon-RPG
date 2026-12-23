import { test } from "node:test";
import assert from "node:assert/strict";
import { blank, config } from "../src/model.js";
import { pack, unpack } from "../src/archive.js";
test("Ficha v1 preserva referências e arquivo v2 omite segredos coletivos", () => {
  const old = {
    version: 1,
    config: config(),
    sheets: [
      {
        ...blank(),
        name: "Teste",
        notes: "reservado",
        secret: "reservado",
        photo: "data:image/png;base64,AAAA",
        bag: { 17: 2 },
        log: ["Sessão"],
      },
    ],
  };
  const source = unpack(old),
    pkg = pack(source);
  assert.deepEqual(unpack(pkg).sheets, old.sheets);
  assert(!JSON.stringify(pack(source, false)).includes("reservado"));
  delete pkg.files[pkg.manifest.files[0]];
  assert.throws(() => unpack(pkg));
});
test("Notas e memórias privadas ficam com o autor após uma troca", async () => {
  const { transfer, uid } = await import("../src/model.js");
  const a = blank(),
    b = blank();
  const id = uid();
  a.team.push({
    id,
    sid: 767,
    fid: 767,
    notes: "nota privada",
    history: [],
    memories: [
      { title: "privada", visibility: "Privada" },
      { title: "aniversário", visibility: "Grupo" },
    ],
  });
  transfer(a, b, { kind: "mon", key: id });
  assert.equal(b.team[0].memories[0].title, "aniversário");
  assert(!JSON.stringify(b).includes("privada"));
  assert.equal(a.personal[0].memories[0].title, "privada");
  assert.equal(a.personal[0].notes, "nota privada");
});
test("Pedidos e versões enviadas ficam apenas na cópia local privada", () => {
  const id = blank().id;
  const data = {
    sheets: [],
    config: config(),
    submissions: [
      {
        id,
        rev: 1,
        draft: { id, notes: "PESSOAL" },
        history: [],
        entry: { bag: {} },
      },
    ],
  };
  assert(!JSON.stringify(pack(data, false)).includes("PESSOAL"));
  assert.equal(unpack(pack(data)).submissions[0].draft.notes, "PESSOAL");
});
