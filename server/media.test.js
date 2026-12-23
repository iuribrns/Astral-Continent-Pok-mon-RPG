import { importSheet } from "./fixtures.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { validateUploads } from "./media.js";
import { backend } from "./api.js";
import { blank, uid } from "../src/model.js";
test("Arquivo privado recuperável sem acesso por referência externa", async () => {
  const api = backend(":memory:", "abc");
  const call = (token, action, body = {}) =>
    api(token, { action, request: uid(), ...body });
  const password = "exemplo-seguro";
  const gm = call("", "register", {
    code: "abc",
    name: "Mestre",
    password,
  }).token;
  call(gm, "invite");
  const code = call(gm, "state").invites[0].code;
  const player = call("", "register", {
    code,
    name: "Jogador",
    password,
  }).token;
  const data = await sharp({
    create: { width: 40, height: 80, channels: 3, background: "blue" },
  })
    .webp()
    .toBuffer();
  const src = "data:image/webp;base64," + data.toString("base64");
  const sheet = { ...blank(), name: "Foto", gallery: [{ id: uid(), src }] };
  await validateUploads({ sheet });
  await assert.rejects(validateUploads({ photo: src.replace("webp", "jpeg") }));
  await assert.rejects(
    validateUploads({ photo: "data:image/webp;base64,AAAA" }),
  );
  importSheet(call, gm, player, sheet);
  assert.equal(call(player, "state").sheets[0].gallery[0].src, src);
  assert(!JSON.stringify(call(gm, "state")).includes(src));
  assert.throws(() =>
    call(player, "save", {
      sheet: { ...sheet, rev: 1, other: { $astralMedia: "id" } },
    }),
  );
});
