import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const p = await b.newPage({
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => console.log(e.message));
  await p.route("https://raw.githubusercontent.com/**", (r) => r.abort());
  const root = process.env.PORTAL_URL || "http://127.0.0.1:4201/";
  for (const [name, hour] of [
    ["dawn", 6],
    ["day", 11],
    ["dusk", 18],
    ["night", 21],
  ]) {
    await p.clock.setFixedTime(new Date(2026, 0, 3, hour));
    await p.goto(root + "#inicio");
    await p.reload();
    await p.waitForSelector(".panorama." + name);
  }
  await p.goto(root + "#campanha/mestre");
  await p.getByLabel("Nível de entrada").fill("17");
  await p.getByLabel("Saldo inicial sem bônus").fill("450");
  await p.getByLabel("Insígnias iniciais").fill("Estrela, Sol");
  await p.getByLabel("Chance de Shiny").fill("100");
  await p.getByText("Kits de início").click();
  await p.getByText("Exigir um kit").click();
  await p.getByText("Salvar campanha").click();
  await p.waitForFunction(
    () =>
      JSON.parse(localStorage["astral:journal:v1"] || "{}").config?.entry
        .level === 17,
  );
  await p.goto(root + "#criar/767");
  await p.getByPlaceholder("Ex. Yuri").fill("Yuri");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Continuar");
  await click("Continuar");
  await click("Treinador");
  await click("Revisar");
  await click("Enviar para aprovação");
  await p.waitForURL("**/#jornadas");
  await p.getByText("Visão do mestre").click();
  await click("Aprovar ficha");
  await p.getByText("Abrir ficha de Yuri").click();
  let s = await p.evaluate(
    () => JSON.parse(localStorage["astral:journal:v1"]).sheets[0],
  );
  assert.equal(s.balance, 3450);
  assert.equal(s.team[0].level, 17);
  assert(s.team[0].shiny);
  assert.deepEqual(s.honors.Insígnia, ["Estrela", "Sol"]);
  console.log(
    "OK 4 períodos, kit obrigatório, bônus, nível, Shiny e insígnias",
  );
} finally {
  await b.close();
}
