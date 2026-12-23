import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
const rows = JSON.parse(readFileSync("public/data/partners.json")).rows;
test.beforeEach(async ({ page: p }) => {
  p.on("pageerror", (e) => {
    throw e;
  });
  await p.route("https://raw.githubusercontent.com/**", (r) => r.abort());
});
const route = (p, x) => p.evaluate((v) => (location.hash = v), x);
test("Portal público, movimento, Lore, mapa e atalhos", async ({ page: p }) => {
  await p.goto("/");
  await expect(p.locator(".panorama")).toBeVisible();
  await expect(p.locator(".rail,form")).toHaveCount(0);
  const check = async () =>
    expect(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);
  await check();
  const violations = (await new AxeBuilder({ page: p }).analyze()).violations;
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
    [],
  );
  const motion = p.locator(".motion button").last();
  if (await motion.isEnabled()) {
    await p.mouse.move(10, 100);
    await p.evaluate(() => window.scrollBy(0, 60));
    await p.waitForTimeout(330);
    const transforms = await p
      .locator("[data-plane]")
      .evaluateAll((list) => list.map((g) => g.style.transform));
    expect(new Set(transforms).size).toBe(4);
    await motion.click();
    await p.reload();
    await expect(motion).toHaveText("Ativar movimento");
  } else await expect(motion).toHaveText("Movimento reduzido");
  await p.getByText("Começar jornada", { exact: true }).first().click();
  await p.getByText("Continuar explorando").click();
  for (const url of [
    "continente/kredade",
    "lore/4",
    "guia",
    "pokedex",
    "especie/767",
    "convite",
  ]) {
    await route(p, url);
    await p.waitForTimeout(150);
    await check();
  }
  expect(
    await p.evaluate(() => localStorage["astral:journal:v1"]),
  ).toBeUndefined();
});
test("413 parceiros paginados, filtros, formas, sorteio e escolha no portal", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  await p.goto("/#parceiros");
  const more = p.getByText("Carregar mais");
  await more.waitFor();
  while (await more.count()) await more.click();
  expect(await p.locator(".choose small").allTextContents()).toEqual(
    rows
      .filter((x) => x.allowed)
      .map((x) => "#" + String(x.id).padStart(4, "0")),
  );
  const q = p.getByLabel("Buscar parceiro");
  for (const [name, root] of [
    ["Charizard", "Charmander"],
    ["#0025", "Pichu"],
  ]) {
    await q.fill(name);
    await expect(p.getByText("Conhecer " + root)).toBeVisible();
    await expect(p.getByText("Sortear parceiro")).toBeDisabled();
  }
  await q.fill("Poipole");
  await expect(p.locator("main")).toContainText("Ultra Beast");
  await q.fill("Zorua de Hisui");
  await p.getByText("Sortear parceiro").click();
  await expect(p.locator(".inspection select option:checked")).toContainText(
    "Hisui",
  );
  await p.getByText("Voltar à seleção").click();
  await q.fill("Vulpix-de-Alola");
  await p.locator(".choose").click();
  await expect(p.locator(".inspection select option:checked")).toContainText(
    "Alola",
  );
  await p.getByText("Voltar à seleção").click();
  await p.getByText("Limpar filtros").click();
  await p.locator("summary").first().click();
  await p.getByLabel("Iniciais tradicionais").check();
  await expect(p.getByRole("status")).toContainText("24 de 27");
  await p.getByText("Limpar filtros").click();
  await q.fill("00767");
  await p.locator(".choose").click();
  await p.getByLabel("Apelido de Wimpod").fill("Onda");
  await p.getByText("Escolher como parceiro").click();
  expect(
    await p.evaluate(() => localStorage["astral:journal:v1"]),
  ).toBeUndefined();
  await p.getByText("Começar jornada").click();
  await expect(p.getByLabel("Apelido de Wimpod")).toHaveValue("Onda");
  await p.getByPlaceholder("Ex. Yuri").fill("Yuri");
  await p.getByText(/Criação rápida/).click();
  await expect(p.locator(".wizard")).toContainText("Onda");
  await p.getByText("Enviar para aprovação").click();
  await p.waitForURL("**/#jornadas");
  await p.getByText("Visão do mestre").click();
  await p
    .getByLabel("Comentário e campos a corrigir")
    .fill("Revisar objetivos");
  await p.getByText("Solicitar alterações", { exact: true }).click();
  await expect(p.locator("main")).toContainText("Revisar objetivos");
  await route(p, "inicio");
  await p.getByText("Revisar ficha").click();
  await expect(p.getByPlaceholder("Ex. Yuri")).toHaveValue("Yuri");
  await p.getByText("Escolher depois").click();
  await p.getByText(/Criação rápida/).click();
  await p.getByText("Enviar para aprovação").click();
  await p.waitForURL("**/#jornadas");
  await p.getByText("Visão do mestre").click();
  await p.getByText("Aprovar ficha").click();
  await p.getByText("Abrir ficha de Yuri").click();
  await p.getByText("Escolher primeiro parceiro").click();
  await q.fill("Mewtwo");
  await expect(p.getByText("Sortear parceiro")).toBeDisabled();
  await q.fill("Riolu");
  await p.locator(".choose").click();
  await p.getByText("Escolher como parceiro").click();
  await p.waitForURL("**/#equipe");
  await route(p, "adicionar");
  await expect(
    p.getByRole("heading", { name: "Adicionar Pokémon" }),
  ).toBeVisible();
  await route(p, "inicio");
  await expect(p.getByText("Continuar jornada")).toBeVisible();
  await route(p, "especie/25");
  await expect(p.getByRole("heading", { name: "Pikachu" })).toBeVisible();
  await expect(p.getByText("Registrar avistamento")).toHaveCount(0);
  const data = await p.evaluate(() =>
    JSON.parse(localStorage["astral:journal:v1"]),
  );
  expect(data.sheets[0].team[0].sid).toBe(447);
  expect(data.sheets[0].dex[25]).toBeUndefined();
  expect(data.submissions).toHaveLength(1);
});
test("URL e rascunho antigos não liberam Pikachu nem recursos no cadastro rápido", async ({
  page: p,
}) => {
  await p.goto("/#criar/25/25");
  await expect(p.locator(".suggestion")).not.toContainText("Pikachu");
  await p.getByPlaceholder("Ex. Yuri").fill("Rascunho");
  await p.getByText("Rascunho salvo", { exact: true }).waitFor();
  await p.evaluate(() => {
    const key = "astral:draft:local:new",
      data = JSON.parse(localStorage[key]);
    localStorage[key] = JSON.stringify({
      ...data,
      sid: 25,
      initialForm: 25,
      balance: 45000,
      level: 91,
      bag: { 1: 500 },
      bio: "Preservada",
      badges: "Vitória",
    });
  });
  await p.goto("/#inicio");
  await p.getByText("Retomar ficha").click();
  await expect(p.getByPlaceholder("Ex. Yuri")).toHaveValue("Rascunho");
  await p.getByText(/Criação rápida/).click();
  await expect(p.locator(".wizard")).toContainText("Preservada");
  await expect(p.locator(".wizard")).toContainText("Sem parceiro inicial");
  await expect(p.locator(".wizard")).not.toContainText("45000");
  await p.getByText("Enviar para aprovação").click();
  await p.waitForURL("**/#jornadas");
  await p.getByText("Visão do mestre").click();
  await p.getByText("Aprovar ficha").click();
  await p.getByText("Abrir ficha de Rascunho").click();
  const sheet = await p.evaluate(
    () => JSON.parse(localStorage["astral:journal:v1"]).sheets[0],
  );
  expect(sheet.bag).toEqual({});
  expect(sheet.balance).toBe(0);
  expect(sheet.badges).toBe("");
  expect(sheet.team).toHaveLength(0);
});
