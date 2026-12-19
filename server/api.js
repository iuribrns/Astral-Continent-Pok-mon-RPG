import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { readFileSync } from "node:fs";
import {
  config,
  configSchema,
  sheetSchema,
  transfer,
  item,
} from "../src/model.js";
const catalog = JSON.parse(
  readFileSync(new URL("../public/data/catalog.json", import.meta.url)),
);
const token = () => randomBytes(32).toString("hex");
const deny = (ok, message = "Acesso negado") => {
  if (!ok) throw Error(message);
};
export function backend(file, bootstrap) {
  const db = new DatabaseSync(file);
  db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const one = (q, ...args) => db.prepare(q).get(...args),
    many = (q, ...args) => db.prepare(q).all(...args),
    run = (q, ...args) => db.prepare(q).run(...args);
  run("INSERT OR IGNORE INTO campaign VALUES(1,0,?)", JSON.stringify(config()));
  function get(id) {
    const row = one("SELECT * FROM sheets WHERE id=?", id);
    deny(row);
    const s = JSON.parse(row.body);
    s.rev = row.rev;
    s.team = many(
      "SELECT body FROM companions WHERE sheet=? ORDER BY rowid",
      id,
    ).map((x) => JSON.parse(x.body));
    s.bag = Object.fromEntries(
      many("SELECT * FROM inventory WHERE sheet=?", id).map((x) => [
        x.item,
        x.amount,
      ]),
    );
    s.dex = Object.fromEntries(
      many("SELECT * FROM progress WHERE sheet=?", id).map((x) => [
        x.species,
        JSON.parse(x.body),
      ]),
    );
    return s;
  }
  function save(user, s) {
    const { id, rev = 0, team, bag, dex, ...rest } = sheetSchema.parse(s);
    deny(Object.keys(bag).every((i) => Object.hasOwn(catalog.items, i)));
    for (const m of team) {
      deny(catalog.dex[m.sid].forms.some((f) => f.id === m.fid));
      deny(
        m.moves.every((a) => catalog.moves[a.id]) && catalog.natures[m.nature],
      );
    }
    const old = one("SELECT * FROM sheets WHERE id=?", id);
    if (old) deny(old.owner === user.id);
    if (
      !old &&
      !user.gm &&
      !JSON.parse(one("SELECT body FROM campaign").body).allowStart
    )
      deny(
        !rest.balance && !Object.keys(bag).length,
        "Inventário inicial desativado",
      );
    deny(
      (old?.rev ?? 0) === rev,
      "Conflito de versão. Exporte o rascunho antes de recarregar.",
    );
    const body = JSON.stringify({ ...rest, id });
    if (!old) run("INSERT INTO sheets VALUES(?,?,?,1)", id, user.id, body);
    else run("UPDATE sheets SET body=?,rev=rev+1 WHERE id=?", body, id);
    for (const table of ["companions", "inventory", "progress"])
      run("DELETE FROM " + table + " WHERE sheet=?", id);
    let slot = 0;
    for (const m of team)
      run(
        "INSERT INTO companions VALUES(?,?,?,?)",
        m.id,
        id,
        m.box ? null : ++slot,
        JSON.stringify(m),
      );
    for (const [i, n] of Object.entries(bag))
      run("INSERT INTO inventory VALUES(?,?,?)", id, +i, n);
    for (const [i, d] of Object.entries(dex))
      run("INSERT INTO progress VALUES(?,?,?)", id, +i, JSON.stringify(d));
  }
  function execute(auth, q) {
    const { action, name, password, code } = q;
    if (action === "register" || action === "login") {
      deny(
        typeof name === "string" &&
          name.trim().length > 0 &&
          name.length < 60 &&
          typeof password === "string" &&
          password.length >= 10 &&
          password.length <= 200,
        "Informe usuário e senha de 10 a 200 caracteres.",
      );
      let account = one("SELECT * FROM accounts WHERE name=?", name);
      if (action === "register") {
        const first = !one("SELECT id FROM accounts LIMIT 1");
        deny(
          first
            ? bootstrap && code === bootstrap
            : one(
                "SELECT code FROM invites WHERE code=? AND used_by IS NULL",
                code,
              ),
          "Convite inválido",
        );
        deny(!account, "Conta existente");
        const salt = token(),
          id = randomUUID();
        run(
          "INSERT INTO accounts VALUES(?,?,?,?)",
          id,
          name,
          salt + ":" + scryptSync(password, salt, 64).toString("hex"),
          +first,
        );
        if (!first) run("UPDATE invites SET used_by=? WHERE code=?", id, code);
        account = { id };
      } else {
        const [salt, hash] = (
          account?.password || "x:" + "0".repeat(128)
        ).split(":");
        deny(
          timingSafeEqual(
            scryptSync(password, salt, 64),
            Buffer.from(hash, "hex"),
          ) && account,
        );
      }
      const key = token();
      run(
        "INSERT INTO sessions VALUES(?,?,?)",
        key,
        account.id,
        Date.now() + 7 * 86400000,
      );
      return { token: key };
    }
    const user = one(
      "SELECT a.id,a.name,a.gm FROM accounts a JOIN sessions s ON s.account=a.id WHERE token=? AND expires>?",
      auth,
      Date.now(),
    );
    deny(user, "Entre novamente");
    if (action === "logout") {
      run("DELETE FROM sessions WHERE token=?", auth);
      return {};
    }
    if (action === "state") {
      const c = one("SELECT * FROM campaign");
      const all = many("SELECT id,owner,rev,body FROM sheets");
      return {
        user,
        vault: Object.fromEntries(
          many("SELECT * FROM vault WHERE amount>0").map((x) => [
            x.item,
            x.amount,
          ]),
        ),
        movements: many("SELECT * FROM movements ORDER BY at DESC LIMIT 200"),
        gmNotes: user.gm
          ? one("SELECT body FROM gm_notes WHERE account=?", user.id)?.body ||
            ""
          : "",
        config: JSON.parse(c.body),
        rev: c.rev,
        invites: user.gm
          ? many("SELECT code FROM invites WHERE used_by IS NULL")
          : [],
        sheets: all.filter((x) => x.owner === user.id).map((x) => get(x.id)),
        players: all.map((x) => ({
          id: x.id,
          owner: x.owner,
          name: JSON.parse(x.body).name,
          rev: x.rev,
        })),
        trades: many(
          "SELECT t.* FROM trades t JOIN sheets a ON t.src=a.id JOIN sheets b ON t.dst=b.id WHERE (a.owner=? OR b.owner=?) AND state='pending'",
          user.id,
          user.id,
        ),
      };
    }
    deny(typeof q.request === "string" && q.request.length === 36);
    const seen = one("SELECT author FROM audit WHERE request=?", q.request);
    if (seen) {
      deny(seen.author === user.id);
      return { ok: true };
    }
    if (action === "save") {
      if (q.sheet) save(user, q.sheet);
      if (q.config) {
        deny(user.gm);
        deny(
          run(
            "UPDATE campaign SET rev=rev+1,body=? WHERE rev=?",
            JSON.stringify(configSchema.parse(q.config)),
            q.rev,
          ).changes,
          "Campanha alterada em outro dispositivo",
        );
      }
    } else if (action === "gmNotes") {
      deny(user.gm && typeof q.body === "string" && q.body.length <= 50000);
      run("INSERT OR REPLACE INTO gm_notes VALUES(?,?)", user.id, q.body);
    } else if (action === "vault" || action === "reward") {
      const owner = one("SELECT owner FROM sheets WHERE id=?", q.id)?.owner;
      const s = get(q.id),
        n = q.delta,
        i = q.item;
      deny(s.rev === q.rev, "Ficha alterada. Atualize a página.");
      deny(
        Number.isInteger(n) &&
          n !== 0 &&
          Math.abs(n) <= 999999 &&
          Number.isInteger(i) &&
          (i === 0 || catalog.items[i]),
      );
      const reason = String(q.reason || "").slice(0, 180);
      if (action === "vault") {
        const rules = JSON.parse(one("SELECT body FROM campaign").body);
        deny(
          owner === user.id &&
            rules.vault &&
            i > 0 &&
            (n < 0 || rules.withdraw || user.gm),
        );
        const available =
          one("SELECT amount FROM vault WHERE item=?", i)?.amount || 0;
        deny(available >= n, "Estoque insuficiente");
        run("INSERT OR REPLACE INTO vault VALUES(?,?)", i, available - n);
        item(s, i, n, n < 0 ? "Depósito" : "Retirada");
      } else {
        deny(user.gm && reason.trim());
        if (i) item(s, i, n, reason);
        else {
          s.balance += n;
          s.log.unshift(reason + " · ₽ " + n);
        }
      }
      save({ id: owner }, s);
      run(
        "INSERT INTO movements VALUES(?,?,?,?,?,?,?)",
        q.request,
        user.name,
        s.name,
        i,
        n,
        reason,
        Date.now(),
      );
    } else if (action === "invite" || action === "revoke") {
      deny(user.gm);
      if (action === "invite")
        run("INSERT INTO invites VALUES(?,?,NULL)", token(), user.id);
      else run("DELETE FROM invites WHERE code=? AND used_by IS NULL", code);
    } else if (action === "trade") {
      const a = one("SELECT * FROM sheets WHERE id=?", q.src),
        b = one("SELECT * FROM sheets WHERE id=?", q.dst);
      deny(a?.owner === user.id && b && a.id !== b.id);
      const s = get(a.id),
        m = s.team.find((m) => m.id === q.offer.key);
      const offer = {
        kind: q.offer.kind,
        key: q.offer.key,
        qty: q.offer.qty ?? 1,
        sid: m?.sid,
        level: m?.level,
      };
      transfer(s, get(b.id), offer);
      run(
        "INSERT INTO trades VALUES(?,?,?,?,?,?,?)",
        randomUUID(),
        a.id,
        b.id,
        JSON.stringify(offer),
        "pending",
        a.rev,
        b.rev,
      );
    } else if (["cancel", "accept"].includes(action)) {
      const t = one(
        "SELECT * FROM trades WHERE id=? AND state='pending'",
        q.id,
      );
      deny(t);
      const src = one("SELECT owner FROM sheets WHERE id=?", t.src),
        dst = one("SELECT owner FROM sheets WHERE id=?", t.dst);
      deny(
        dst.owner === user.id || (action === "cancel" && src.owner === user.id),
      );
      if (action === "accept") {
        const a = get(t.src),
          b = get(t.dst);
        deny(
          a.rev === t.srcRev && b.rev === t.dstRev,
          "Ficha alterada. Refazer proposta.",
        );
        transfer(a, b, JSON.parse(t.offer));
        save({ id: src.owner }, a);
        save(user, b);
      }
      run("UPDATE trades SET state=? WHERE id=?", action, t.id);
    } else deny(false);
    run(
      "INSERT INTO audit VALUES(?,?,?,?)",
      q.request,
      user.id,
      action,
      Date.now(),
    );
    return { ok: true };
  }
  return (auth, q) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = execute(auth, q);
      db.exec("COMMIT");
      return result;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };
}
