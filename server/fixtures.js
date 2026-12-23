export function importSheet(call, gm, user, sheet) {
  const r = call(user, "import", { sheets: [sheet] });
  if (r.queued) {
    const row = call(gm, "state").requests.find((r) => r.status === "Pendente");
    call(gm, "review", {
      id: row.id,
      accept: true,
      reason: "Cópia de teste verificada",
    });
  }
}
