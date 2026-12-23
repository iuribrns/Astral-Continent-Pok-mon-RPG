import { config } from "../src/model.js";
import { approve, choose } from "./flow.js";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test.beforeEach(async ({ page }) => {
  await page.route("https://raw.githubusercontent.com/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"/>',
    }),
  );
  await page.goto("/#criar");
  await expect(
    page.getByRole("heading", { name: "Criar ficha" }),
  ).toBeVisible();
  page.on("dialog", (d) => d.accept());
  page.on("pageerror", (e) => {
    throw e;
  });
});
async function wizard(p, name, first = true) {
  await p.getByPlaceholder("Ex. Yuri").fill(name);
  if (first) await choose(p);
  for (const text of ["Continuar", "Continuar"])
    await p.getByRole("button", { name: text }).click();
  if (first) {
    await p.getByRole("button", { name: "Pesquisador" }).click();
  }
  await p.getByRole("button", { name: "Revisar" }).click();
  await approve(p);
  await expect(
    p.getByRole("heading", { name: "Ficha do treinador" }),
  ).toBeVisible();
}
const stored = (p) =>
  p.evaluate(() => JSON.parse(localStorage["astral:journal:v1"]));
async function nav(p, k) {
  await p.locator("nav").getByText(k, { exact: true }).click();
}
test("acessibilidade e navegação", async ({ page: p }) => {
  const { violations } = await new AxeBuilder({ page: p }).analyze();
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
    [],
  );
  for (const path of [
    "ficha",
    "pokedex",
    "especie/767",
    "especie/1025",
    "lore",
  ]) {
    await p.evaluate((x) => (location.hash = x), path);
    await p.waitForTimeout(170);
    expect(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);
  }
  await expect(p.getByText("O grande conflito")).toBeVisible();
});
test("Nacional, consulta sem progresso e versões", async ({ page: p }) => {
  await nav(p, "Pokédex");
  const input = p.getByLabel("Buscar na Pokédex");
  await expect(p.locator(".tile")).toHaveCount(30);
  for (const [q, val] of [
    ["#0001", "Bulbasaur"],
    ["Mr. Mime", "Mr. Mime"],
    ["raichu-alola", "Raichu"],
    ["#1025", "Pecharunt"],
  ]) {
    await input.fill(q);
    await expect(p.locator(".tile").first()).toContainText(val);
  }
  await p.locator(".tile").first().click();
  await p.getByRole("button", { name: "Golpes" }).click();
  await expect(p.getByText(/registros de aprendizado/)).toBeVisible();
  await p.getByText("Voltar", { exact: true }).click();
  await expect(input).toHaveValue("#1025");
  await input.fill("Bulbasaur");
  await p.locator(".tile").first().click();
  await p.getByRole("button", { name: "Golpes" }).click();
  await p
    .getByRole("combobox", { name: "Versão", exact: true })
    .selectOption("1");
  const before = await p.getByText(/registros de aprendizado/).textContent();
  await p
    .getByRole("combobox", { name: "Versão", exact: true })
    .selectOption("25");
  await expect(p.getByText(/registros de aprendizado/)).not.toHaveText(before);
});
test("Yuri, poções, evolução, fichas independentes e PC", async ({
  page: p,
}) => {
  test.setTimeout(65000);
  await p.evaluate(
    (data) => (localStorage["astral:journal:v1"] = JSON.stringify(data)),
    { version: 2, sheets: [], config: { ...config(), entry: { level: 30 } } },
  );
  await p.reload();
  await wizard(p, "Yuri");
  await p.reload();
  await p.locator(".mon").first().click();
  await p.getByText("Dano", { exact: true }).click();
  await p.getByText("Usar item", { exact: true }).click();
  await p.getByText("Poção", { exact: false }).first().click();
  await p.getByRole("button", { name: "Usar", exact: true }).click();
  expect((await stored(p)).sheets[0].bag[17]).toBe(1);
  await p.getByText("Poção", { exact: false }).first().click();
  await expect(
    p.getByRole("button", { name: "Usar", exact: true }),
  ).toBeDisabled();
  await nav(p, "Pokédex");
  await p.getByLabel("Buscar na Pokédex").fill("1025");
  await p.locator(".tile").first().click();
  await expect(p.getByRole("heading", { name: "Pecharunt" })).toBeVisible();
  expect(Object.keys((await stored(p)).sheets[0].dex)).toHaveLength(1);
  await nav(p, "Equipe");
  for (let i = 1; i <= 6; i++) {
    await p.getByText("Adicionar Pokémon").click();
    await p.getByRole("button", { name: /Wimpod/ }).click();
    await p.getByText("Confirmar para Yuri").click();
    if (i === 1) {
      const a = (await stored(p)).sheets[0];
      expect(a.team).toHaveLength(2);
      expect(Object.keys(a.dex)).toHaveLength(1);
      await p.locator(".mon").first().click();
      await p.getByText("Evolução e formas", { exact: true }).click();
      await p.getByText("Prévia de Golisopod").click();
      await p.getByText("Confirmar evolução").click();
      const b = (await stored(p)).sheets[0];
      expect(b.team[0].id).toBe(a.team[0].id);
      expect(b.team[0].sid).toBe(768);
      expect(Object.keys(b.dex)).toHaveLength(2);
      await nav(p, "Equipe");
    }
  }
  await expect(p.getByRole("heading", { name: /PC · 1/ })).toBeVisible();
  await nav(p, "Equipe");
  await p.getByLabel("Descer").first().click();
  expect((await stored(p)).sheets[0].team[1].sid).toBe(768);
  await p.getByLabel("Selecionar personagem").selectOption("new");
  await wizard(p, "Lia", false);
  expect((await stored(p)).sheets[1].dex).toEqual({});
});
