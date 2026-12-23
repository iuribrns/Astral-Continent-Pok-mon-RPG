import {
  expedition,
  ops,
  locks,
  publicPlan,
  finish,
  effective,
} from "./expedition.js";
import { round, endArena } from "./arena.js";
import {
  item,
  registerVariant,
  receive,
  uid,
  date,
  sheetSchema,
  monSchema,
} from "./model.js";
const requireState = (ok, msg = "Operação indisponível") => {
  if (!ok) throw Error(msg);
};
const number = (n, min = 0, max = 999999999) => {
  requireState(
    Number.isInteger(n) && n >= min && n <= max,
    "Confira a quantidade",
  );
  return n;
};
const copy = (x) => JSON.parse(JSON.stringify(x));
export const places = ["Eylinni", "Sindakura", "Kredade"];
export const categories = [
  "NPC",
  "Local",
  "Loja",
  "Missão",
  "Pista",
  "Diário",
  "Carta",
  "Evento",
  "Laboratório",
  "Tabela de encontro",
  "Plano secreto",
];
export const prizes = [
  "Moedas",
  "Item",
  "Pokémon",
  "XP",
  "Insígnia",
  "Título",
  "Conquista",
  "Desbloqueio",
];
export function card(s) {
  return {
    id: s.id,
    name: s.name,
    photo: s.photo,
    rev: s.rev,
    partner: s.partner,
    balance: s.balance,
    bag: s.bag,
    honors: s.honors,
    badges: s.badges,
    team: s.team.map(
      ({
        id,
        sid,
        fid,
        nick,
        box,
        hp,
        level,
        condition,
        friend,
        xp,
        art,
        shiny,
        temp,
        moves,
      }) => ({
        id,
        sid,
        fid,
        nick,
        box,
        hp,
        level,
        condition,
        friend,
        xp,
        art,
        shiny,
        temp,
        moves,
      }),
    ),
  };
}
function visible(entry, id) {
  if (
    !entry.targets?.includes(id) ||
    entry.archived ||
    entry.hidden ||
    ["Plano secreto", "Tabela de encontro"].includes(entry.kind)
  )
    return null;
  const {
    kind,
    title,
    text,
    image,
    session,
    x,
    y,
    clue,
    phase,
    region,
    biome,
    price,
    sell,
    stock,
    sku,
    period,
    requires,
    objectives,
    day,
  } = entry;
  if (kind === "Local") {
    if (!phase || phase === "Desconhecido") return null;
    if (phase === "Rumor") return { kind, id: entry.id, phase, text: clue };
    if (phase === "Descoberto")
      return { kind, id: entry.id, phase, title, x, y, region };
  }
  if (kind === "Missão" && ["Rascunho", "Arquivada"].includes(phase))
    return null;
  const publicEntry = {
    id: entry.id,
    kind,
    title,
    text,
    image,
    session,
    day,
    phase,
    region,
  };
  if (kind === "Local") Object.assign(publicEntry, { x, y, biome });
  if (kind === "Loja")
    Object.assign(publicEntry, { price, sell, stock, sku, period, requires });
  if (kind === "Missão") {
    publicEntry.objectives = objectives
      ?.filter((g) => !g.hidden)
      .map(({ text, done }) => ({ text, done }));
    publicEntry.category = entry.category;
  }
  if (kind === "Laboratório") {
    const { custom, base, element, moves, evolution } = entry;
    Object.assign(publicEntry, { custom, base, element, moves, evolution });
  }
  return publicEntry;
}
export function project(w, id) {
  const entries = (w.entries || []).map((a) => visible(a, id)).filter(Boolean);
  const known = new Map(entries.filter((a) => a.title).map((a) => [a.id, a]));
  for (const row of w.entries || []) {
    const v = known.get(row.id);
    if (!v) continue;
    for (const [key, kind] of [
      ["placeId", "Local"],
      ["npcId", "NPC"],
      ["missionId", "Missão"],
    ]) {
      const link = known.get(row[key]);
      if (link?.kind === kind && link.id !== row.id)
        (v.related ??= []).push({ kind, title: link.title, id: link.id });
    }
  }
  return {
    clock: w.clock,
    entries,
    messages: (w.messages || []).filter((a) => a.to === id),
    encounters: (w.encounters || [])
      .filter((e) => e.targets?.includes(id) && !e.closed)
      .map((e) =>
        e.full
          ? {
              ...publicPlan(w, e, id),
              id: e.id,
              turn: e.turn,
              log: e.log,
              arena: e.arena,
              active: e.active,
              fighters: e.fighters,
              stages: e.stages,
              sid: e.mon.sid,
              fid: e.mon.fid,
              shiny: e.mon.shiny,
              hp: e.mon.hp,
              condition: e.mon.condition,
            }
          : {
              ...publicPlan(w, e, id),
              id: e.id,
              clue: e.revealed || !e.plan ? e.clue : "",
            },
      ),
  };
}
function evolveXP(m, delta, db) {
  m.xp = number((m.xp || 0) + delta);
  const curve = db.experience[m.growth];
  if (curve && delta > 0)
    while (m.level < 100 && curve[m.level + 1] <= m.xp) m.level++;
}
export function command(w, sheets, q, actor, db, session) {
  const { op, id } = q,
    find = (id) => {
      const s = sheets.find((s) => s.id === id);
      requireState(s);
      return s;
    };
  const targets = [...new Set(q.targets || [])].map(find);
  const owner = () => {
    requireState(actor.own.includes(q.person));
    return find(q.person);
  };
  const now = { day: date(), session };
  const send = (s, title, text, image) => {
    w.messages.unshift({ id: uid(), to: s.id, title, text, image, ...now });
  };
  const recipients = () =>
    requireState(targets.length, "Selecione os destinatários");
  w.entries ??= [];
  w.messages ??= [];
  w.encounters ??= [];
  w.ledger ??= [];
  w.notes ??= {};
  const e = w.encounters.find((e) => e.id === id && !e.closed),
    a = w.entries.find((a) => a.id === id);
  if (ops.includes(op))
    expedition({ w, sheets, e, q, actor, db, targets, owner, now, send });
  else if (op === "read") {
    const s = owner(),
      message = w.messages.find((a) => a.id === id && a.to === s.id);
    requireState(message);
    message.read = true;
  } else if (op === "buy" || op === "sell") {
    const s = owner(),
      buy = op === "buy",
      n = number(q.qty, 1, 9999);
    requireState(
      a?.kind === "Loja" &&
        visible(a, s.id) &&
        (!a.period || w.clock?.period === a.period) &&
        (!a.requires || s.honors?.Insígnia?.includes(a.requires)),
      "Loja indisponível",
    );
    const price = number(buy ? a.price : a.sell, 1);
    requireState(price === q.price, "Preço alterado");
    if (a.stock !== -1) a.stock = number(a.stock + (buy ? -n : n));
    a.rev++;
    s.balance = number(s.balance + (buy ? -1 : 1) * n * price);
    item(s, a.sku, buy ? n : -n, a.title);
    send(
      s,
      a.title,
      (buy ? "Compra" : "Venda") +
        " · " +
        n +
        " × " +
        db.items[a.sku].name +
        " · ₽ " +
        price * n,
    );
  } else if (["journal", "hypothesis", "roll"].includes(op)) {
    const s = owner();
    const value =
      op === "roll"
        ? "d" +
          number(q.faces, 2, 100) +
          " · " +
          (1 + Math.floor(Math.random() * q.faces) + number(q.mod, -999, 999))
        : String(q.text || "")
            .trim()
            .slice(0, 6000);
    requireState(value);
    w.entries.unshift({
      id: uid(),
      kind:
        op === "journal" ? "Diário" : op === "roll" ? "Rolagem" : "Hipótese",
      title: s.name,
      text: value,
      targets: sheets.map((s) => s.id),
      ...now,
    });
  } else {
    requireState(actor.gm, "Apenas o mestre");
    if (op === "dice") {
      const faces = number(q.faces, 2, 100),
        mod = number(q.mod, -999, 999),
        value = 1 + Math.floor(Math.random() * faces);
      const text =
        "d" + faces + " · " + value + " + (" + mod + ") = " + (value + mod);
      (w.rolls ??= []).unshift({
        ...now,
        text,
        author: actor.name,
        count: targets.length,
      });
      for (const s of targets) send(s, "Rolagem do mestre", text);
    } else if (op === "clock") w.clock = q.clock;
    else if (op === "note") {
      find(id);
      w.notes[id] = q.text;
    } else if (op === "entry") {
      const r = copy(q.entry);
      requireState(categories.includes(r.kind) && r.title?.trim() && r.id);
      const old = w.entries.find((o) => o.id === r.id);
      requireState(
        (old?.rev || 0) === (r.rev || 0) && (!old || old.kind === r.kind),
        "Registro alterado. Abra novamente.",
      );
      if (r.kind === "Loja") {
        requireState(db.items[r.sku]);
        number(r.stock, -1);
        number(r.price, 1);
        number(r.sell);
      }
      if (r.kind === "Local")
        for (const a of r.areas || []) if (a.enabled) effective(a, db);
      if (r.kind === "Local" && r.x != null)
        requireState(
          [r.x, r.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 100),
        );
      if (
        r.kind === "Missão" &&
        r.phase === "Concluída" &&
        !r.hidden &&
        !old?.paid
      ) {
        recipients();
        const bonus = number(r.bonus || 0);
        for (const s of targets) {
          s.balance = number(s.balance + bonus);
          send(s, "Missão concluída", r.title + " · ₽ " + bonus);
        }
        r.paid = true;
      } else r.paid = !!old?.paid;
      r.rev = (r.rev || 0) + 1;
      r.targets = targets.map((s) => s.id);
      Object.assign(r, now);
      if (old) w.entries.splice(w.entries.indexOf(old), 1);
      w.entries.unshift(r);
      if (q.announce)
        for (const s of targets) {
          const v = visible(r, s.id);
          if (v) send(s, v.title || v.phase, v.text || v.kind, v.image);
        }
    } else if (op === "batch") {
      requireState(
        Array.isArray(q.list) && q.list.length >= 1 && q.list.length <= 12,
      );
      for (const mon of q.list)
        command(
          w,
          sheets,
          { op: "prepare", id: mon.id, mon, clue: q.clue },
          actor,
          db,
          session,
        );
    } else if (op === "prepare") {
      monSchema.parse(q.mon);
      requireState(
        db.dex[q.mon.sid]?.forms.some((f) => f.id === q.mon.fid) &&
          q.mon.moves.every((m) => db.moves[m.id]),
        "Exemplar inválido",
      );
      requireState(
        !w.encounters.some((e) => e.id === id || e.mon?.id === q.mon.id),
      );
      w.encounters.unshift({
        id,
        ...now,
        mon: copy(q.mon),
        turn: 1,
        log: [],
        targets: [],
        clue: String(q.clue || ""),
      });
    } else if (op === "reveal") {
      requireState(e?.mon && !e.winner);
      if (e.plan && e.full) requireState(q.full, "Identidade já revelada");
      if (e.plan) targets.splice(0, targets.length, ...e.targets.map(find));
      recipients();
      e.revealed = true;
      e.targets = targets.map((s) => s.id);
      if (e.lineup) {
        e.lineup = [];
        e.fighters = [];
        delete e.active;
      }
      e.full = !!q.full;
      for (const s of targets) {
        if (e.full && q.seen) registerVariant(s, e.mon, 1);
        send(
          s,
          e.full ? db.dex[e.mon.sid].name : "Silhueta desconhecida",
          e.clue,
        );
      }
    } else if (op === "turn") {
      requireState(e && !e.winner && e.turn === q.turn, "Rodada desatualizada");
      requireState(
        !e.plan || (e.mon && e.plan.locked && e.revealed),
        "Inicie o encontro e revele o adversário",
      );
      round(e, q, sheets, w, db, session);
      if (q.move)
        e.costs.unshift(
          db.dex[e.mon.sid].name + " · " + db.moves[q.move].name + " −1 PP",
        );
      e.costs.unshift(
        db.dex[e.mon.sid].name + " · " + e.mon.hp + " → " + q.hp + " HP",
      );
      if (q.arena) {
        const { order, weather, terrain, effect, remaining } = q.arena;
        e.arena = {
          order,
          weather,
          terrain,
          effect: remaining ? effect : "",
          remaining: number(remaining, 0, 999),
        };
      }
      e.turn++;
      e.mon.hp = number(q.hp);
      e.mon.condition = q.condition;
      e.log.unshift(String(q.text || "").slice(0, 2000));
      if (q.move) {
        const m = e.mon.moves.find((m) => m.id === q.move);
        requireState(m?.pp);
        m.pp--;
      }
    } else if (op === "capture") {
      requireState(
        e?.mon &&
          !e.winner &&
          (!e.plan || (e.full && e.plan.locked)) &&
          e.targets.includes(q.person),
        "Captura indisponível",
      );
      const s = find(q.person),
        m = copy(e.mon);
      requireState(!sheets.some((s) => s.team.some((a) => a.id === m.id)));
      if (q.consume) {
        requireState(
          db.cats[db.items[q.ball]?.category]?.pocket_id === 3,
          "Escolha uma Poké Bola",
        );
        item(s, q.ball, -1, "Captura");
        (e.costs ??= []).unshift(
          s.name + " · " + db.items[q.ball].name + " −1",
        );
      }
      m.ball = db.items[q.ball]?.name || "Poké Ball";
      m.origin = e.expedition ? "Exploração" : "Encontro";
      Object.assign(m, {
        place: e.area || "",
        session,
        attempt: e.id,
        face: e.result?.face,
        source: e.result?.source,
      });
      m.capture = date();
      receive(
        s,
        m,
        [m.origin, m.place, m.face && "1d30 = " + m.face, session]
          .filter(Boolean)
          .join(" · ") +
          " · rodada " +
          e.turn,
      );
      if (q.reserve) m.box = s.boxes[0];
      e.winner = s.id;
      finish(w, e, q);
      endArena(e, sheets, db);
      send(
        s,
        "Captura confirmada",
        db.dex[m.sid].name + " · " + (m.box || "Equipe"),
      );
    } else if (op === "close") {
      requireState(e);
      finish(w, e, q);
      endArena(e, sheets, db);
    } else if (op === "adjust") {
      const s = find(q.person),
        m = s.team.find((m) => m.id === q.mon);
      requireState(m && q.why?.trim());
      if (q.friend !== undefined && m.friend !== q.friend) {
        (m.bonds ??= []).unshift({
          ...now,
          author: actor.name,
          why: q.why,
          from: m.friend || 0,
          to: number(q.friend, 0, 255),
        });
        m.friend = q.friend;
      }
      if (q.condition) m.condition = q.condition;
      if (q.hp != null) m.hp = number(q.hp);
      m.history.push(date() + " · " + actor.name + " · " + q.why);
    } else if (op === "reward" || op === "undo") {
      const undo = op === "undo",
        old = w.ledger.find((l) => l.id === q.original);
      requireState(
        id && !w.ledger.some((l) => l.id === id) && q.why?.trim(),
        "Informe o motivo e confira a entrega",
      );
      if (undo) {
        requireState(old && !old.undone && !old.original);
        old.undone = true;
      }
      const { kind, sku, label, qty } = undo ? old : q;
      requireState(prizes.includes(kind));
      const n = number(qty, 1) * (undo ? -1 : 1);
      const list = undo ? old.people.map((p) => find(p.id)) : targets;
      requireState(list.length && (!q.unique || list.length === 1));
      const people = [];
      for (const s of list) {
        const prior = old?.people.find((p) => p.id === s.id),
          row = { id: s.id };
        let desc = label || kind;
        if (kind === "Item") {
          requireState(db.items[sku]);
          item(s, sku, n, q.why);
          desc = db.items[sku].name;
        } else if (kind === "Moedas") s.balance = number(s.balance + n);
        else if (kind === "XP") {
          const m = s.team.find(
            (m) => m.id === (undo ? prior.mon : q.picks?.[s.id]),
          );
          requireState(m, "Escolha um companheiro para XP");
          row.mon = m.id;
          row.level = m.level;
          if (undo) requireState(m.xp === prior.after, "O progresso mudou");
          evolveXP(m, n, db);
          row.after = m.xp;
          if (undo) m.level = prior.level;
        } else if (kind === "Pokémon") {
          if (undo) {
            const i = s.team.findIndex((m) => m.id === prior.mon);
            requireState(
              i >= 0,
              "Exemplar transferido. Resolva com o treinador.",
            );
            s.team.splice(i, 1);
            if (s.partner === prior.mon) s.partner = "";
          } else {
            const m = copy(q.mon);
            if (!q.unique) m.id = uid();
            requireState(
              !sheets.some((s) => s.team.some((a) => a.id === m.id)) &&
                !w.ledger.some((l) => l.people.some((p) => p.mon === m.id)),
              "Exemplar já entregue",
            );
            receive(s, m, q.why);
            row.mon = m.id;
            desc = db.dex[m.sid].name + " · " + (m.box || "Equipe");
          }
        } else {
          requireState(label?.trim());
          const honors =
            kind === "Desbloqueio"
              ? s.unlocked
              : ((s.honors ??= {})[kind] ??= []);
          if (undo) {
            requireState(honors.includes(label));
            honors.splice(honors.indexOf(label), 1);
          } else {
            requireState(
              !honors.includes(label) &&
                (kind !== "Insígnia" || honors.length < 14),
              "Já recebido ou limite atingido",
            );
            honors.push(label);
          }
        }
        const text =
          desc +
          " · " +
          (n > 0 ? "+" : "") +
          n +
          " · " +
          q.why +
          " · " +
          (q.sender || actor.name);
        send(s, undo ? "Correção" : "Recompensa", text);
        s.log.unshift(date() + " · " + text);
        people.push(row);
      }
      w.ledger.unshift({
        id,
        ...now,
        kind,
        label,
        sku,
        qty,
        people,
        why: q.why,
        author: actor.name,
        original: undo ? q.original : undefined,
      });
    } else throw Error("Ação desconhecida");
  }
  locks(w, sheets);
  for (const s of sheets) sheetSchema.parse(s);
}
