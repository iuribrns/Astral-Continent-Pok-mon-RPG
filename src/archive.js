import { locks } from "./expedition.js";
import { backupSchema, uid, migrateVariants } from "./model.js";
const media = /^data:image\/(png|jpeg|webp);base64,/;
export function pack(data, privateCopy = true) {
  const copy = JSON.parse(JSON.stringify(data));
  if (!privateCopy) {
    delete copy.world;
    delete copy.submissions;
    delete copy.config.masterNotes;
    for (const s of copy.sheets) {
      s.notes = "";
      s.journal = [];
      s.rolls = [];
      delete s.secret;
      delete s.personal;
      delete s.inbox;
      delete s.formations;
      delete s.lastFormation;
      Object.values(s.dex).forEach((d) => delete d.note);
      for (const m of s.team) {
        m.notes = "";
        m.memories = m.memories?.filter((a) => a.visibility === "Grupo") || [];
        delete m.private;
      }
    }
  }
  const files = {},
    names = new Map();
  const body = JSON.parse(
    JSON.stringify(copy, (_, v) => {
      if (typeof v !== "string" || !media.test(v)) return v;
      if (!names.has(v)) {
        const path = "images/" + (names.size + 1) + "." + v.match(media)[1];
        files[path] = v;
        names.set(v, path);
      }
      return { $file: names.get(v) };
    }),
  );
  return {
    ...body,
    version: 2,
    manifest: {
      created: new Date().toISOString(),
      privateCopy,
      files: Object.keys(files),
    },
    files,
  };
}
function validate(data) {
  const ids = new Set();
  for (const s of data.sheets) {
    migrateVariants(s);
    for (const m of s.team) {
      if (ids.has(m.id) || (m.box && !s.boxes.includes(m.box)))
        throw Error("Exemplar ou posição inválida");
      ids.add(m.id);
    }
    if (s.partner && !s.team.some((m) => m.id === s.partner))
      throw Error("Parceiro ausente");
  }
  if (
    data.submissions !== undefined &&
    (!Array.isArray(data.submissions) ||
      data.submissions.some(
        (a) =>
          !a?.id ||
          a.id !== a.draft?.id ||
          !Array.isArray(a.history) ||
          !a.entry?.bag ||
          !Number.isInteger(a.rev),
      ))
  )
    throw Error("Fila inválida");
  const w = data.world;
  if (w) {
    if (typeof w !== "object" || Array.isArray(w))
      throw Error("Campanha inválida");
    for (const key of ["entries", "messages", "encounters", "ledger"]) {
      const rows = w[key] ?? [];
      if (
        !Array.isArray(rows) ||
        rows.some((r) => !r?.id) ||
        new Set(rows.map((r) => r.id)).size !== rows.length
      )
        throw Error("Histórico inválido");
    }
    for (const row of w.encounters || [])
      if (
        (!row.mon?.sid && !(row.expedition && !row.result)) ||
        !Array.isArray(row.targets) ||
        !Array.isArray(row.log)
      )
        throw Error("Encontro inválido");
    locks(w, data.sheets);
  }
  return data;
}
export function unpack(pkg) {
  JSON.stringify(pkg, (key, v) => {
    if (
      [
        "$local",
        "$astralMedia",
        "__proto__",
        "prototype",
        "constructor",
      ].includes(key)
    )
      throw Error("Referência reservada");
    return v;
  });
  const version = pkg.version;
  if (version === 1) return validate(backupSchema.parse(pkg));
  if (version !== 2 || !Array.isArray(pkg.manifest?.files))
    throw Error("Formato inválido");
  const { files, manifest, ...body } = pkg;
  for (const k of manifest.files)
    if (
      !/^images\/\d+\.(jpeg|webp|png)$/.test(k) ||
      !media.test(files[k]) ||
      files[k].length > 250000
    )
      throw Error("Imagem ausente");
  const value = JSON.parse(JSON.stringify(body), (_, v) => {
    if (!v?.$file) return v;
    if (!manifest.files.includes(v.$file)) throw Error("Referência inválida");
    return files[v.$file];
  });
  return validate({
    ...backupSchema.parse({ ...value, version: 1 }),
    world: value.world,
    submissions: value.submissions,
  });
}
let connection;
function open() {
  return (connection ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("astral-media", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}
const names = new Map();
export async function persist(value, snapshot) {
  const additions = new Map();
  const result = JSON.stringify(value, (_, v) => {
    if (typeof v !== "string" || !media.test(v)) return v;
    if (!names.has(v) && !additions.has(v)) additions.set(v, uid());
    return { $local: names.get(v) || additions.get(v) };
  });
  if (additions.size || snapshot) {
    const db = await open();
    await new Promise((resolve, reject) => {
      const tx = db.transaction("files", "readwrite"),
        store = tx.objectStore("files");
      for (const [data, id] of additions) store.put(data, id);
      if (snapshot) store.put(snapshot, "legacy");
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || Error("Espaço insuficiente"));
    });
    for (const [data, id] of additions) names.set(data, id);
  }
  return result;
}
export async function retrieve(raw) {
  const ids = new Map();
  JSON.parse(raw, (_, v) => {
    if (v?.$local) ids.set(v.$local, null);
    return v;
  });
  if (ids.size) {
    const tx = (await open()).transaction("files");
    await Promise.all(
      [...ids.keys()].map(
        (id) =>
          new Promise((resolve, reject) => {
            const req = tx.objectStore("files").get(id);
            req.onerror = () => reject(req.error);
            req.onsuccess = () => {
              if (!req.result)
                return reject(
                  Error("Imagem local ausente. Restaure uma cópia."),
                );
              ids.set(id, req.result);
              names.set(req.result, id);
              resolve();
            };
          }),
      ),
    );
  }
  return JSON.parse(raw, (_, v) => (v?.$local ? ids.get(v.$local) : v));
}
export async function legacy() {
  const db = await open();
  return new Promise((resolve, reject) => {
    const r = db.transaction("files").objectStore("files").get("legacy");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
