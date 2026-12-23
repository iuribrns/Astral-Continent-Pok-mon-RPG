import { sample } from "../src/expedition.js";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const errors = [];
const child = spawn(process.execPath, ["server/start.js"], {
  env: {
    ...process.env,
    HOST: "127.0.0.1",
    FIRST_INVITE: "bootstrap-teste",
    DB_FILE: ":memory:",
    PORT: "4389",
  },
  stdio: "inherit",
});
try {
  await delay(1200);
  assert.equal(child.exitCode, null);
  async function open(name, code) {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(8500);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    await p.route("https://raw.githubusercontent.com/**", (r) => r.abort());
    await p.goto("http://127.0.0.1:4389/");
    await p.locator(".panorama").waitFor();
    await p.getByText("Explorar parceiros").click();
    await p.locator(".choose").first().waitFor();
    const link = code && name === "Lia";
    await p.evaluate(
      (hash) => (location.hash = hash),
      link ? "convite/" + code : "ficha",
    );
    if (code && !link) await p.getByText("Tenho um convite").click();
    await p.getByLabel("Usuário").fill(name);
    await p.getByLabel("Senha").fill("exemplo-de-conta");
    if (link)
      assert.equal(
        await p.getByLabel("Convite", { exact: true }).inputValue(),
        code,
      );
    else if (code) await p.getByLabel("Convite", { exact: true }).fill(code);
    await p.locator("form .primary").click();
    if (link) {
      await p.waitForURL("**/#jornadas");
      await p.getByText("Criar ficha", { exact: true }).click();
    }
    await p.waitForSelector("header");
    return p;
  }
  const g = await open("Mestre", "bootstrap-teste");
  const route = (p, path) =>
    p.evaluate((x) => {
      location.hash = x;
    }, path);
  await route(g, "campanha/mestre");
  async function add(name) {
    await g.getByText("Gerar convite individual").click();
    const code = await g.locator("code").last().innerText();
    const p = await open(name, code);
    await route(p, "criar/767");
    await p.getByPlaceholder("Ex. Yuri").fill(name);

    if (name === "Yuri") {
      await p.getByText(/Aparência e galeria/).click();
      const buffer = await p.screenshot({
        clip: { x: 0, y: 0, width: 80, height: 160 },
      });
      await p
        .locator("input[type=file]")
        .first()
        .setInputFiles({ name: "foto.png", mimeType: "image/png", buffer });
      await p.locator(".portrait img").waitFor();
    }
    for (const t of [
      "Continuar",
      "Continuar",
      "Revisar",
      "Enviar para aprovação",
    ])
      await p.getByRole("button", { name: t, exact: true }).click();
    await p.waitForURL("**/#jornadas");
    await route(g, "mestre/painel");
    await g.reload();
    if (name === "Lia") {
      await g.getByText("Aprovar ficha").waitFor();
      const statuses = await g.evaluate(async () => {
        const send = async (action, args = {}) =>
          fetch("./api", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + sessionStorage.astralToken,
            },
            body: JSON.stringify({
              action,
              request: crypto.randomUUID(),
              ...args,
            }),
          });
        const a = (await (await send("state")).json()).submissions.find(
          (a) => a.draft.name === "Lia",
        );
        return Promise.all(
          [1, 2].map(
            async () =>
              (
                await send("decide", {
                  id: a.id,
                  rev: a.rev,
                  status: "Aprovada",
                })
              ).status,
          ),
        );
      });
      assert.deepEqual(statuses.sort(), [200, 403]);
      await g.reload();
    } else await g.getByText("Aprovar ficha").click();
    await g.getByText("Aprovada", { exact: true }).first().waitFor();
    await p.getByText("Continuar jornada").click();
    await p.waitForSelector(".mon");
    await route(g, "campanha/mestre");
    await g.reload();
    await g.waitForSelector("header");
    return p;
  }
  const a = await add("Yuri"),
    b = await add("Lia");
  await route(g, "mestre/narrativa");
  await g.getByLabel("Yuri", { exact: true }).check();
  await g.getByRole("button", { name: "Pista", exact: true }).click();
  await g.getByLabel("Nome do registro").fill("Rastro individual");
  await g.getByLabel("Texto para os jogadores").fill("Pista visível");
  await g.getByLabel("Planejamento secreto").fill("Parte secreta");
  await g.getByText("Revelar aos jogadores").click();
  await g.getByText("Editar", { exact: true }).waitFor();
  await route(a, "campanha/mural");
  await route(b, "campanha/mural");
  await a.getByRole("heading", { name: "Rastro individual" }).waitFor();
  assert(!(await b.getByText("Rastro individual").count()));
  assert(!(await a.getByText("Parte secreta").count()));
  const a2 = await open("Yuri");
  await a2.locator(".profile .portrait img").waitFor();
  await route(a2, "mestre/painel");
  await a2.getByText(/Acesso restrito/).waitFor();
  async function request(page, event) {
    const result = await page.evaluate(async (event) => {
      const response = await fetch("./api", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + sessionStorage.astralToken,
        },
        body: JSON.stringify({
          action: event ? "world" : "state",
          request: crypto.randomUUID(),
          event,
        }),
      });
      return response.json();
    }, event);
    if (result.error) throw Error(result.error);
    return result;
  }
  const players = [a, b];
  const data = await Promise.all(players.map((p) => request(p)));
  const targets = data.map((x) => x.sheets[0].id);
  const prize = {
    id: crypto.randomUUID(),
    op: "reward",
    kind: "Moedas",
    qty: 100,
    targets,
    why: "Teste de concorrência",
  };
  async function oneSuccess(promises) {
    const result = await Promise.allSettled(promises);
    assert.equal(result.filter((r) => r.status === "fulfilled").length, 1);
  }
  await oneSuccess([request(g, prize), request(g, prize)]);
  const id = crypto.randomUUID();
  await request(g, {
    op: "entry",
    targets,
    entry: {
      id,
      kind: "Loja",
      title: "Teste",
      sku: 17,
      price: 50,
      sell: 10,
      stock: 1,
    },
  });
  await oneSuccess(
    players.map((p, i) =>
      request(p, { op: "buy", person: targets[i], id, price: 50, qty: 1 }),
    ),
  );
  const wild = crypto.randomUUID();
  await request(g, {
    op: "prepare",
    id: wild,
    mon: { ...data[0].sheets[0].team[0], id: crypto.randomUUID() },
  });
  await request(g, { op: "reveal", id: wild, targets, full: true });
  await oneSuccess(
    targets.map((person) =>
      request(g, { op: "capture", id: wild, person, ball: 4 }),
    ),
  );
  const after = await Promise.all(
    players.map((p) => request(p).then((x) => x.sheets[0])),
  );
  assert.deepEqual(after.map((s) => s.team.length).sort(), [1, 2]);
  assert.deepEqual(
    after.map((s) => s.balance).sort((x, y) => x - y),
    [50, 100],
  );
  assert(after.every((s) => s.balance === 100 - 50 * (s.bag[17] || 0)));
  console.log(
    "OK · concorrência HTTP para aprovação, entrega, captura e última unidade",
  );
  const g2 = await open("Mestre");
  const area = sample("Caverna rochosa");
  area.enabled = true;
  area.rows.push({ tier: 0, weight: 1, sid: 10, trait: "perto da água" });
  const place = crypto.randomUUID();
  await request(g, {
    op: "entry",
    entry: { id: place, kind: "Local", title: "Caverna", areas: [area] },
  });
  async function openArea() {
    const id = crypto.randomUUID();
    await request(g, {
      op: "expedition",
      place,
      revision: 1,
      area: area.id,
      targets,
      id,
      limit: 2,
    });
    return id;
  }
  for (let i = 0; i < 3; i++) {
    const id = await openArea();
    await request(g, { op: "exploreRoll", id, face: 7 });
    await request(g, { op: "reveal", id, full: true });
    await request(g, { op: "close", id });
  }
  const attempt = await openArea();
  for (const p of players) {
    await route(p, "formacao/" + attempt);
    await p.reload();
    await p
      .getByRole("button", { name: /Escalar/ })
      .first()
      .click();
    await p.getByPlaceholder("Cavernas").fill("Floresta");
    await p.getByRole("button", { name: "Salvar formação" }).click();
    await p.getByRole("button", { name: "Floresta", exact: true }).waitFor();
    await p.getByRole("button", { name: /Confirmar equipe/ }).click();
    await p.getByText(/Equipe confirmada/).waitFor();
  }
  await request(g, { op: "lock", id: attempt });
  await Promise.all(
    [g, g2].map((p) =>
      request(p, {
        op: "exploreRoll",
        id: attempt,
        face: 12,
        hint: "marcas no solo",
      }),
    ),
  );
  await Promise.all([g, g2, a, a2, b].map((p) => p.reload()));
  const campaign = (await request(g)).world;
  const current = campaign.encounters.filter((e) => e.id === attempt);
  assert.equal(current.length, 1);
  assert.deepEqual(current[0].result.weights, [2, 1]);
  assert.equal(
    Object.values(campaign.traces)[0].history.filter((t) => t.hint).length,
    1,
  );
  assert.deepEqual((await request(g2)).world.encounters[0], current[0]);
  for (const p of [a, b, a2]) {
    const data = await request(p);
    assert(!JSON.stringify(data).includes(current[0].mon.id));
    assert.equal(data.sheets[0].formations[0].name, "Floresta");
  }
  await request(g, { op: "reveal", id: attempt, full: true, seen: true });
  await oneSuccess(
    [g, g2].map((p, i) =>
      request(p, { op: "capture", id: attempt, person: targets[i] }),
    ),
  );
  await Promise.all([g, g2, a, a2, b].map((p) => p.reload()));
  const owners = await Promise.all(
    players.map((p) => request(p).then((x) => x.sheets[0])),
  );
  assert.equal(
    owners.flatMap((x) => x.team).filter((m) => m.id === current[0].mon.id)
      .length,
    1,
  );
  assert.deepEqual(owners[0], (await request(a2)).sheets[0]);
  console.log(
    "OK · duas sessões do mestre, dois jogadores, reconexão, formação, uma cobrança de rastros e uma captura",
  );
  assert.deepEqual(errors, []);
  console.log(
    "OK · 3 contas, nova sessão, upload privado, entrega individual, rota de mestre negada",
  );
} finally {
  child.kill();
  await browser.close();
}
