import { chromium } from "playwright";
import { resolve } from "node:path";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const root = process.env.PORTAL_URL || "http://127.0.0.1:4201/";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
mkdirSync("docs/v3", { recursive: true });
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const mobile = width < 680;
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
      locale: "pt-BR",
    });
    p.setDefaultTimeout(9000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    if (process.env.SPRITES)
      await p.route(
        "https://raw.githubusercontent.com/PokeAPI/sprites/**",
        (r) => {
          const file = r.request().url().split("/sprites/").at(-1);
          return r.fulfill({
            path: resolve(process.env.SPRITES, "sprites", file),
          });
        },
      );
    await p.clock.setFixedTime(new Date(2026, 1, 1, 11));
    await p.goto(root);
    const shot = async (label) => {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(320);
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
      await p.screenshot({ path: "docs/v3/" + label + "-" + width + ".png" });
    };
    await p.waitForSelector(".panorama.day");
    await shot("portal-claro");
    await p.clock.setFixedTime(new Date(2026, 1, 1, 22));
    if (mobile) await p.getByLabel("Menu").tap();
    await p.getByRole("button", { name: "Tema escuro" }).click();
    await p.reload();
    await p.waitForSelector(".dark .panorama.night");
    await shot("portal-escuro");
    await p.getByText("Explorar parceiros").click();
    await p.getByLabel("Buscar parceiro").fill("Wimpod");
    await p.locator(".choose").click();
    await p.locator(".inspection .art").waitFor();
    await p.getByLabel("Buscar parceiro").evaluate((el) => el.blur());
    if (!mobile) {
      await p.getByLabel("Buscar parceiro").fill("");
      await p.locator(".selection").evaluate((el) => el.scrollIntoView());
    }
    await shot("previa");
    await p.getByText("Escolher como parceiro").click();
    await p.getByText("Começar jornada").click();
    await p.getByPlaceholder("Ex. Yuri").fill("Yuri");
    await p.getByLabel("Idade", { exact: true }).fill("18");
    await p.getByRole("button", { name: "Continuar", exact: true }).click();
    await p
      .getByRole("textbox", { name: "Biografia" })
      .fill(
        "Chegou a Eylinni para investigar os relatos de Pokémon em perigo.",
      );
    await p
      .getByRole("textbox", { name: "Personalidade" })
      .fill("Curioso e atento aos detalhes.");
    await p
      .getByRole("textbox", { name: "Objetivos" })
      .fill("Explorar as trilhas das três regiões.");
    await p.getByRole("button", { name: "Continuar", exact: true }).click();
    await p.getByRole("button", { name: "Treinador", exact: true }).click();
    await p.getByRole("button", { name: "Revisar", exact: true }).click();
    await p.getByText("Enviar para aprovação").click();
    await p.getByText("Visão do mestre").click();
    await p.getByText("Fila de fichas").evaluate((el) => el.scrollIntoView());
    await p
      .locator(".toast")
      .click({ timeout: 800 })
      .catch(() => {});
    await shot("fila");
    await p.getByText("Aprovar ficha").click();
    await p.getByText(/Abrir ficha de Yuri/).click();
    await p.locator(".profile").waitFor();
    await p.goto(root + "#inicio");
    await p.reload();
    await p.getByText("Continuar jornada").click();
    await p.locator(".profile").waitFor();
    if (!mobile) assert((await p.pdf({ format: "A4" })).length > 10000);
    assert.deepEqual(errors, []);
    console.log(width, "OK");
    await p.close();
  }
} finally {
  await browser.close();
}
