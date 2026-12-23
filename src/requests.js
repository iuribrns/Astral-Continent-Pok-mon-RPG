import { itemName } from "./dex";
import { computed, ref } from "vue";
import {
  app,
  db,
  api,
  cloud,
  sync,
  saveLocalWorld,
  detail,
  form,
  clone,
  scope,
  notify,
  status,
} from "./state";
import { transition, grant, first, approved, correct } from "./admission";
import { decision } from "./eligibility";
export const mine = computed(() =>
  app.submissions.filter((a) => !cloud.value || app.user?.id === a.owner),
);
export const pendingRequest = ref(false);
export const draftKey = (id = "new") => "astral:draft:" + scope() + ":" + id;
export const storage = () => (cloud.value ? sessionStorage : localStorage);
export const prefKey = () => "astral:preference:" + scope();
export function preference() {
  try {
    const d = JSON.parse(localStorage[prefKey()]);
    if (decision(db.value.dex, d.sid, d.initialForm).allowed)
      return {
        sid: d.sid,
        initialForm: d.initialForm || form(d.sid).id,
        nick: String(d.nick || ""),
      };
  } catch {
    /*Sem escolha anterior*/
  }
  return {};
}
export function summary(r) {
  return [
    "Nv. " + r.level,
    "₽ " + r.balance,
    r.kit || "Sem kit",
    ...Object.entries(r.bag).map(
      ([id, n]) =>
        itemName(db.value.items[id] || { id, name: "Item " + id }) + " × " + n,
    ),
    r.badges || "Sem insígnias",
    "Shiny " + r.chance + "%",
    db.value.groups[r.version],
  ].join(" · ");
}
export async function request(q) {
  if (pendingRequest.value) throw Error("Aguarde a operação em andamento.");
  pendingRequest.value = true;
  const before = status.value;
  status.value = "Salvando…";
  try {
    if (cloud.value) {
      await api(q.action, q);
      await sync(false, true);
    } else {
      const data = clone({
        world: app.world,
        sheets: app.sheets,
        submissions: app.submissions,
      });
      const s = data.sheets.find((s) => s.id === q.id);
      async function add(s, d) {
        const f = form(d.sid, d.initialForm);
        first(
          s,
          d,
          db.value,
          await detail("species", d.sid, 25),
          await detail("learn", f.pid, 12),
        );
      }
      if (q.action === "first") await add(s, q.draft);
      else {
        if (s) throw Error("Ficha já aprovada.");
        const old = data.submissions.find((a) => a.id === q.id);
        const a = transition(
          old,
          q,
          {
            id: "local",
            name: q.action === "submit" ? "Jogador" : "Mestre",
            gm: true,
          },
          app.config,
          db.value,
        );
        if (a.status === approved) {
          const s = grant(a);
          if (a.draft.sid) await add(s, a.draft);
          data.sheets.push(s);
        }
        data.submissions = [
          a,
          ...data.submissions.filter((x) => x.id !== q.id),
        ];
      }
      await saveLocalWorld(data);
    }
    status.value = "Salvo";
    notify(q.status || "Salvo");
  } catch (e) {
    status.value = before;
    throw e;
  } finally {
    pendingRequest.value = false;
  }
}
export const revision = computed(() =>
  mine.value.find((a) => a.status === correct),
);
