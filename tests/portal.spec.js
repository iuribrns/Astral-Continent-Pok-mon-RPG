import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#cards button")).toHaveCount(4);
});

test("a página cabe na tela e passa pelas verificações de acessibilidade", async ({
  page,
}) => {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map(({ id, nodes }) => [id, nodes.map((n) => n.target)]),
  ).toEqual([]);
});

test("abre o Atlas e guarda a ficha no navegador", async ({ page }) => {
  await page.getByRole("button", { name: "Explorar continente" }).click();
  await expect(page.getByRole("dialog", { name: "Atlas" })).toBeVisible();
  await page.getByRole("button", { name: "Fechar" }).click();
  const ficha = page.getByRole("button", { name: "Minha ficha" });
  await ficha.click();
  await page.getByLabel("Treinador").fill("Luna");
  await page.reload();
  await ficha.click();
  await expect(page.getByLabel("Treinador")).toHaveValue("Luna");
});

test("som e rolagem de dado", async ({ page }) => {
  const sound = page.getByRole("button", { name: "Som ambiente" });
  for (const enabled of ["true", "false"]) {
    await sound.click();
    await expect(sound).toHaveAttribute("aria-pressed", enabled);
  }
  await page.getByRole("button", { name: /Rolador de dados/ }).click();
  await page.getByRole("button", { name: "d20", exact: true }).click();
  await expect(page.locator("output")).toHaveText(/^d20 → ([1-9]|1[0-9]|20)$/);
});
