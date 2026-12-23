import { test, expect } from "@playwright/test";
import { blank, config, receive, uid } from "../src/model.js";
test("uso, bloqueio e reversão das mecânicas e restauração", async ({
  page: p,
}) => {
  const s = blank(),
    c = config();
  s.name = "Iris";
  s.notes = "Anotação secreta";
  s.unlocked = c.powers = [
    "Mega Evolução",
    "Movimento Z",
    "Dynamax",
    "Gigantamax",
    "Terastalização",
  ];
  const base = {
    level: 50,
    hp: 100,
    condition: "Normal",
    nature: 1,
    manual: Array(6).fill(""),
    iv: Array(6).fill(0),
    ev: Array(6).fill(0),
    mod: Array(6).fill(0),
    moves: [],
    history: [],
    dmax: 0,
    tera: 11,
  };
  const m = { ...base, id: uid(), sid: 6, fid: 6, item: 699 },
    z = {
      ...base,
      id: uid(),
      sid: 25,
      fid: 25,
      item: 835,
      moves: [{ id: 344, pp: 15, max: 15 }],
    };
  receive(s, m, "Inicial");
  receive(s, z, "Presente");
  await p.route("https://raw.githubusercontent.com/**", (r) => r.abort());
  await p.goto("/#ficha");
  await p.evaluate(
    (data) => (localStorage["astral:journal:v1"] = JSON.stringify(data)),
    { sheets: [s], config: c },
  );
  await p.reload();
  p.on("dialog", (d) => d.accept());
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage["astral:journal:v1"]).sheets[0]);
  await p.locator(".mon").first().click();
  await p.getByText("Evolução e formas", { exact: true }).click();
  const pick = p.getByRole("combobox", { name: "Mecânica", exact: true });
  await pick.selectOption("Mega Evolução");
  const variant = p.getByRole("combobox", { name: "Variante" });
  await variant.selectOption("10135");
  const activate = p.getByRole("button", { name: "Ativar", exact: true });
  await expect(activate).toBeDisabled();
  await variant.selectOption("10134");
  await activate.click();
  expect((await state()).team[0].temp.fid).toBe(10134);
  await p.getByText("Reverter", { exact: true }).click();
  expect((await state()).team[0].fid).toBe(6);
  await pick.selectOption("Gigantamax");
  await expect(activate).toBeDisabled();
  await p.getByLabel(/Fator Gigantamax/).check();
  await activate.click();
  expect((await state()).team[0].temp.fid).toBe(10365);
  await p.getByText("Reverter", { exact: true }).click();
  await pick.selectOption("Dynamax");
  await expect(activate).toBeDisabled();
  await nav("Campanha");
  async function nav(k) {
    await p.locator("nav").getByText(k, { exact: true }).click();
  }
  await p.getByText("Encontro", { exact: true }).click();
  await p.getByText("Encerrar encontro desta ficha").click();
  await nav("Ficha");
  await p.locator(".mon").first().click();
  await p.getByText("Evolução e formas", { exact: true }).click();
  await pick.selectOption("Dynamax");
  await activate.click();
  expect((await state()).team[0].hp).toBe(150);
  for (let i = 0; i < 3; i++) await p.getByText("Próximo turno").click();
  expect((await state()).team[0].hp).toBe(100);
  await pick.selectOption("Terastalização");
  await activate.click();
  expect((await state()).team[0].temp.tera).toBe(11);
  await p.getByText("Reverter", { exact: true }).click();
  await nav("Ficha");
  await p.locator(".mon").last().click();
  await p.getByText("Evolução e formas", { exact: true }).click();
  await pick.selectOption("Movimento Z");
  await p.getByLabel("Golpe de origem").selectOption("344");
  await activate.click();
  expect((await state()).team[1].moves[0].pp).toBe(14);
  await nav("Campanha");
  await p.getByText("Backup", { exact: true }).click();
  const download = p.waitForEvent("download");
  await p.getByText("Exportar para o grupo").click();
  const file = await (await download).path();
  const copy = JSON.parse((await import("node:fs")).readFileSync(file));
  expect(copy.sheets[0].notes).toBe("");
  copy.sheets[0].name = "Nova";
  await p.locator("input[type=file]").setInputFiles({
    name: "copia.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(copy)),
  });
  await p.getByText("Confirmar restauração").click();
  expect((await state()).name).toBe("Nova");
});
