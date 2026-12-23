export async function choose(p, name = "Wimpod") {
  await p
    .getByRole("button", { name: "Explorar parceiros", exact: true })
    .click();
  await p.getByLabel("Buscar parceiro").fill(name);
  await p
    .getByRole("button", { name: "Conhecer " + name, exact: true })
    .click();
  await p.getByRole("button", { name: "Escolher como parceiro" }).click();
}
export async function approve(p) {
  await p.getByRole("button", { name: "Enviar para aprovação" }).click();
  await p.waitForURL("**/#jornadas");
  await p.getByText("Visão do mestre").click();
  await p.getByRole("button", { name: "Aprovar ficha" }).click();
  await p
    .getByText(/Abrir ficha de /)
    .first()
    .click();
  await p.waitForSelector(".profile");
}
