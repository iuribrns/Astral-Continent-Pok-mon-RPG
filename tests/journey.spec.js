import { test, expect } from "@playwright/test";
test("Galeria, kit, prévia, edição, vínculo e memória persistentes", async ({
  page: p,
}) => {
  await p.route("https://raw.githubusercontent.com/**", (r) => r.abort());
  await p.goto("/");
  await p.getByPlaceholder("Ex. Yuri").fill("Lia");
  const click = async (name) =>
    p.getByRole("button", { name, exact: true }).click();
  await p.getByText(/Aparência e galeria/).click();
  const buffer = await p.screenshot({
    clip: { x: 0, y: 0, width: 80, height: 160 },
  });
  await p
    .locator("input[type=file]")
    .first()
    .setInputFiles({ name: "foto.png", mimeType: "image/png", buffer });
  await expect(p.locator(".portrait img")).toBeVisible();
  await click("Continuar");
  await p.getByRole("textbox", { name: "Biografia" }).fill("Início");
  await click("Inspirar personagem");
  await click("Acrescentar sugestão");
  await expect(p.getByRole("textbox", { name: "Biografia" })).toHaveValue(
    /^Início./s,
  );
  await click("Continuar");
  await p
    .getByRole("button", { name: /Bulbasaur/ })
    .first()
    .click();
  await expect(p.locator(".forecast")).toContainText("PP");
  await click("Treinador");
  await click("Revisar");
  await click("Criar e abrir ficha");
  await p.locator(".mon").first().click();
  await click("Memórias");
  await p.getByLabel("Título da memória").fill("Encontro na ilha");
  await click("Salvar memória");
  for (const n of [49, 50]) {
    await p.getByLabel("Novo valor").fill(String(n));
    await p.getByLabel("Motivo").fill("Treino");
    await click("Registrar vínculo");
  }
  await p.reload();
  await expect(p.locator(".forecast")).toContainText("Familiaridade");
  await click("Memórias");
  await expect(p.getByText("Encontro na ilha", { exact: true })).toBeVisible();
  await p.locator('nav [href="#ficha"]').click();
  await expect(p.locator(".profile .portrait img")).toBeVisible();
  await p.getByText("Editar ficha").click();
  await click("Continuar");
  await click("Continuar");
  await click("Revisar");
  await click("Salvar ficha");
  await expect(p.locator(".profile")).toBeVisible();
  const raw = await p.evaluate(() => localStorage["astral:journal:v1"]);
  expect(raw).not.toContain("data:image");
  const s = JSON.parse(raw).sheets[0];
  expect(s.bag[4]).toBe(5);
  expect(s.team[0].moves.length).toBeGreaterThan(0);
});
test("Colagem, importação HTTPS, arquivo inválido e restauração das imagens", async ({
  page: p,
}) => {
  await p.route("https://raw.githubusercontent.com/**", (r) => r.abort());
  await p.goto("/");
  await p.getByPlaceholder("Ex. Yuri").fill("Teste de mídias");
  await p.getByText(/Aparência e galeria/).click();
  const data = await p.screenshot({
    clip: { x: 0, y: 10, width: 80, height: 180 },
  });
  await p
    .locator("input[type=file]")
    .first()
    .evaluate((el, b64) => {
      const files = new DataTransfer();
      files.items.add(
        new File(
          [Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))],
          "teste.png",
          { type: "image/png" },
        ),
      );
      el.dispatchEvent(
        new ClipboardEvent("paste", { bubbles: true, clipboardData: files }),
      );
    }, data.toString("base64"));
  await expect(p.locator(".portrait img")).toBeVisible();
  await p.route("https://example.org/foto.png", (r) =>
    r.fulfill({
      status: 200,
      headers: { "Access-Control-Allow-Origin": "*" },
      contentType: "image/png",
      body: data,
    }),
  );
  await p.getByText("Importar de HTTPS").first().click();
  await p
    .getByLabel("Endereço da imagem")
    .first()
    .fill("https://example.org/foto.png");
  await p.getByText("Copiar imagem").first().click();
  await expect(p.getByText("Remover imagem", { exact: true })).toHaveCount(2);
  await p
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "falso.png",
      mimeType: "image/png",
      buffer: Buffer.from("arquivo inválido"),
    });
  await expect(p.locator(".toast")).toContainText("Formato");
  await p.getByText(/Criação rápida/).click();
  await p.getByRole("button", { name: "Criar e abrir ficha" }).click();
  await p.getByText("Editar ficha").waitFor();
  const route = (x) => p.evaluate((v) => (location.hash = v), x);
  await route("campanha/backup");
  const file = p.waitForEvent("download");
  await p.getByText("Exportar minhas fichas privadas").click();
  const path = await (await file).path();
  await p.evaluate(() => {
    localStorage.clear();
  });
  await p.reload();
  p.on("dialog", (d) => d.accept());
  await p.locator("input[type=file]").setInputFiles(path);
  await p.getByText("Confirmar restauração").click();
  await expect(p.locator(".profile .portrait img")).toBeVisible();
  await p.reload();
  await expect(p.locator(".profile .whole").first()).toBeVisible();
});
test("Artes e personalidades de dois Wimpod são independentes", async ({
  page: p,
}) => {
  await p.route("https://raw.githubusercontent.com/**", (r) => r.abort());
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const state = () =>
    p.evaluate(
      () => JSON.parse(localStorage["astral:journal:v1"]).sheets[0].team,
    );
  await p.goto("/");
  await p.getByPlaceholder("Ex. Yuri").fill("Yuri");
  await click("Escolher Wimpod");
  await p.getByText(/Criação rápida/).click();
  await click("Criar e abrir ficha");
  await p.locator(".mon").first().waitFor();
  await p.evaluate(() => (location.hash = "adicionar/767"));
  await p.getByText("Confirmar para Yuri").click();
  await expect(p.locator(".mon")).toHaveCount(2);
  const ids = (await state()).map((m) => m.id);
  for (let i = 0; i < 2; i++) {
    await p.evaluate((id) => (location.hash = "companheiro/" + id), ids[i]);
    await click("Personalidade");
    await p.getByLabel("Temperamento").fill(i ? "Curioso" : "Calmo");
    await p.getByLabel("Temperamento").blur();
    const buffer = await p.screenshot({
      clip: { x: 0, y: 0, width: 80 + i * 10, height: 100 },
    });
    await p
      .locator("input[type=file]")
      .first()
      .setInputFiles({ name: "foto.png", mimeType: "image/png", buffer });
    await expect(p.locator(".overview img")).toHaveAttribute(
      "src",
      /^data:image/,
    );
    await expect.poll(async () => !!(await state())[i].art).toBe(true);
  }
  const pair = await state();
  expect(pair[0].art).not.toEqual(pair[1].art);
  expect(pair.map((m) => m.personality)).toEqual(["Calmo", "Curioso"]);
  await click("Restaurar arte da Pokédex");
  await expect.poll(async () => (await state())[1].art).toBeUndefined();
  expect((await state())[0].art).toEqual(pair[0].art);
});
