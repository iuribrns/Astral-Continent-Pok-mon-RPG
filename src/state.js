import { migrateVariants } from "./model";
import { rule } from "./policy";
import { persist, retrieve } from "./archive";
import { reactive, ref, shallowRef, computed, watch, nextTick } from "vue";
import { config, uid, record, blank, sheetSchema, configSchema } from "./model";
import { calculate } from "./stats";
export const types = [
  "",
  "Normal",
  "Lutador",
  "Voador",
  "Veneno",
  "Terra",
  "Pedra",
  "Inseto",
  "Fantasma",
  "Aço",
  "Fogo",
  "Água",
  "Planta",
  "Elétrico",
  "Psíquico",
  "Gelo",
  "Dragão",
  "Sombrio",
  "Fada",
  "Estelar",
];
types[10001] = "Desconhecido";
types[10002] = "Sombra";
export const regions = [
  "",
  "Kanto",
  "Johto",
  "Hoenn",
  "Sinnoh",
  "Unova",
  "Kalos",
  "Alola",
  "Galar",
  "Paldea",
];
export const stats = [
    "HP",
    "Ataque",
    "Defesa",
    "At. esp.",
    "Def. esp.",
    "Velocidade",
  ],
  cats = ["", "Status", "Físico", "Especial"],
  states = ["Desconhecido", "Visto", "Capturado"];
export const conditions = [
  "Normal",
  "Sono",
  "Paralisia",
  "Queimadura",
  "Congelamento",
  "Envenenamento",
  "Envenenamento grave",
];
export const powers = [
  "Mega Evolução",
  "Movimento Z",
  "Dynamax",
  "Gigantamax",
  "Terastalização",
  "Outra forma",
];
export const num = (id) => "#" + String(id).padStart(4, "0"),
  norm = (x) =>
    String(x ?? "")
      .normalize("NFD")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ""),
  pretty = (x) =>
    x
      ? x.replaceAll("-", " ").replace(/^./, (v) => v.toUpperCase())
      : "Sem registro";
export const clone = (x) => JSON.parse(JSON.stringify(x));
export const db = shallowRef(),
  cloud = ref(false),
  ready = ref(false),
  error = ref(""),
  msg = ref(""),
  status = ref(""),
  busy = ref(false);
export const app = reactive({
  sheets: [],
  submissions: [],
  world: {},
  views: {},
  cards: [],
  config: config(),
  rev: 0,
  user: null,
  players: [],
  invites: [],
  trades: [],
  vault: {},
  movements: [],
  gmNotes: "",
});
export const active = ref(""),
  sheet = computed(
    () => app.sheets.find((x) => x.id === active.value) || app.sheets[0],
  ),
  gm = computed(() => !cloud.value || !!app.user?.gm);
export const members = computed(() =>
  cloud.value
    ? app.players
    : app.sheets.map((s) => ({ id: s.id, name: s.name })),
);
export const version = computed(() => app.config.version);
export const path = ref(""),
  page = computed(() => path.value.split("/")[0]),
  param = computed(() => path.value.split("/")[1]),
  sub = computed(() => path.value.split("/")[2]);
export const refreshed = ref(0);
export const publicMode = ref(true);
const positions = {};
export function restorePosition() {
  window.scrollTo(0, positions[path.value] || 0);
}
history.scrollRestoration = "manual";
function change() {
  positions[path.value] = window.scrollY;
  const next = location.hash.slice(1) || "inicio";
  if (
    !["pokedex", "dex", "especie", "item", "move", "ability", "lore"].includes(
      next.split("/")[0],
    )
  )
    publicMode.value = [
      "inicio",
      "parceiros",
      "continente",
      "guia",
      "jornadas",
      "entrar",
      "convite",
    ].includes(next.split("/")[0]);
  path.value = next;
  nextTick(() => window.scrollTo(0, positions[path.value] || 0));
}
window.addEventListener("hashchange", change);
change();
export function go(to) {
  if (to === path.value) window.scrollTo(0, 0);
  else location.hash = to;
}
export function back(to) {
  if (history.state?.astral) history.back();
  else go(to);
}
window.addEventListener("hashchange", (e) => {
  if (!history.state && e.oldURL.includes("#"))
    history.replaceState({ astral: true }, "");
});
let timeout;
export function notify(text) {
  msg.value = text;
  clearTimeout(timeout);
  timeout = setTimeout(() => (msg.value = ""), 4500);
}
export function fail(e) {
  notify(e.message || String(e));
}
const cache = new Map();
export function load(key) {
  if (!cache.has(key))
    cache.set(
      key,
      fetch("./data/" + key + ".json")
        .then((r) => {
          if (!r.ok) throw Error("Falha ao carregar " + key);
          return r.json();
        })
        .catch((e) => {
          cache.delete(key);
          throw e;
        }),
    );
  return cache.get(key);
}
export async function detail(kind, id, size = 60) {
  return (await load(kind + Math.floor(id / size)))[id];
}
export const artBase = computed(
  () =>
    "https://raw.githubusercontent.com/PokeAPI/sprites/" +
    db.value.art +
    "/sprites/",
);
export const species = computed(() => Object.values(db.value.dex)),
  allForms = computed(() => species.value.flatMap((x) => x.forms));
export const form = (sid, fid) =>
  db.value.dex[sid]?.forms.find((f) => f.id === +fid) ||
  db.value.dex[sid]?.forms[0];
export const current = (m) => form(m.sid, m.temp?.fid || m.fid);
export const nameOf = (m) => m.nick || db.value.dex[m.sid].name;
export const roster = computed(
  () => sheet.value?.team.filter((m) => !m.box) || [],
);
export function baseStats(f) {
  const base = [...f.stats];
  for (const [g, i, b] of [...f.past].sort((a, b) => b[0] - a[0]))
    if (g >= db.value.generations[version.value]) base[i] = b;
  return base;
}
export function values(m) {
  return calculate(
    m,
    baseStats(current(m)),
    db.value.natures[m.nature],
    db.value.generations[version.value],
  );
}
export const maxHP = (m) => Math.floor(values(m)[0] * (m.temp?.scale || 1));
export const bound = (x, a, b) => Math.min(b, Math.max(a, Math.trunc(+x || 0)));
import { baseMon } from "./companion";
export function makeMon(sid, fid, ...rest) {
  const m = baseMon(form(sid, fid), ...rest);
  m.hp = maxHP(m);
  return m;
}
export function match(x, q) {
  const k = norm(q);
  return (
    !k ||
    Number(k) === x.id ||
    norm(x.name).includes(k) ||
    norm(x.slug).includes(k) ||
    x.forms?.some((f) => norm(f.slug).includes(k) || norm(f.name).includes(k))
  );
}
export const national = computed(
  () =>
    gm.value ||
    (!app.config.fog &&
      rule(app.config, app.user?.id, "Consultar Nacional") === "Livre"),
);
export function permitted(x) {
  return national.value || !!sheet.value?.dex[x.id]?.state;
}
export function seen(sid, state, fid) {
  if (!sheet.value) return go("criar");
  record(sheet.value, sid, state, fid);
  save();
}
export async function api(action, args = {}) {
  const r = await fetch("./api", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + (sessionStorage.astralToken || ""),
    },
    body: JSON.stringify({ action, request: uid(), ...args }),
  });
  const json = await r.json();
  if (!r.ok) throw Error(json.error);
  return json;
}
const localKey = "astral:journal:v1";
export const scope = () =>
  cloud.value ? "private:" + (app.user?.id ?? "visitor") : "local";
export function select(id, to = "ficha") {
  active.value = id;
  localStorage["astral:active:" + scope()] = id;
  go(to);
}
let serial = 0,
  lastSync = 0;
async function listen() {
  while (app.user && sessionStorage.astralToken) {
    try {
      const r = await fetch("./api", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + sessionStorage.astralToken,
        },
        body: JSON.stringify({ action: "listen" }),
      });
      if (!r.ok) return;
      const reader = r.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value?.length && !document.hidden && !busy.value) await sync();
      }
    } catch {
      /* A consulta periódica continua ativa durante a reconexão. */
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }
}
export async function sync(initial = false, force = false) {
  const sequence = ++serial;
  const data = await api("state");
  if (!initial && app.rev > data.rev) return;
  if (!force && !initial && (busy.value || status.value.startsWith("Falha")))
    return;
  if (!initial) {
    data.sheets = data.sheets.map(
      (s) => app.sheets.find((x) => x.id === s.id && s.rev <= x.rev) || s,
    );
    if (data.rev === app.rev) data.config = app.config;
  }
  if (
    !force &&
    !initial &&
    data.sheets.some(
      (s) => s.id === sheet.value?.id && s.rev > sheet.value.rev,
    ) &&
    document.activeElement?.matches("input,textarea,select")
  )
    return;
  if (sequence < lastSync) return;
  lastSync = sequence;
  const prev = sheet.value,
    oldConfig = app.config;
  if (!initial)
    for (const a of data.submissions || [])
      if (
        a.owner === app.user.id &&
        app.submissions.some((x) => x.id === a.id && x.rev < a.rev)
      )
        notify(a.draft.name + " · " + a.status);
  Object.assign(app, data);
  if (prev !== sheet.value || oldConfig !== app.config) refreshed.value++;
  if (initial) {
    status.value = "Sincronizado com a campanha";
    active.value = localStorage["astral:active:" + scope()] || "";
    const draft = sessionStorage["pending:" + scope()];
    if (draft) {
      pending = await retrieve(draft);
      if (pending.sheet) {
        app.sheets = [
          ...app.sheets.filter((x) => x.id !== pending.sheet.id),
          pending.sheet,
        ];
        active.value = pending.sheet.id;
        pending.sheet = sheet.value;
      }
      if (pending.config) {
        app.config = pending.config;
        pending.config = app.config;
      }
      status.value = "Falha ao salvar";
    }
  }
}
let pending,
  localSnapshot = localStorage[localKey];
export function save(mode = "sheet") {
  if (!pending)
    pending = {
      request: uid(),
      sheet: mode === "config" ? undefined : sheet.value,
      config: mode === "config" ? app.config : undefined,
      rev: app.rev,
    };
  return commit();
}
async function commit() {
  if (busy.value) return false;
  busy.value = true;
  status.value = "Salvando…";
  try {
    if (pending.sheet) sheetSchema.parse(pending.sheet);
    if (pending.config) configSchema.parse(pending.config);
    if (cloud.value) {
      const reply = await api("save", pending);
      if (reply.queued) {
        sessionStorage.removeItem("pending:" + scope());
        await sync(true);
        pending = null;
        refreshed.value++;
        status.value = "Aguardando aprovação";
        notify("Solicitação enviada ao mestre.");
        go("campanha");
        return false;
      }
      if (pending.sheet) pending.sheet.rev = (pending.sheet.rev || 0) + 1;
      if (pending.config) app.rev++;
      if (pending.sheet && !app.views[pending.sheet.id])
        sync(false, true).catch(fail);
    } else {
      if (localSnapshot !== localStorage[localKey])
        throw Error(
          "Outra aba salvou alterações. Exporte seu rascunho antes de recarregar.",
        );
      const next = await persist({
        version: 2,
        sheets: app.sheets,
        config: app.config,
        world: app.world,
        submissions: app.submissions,
      });
      if (localSnapshot !== localStorage[localKey])
        throw Error("Outra aba alterou esta ficha.");
      localStorage[localKey] = next;
      localSnapshot = next;
    }
    if (cloud.value) sessionStorage.removeItem("pending:" + scope());
    pending = null;
    status.value = cloud.value
      ? "Sincronizado com a campanha"
      : "Neste dispositivo";
    return true;
  } catch (e) {
    status.value = "Falha ao salvar";
    if (cloud.value && e.message.startsWith("Ação bloqueada")) {
      sessionStorage.removeItem("pending:" + scope());
      pending = null;
      await sync(true);
      refreshed.value++;
      status.value = "Alteração bloqueada";
      notify(e.message);
      return false;
    }
    if (cloud.value)
      try {
        sessionStorage["pending:" + scope()] = await persist(pending);
      } catch {
        notify("Exporte o rascunho antes de fechar.");
      }
    notify(e.name === "ZodError" ? "Confira os valores da ficha." : e.message);
    return false;
  } finally {
    busy.value = false;
  }
}
export async function init() {
  try {
    cloud.value = (await fetch("./mode.json").then((r) => r.json())).private;
    if (cloud.value) {
      watch(
        () => app.user?.id,
        (id, old) => {
          if (id && !old) listen();
        },
      );
      if (sessionStorage.astralToken)
        try {
          await sync(true);
        } catch {
          sessionStorage.removeItem("astralToken");
        }
      setInterval(() => {
        if (
          app.user &&
          !document.hidden &&
          !busy.value &&
          !status.value.startsWith("Falha")
        )
          sync().catch(fail);
      }, 5000);
    } else {
      if (localStorage[localKey]) {
        const old = await retrieve(localStorage[localKey]);
        if (!old.version) await persist({}, localSnapshot);
        for (const s of old.sheets) sheetSchema.parse(s);
        configSchema.parse(old.config);
        app.sheets = old.sheets.map(migrateVariants);
        app.config = old.config;
        app.submissions = old.submissions || [];
        app.world = old.world || {};
      } else if (
        [
          "Treinador",
          "Equipe Pokémon",
          "Inventário e atributos",
          "Espécies, tipos e descobertas",
          "Notas da sessão",
          "Locais e rotas",
        ].some((k) => localStorage["astral:" + k]?.trim())
      ) {
        const s = blank();
        s.name = localStorage["astral:Treinador"]?.trim() || "Ficha anterior";
        s.notes = [
          "Equipe Pokémon",
          "Inventário e atributos",
          "Espécies, tipos e descobertas",
          "Notas da sessão",
          "Locais e rotas",
        ]
          .map((k) => localStorage["astral:" + k])
          .filter(Boolean)
          .join("\n");
        app.sheets.push(s);
        localSnapshot = JSON.stringify({
          sheets: app.sheets,
          config: app.config,
        });
        localStorage[localKey] = localSnapshot;
      }
      active.value = localStorage["astral:active:local"] || "";
    }
    if (!cloud.value) status.value = "Neste dispositivo";
    watch(
      page,
      async (route) => {
        const skip = [
          "inicio",
          "lore",
          "continente",
          "guia",
          "convite",
          "entrar",
        ].includes(route);
        if (db.value || skip) {
          ready.value = true;
          error.value = "";
          return;
        }
        ready.value = false;
        try {
          db.value = await load("catalog");
          ready.value = true;
        } catch (e) {
          if (page.value === route)
            error.value = "Catálogo indisponível. " + e.message;
        }
      },
      { immediate: true, flush: "sync" },
    );
  } catch (e) {
    error.value = "Não foi possível abrir o caderno. " + e.message;
  }
}
watch(
  () => app.config.title,
  (t) => (document.title = t + " · Astral"),
);
export function download(data, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export async function photo(file, crop = false, zoom = 1, x = 50, y = 50) {
  if (
    !file ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 5000000
  )
    throw Error("Escolha PNG, JPEG ou WebP de até 5 MB.");
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const sig = String.fromCharCode(...b);
  const actual =
    b[0] === 255 && b[1] === 216 && b[2] === 255
      ? "image/jpeg"
      : sig.startsWith("\x89PNG\r\n\x1a\n")
        ? "image/png"
        : sig.startsWith("RIFF") && sig.slice(8) === "WEBP"
          ? "image/webp"
          : null;
  if (actual !== file.type)
    throw Error("Formato da imagem não corresponde ao arquivo.");
  const img = await createImageBitmap(file).catch(() => {
    throw Error("Não foi possível abrir a imagem.");
  });
  const c = document.createElement("canvas");
  const w = img.width,
    h = img.height,
    d = Math.min(w, h) / zoom;
  const scale = Math.min(1, 900 / Math.max(w, h));
  c.width = crop ? 360 : Math.round(w * scale);
  c.height = crop ? 360 : Math.round(h * scale);
  c.getContext("2d").drawImage(
    img,
    crop ? ((w - d) * x) / 100 : 0,
    crop ? ((h - d) * y) / 100 : 0,
    crop ? d : w,
    crop ? d : h,
    0,
    0,
    c.width,
    c.height,
  );
  img.close();
  const url = c.toDataURL("image/webp", 0.76);
  if (url.length > 250000)
    throw Error("A imagem ainda está grande demais. Reduza a resolução.");
  return url;
}

export async function saveLocalWorld(snapshot, restore = false) {
  if (busy.value || pending || localStorage[localKey] !== localSnapshot)
    throw Error("Conflito local. Recarregue antes de continuar.");
  busy.value = true;
  try {
    const next = await persist({
      version: 2,
      config: app.config,
      submissions: app.submissions,
      ...snapshot,
    });
    if (localStorage[localKey] !== localSnapshot)
      throw Error("Outra aba alterou esta ficha.");
    localStorage[localKey] = next;
    localSnapshot = next;
    if (snapshot.submissions) app.submissions = snapshot.submissions;
    if (restore) {
      app.config = snapshot.config;
      app.sheets = snapshot.sheets;
      refreshed.value++;
    } else
      snapshot.sheets.forEach((s, i) => {
        const current = app.sheets[i];
        if (!current) {
          app.sheets.push(s);
          return;
        }
        if (JSON.stringify(current) === JSON.stringify(s)) return;
        for (const key of Object.keys(current))
          if (!Object.hasOwn(s, key)) delete current[key];
        Object.assign(current, s);
      });
    app.world = snapshot.world;
    status.value = "Neste dispositivo";
  } finally {
    busy.value = false;
  }
}
