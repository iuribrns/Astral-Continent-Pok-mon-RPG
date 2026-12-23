import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
import { blank, receive, config, uid } from "../src/model.js";
import { baseMon } from "../src/companion.js";
import { command } from "../src/world.js";
import { sample } from "../src/expedition.js";
const db = JSON.parse(readFileSync("public/data/catalog.json"));
const c = config(),
  s = { ...blank(), name: "Yuri" },
  w = {};
for (const sid of [767, 447, 25, 133]) {
  const m = baseMon(db.dex[sid].forms[0], "", 10);
  m.shiny = sid === 447;
  m.hp = 16;
  m.moves = [{ id: 33, pp: 31, max: 35 }];
  receive(s, m, "Ficha de teste");
}
const id = uid(),
  entry = {
    kind: "Local",
    title: "Gruta da Lua",
    region: "Eylinni",
    id: uid(),
    areas: [{ ...sample("Caverna rochosa"), enabled: true }],
  };
function send(event) {
  command(
    w,
    [s],
    event,
    { gm: true, name: "Mestre" },
    { ...db, version: c.version },
    "Teste",
  );
}
send({ op: "entry", entry });
send({
  op: "expedition",
  id,
  targets: [s.id],
  place: entry.id,
  area: entry.areas[0].id,
  limit: 6,
  revision: 1,
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const url =
  process.env.PORTAL_URL ||
  "http://127.0.0.1:4275/Astral-Continent-Pok-mon-RPG/";
assert.equal(new URL(url).hostname, "127.0.0.1");
mkdirSync("docs/v4", { recursive: true });
try {
  for (const width of [1440, 390]) {
    const ctx = await browser.newContext({
      viewport: { width, height: width === 390 ? 844 : 950 },
    });
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("https://raw.githubusercontent.com/PokeAPI/sprites/**", (r) =>
      r.fulfill({
        path: resolve(
          process.env.SPRITES || "../work/images",
          "sprites",
          r.request().url().split("/sprites/").at(-1),
        ),
      }),
    );
    await p.goto(url + "#ficha");
    await p.waitForSelector("header");
    await p.evaluate(
      (data) => {
        localStorage["astral:journal:v1"] = JSON.stringify(data);
        localStorage.astralTheme = innerWidth === 390 ? "dark" : "light";
      },
      { sheets: [s], world: w, config: c },
    );
    await p.reload();
    await p.waitForSelector(".profile");
    await p.emulateMedia({ media: "print" });
    assert((await p.pdf()).length > 5000);
    await p.emulateMedia({ media: "screen" });
    for (const [route, selector, label] of [
      ["bolsa", ".monGrid .art", "bolsa"],
      ["formacao/" + id, ".slot", "formacao"],
      ["dex/brilhantes", ".pair img", "brilhantes"],
      ["dex/itens", ".fieldIndex .itemIcon", "itens"],
      ["dex/habilidades", ".fieldIndex article", "habilidades"],
    ]) {
      await p.evaluate((route) => (location.hash = route), route);
      await p.waitForSelector(selector);
      if (label === "formacao")
        for (const name of ["Wimpod", "Riolu"])
          await p.getByRole("button", { name: "Escalar " + name }).click();
      await p.evaluate(async () => {
        window.scrollTo(0, 0);
        await document.fonts.ready;
        await Promise.all(
          [...document.images]
            .filter((i) => i.getBoundingClientRect().top < innerHeight)
            .map((i) => i.decode()),
        );
      });
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
      const issues = (
        await new AxeBuilder({ page: p })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze()
      ).violations;
      console.log(
        width,
        label,
        issues.map((v) => [v.id, v.nodes[0].target]),
      );
      assert.equal(issues.length, 0);
      if (["bolsa", "brilhantes", "formacao"].includes(label))
        await p.screenshot({ path: "docs/v4/" + label + "-" + width + ".png" });
    }
    await p.reload();
    await p.waitForSelector(".fieldIndex");
    assert.deepEqual(errors, []);
    await ctx.close();
  }
} finally {
  await browser.close();
}
