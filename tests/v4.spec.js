import { test, expect } from "@playwright/test";
import { blank, config, receive } from "../src/model.js";
import { baseMon } from "../src/companion.js";
import { readFileSync } from "node:fs";
const db = JSON.parse(readFileSync("public/data/catalog.json"));
test.beforeEach(async ({ page: p }) => {
  await p.route("https://raw.githubusercontent.com/**", (r) => r.abort());
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => {
    throw e;
  });
});
const fit = async (p) =>
  expect(await p.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(
    true,
  );
async function init(p) {
  const a = { ...blank(), name: "Yuri", bag: { 17: 2 } };
  for (const id of [767, 447])
    receive(
      a,
      {
        ...baseMon(db.dex[id].forms[0]),
        hp: 8,
        moves: [{ id: 33, pp: 1, max: 5 }],
      },
      "Acampamento",
    );
  await p.goto("/#ficha");
  await p.waitForSelector("header");
  await p.evaluate(
    (data) => (localStorage["astral:journal:v1"] = JSON.stringify(data)),
    { sheets: [a], config: config() },
  );
  await p.reload();
  return a;
}
const go = (p, hash) => p.evaluate((hash) => (location.hash = hash), hash);
const read = (p) =>
  p.evaluate(() => JSON.parse(localStorage["astral:journal:v1"]));
test("Centrais públicas, busca e volta conservam filtros e estoques", async ({
  page: p,
}) => {
  for (const [kind, term] of [
    ["itens", "Poção"],
    ["habilidades", "Prankster"],
    ["brilhantes", "Wimpod"],
  ]) {
    await p.goto("/#dex/" + kind);
    const input = p.getByLabel("Buscar na Dex");
    await input.fill(term);
    await p.locator(".fieldIndex article a").first().click();
    await p.getByText("Voltar", { exact: true }).click();
    await expect(input).toHaveValue(term);
    await fit(p);
  }
  const a = await init(p);
  await go(p, "dex/habilidades");
  await p.getByLabel("Buscar na Dex").fill("Prankster");
  await p.locator(".fieldIndex article a").first().click();
  await expect(
    p.getByText("Nenhum exemplar com esta habilidade ativa."),
  ).toBeVisible();
  await go(p, "dex/itens");
  await p.getByLabel("Buscar na Dex").fill("Poção");
  await expect(p.locator(".fieldIndex article").first()).toContainText(
    "2 na Bolsa",
  );
  await go(p, "dex/brilhantes");
  await expect(p.getByText(/0 espécies vistas/)).toBeVisible();
  expect((await read(p)).sheets[0]).toEqual(a);
});
test("Da criação de uma subárea à Bolsa, com formação preservada e 30 físico", async ({
  page: p,
}) => {
  const a = await init(p);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await go(p, "mestre/mundo");
  await p.getByLabel("Nome do registro").fill("Gruta");
  await p
    .locator("summary")
    .filter({ hasText: /subáreas/ })
    .click();
  await click("Adicionar subárea");
  await p.getByLabel("Habilitar subárea").check();
  await click("Salvar em segredo");
  await p.getByText("Editar", { exact: true }).waitFor();
  await go(p, "mestre/encontros");
  await click("Todos");
  await click("Fixar tabela e chamar grupo · 1");
  await p.getByText("Rolar 1d30", { exact: true }).waitFor();
  const id = (await read(p)).world.encounters[0].id;
  await go(p, "formacao/" + id);
  await click("Escalar Wimpod");
  await click("Escalar Riolu");
  await p.getByRole("button", { name: "Líder", exact: true }).last().click();
  await p.getByRole("link", { name: "Wimp Out", exact: true }).first().click();
  await p.getByText("Voltar", { exact: true }).click();
  await expect(p.locator(".slot").first()).toContainText("Riolu");
  await fit(p);
  await p.getByPlaceholder("Cavernas").fill("Rochas");
  await click("Salvar formação");
  await click("Rochas");
  await click("Confirmar equipe · 2/6");
  await p.getByText(/Equipe confirmada/).waitFor();
  await go(p, "mestre/encontros");
  await click("Iniciar e bloquear equipes");
  await p.getByLabel("Face natural").fill("30");
  await click("Registrar dado físico");
  await p.getByText(/30 crítico/).waitFor();
  await click("Revelar identidade");
  await p
    .getByRole("combobox", { name: "Treinador", exact: true })
    .selectOption(a.id);
  await click("Confirmar captura");
  await expect(p.getByText("Confirmar captura")).toHaveCount(0);
  await go(p, "bolsa");
  await expect(p.locator(".monGrid article")).toHaveCount(3);
  await fit(p);
  const s = (await read(p)).sheets[0];
  expect([447, 443]).toContain(s.team[2].sid);
  expect(s.team[0].id).toBe(a.team[0].id);
  expect(s.lastFormation.ids[0]).toBe(a.team[1].id);
  expect(s.team[0].moves[0].pp).toBe(1);
  expect(s.team[2].face).toBe(30);
});
