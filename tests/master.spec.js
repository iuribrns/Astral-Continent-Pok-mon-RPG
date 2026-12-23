import { test, expect } from "@playwright/test";
import { blank, config } from "../src/model.js";
test("Mestre, segredo, captura, entrega e projeção do jogador", async ({
  page: p,
}) => {
  await p.route("https://raw.githubusercontent.com/**", (r) => r.abort());
  await p.goto("/#ficha");
  await p.waitForSelector("header");
  const a = { ...blank(), name: "Yuri" },
    b = { ...blank(), name: "Lia" };
  await p.evaluate(
    (data) => (localStorage["astral:journal:v1"] = JSON.stringify(data)),
    { config: config(), sheets: [a, b] },
  );
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => {
    throw e;
  });
  await p.reload();
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const nav = (name) =>
    p.locator("nav").getByText(name, { exact: true }).click();
  await p.getByText("Visão do mestre").click();
  await nav("Narrativa");
  await click("Todos");
  await click("Pista");
  await p.getByLabel("Nome do registro").fill("Ecos");
  await p.getByLabel("Texto para os jogadores").fill("Passos na areia");
  await p.getByLabel("Planejamento secreto").fill("Verdade oculta");
  await click("Revelar aos jogadores");
  await expect(p.getByText("Editar", { exact: true })).toBeVisible();
  await nav("Encontros");
  await p.getByLabel("Lia", { exact: true }).uncheck();
  await p.getByLabel("Pista visível").fill("Rastro");
  await click("Gerar prévia secreta");
  await click("Guardar encontro");
  await click("Enviar silhueta");
  await p.getByLabel("Ver como jogador").selectOption(a.id);
  await expect(
    p.getByRole("heading", { name: "Silhueta desconhecida" }),
  ).toBeVisible();
  await expect(p.locator("main")).not.toContainText("Wimpod");
  await expect(p.locator("main")).not.toContainText("Verdade oculta");
  await p.getByLabel("Ver como jogador").selectOption("");
  await click("Revelar identidade");
  await p
    .getByRole("combobox", { name: "Treinador", exact: true })
    .selectOption(a.id);
  await click("Confirmar captura");
  await expect(p.getByText("Confirmar captura")).toHaveCount(0);
  await nav("Painel");
  await p.getByLabel("Quantidade por pessoa").fill("5");
  await p.getByLabel("Motivo da entrega").fill("Resgate");
  await click("Confirmar entrega");
  await expect(p.getByLabel("Motivo da entrega")).toHaveValue("");
  await p.getByLabel("Ver como jogador").selectOption(b.id);
  await expect(p.locator("main")).toContainText("Passos na areia");
  await expect(p.locator("main")).not.toContainText("Resgate");
  expect(await p.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(
    true,
  );
  await p.reload();
  const s = await p.evaluate(
    () => JSON.parse(localStorage["astral:journal:v1"]).sheets,
  );
  expect(s[0].bag[4]).toBe(5);
  expect(s[0].team).toHaveLength(1);
  expect(s[1].bag).toEqual({});
  expect(s[1].dex).toEqual({});
});
test("Duplicar NPC gera outros IDs na equipe", async ({ page: p }) => {
  await p.route("https://raw.githubusercontent.com/**", (r) => r.abort());
  await p.goto("/#mestre/personagens");
  await p.getByLabel("Nome do registro").fill("Professor da sessão");
  await p.getByText("Incluir na equipe secreta").click();
  await expect(p.getByText("Retirar")).toBeVisible();
  await p.getByText("Salvar em segredo").click();
  await p.getByText("Duplicar").click();
  await p.getByText("Salvar em segredo").click();
  await expect(p.getByText("Duplicar")).toHaveCount(2);
  const entries = await p.evaluate(
    () => JSON.parse(localStorage["astral:journal:v1"]).world.entries,
  );
  expect(entries[0].id).not.toBe(entries[1].id);
  expect(entries[0].team[0].id).not.toBe(entries[1].team[0].id);
});
