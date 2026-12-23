import { ref, computed } from "vue";
import {
  cloud,
  load,
  app,
  sheet,
  db,
  clone,
  api,
  sync,
  saveLocalWorld,
  notify,
  fail,
  status,
} from "./state";
import { card, command, project } from "./world";
import { uid } from "./model";
export const cards = computed(() =>
  cloud.value ? app.cards : app.sheets.map(card),
);
export const view = computed(() =>
  cloud.value
    ? app.views[sheet.value?.id]
    : project(app.world, sheet.value?.id),
);
export const working = ref(false);
let retry;
export async function act(op, args = {}) {
  if (working.value) return false;
  working.value = true;
  try {
    const event = clone({ op, person: sheet.value?.id, ...args });
    if (cloud.value) {
      const raw = JSON.stringify(event);
      if (retry?.raw !== raw) retry = { raw, request: uid() };
      await api("world", { event, request: retry.request });
      await sync(false, true);
      retry = null;
      status.value = "Sincronizado com a campanha";
    } else {
      const data = clone({ world: app.world, sheets: app.sheets });
      const context = { ...db.value, version: app.config.version };
      if (op === "exploreRoll") {
        const v = data.world.encounters.find((e) => e.id === event.id)
          ?.expedition?.version;
        if (Number.isInteger(v) && context.groups[v]) {
          context.wildSpecies = await load("wildSpecies");
          context.wildMoves = await load("wild" + v);
        }
      }
      command(
        data.world,
        data.sheets,
        event,
        { gm: true, own: app.sheets.map((s) => s.id), name: "Mestre" },
        context,
        app.config.session,
      );
      await saveLocalWorld(data);
    }
    notify("Operação confirmada");
    return true;
  } catch (e) {
    fail(e);
    return false;
  } finally {
    working.value = false;
  }
}
