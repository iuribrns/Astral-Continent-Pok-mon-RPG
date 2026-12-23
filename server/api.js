import {
  transition,
  publicReview,
  grant,
  first,
  approved,
  validateChoice,
  terms,
  kits,
} from "../src/admission.js";
import { pack } from "../src/archive.js";
import { mediaStore } from "./media.js";
import { locks } from "../src/expedition.js";
import { card, command, project } from "../src/world.js";
import { changes, rule } from "../src/policy.js";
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
  migrateVariants,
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
function publicProfile(s) {
  return {
    portrait: s.photo,
    origin: s.region,
    group: s.team
      .filter((m) => !m.box)
      .map((m) => ({
        id: m.id,
        sid: m.sid,
        nick: m.nick,
        level: m.level,
        memories: (m.memories || [])
          .filter((a) => a.visibility === "Grupo")
          .map(({ day, title, text, image }) => ({ day, title, text, image })),
      })),
  };
}
export function backend(file, bootstrap) {
  const db = new DatabaseSync(file);
  db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const one = (q, ...args) => db.prepare(q).get(...args),
    many = (q, ...args) => db.prepare(q).all(...args),
    run = (q, ...args) => db.prepare(q).run(...args);
  const { encode, decode } = mediaStore(db);
  run("INSERT OR IGNORE INTO campaign VALUES(1,0,?)", encode(config()));
  function get(id) {
    const row = one("SELECT * FROM sheets WHERE id=?", id);
    deny(row);
    const s = decode(row.body);
    s.rev = row.rev;
    s.team = many(
      "SELECT body FROM companions WHERE sheet=? ORDER BY rowid",
      id,
    ).map((x) => decode(x.body));
    s.bag = Object.fromEntries(
      many("SELECT * FROM inventory WHERE sheet=?", id).map((x) => [
        x.item,
        x.amount,
      ]),
    );
    s.dex = Object.fromEntries(
      many("SELECT * FROM progress WHERE sheet=?", id).map((x) => [
        x.species,
        decode(x.body),
      ]),
    );
    return migrateVariants(s);
  }
  function giveFirst(s, d) {
    validateChoice(d, catalog);
    const f = catalog.dex[d.sid]?.forms.find((x) => x.id === d.initialForm);
    deny(f);
    const data = (kind, id, n) =>
      JSON.parse(
        readFileSync(
          new URL(
            "../public/data/" + kind + Math.floor(id / n) + ".json",
            import.meta.url,
          ),
        ),
      )[id];
    first(s, d, catalog, data("species", d.sid, 25), data("learn", f.pid, 12));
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
      !decode(one("SELECT body FROM campaign").body).allowStart
    )
      deny(
        !rest.balance && !Object.keys(bag).length,
        "Inventário inicial desativado",
      );
    deny(
      (old?.rev ?? 0) === rev,
      "Conflito de versão. Exporte o rascunho antes de recarregar.",
    );
    const body = encode({ ...rest, id });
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
        encode(m),
      );
    for (const [i, n] of Object.entries(bag))
      run("INSERT INTO inventory VALUES(?,?,?)", id, +i, n);
    for (const [i, d] of Object.entries(dex))
      run("INSERT INTO progress VALUES(?,?,?)", id, +i, encode(d));
  }
  const settings = () => decode(one("SELECT body FROM campaign").body);
  function inspect(user, s, importing = false) {
    const owner = one("SELECT owner FROM sheets WHERE id=?", s.id)?.owner;
    deny(!owner || owner === user.id);
    const old = owner ? get(s.id) : null;
    deny(
      (old?.rev || 0) === (s.rev || 0),
      "Conflito de versão. Exporte o rascunho antes de recarregar.",
    );
    if (!importing) {
      deny(
        JSON.stringify(old?.honors || {}) === JSON.stringify(s.honors || {}),
        "Ação bloqueada · títulos e insígnias",
      );
      deny(
        JSON.stringify(old?.unlocked || []) ===
          JSON.stringify(s.unlocked || []),
        "Ação bloqueada · desbloqueios",
      );
    }
    const keys = changes(old, s);
    if (importing) keys.push("Importar ficha");
    const c = settings();
    for (const key of keys)
      deny(
        rule(c, user.id, key) !== "Bloqueado",
        "Ação bloqueada pelo mestre · " + key,
      );
    return keys.filter((k) => rule(c, user.id, k) === "Exige aprovação");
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
        if (!first) {
          deny(
            (one("SELECT expires FROM deadlines WHERE code=?", code)?.expires ??
              Infinity) > Date.now(),
            "Convite expirado",
          );
          deny(
            one(
              "SELECT COUNT(*) AS n FROM accounts WHERE id NOT IN (SELECT account FROM restrictions)",
            ).n < (settings().limit || 6),
            "Mesa cheia",
          );
        }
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
      deny(
        !one("SELECT account FROM restrictions WHERE account=?", account.id),
      );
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
    deny(
      user && !one("SELECT account FROM restrictions WHERE account=?", user.id),
      "Entre novamente",
    );
    if (action === "checkSession") return { ok: true };
    if (action === "logout") {
      run("DELETE FROM sessions WHERE token=?", auth);
      return {};
    }
    const world = () => decode(one("SELECT body FROM stage").body);
    if (action === "exportCampaign") {
      deny(user.gm);
      const sheets = many("SELECT id FROM sheets").map(({ id }) => get(id));
      const safe = sheets.map((s) => {
        const {
          id,
          name,
          photo,
          partner,
          balance,
          bag,
          badges,
          honors,
          boxes,
          unlocked,
          spent,
          log,
        } = s;
        const team = s.team.map((m) => {
          const {
            id,
            sid,
            fid,
            level,
            hp,
            nature,
            iv,
            ev,
            mod,
            manual,
            condition,
            item,
            nick,
            box,
            history,
            moves,
            temp,
            art,
            shiny,
            ability,
            xp,
            growth,
            friend,
            tera,
            dmax,
            gmax,
            place,
            session,
            attempt,
            face,
            source,
            origin,
            capture,
            sex,
            ball,
          } = m;
          return {
            id,
            sid,
            fid,
            level,
            hp,
            nature,
            iv,
            ev,
            mod,
            manual,
            condition,
            item,
            nick,
            box,
            history,
            moves,
            temp,
            art,
            shiny,
            ability,
            xp,
            growth,
            friend,
            tera,
            dmax,
            gmax,
            place,
            session,
            attempt,
            face,
            source,
            origin,
            capture,
            sex,
            ball,
          };
        });
        const dex = Object.fromEntries(
          Object.entries(s.dex).map(([k, d]) => [
            k,
            {
              state: d.state,
              forms: d.forms,
              date: d.date,
              brilliant: d.brilliant,
            },
          ]),
        );
        return {
          id,
          name,
          photo,
          partner,
          balance,
          bag,
          badges,
          honors,
          boxes,
          unlocked,
          spent,
          log,
          dex,
          team,
          extra: {},
          notes: "",
          rolls: [],
          journal: [],
          favItems: [],
        };
      });
      return pack({
        sheets: safe,
        config: settings(),
        world: world(),
        administrative: true,
      });
    }
    if (action === "state") {
      const w = world();
      const c = one("SELECT * FROM campaign");
      const all = many("SELECT id,owner,rev,body FROM sheets");
      const share =
        rule(decode(c.body), user.id, "Ver fichas compartilhadas") === "Livre";
      return {
        user,
        submissions: many(
          "SELECT * FROM admissions WHERE owner=? OR ?=1 ORDER BY rowid DESC",
          user.id,
          user.gm,
        ).map((row) => {
          const a = decode(row.body);
          if (row.owner !== user.id) return publicReview(a);
          delete a.roll;
          return a;
        }),
        world: user.gm ? w : {},
        cards: user.gm ? all.map((row) => card(get(row.id))) : [],
        views: Object.fromEntries(
          all
            .filter((row) => row.owner === user.id)
            .map((row) => [row.id, project(w, row.id)]),
        ),
        accounts: user.gm
          ? many(
              "SELECT id,name,gm,EXISTS(SELECT 1 FROM restrictions WHERE account=id) AS blocked FROM accounts",
            )
          : [],
        requests: many(
          "SELECT id,owner,summary,status,reason FROM requests WHERE owner=? OR ?=1 ORDER BY rowid DESC LIMIT 100",
          user.id,
          user.gm,
        ),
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
        config: decode(c.body),
        rev: c.rev,
        invites: user.gm
          ? many(
              "SELECT i.code,d.expires FROM invites i LEFT JOIN deadlines d ON i.code=d.code WHERE used_by IS NULL AND (d.expires IS NULL OR d.expires>?)",
              Date.now(),
            )
          : [],
        sheets: all.filter((x) => x.owner === user.id).map((x) => get(x.id)),
        players: all.map((x) => ({
          id: x.id,
          owner: x.owner,
          name: JSON.parse(x.body).name,
          ...(share ? publicProfile(get(x.id)) : {}),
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
      return {
        ok: true,
        queued: !!one("SELECT id FROM requests WHERE id=?", q.request),
      };
    }
    let queued = false;
    if (action === "submit" || action === "decide") {
      const old = one("SELECT * FROM admissions WHERE id=?", q.id);
      deny(!one("SELECT id FROM sheets WHERE id=?", q.id), "Ficha já aprovada");
      const a = transition(
        old && decode(old.body),
        q,
        user,
        settings(),
        catalog,
      );
      if (a.status === approved) {
        deny(!one("SELECT account FROM restrictions WHERE account=?", a.owner));
        const s = grant(a);
        if (a.draft.sid) giveFirst(s, a.draft);
        save({ id: a.owner, gm: true }, s);
      }
      run(
        "INSERT INTO admissions VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body",
        a.id,
        a.owner,
        encode(a),
      );
    } else if (action === "first") {
      deny(one("SELECT owner FROM sheets WHERE id=?", q.id)?.owner === user.id);
      const s = get(q.id);
      deny(s.rev === q.rev);
      giveFirst(s, q.draft);
      save(user, s);
    } else if (action === "world") {
      const rows = many("SELECT id,owner FROM sheets"),
        all = rows.map((r) => get(r.id)),
        before = all.map((s) => JSON.stringify(s));
      const w = world();
      const context = { ...catalog, version: settings().version };
      if (q.event.op === "exploreRoll" && user.gm) {
        const v = w.encounters.find((e) => e.id === q.event.id)?.expedition
          ?.version;
        deny(Number.isInteger(v) && catalog.groups[v]);
        const read = (key) =>
          JSON.parse(
            readFileSync(
              new URL("../public/data/" + key + ".json", import.meta.url),
            ),
          );
        context.wildSpecies = read("wildSpecies");
        context.wildMoves = read("wild" + v);
      }
      command(
        w,
        all,
        q.event,
        {
          ...user,
          own: rows.filter((r) => r.owner === user.id).map((r) => r.id),
        },
        context,
        settings().session,
      );
      all.forEach((s, i) => {
        if (before[i] !== JSON.stringify(s)) save({ id: rows[i].owner }, s);
      });
      run("DELETE FROM formation_slots");
      for (const slot of locks(w, all).values())
        run("INSERT INTO formation_slots VALUES(?,?,?,?)", ...slot);
      run("UPDATE stage SET body=?", encode(w));
    } else if (action === "access") {
      deny(
        user.gm &&
          q.id !== user.id &&
          one("SELECT id FROM accounts WHERE id=?", q.id),
      );
      if (q.mode === "block") {
        run("INSERT OR IGNORE INTO restrictions VALUES(?)", q.id);
        run("DELETE FROM sessions WHERE account=?", q.id);
      } else if (q.mode === "restore")
        run("DELETE FROM restrictions WHERE account=?", q.id);
      else {
        deny(["gm", "player"].includes(q.mode));
        run("UPDATE accounts SET gm=? WHERE id=?", +(q.mode === "gm"), q.id);
      }
    } else if (action === "review") {
      deny(user.gm && q.reason?.trim());
      const row = one(
        "SELECT * FROM requests WHERE id=? AND status='Pendente'",
        q.id,
      );
      deny(row, "Solicitação já resolvida");
      if (q.accept) {
        deny(
          !one("SELECT account FROM restrictions WHERE account=?", row.owner),
        );
        const batch = decode(row.body);
        for (const s of batch.sheets) {
          inspect({ id: row.owner }, s, batch.importing);
          save({ id: row.owner }, s);
          if (batch.importing)
            run("INSERT INTO imports VALUES(?,?)", s.id, row.owner);
        }
      }
      run(
        "UPDATE requests SET status=?,reason=?,body='{}' WHERE id=?",
        q.accept ? "Aprovada" : "Recusada",
        q.reason.slice(0, 500),
        q.id,
      );
    } else if (action === "save" || action === "import") {
      const importing = action === "import";
      const sheets = importing
        ? q.sheets
            .filter(
              (s) =>
                !one(
                  "SELECT sheet FROM imports WHERE sheet=? AND owner=?",
                  s.id,
                  user.id,
                ),
            )
            .map((s) => ({ ...s, rev: 0 }))
        : q.sheet
          ? [q.sheet]
          : [];
      const needed = new Set();
      deny(new Set(sheets.map((s) => s.id)).size === sheets.length);
      for (const s of sheets) {
        sheetSchema.parse(s);
        if (!importing) {
          const saved = get(s.id);
          deny(
            JSON.stringify(saved.deferred) === JSON.stringify(s.deferred) &&
              (!saved.deferred || !s.team.length),
            "Use a seleção do primeiro parceiro",
          );
          deny(
            saved.badges === s.badges,
            "Insígnias são concedidas pelo mestre",
          );
        } else {
          deny(!one("SELECT id FROM admissions WHERE id=?", s.id));
          if (!user.gm) needed.add("Revisar ficha importada");
        }
        if (importing)
          deny(
            !one("SELECT id FROM sheets WHERE id=?", s.id),
            "Conflito de identificador",
          );
        if (!user.gm) {
          if (
            importing &&
            (s.unlocked.length || Object.keys(s.honors || {}).length)
          )
            needed.add("Validar benefícios importados");
          for (const k of inspect(user, s, importing)) needed.add(k);
        }
      }
      if (needed.size) {
        queued = true;
        run(
          "INSERT INTO requests(id,owner,summary,body) VALUES(?,?,?,?)",
          q.request,
          user.id,
          sheets.map((s) => s.name).join(", ") + " · " + [...needed].join(", "),
          encode({ importing, sheets }),
        );
      } else
        for (const s of sheets) {
          save(user, s);
          if (importing) run("INSERT INTO imports VALUES(?,?)", s.id, user.id);
        }
      if (q.config) {
        deny(user.gm);
        const list = kits(q.config);
        terms(q.config, q.config.requireKit ? list[0]?.name : undefined);
        deny(new Set(list.map((k) => k.name)).size === list.length);
        for (const k of list) {
          deny(
            k.name.trim() && Object.keys(k.bag).every((i) => catalog.items[i]),
          );
          terms(q.config, k.name);
        }
        deny(
          run(
            "UPDATE campaign SET rev=rev+1,body=? WHERE rev=?",
            encode(configSchema.parse(q.config)),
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
        const rules = decode(one("SELECT body FROM campaign").body);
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
      if (action === "invite") {
        const invite = token();
        run("INSERT INTO invites VALUES(?,?,NULL)", invite, user.id);
        run(
          "INSERT INTO deadlines VALUES(?,?)",
          invite,
          Date.now() +
            86400000 * Math.min(30, Math.max(1, Number(q.days) || 7)),
        );
      } else run("DELETE FROM invites WHERE code=? AND used_by IS NULL", code);
    } else if (action === "trade") {
      const a = one("SELECT * FROM sheets WHERE id=?", q.src),
        b = one("SELECT * FROM sheets WHERE id=?", q.dst);
      deny(a?.owner === user.id && b && a.id !== b.id);
      deny(
        [a.owner, b.owner].every(
          (id) => rule(settings(), id, "Trocas") === "Livre",
        ),
        "Trocas desativadas",
      );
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
        encode(offer),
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
        deny(
          [src.owner, dst.owner].every(
            (id) => rule(settings(), id, "Trocas") === "Livre",
          ),
        );
        const a = get(t.src),
          b = get(t.dst);
        deny(
          a.rev === t.srcRev && b.rev === t.dstRev,
          "Ficha alterada. Refazer proposta.",
        );
        transfer(a, b, decode(t.offer));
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
    return { ok: true, queued };
  }
  return (auth, q) => {
    JSON.stringify(q, (k, v) => {
      deny(
        !["$astralMedia", "__proto__", "prototype", "constructor"].includes(k),
      );
      return v;
    });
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
