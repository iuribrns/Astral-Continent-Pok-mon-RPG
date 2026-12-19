<script setup>
import Vault from "./Vault.vue";
import { ref, reactive, watch } from "vue";
import { uid, date, backupSchema, transfer } from "./model";
import {
  db,
  app,
  sheet,
  gm,
  members,
  cloud,
  save,
  notify,
  fail,
  photo,
  api,
  sync,
  nameOf,
  clone,
  download,
  go,
  param,
  powers,
  maxHP,
  bound,
  pretty,
  select,
} from "./state";
const s = sheet.value,
  c = app.config;
const day = ref(date()),
  text = ref(""),
  faces = ref(20),
  modifier = ref(0),
  tool = ref(param.value || "diario"),
  restore = ref(null),
  newEntry = reactive({ kind: "Item", name: "", desc: "" }),
  dst = ref(""),
  offer = reactive({ kind: "item", key: 0, qty: 1 });
const tools = {
  diario: "Diário",
  mapa: "Mapa e álbum",
  dados: "Dados",
  encontro: "Encontro",
  trocas: "Trocas",
  cofre: "Depósito",
  extras: "Da campanha",
  backup: "Backup",
};
watch(param, (v) => (tool.value = Object.hasOwn(tools, v) ? v : "diario"));
if (gm.value) tools.mestre = "Ferramentas do mestre";
function roll() {
  const n = Math.floor(Math.random() * faces.value) + 1;
  const mod = bound(modifier.value, -999, 999);
  s.rolls.unshift(
    day.value +
      " · d" +
      faces.value +
      " · " +
      n +
      (mod < 0 ? " − " : " + ") +
      Math.abs(mod) +
      " = " +
      (n + mod),
  );
  save();
}
async function send(action, args) {
  try {
    await api(action, args);
    await sync();
    notify("Operação confirmada");
  } catch (e) {
    fail(e);
  }
}
async function proposal() {
  const dest = members.value.find((x) => x.id === dst.value);
  if (
    !dest ||
    !offer.key ||
    !confirm("Enviar " + offerName(offer) + " a " + dest.name + "?")
  )
    return;
  if (cloud.value) send("trade", { src: s.id, dst: dst.value, offer });
  else {
    if (!confirm("Receber como " + dest.name + "?")) return;
    try {
      transfer(s, dest, offer);
      if (await save()) notify("Transferência concluída");
    } catch (e) {
      fail(e);
    }
  }
}
function offerName(o) {
  return o.kind === "item"
    ? o.qty + " × " + db.value.items[o.key]?.name
    : db.value.dex[o.sid || s?.team.find((x) => x.id === o.key)?.sid]?.name +
        " · " +
        (o.level || o.key.slice(0, 6));
}
async function upload(file, map) {
  try {
    const data = await photo(file);
    if (map) {
      c.map = data;
      c.markers = [];
    } else c.album.push(data);
    save("config");
  } catch (e) {
    fail(e);
  }
}
function mark(e) {
  if (!gm.value) return;
  const label = prompt("Nome do marcador visível ao grupo");
  if (label) {
    c.markers.push({
      x: (e.offsetX / e.target.width) * 100,
      y: (e.offsetY / e.target.height) * 100,
      label,
    });
    save("config");
  }
}
function exportData(privateCopy) {
  const sheets = clone(app.sheets);
  if (!privateCopy)
    for (const x of sheets) {
      x.notes = "";
      x.journal = [];
      Object.values(x.dex).forEach((d) => delete d.note);
      x.team.forEach((a) => (a.notes = ""));
    }
  const settings = clone(c);
  if (!privateCopy) delete settings.masterNotes;
  download(
    { version: 1, sheets, config: settings },
    privateCopy ? "astral.private" : "astral-grupo",
  );
}
async function read(file) {
  try {
    if (file.size > 5000000) throw Error();
    const data = backupSchema.parse(JSON.parse(await file.text()));
    for (const s of data.sheets) {
      if (
        !Array.isArray(s.boxes) ||
        !s.boxes.length ||
        !s.extra ||
        !Array.isArray(s.unlocked) ||
        !Array.isArray(s.spent) ||
        !Array.isArray(s.favItems) ||
        Object.keys(s.bag).some((i) => !db.value.items[i]) ||
        s.team.some(
          (m) =>
            !db.value.dex[m.sid]?.forms.some((f) => f.id === m.fid) ||
            !db.value.natures[m.nature] ||
            !["ev", "iv", "mod"].every(
              (k) => Array.isArray(m[k]) && m[k].length === 6,
            ) ||
            m.moves.some((a) => !db.value.moves[a.id]),
        )
      )
        throw Error();
    }
    restore.value = data;
  } catch {
    restore.value = null;
    notify("Arquivo de backup inválido.");
  }
}
function apply() {
  if (
    !confirm(
      "Baixar uma cópia de segurança e substituir os registros importados?",
    )
  )
    return;
  exportData(true);
  const list = restore.value.sheets;
  app.sheets = [
    ...app.sheets.filter((a) => !list.some((b) => b.id === a.id)),
    ...list,
  ];
  app.config = restore.value.config;
  save("config");
  if (app.sheets.length) select(app.sheets[0].id);
  else location.reload();
}
function end() {
  if (
    !confirm(
      "Encerrar o encontro desta ficha, limpar efeitos e recarregar usos?",
    )
  )
    return;
  for (const a of s.team) {
    if (a.temp) {
      const scale = a.temp.scale;
      delete a.temp;
      a.hp = Math.min(maxHP(a), Math.ceil(a.hp / scale));
    }
    a.effects = "";
  }
  s.spent = [];
  save();
}
</script>
<template>
  <div class="heading">
    <h1>Campanha</h1>
    <small>{{ c.title }}</small>
  </div>
  <div class="card stack">
    <div class="row">
      <b>Jogadores</b
      ><span v-for="a in members" :key="a.id" class="tag">{{ a.name }}</span
      ><span v-if="!members.length">Nenhuma ficha</span>
    </div>
    <p>Sessão · {{ c.session || "A definir" }}</p>
    <p class="wrap">Missões · {{ c.quests || "Nenhuma missão registrada" }}</p>
  </div>
  <div class="tabs">
    <button
      v-for="(label, k) in tools"
      :key="k"
      :class="{ selected: tool === k }"
      @click="
        tool = k;
        go('campanha/' + k);
      "
    >
      {{ label }}
    </button>
  </div>
  <Vault v-if="tool === 'cofre'" />
  <div class="card stack" v-else-if="tool === 'mestre' && gm">
    <h2>Ferramentas do mestre</h2>
    <template v-if="cloud"
      ><button @click="send('invite')">Gerar convite individual</button>
      <div class="line" v-for="a in app.invites" :key="a.code">
        <code>{{ a.code }}</code><button
          @click="send('revoke', { code: a.code })"
        >
          Revogar
        </button>
      </div></template
    >
    <label>Título<input v-model="c.title" /></label
    ><label>Sessão atual<input v-model="c.session" /></label
    ><label>Missões<textarea v-model="c.quests" /></label
    ><label>NPCs e recompensas públicas<textarea v-model="c.npcs" /></label>
    <label
      >Campos da ficha separados por vírgulas<input v-model="c.fields"
    /></label>
    <label
      >Versão de referência<select v-model="c.version">
        <option v-for="(v, k) in db.groups" :key="k" :value="+k">
          {{ pretty(v) }}
        </option>
      </select></label
    >
    <label class="check"
      ><input type="checkbox" v-model="c.strict" />Aprendizado estrito</label
    >
    <label class="check"
      ><input type="checkbox" v-model="c.fog" />Ocultar espécies não descobertas
      dos jogadores</label
    >
    <label class="check"
      ><input type="checkbox" v-model="c.allowStart" />Permitir saldo e
      inventário iniciais</label
    >
    <h3>Combinar mecânicas de mesa</h3>
    <label class="check" v-for="p in powers" :key="p"
      ><input type="checkbox" v-model="c.powers" :value="p" />{{ p }}</label
    >
    <button class="primary" @click="save('config')">Salvar campanha</button>
  </div>
  <div class="card stack" v-else-if="tool === 'backup'">
    <h2>Cópia de segurança</h2>
    <p>
      Guarde o arquivo privado em local seguro. A cópia para o grupo exclui
      anotações privadas, diário e notas dos companheiros.
    </p>
    <button @click="exportData(true)">Exportar minhas fichas privadas</button
    ><button @click="exportData(false)">Exportar para o grupo</button>
    <template v-if="!cloud"
      ><label
        >Restaurar JSON local<input
          type="file"
          accept=".json"
          @change="read($event.target.files[0])"
      /></label>
      <div v-if="restore">
        <p>
          Importar {{ restore.sheets.map((x) => x.name).join(", ") }} ·
          {{
            restore.sheets.filter((a) => app.sheets.some((x) => a.id === x.id))
              .length
          }}
          fichas e configurações serão substituídas.
        </p>
        <button @click="apply">Confirmar restauração</button>
      </div></template
    >
  </div>
  <div class="card stack" v-else-if="tool === 'mapa'">
    <h2>Mapa e álbum</h2>
    <label v-if="gm"
      >Mapa · toque na imagem para revelar um local<input
        type="file"
        accept="image/*"
        @change="upload($event.target.files[0], true)"
    /></label>
    <div class="map" v-if="c.map">
      <img :src="c.map" alt="Mapa do grupo" @click="mark" /><span
        v-for="(a, i) in c.markers"
        :key="i"
        :style="{ left: a.x + '%', top: a.y + '%' }"
        >{{ a.label }}</span
      >
    </div>
    <label v-if="gm"
      >Adicionar foto ao álbum<input
        type="file"
        accept="image/*"
        @change="upload($event.target.files[0], false)"
    /></label>
    <div class="fields">
      <img
        v-for="(src, i) in c.album"
        :key="i"
        :src="src"
        alt="Álbum da campanha"
      />
    </div>
  </div>
  <div class="card stack" v-else-if="tool === 'extras'">
    <h2>Da campanha</h2>
    <p class="wrap">{{ c.npcs }}</p>
    <div v-for="a in c.custom" :key="a.id">
      <b>{{ a.kind }} · {{ a.name }}</b>
      <p>{{ a.desc }}</p>
    </div>
    <template v-if="gm"
      ><label
        >Tipo<select v-model="newEntry.kind">
          <option
            v-for="x in [
              'Item',
              'Espécie',
              'Forma',
              'Golpe',
              'Habilidade',
              'Regra',
            ]"
            :key="x"
          >
            {{ x }}
          </option>
        </select></label
      ><label>Nome<input v-model="newEntry.name" /></label
      ><label>Descrição<textarea v-model="newEntry.desc" /></label
      ><button
        :disabled="!newEntry.name"
        @click="
          c.custom.push({ ...newEntry, id: uid() });
          newEntry.name = newEntry.desc = '';
          save('config');
        "
      >
        Cadastrar referência
      </button></template
    >
  </div>
  <a v-else-if="!s" class="btn primary" href="#criar">Criar ficha</a>
  <div v-else-if="tool === 'diario'" class="card stack">
    <h2>Diário privado de {{ s.name }}</h2>
    <label>Sessão<input v-model="day" /></label
    ><label>Relato<textarea v-model="text" /></label
    ><button
      class="primary"
      :disabled="!text.trim()"
      @click="
        s.journal.unshift({ day, text });
        text = '';
        save();
      "
    >
      Salvar no diário
    </button>
    <div v-for="(a, i) in s.journal" :key="i">
      <b>{{ a.day }}</b>
      <p class="wrap">{{ a.text }}</p>
    </div>
    <label>Conquistas<textarea v-model="s.awards" @change="save()" /></label>
  </div>
  <div v-else-if="tool === 'dados'" class="card stack">
    <h2>Rolador de dados</h2>
    <label
      >Dado<select v-model="faces">
        <option v-for="n in [4, 6, 8, 10, 12, 20, 100]" :key="n" :value="n">
          d{{ n }}
        </option>
      </select></label
    ><label>Modificador<input type="number" v-model="modifier" /></label
    ><button class="primary" @click="roll">Rolar</button>
    <p v-for="(r, i) in s.rolls" :key="i">{{ r }}</p>
  </div>
  <div v-else-if="tool === 'encontro'" class="card stack">
    <h2>Encontro · Turno {{ c.turn }}</h2>
    <label>Clima<input v-model="c.weather" :disabled="!gm" /></label
    ><label>Terreno<input v-model="c.terrain" :disabled="!gm" /></label
    ><label
      >Participantes, HP, condições e efeitos<textarea
        v-model="c.encounter"
        :disabled="!gm"
      />
    </label>
    <div v-if="gm" class="row">
      <button
        @click="
          c.turn++;
          save('config');
        "
      >
        Próximo turno</button
      ><button @click="save('config')">Salvar encontro</button>
    </div>
    <h3>Recursos de {{ s.name }}</h3>
    <label v-for="p in c.powers" :key="p" class="check"
      ><input
        v-model="s.unlocked"
        :value="p"
        type="checkbox"
        @change="save()"
      />{{ p }}</label
    >
    <button @click="end">Encerrar encontro desta ficha</button>
  </div>
  <div v-else-if="tool === 'trocas'" class="card stack">
    <h2>Transferir de {{ s.name }}</h2>
    <p v-if="members.length < 2">
      É preciso ter uma segunda ficha para transferir.
    </p>
    <template v-else
      ><label
        >Destino<select v-model="dst">
          <option
            v-for="a in members.filter((x) => x.id !== s.id)"
            :key="a.id"
            :value="a.id"
          >
            {{ a.name }}
          </option>
        </select></label
      ><label
        >Tipo<select v-model="offer.kind" @change="offer.key = 0">
          <option value="item">Item</option>
          <option value="mon">Pokémon</option>
        </select></label
      >
      <label v-if="offer.kind === 'item'"
        >Item<select v-model="offer.key">
          <option v-for="(n, k) in s.bag" :key="k" :value="+k">
            {{ db.items[k]?.name }} × {{ n }}
          </option></select
        >Quantidade<input type="number" min="1" v-model="offer.qty" /></label
      ><label v-else
        >Pokémon<select v-model="offer.key">
          <option v-for="a in s.team" :key="a.id" :value="a.id">
            {{ nameOf(a) }} · {{ a.id.slice(0, 6) }}
          </option>
        </select></label
      >
      <button :disabled="!dst || !offer.key" @click="proposal">
        Confirmar proposta
      </button></template
    >
    <div v-for="t in app.trades" :key="t.id">
      <p>
        {{ members.find((x) => x.id === t.src)?.name }} →
        {{ members.find((x) => x.id === t.dst)?.name }} ·
        {{ offerName(JSON.parse(t.offer)) }}
      </p>
      <button v-if="t.dst === s.id" @click="send('accept', { id: t.id })">
        Aceitar</button
      ><button @click="send('cancel', { id: t.id })">Cancelar</button>
    </div>
  </div>
</template>
