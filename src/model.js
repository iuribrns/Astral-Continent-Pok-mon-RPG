import { z } from "zod";
export const uid = () => crypto.randomUUID(),
  date = () => new Date().toISOString().slice(0, 10);
const id = z.string().uuid(),
  count = z.number().int().nonnegative().max(999999999);
const text = z.string().max(50000);
const photo = z
  .string()
  .max(250000)
  .regex(/^(?:data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+)?$/);
const dict = z.record(z.string().regex(/^[0-9]+$/), count);
export const monSchema = z.looseObject({
  id,
  sid: z.number().int().min(1).max(1025),
  fid: count,
  level: z.number().int().min(1).max(100),
  hp: count,
  nature: count.min(1).max(25),
  iv: z.array(count.max(31)).length(6),
  ev: z
    .array(count.max(252))
    .length(6)
    .refine((a) => a.reduce((v, n) => v + n, 0) <= 510),
  mod: z.array(z.number().int().min(-999).max(999)).length(6),
  condition: text,
  item: count,
  nick: text.optional(),
  art: photo.optional(),
  friend: count.max(255).optional(),
  xp: count.optional(),
  temp: z
    .object({
      name: text,
      scale: z.number().min(1).max(2),
      fid: count,
      turns: count,
      tera: count,
    })
    .optional(),
  moves: z
    .array(
      z
        .looseObject({ id: count, pp: count, max: count })
        .refine((m) => m.pp <= m.max),
    )
    .max(4),
  history: z.array(text),
  memories: z
    .array(
      z.looseObject({
        id,
        title: text,
        text,
        visibility: z.enum(["Privada", "Grupo"]),
        image: photo.optional(),
      }),
    )
    .optional(),
  manual: z.array(z.union([count, z.literal("")])).length(6),
  box: text,
});
export const sheetSchema = z
  .looseObject({
    id,
    honors: z.record(z.string(), z.array(text)).optional(),
    name: text.refine((x) => x.trim()),
    photo,
    source: photo.optional(),
    gallery: z.array(z.looseObject({ id, src: photo })).optional(),
    bag: dict,
    favItems: z.array(count),
    unlocked: z.array(text),
    spent: z.array(text),
    boxes: z.array(text.min(1)).min(1),
    extra: z.record(z.string(), text),
    balance: count,
    team: z.array(monSchema),
    dex: z.record(
      z.string().regex(/^\d+$/),
      z.looseObject({ state: count, forms: z.array(count) }),
    ),
    log: z.array(text),
    notes: text,
    rolls: z.array(text),
    journal: z.array(z.object({ day: text, text })),
  })
  .refine(
    (s) =>
      s.team.filter((m) => !m.box).length <= 6 &&
      new Set(s.team.map((m) => m.id)).size === s.team.length,
  );
export const configSchema = z.looseObject({
  title: text,
  limit: count.min(1).optional(),
  version: count,
  strict: z.boolean(),
  powers: z.array(text),
  fields: text,
  session: text,
  quests: text,
  map: photo,
  album: z.array(photo),
  markers: z.array(z.object({ x: z.number(), y: z.number(), label: text })),
  encounter: text,
  turn: count,
  stock: dict.default({}),
  ledger: z
    .array(
      z.object({
        at: z.number(),
        actor: text,
        trainer: text,
        item: count,
        delta: z.number(),
        reason: text,
      }),
    )
    .default([]),
  custom: z.array(z.object({ id, kind: text, name: text, desc: text })),
});
export const backupSchema = z
  .object({
    version: z.literal(1),
    sheets: z.array(sheetSchema),
    config: configSchema,
  })
  .refine((x) => new Set(x.sheets.map((s) => s.id)).size === x.sheets.length);
export function config() {
  return {
    title: "Caderno de Jornada",
    version: 25,
    strict: false,
    powers: [],
    fields: "",
    session: "",
    quests: "",
    map: "",
    album: [],
    markers: [],
    encounter: "",
    turn: 1,
    custom: [],
    fog: false,
    weather: "",
    terrain: "",
    npcs: "",
    rewards: "",
    allowStart: true,
    vault: false,
    withdraw: false,
    stock: {},
    ledger: [],
  };
}
export function blank() {
  return {
    id: uid(),
    name: "",
    photo: "",
    bag: {},
    balance: 0,
    team: [],
    dex: {},
    log: [],
    notes: "",
    journal: [],
    rolls: [],
    badges: "",
    extra: {},
    favItems: [],
    unlocked: [],
    spent: [],
    partner: "",
    boxes: ["Caixa 1"],
  };
}
export function record(s, sid, state = 0, fid) {
  const d = (s.dex[sid] ??= { state: 0, forms: [] });
  if (state && !d.state) d.date = date();
  d.state = Math.max(d.state, state);
  if (fid && !d.forms.includes(fid)) d.forms.push(fid);
  return d;
}
export function receive(s, m, origin) {
  if (s.team.some((x) => x.id === m.id)) throw Error("Exemplar duplicado");
  m.box = s.team.filter((x) => !x.box).length >= 6 ? s.boxes[0] : "";
  m.history.push(date() + " · " + origin);
  s.team.push(m);
  if (s.deferred) delete s.deferred;
  if (!s.partner) s.partner = m.id;
  record(s, m.sid, 2, m.fid);
}
export function item(s, i, delta, reason) {
  if (!Number.isInteger(delta) || !delta || !Number.isInteger(+i) || +i <= 0)
    throw Error("Quantidade ou item inválido");
  const n = (s.bag[i] || 0) + delta;
  if (n < 0 || n > 999999999) throw Error("Quantidade indisponível");
  if (n) s.bag[i] = n;
  else delete s.bag[i];
  s.log.unshift(
    date() + " · " + reason + " · #" + i + " " + (delta > 0 ? "+" : "") + delta,
  );
}
export function transfer(a, b, offer) {
  if (a.id === b.id) throw Error("Escolha outra ficha");
  if (offer.kind === "item") {
    if (!Number.isInteger(offer.qty) || offer.qty < 1)
      throw Error("Quantidade inválida");
    item(a, offer.key, -offer.qty, "Envio a " + b.name);
    item(b, offer.key, offer.qty, "Recebido de " + a.name);
  } else {
    const m = a.team.find((m) => m.id === offer.key);
    if (!m || m.temp) throw Error("Exemplar indisponível");
    a.team.splice(a.team.indexOf(m), 1);
    if (a.partner === m.id) a.partner = "";
    const memories = (m.memories || []).filter((x) => x.visibility !== "Grupo");
    if (m.notes || memories.length)
      (a.personal ??= []).push({ id: m.id, notes: m.notes, memories });
    m.memories = (m.memories || []).filter((x) => x.visibility === "Grupo");
    m.notes = "";
    receive(b, m, "Troca com " + a.name);
  }
}
