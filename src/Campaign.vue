<script setup>
import { locks } from "./expedition";
import Bulletin from "./Bulletin.vue";
import Passport from "./Passport.vue";
import { view } from "./session";
import Roles from "./Roles.vue";
import { bonds } from "./partners";
import { terms, kits } from "./admission";
import Kits from "./Kits.vue";
import { pack, unpack, legacy } from "./archive";
import Vault from "./Vault.vue";
import { ref, reactive, watch } from "vue";
import { uid, date, transfer } from "./model";
import {
  db,
  app,
  sheet,
  gm,
  members,
  cloud,
  save,
  saveLocalWorld,
  notify,
  fail,
  photo,
  api,
  sync,
  nameOf,
  download,
  go,
  param,
  powers,
  maxHP,
  bound,
  pretty,
  select,
} from "./state";
const invitationURL = location.origin + location.pathname + "#convite/";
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
  mural: "Mural",
  passaporte: "Passaporte",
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
      if (locks(app.world, app.sheets).has(offer.key))
        throw Error("Pokémon em batalha");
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
function saveRules() {
  try {
    const list = kits(c);
    if (
      new Set(list.map((k) => k.name)).size !== list.length ||
      list.some((k) => !k.name.trim())
    )
      throw Error("Use nomes únicos e preenchidos para os kits.");
    terms(c, c.requireKit ? list[0]?.name : undefined);
    for (const k of list) terms(c, k.name);
    save("config");
  } catch {
    notify("Confira o nível, saldo, insígnias, chances e kits disponíveis.");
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
async function adminCopy() {
  try {
    download(await api("exportCampaign"), "astral-mesa.private");
  } catch (e) {
    fail(e);
  }
}
function exportData(privateCopy) {
  download(
    pack(
      {
        sheets: app.sheets,
        config: c,
        ...(!cloud.value && privateCopy
          ? { world: app.world, submissions: app.submissions }
          : {}),
      },
      privateCopy,
    ),
    privateCopy ? "astral.private" : "astral-grupo",
  );
}
async function original() {
  const raw = await legacy();
  if (raw) download({ version: 1, ...JSON.parse(raw) }, "astral-original");
  else notify("Nenhuma conversão anterior.");
}
async function read(file) {
  try {
    if (file.size > 48000000) throw Error();
    const source = JSON.parse(await file.text());
    const data = unpack(source);
    data.count =
      source.manifest?.files.length ?? pack(data).manifest.files.length;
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
    if (!db.value.groups[data.config.version]) throw Error();
    for (const url of Object.values(pack(data).files)) {
      const image = await createImageBitmap(await (await fetch(url)).blob());
      image.close();
    }
    restore.value = data;
  } catch {
    restore.value = null;
    notify("Arquivo de backup inválido.");
  }
}
async function apply() {
  if (cloud.value) {
    if (!confirm("Importar nesta conta sem substituir as fichas existentes?"))
      return;
    try {
      const reply = await api("import", { sheets: restore.value.sheets });
      await sync();
      restore.value = null;
      notify(reply.queued ? "Enviado para aprovação" : "Importação concluída");
    } catch (e) {
      fail(e);
    }
    return;
  }
  if (
    !confirm(
      "Baixar uma cópia de segurança e substituir os registros importados?",
    )
  )
    return;
  exportData(true);
  const list = restore.value.sheets;
  const sheets = [
    ...app.sheets.filter((a) => !list.some((b) => b.id === a.id)),
    ...list,
  ];
  try {
    const snapshot = {
      config: restore.value.config,
      submissions: restore.value.submissions ?? app.submissions,
      world: restore.value.world || app.world,
      sheets,
    };
    const mons = sheets.flatMap((s) => s.team.map((m) => m.id));
    if (new Set(mons).size !== mons.length)
      throw Error("Um exemplar já pertence a outra ficha.");
    locks(snapshot.world, sheets);
    await saveLocalWorld(snapshot, true);
  } catch (e) {
    return fail(e);
  }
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
    <a class="btn" v-if="gm" href="#mestre/painel">Painel do mestre</a
    ><small>{{ c.title }}</small>
  </div>
  <div class="card stack">
    <div class="row">
      <b>Jogadores</b
      ><span v-for="a in members" :key="a.id" class="tag">{{ a.name }}</span
      ><span v-if="!members.length">Nenhuma ficha</span>
    </div>
    <p
      v-for="r in app.requests?.filter((r) => r.owner === app.user?.id)"
      :key="r.id"
    >
      {{ r.summary }} · {{ r.status }} · {{ r.reason }}
    </p>
    <details v-for="a in members.filter((a) => a.group)" :key="a.id">
      <summary>{{ a.name }} · {{ a.origin || "Equipe compartilhada" }}</summary>
      <img class="portrait" v-if="a.portrait" :src="a.portrait" alt="Retrato" />
      <div v-for="m in a.group" :key="m.id">
        <b>{{ nameOf(m) }} · Nv. {{ m.level }}</b>
        <article v-for="(b, i) in m.memories" :key="i">
          <p>{{ b.day }} · {{ b.title }} · {{ b.text }}</p>
          <img v-if="b.image" class="whole" :src="b.image" :alt="b.title" />
        </article>
      </div>
    </details>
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
  <Bulletin v-if="tool === 'mural' && s" :feed="view" />
  <Passport v-else-if="tool === 'passaporte' && s" />
  <Vault v-else-if="tool === 'cofre'" />
  <div class="card stack" v-else-if="tool === 'mestre' && gm">
    <h2>Ferramentas do mestre</h2>
    <template v-if="cloud"
      ><Roles /><button @click="send('invite')">
        Gerar convite individual
      </button>
      <div class="line" v-for="a in app.invites" :key="a.code">
        <code>{{ a.code }}</code><a :href="invitationURL + a.code"
          >Link individual</a
        ><small v-if="a.expires"
          >Até {{ new Date(a.expires).toLocaleDateString() }}</small
        ><button @click="send('revoke', { code: a.code })">Revogar</button>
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
    <details>
      <summary>Escala de vínculo</summary>
      <button v-if="!c.bonds" @click="c.bonds = [...bonds]">Personalizar</button
      ><label v-for="(b, i) in c.bonds" :key="i"
        >{{ [0, 50, 100, 150, 200, 255][i] }}<input v-model="c.bonds[i]"
      /></label>
    </details>
    <details>
      <summary>Ginásios</summary>
      <button v-if="!c.gyms" @click="c.gyms = Array(14).fill('')">
        Configurar 14 espaços</button
      ><label v-for="(_, i) in c.gyms" :key="i"
        >Ginásio {{ i + 1 }}<input v-model="c.gyms[i]"
      /></label>
    </details>
    <Kits :admin="true" />
    <h3>Combinar mecânicas de mesa</h3>
    <label class="check" v-for="p in powers" :key="p"
      ><input type="checkbox" v-model="c.powers" :value="p" />{{ p }}</label
    >
    <button class="primary" @click="saveRules">Salvar campanha</button>
  </div>
  <div class="card stack" v-else-if="tool === 'backup'">
    <h2>Cópia de segurança</h2>
    <p>
      Guarde o arquivo privado em local seguro. A cópia para o grupo exclui
      anotações privadas, diário e notas dos companheiros.
    </p>
    <button v-if="cloud && gm" @click="adminCopy">
      Baixar cópia administrativa para restauração local
    </button>
    <button @click="exportData(true)">Exportar minhas fichas privadas</button
    ><button @click="exportData(false)">Exportar para o grupo</button>
    <button v-if="!cloud" @click="original">
      Baixar original anterior à conversão
    </button>
    <p v-if="cloud">
      Destino · {{ app.user.name }} em {{ c.title }}. Escolha seu backup
      pessoal. A configuração da mesa não será alterada.
    </p>
    <p v-else>Continuar neste dispositivo</p>
    <div>
      <label
        >Restaurar JSON local<input
          type="file"
          accept=".json"
          @change="read($event.target.files[0])"
      /></label>
      <div v-if="restore">
        <p>
          {{ restore.sheets.length }} personagens · {{ restore.count }} imagens
          · Importar {{ restore.sheets.map((x) => x.name).join(", ") }} ·
          {{
            restore.sheets.filter((a) => app.sheets.some((x) => a.id === x.id))
              .length
          }}
          {{
            cloud
              ? "identificadores já cadastrados. Fichas já importadas serão ignoradas."
              : "fichas em conflito e configurações serão substituídas."
          }}
        </p>
        <button @click="apply">
          {{ cloud ? "Importar para minha conta" : "Confirmar restauração" }}
        </button>
      </div>
    </div>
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
    <details v-if="s.personal?.length">
      <summary>Recordações de companheiros trocados</summary>
      <article v-for="(a, i) in s.personal" :key="i">
        <p>{{ a.notes }}</p>
        <p v-for="m in a.memories" :key="m.id">{{ m.title }} · {{ m.text }}</p>
      </article>
    </details>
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
        <option v-for="n in [4, 6, 8, 10, 12, 20, 30, 100]" :key="n" :value="n">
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
        :disabled="!gm"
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
