<script setup>
import { canAbility } from "./field";
function changeAbility(event) {
  const id = +event.target.value;
  if (
    canAbility() &&
    confirm(
      "Trocar a habilidade ativa por " + db.value.abilities[id].name + "?",
    )
  ) {
    m.ability = id;
    save();
  } else event.target.value = m.ability;
}
import PartnerPicker from "./PartnerPicker.vue";
import { request } from "./requests";
async function firstChoice(draft) {
  try {
    await request({ action: "first", draft, id: s.id, rev: s.rev });
    go("equipe");
  } catch (e) {
    fail(e);
  }
}
import Preview from "./Preview.vue";
import Bond from "./Bond.vue";
import Learn from "./Learn.vue";
import { prepare, nature, learnset } from "./partners";
import { computed, ref } from "vue";
import { Plus, ArrowLeft, ArrowUp, ArrowDown, Star } from "@lucide/vue";
import {
  sheet,
  roster,
  page,
  param,
  sub,
  db,
  go,
  back,
  nameOf,
  current,
  form,
  maxHP,
  values,
  fail,
  bound,
  save,
  notify,
  conditions,
  stats,
  baseStats,
  species,
  detail,
  version,
  app,
  match,
  permitted,
} from "./state";
import { receive, registerVariant, date, item } from "./model";
import { requirements } from "./dex";
import Picker from "./Picker.vue";
import Powers from "./Powers.vue";
const s = sheet.value,
  pc = page.value === "pc",
  team = computed(() => s.team.filter((x) => !!x.box === pc)),
  m = s.team.find((x) => x.id === param.value);
const fid = ref(+sub.value || 0),
  sid = ref(+param.value || 0),
  nick = ref(""),
  origin = ref("Captura"),
  level = ref(5),
  swap = ref(""),
  box = ref(""),
  q = ref(""),
  drag = ref(),
  amount = ref(5),
  tab = ref("Resumo"),
  move = ref(0),
  slot = ref(0),
  evolution = ref(),
  req = ref(0);
const f = computed(() => current(m)),
  max = computed(() => maxHP(m));
const evolutions = computed(() =>
  species.value.filter((x) => x.prev === m.sid),
);
const preview = computed(
  () =>
    evolution.value && {
      ...m,
      sid: evolution.value.id,
      fid:
        evolution.value.evo[req.value]?.evolved_pokemon_form_id ||
        evolution.value.forms[0].id,
    },
);
const labels = {
  nick: "Apelido",
  personality: "Personalidade",
  ball: "Poké Bola",
  origin: "Origem",
  capture: "Data",
  place: "Local de captura",
  trainer: "Treinador original",
  effects: "Efeitos temporários",
  notes: "Notas",
};
const adding = ref(false),
  levelUp = ref("");
async function levelChange() {
  const prev = +m.level;
  const rows = await learnset(m).catch(() => []);
  if (m.level !== prev) return;
  if (m.growth) m.xp = db.value.experience[m.growth][prev];
  const names = rows
    .filter((x) => x[2] === 1 && x[3] === prev)
    .map((x) => db.value.moves[x[1]].name);
  levelUp.value =
    "Nv. " +
    prev +
    " · " +
    (names.join(", ") || "Confira o aprendizado desta versão.");
  save();
}
async function add() {
  if (adding.value) return;
  adding.value = true;
  try {
    await addReady();
  } catch (e) {
    fail(e);
  } finally {
    adding.value = false;
  }
}
async function addReady() {
  if (!db.value.dex[sid.value] || !permitted(db.value.dex[sid.value]))
    return notify("Selecione uma espécie disponível.");
  const a = await prepare(
    sid.value,
    fid.value,
    nick.value,
    level.value,
    origin.value,
  );
  if (s !== sheet.value) return;
  const other = s.team.find((x) => x.id === swap.value);
  if (other) other.box = s.boxes[0];
  receive(s, a, origin.value);
  if (await save()) {
    notify(a.box ? "Enviado ao PC" : "Adicionado à equipe");
    go(a.box ? "pc" : "equipe");
  }
}
function reorder(i, j) {
  const a = s.team.indexOf(roster.value[i]),
    b = s.team.indexOf(roster.value[j]);
  if (a < 0 || b < 0 || a === b) return;
  [s.team[a], s.team[b]] = [s.team[b], s.team[a]];
  save();
}
function moveBox(a, to) {
  if (!to && roster.value.length >= 6) {
    const n = prompt("Equipe cheia. Trocar com qual posição? (1–6)");
    if (!roster.value[+n - 1]) return;
    roster.value[+n - 1].box = a.box;
  }
  a.box = to;
  save();
}
function change(text) {
  m.hp = bound(m.hp, 0, max.value);
  m.history.unshift(date() + " · " + text);
  save();
}
function adjust(sign) {
  const hp = bound(m.hp + sign * amount.value, 0, max.value);
  if (
    hp !== m.hp &&
    confirm("HP " + m.hp + " → " + hp + " / " + max.value + "?")
  ) {
    m.hp = hp;
    change("HP " + hp);
  }
}
function rest() {
  if (confirm("Restaurar HP e PP e limpar condições?")) {
    m.hp = max.value;
    m.condition = "Normal";
    m.effects = "";
    m.moves.forEach((x) => (x.pp = x.max));
    change("Descanso");
  }
}
async function teach() {
  const id = move.value,
    a = db.value.moves[id];
  if (!a || m.moves.some((x) => x.id === id))
    return notify("Selecione um golpe novo.");
  let set;
  try {
    set = await detail("learn", form(m.sid, m.fid).pid, 12);
  } catch {
    return notify("Não foi possível consultar os golpes. Tente novamente.");
  }
  if (s !== sheet.value) return;
  const valid = set?.some(
    ([v, k, h, l]) =>
      v === version.value && k === id && (h !== 1 || l <= m.level),
  );
  if (!valid && app.config.strict)
    return notify("Sem aprendizado válido nesta versão e nível.");
  const pos = Math.min(slot.value, m.moves.length),
    old = m.moves[pos];
  if (
    !confirm(
      (!valid ? "Sem compatibilidade documentada. Registrar exceção? " : "") +
        "Aprender " +
        a.name +
        (old ? " no lugar de " + db.value.moves[old.id].name : "") +
        "?",
    )
  )
    return;
  m.moves[pos] = { id, pp: a.pp || 0, max: a.pp || 0 };
  change(
    (!valid ? "Exceção de mesa · " : "") +
      a.name +
      (old ? " substituiu " + db.value.moves[old.id].name : ""),
  );
}
function evolve() {
  const x = evolution.value,
    r = x.evo[req.value] || {},
    i = r.trigger_item_id || r.held_item_id;
  if (m.temp) return notify("Encerre a transformação.");
  if (app.config.strict) {
    if (r.minimum_level > m.level) return notify("Nível insuficiente.");
    if (r.minimum_happiness > m.friend) return notify("Amizade insuficiente.");
    if (r.required_pokemon_form_id && r.required_pokemon_form_id !== m.fid)
      return notify("A forma atual não corresponde.");
    if (r.known_move_id && !m.moves.some((x) => x.id === r.known_move_id))
      return notify("Falta o golpe exigido.");
    if (r.gender_id && m.sex !== ["", "Fêmea", "Macho"][r.gender_id])
      return notify("Confira o sexo do exemplar.");
  }
  if (i && (r.held_item_id ? m.item !== i : !s.bag[i]))
    return notify("Falta " + db.value.items[i]?.name);
  if (
    !confirm(
      "Confirmar requisitos e evoluir para " +
        x.name +
        (i ? " consumindo " + db.value.items[i]?.name : "") +
        "?",
    )
  )
    return;
  if (i) {
    if (r.held_item_id) m.item = 0;
    else item(s, i, -1, "Evolução");
  }
  const hp = max.value;
  m.sid = x.id;
  m.fid =
    x.forms.find((a) => a.id === r.evolved_pokemon_form_id)?.id ||
    x.forms[0].id;
  m.ability = f.value.abilities[0]?.[0] || 0;
  if (m.hp) m.hp += max.value - hp;
  registerVariant(s, m);
  evolution.value = null;
  change("Evoluiu para " + x.name);
}
function statChange() {
  m.level = bound(m.level, 1, 100);
  m.friend = bound(m.friend, 0, 255);
  m.xp = bound(m.xp, 0, 999999999);
  for (let i = 0; i < 6; i++) {
    m.iv[i] = bound(m.iv[i], 0, 31);
    m.ev[i] = bound(
      m.ev[i],
      0,
      Math.min(252, 510 - m.ev.reduce((n, e, j) => n + (i === j ? 0 : +e), 0)),
    );
    m.mod[i] = bound(m.mod[i], -999, 999);
    if (m.manual[i] !== "") m.manual[i] = bound(m.manual[i], 1, 99999);
  }
  m.hp = Math.min(m.hp, max.value);
  save();
}
</script>
<template>
  <PartnerPicker
    v-if="page === 'adicionar' && s.deferred"
    :level="s.deferred.level"
    @pick="firstChoice"
    @close="go('equipe')"
  />
  <template v-else-if="page === 'adicionar'">
    <button class="back" @click="back('equipe')"><ArrowLeft />Voltar</button>
    <h1>Adicionar Pokémon</h1>
    <form class="card stack" @submit.prevent="add">
      <h2>Equipe de {{ s.name }}</h2>
      <Picker v-model="sid" @update:model-value="fid = 0" />
      <template v-if="db.dex[sid]"
        ><h3>{{ db.dex[sid].name }}</h3>
        <label
          >Forma<select
            :value="form(sid, fid).id"
            @change="fid = +$event.target.value"
          >
            <option v-for="a in db.dex[sid].forms" :key="a.id" :value="a.id">
              {{ a.name }}
            </option>
          </select></label
        ></template
      >
      <div class="fields">
        <label>Apelido<input v-model="nick" /></label
        ><label
          >Nível<input
            type="number"
            v-model="level"
            required
            min="1"
            max="100" /></label
        ><label
          >Origem<select v-model="origin">
            <option
              v-for="v in ['Captura', 'Presente', 'Troca', 'Manual']"
              :key="v"
            >
              {{ v }}
            </option>
          </select></label
        >
      </div>
      <Preview v-if="db.dex[sid]" :sid="sid" :fid="fid" :level="level" /><label
        v-if="roster.length === 6"
        >Equipe cheia<select v-model="swap">
          <option value="">Enviar ao PC</option>
          <option v-for="a in roster" :key="a.id" :value="a.id">
            Trocar com {{ nameOf(a) }}
          </option>
        </select></label
      >
      <button class="primary" :disabled="!sid || adding">
        Confirmar para {{ s.name }}
      </button>
    </form>
  </template>
  <template v-else-if="page !== 'companheiro'">
    <div class="heading">
      <h1>
        {{ pc ? "PC" : "Equipe" }} · {{ team.length }}{{ pc ? "" : " / 6" }}
      </h1>
      <a class="btn primary" href="#adicionar"><Plus /> Adicionar Pokémon</a>
    </div>
    <div class="row">
      <a class="btn" href="#bolsa">Bolsa</a
      ><a class="btn" href="#formacao">Construtor de Equipe</a>
      <a class="btn" :href="pc ? '#equipe' : '#pc'">{{
        pc ? "Ver equipe" : "Abrir PC"
      }}</a><input
        class="grow"
        v-model="q"
        placeholder="Buscar por nome ou apelido"
        aria-label="Buscar na equipe"
      />
    </div>
    <div v-if="pc" class="row">
      <input
        v-model.trim="box"
        placeholder="Nome da caixa"
        aria-label="Nome da caixa"
      /><button
        @click="
          if (box && !s.boxes.includes(box)) {
            s.boxes.push(box);
            box = '';
            save();
          }
        "
      >
        Criar caixa
      </button>
    </div>
    <p v-if="!team.length">Nenhum Pokémon aqui.</p>
    <template v-for="(a, i) in team" :key="a.id"
      ><div
        v-if="
          !q ||
          match(db.dex[a.sid], q) ||
          nameOf(a).toLowerCase().includes(q.toLowerCase())
        "
        class="card heading"
        :draggable="!pc"
        @dragstart="drag = i"
        @dragover.prevent
        @drop="!pc && reorder(drag, i)"
      >
        <a class="mon grow" :href="'#companheiro/' + a.id"
          ><Art :custom="a.art" :f="current(a)" :shiny="a.shiny" />
          <div>
            <h3>{{ nameOf(a) }} <Star v-if="a.id === s.partner" /></h3>
            <small
              >Nv. {{ a.level }} · {{ a.hp ? a.condition : "Desmaio" }}</small
            ><progress :max="maxHP(a)" :value="a.hp" /><small
              >{{ a.hp }} / {{ maxHP(a) }} HP</small
            >
          </div></a
        >
        <div class="row">
          <button
            @click="
              s.partner = a.id;
              save();
            "
            :aria-pressed="s.partner === a.id"
            aria-label="Destacar parceiro"
          >
            <Star /></button
          ><template v-if="!pc"
            ><button
              :disabled="!i"
              aria-label="Subir"
              @click="reorder(i, i - 1)"
            >
              <ArrowUp /></button
            ><button
              :disabled="i === team.length - 1"
              aria-label="Descer"
              @click="reorder(i, i + 1)"
            >
              <ArrowDown /></button
          ></template>
          <select v-else aria-label="Caixa" v-model="a.box" @change="save()">
            <option v-for="b in s.boxes" :key="b">{{ b }}</option></select
          ><button @click="moveBox(a, pc ? '' : s.boxes[0])">
            {{ pc ? "Equipe" : "Enviar ao PC" }}
          </button>
        </div>
      </div></template
    >
  </template>
  <p v-else-if="!m">
    Este exemplar não pertence à ficha ativa. <a href="#equipe">Voltar</a>
  </p>
  <template v-else>
    <div class="heading">
      <button @click="back(m.box ? 'pc' : 'equipe')"><ArrowLeft />Voltar</button
      ><a :href="'#especie/' + m.sid + '/' + m.fid">Ver na Pokédex</a>
    </div>
    <div class="card overview">
      <Art :custom="m.art" :f="f" :shiny="m.shiny" />
      <div class="stack">
        <small
          >{{ f.name }} · {{ m.box || "Equipe" }} ·
          {{ db.items[m.item]?.name || "Sem item" }}</small
        >
        <h1>{{ nameOf(m) }} · Nv. {{ m.level }}</h1>
        <Tags
          :list="m.temp?.tera && m.temp.tera !== 19 ? [m.temp.tera] : f.types"
        />
        <strong>{{ m.hp }} / {{ max }} HP {{ m.hp ? "" : "· Desmaio" }}</strong
        ><progress :max="max" :value="m.hp" />
        <div class="row">
          <input
            type="number"
            aria-label="Quantidade de HP"
            v-model="amount"
            class="short"
            min="1"
            @change="amount = bound(amount, 1, 99999)"
          /><button @click="adjust(-1)">Dano</button
          ><button @click="adjust(1)">Cura</button
          ><a class="btn" :href="'#mochila/0/' + m.id">Usar item</a>
        </div>
        <div class="row">
          <select
            aria-label="Condição"
            v-model="m.condition"
            @change="change(m.condition)"
          >
            <option v-for="c in conditions" :key="c">{{ c }}</option></select
          ><button @click="rest">Descanso</button>
        </div>
      </div>
    </div>
    <div class="tabs">
      <button
        v-for="t in [
          'Resumo',
          'Atributos',
          'Golpes',
          'Evolução e formas',
          'Personalidade',
          'Memórias',
        ]"
        :class="{ selected: tab === t }"
        :key="t"
        @click="tab = t"
      >
        {{ t }}
      </button>
    </div>
    <div class="card stack">
      <Bond
        v-if="['Memórias', 'Personalidade'].includes(tab)"
        :tab="tab"
        :id="m.id"
      />
      <Preview v-if="tab === 'Resumo'" :mon="m" />
      <div class="forecast" v-if="levelUp">
        {{ levelUp }}
        <button
          @click="
            tab = 'Golpes';
            levelUp = '';
          "
        >
          Consultar golpes</button
        ><button
          v-if="evolutions.length"
          @click="
            tab = 'Evolução e formas';
            levelUp = '';
          "
        >
          Consultar evolução</button
        ><button @click="levelUp = ''">Adiar</button>
      </div>
      <div v-if="tab === 'Resumo'" class="fields" @change="statChange">
        <label
          >Nível<input
            type="number"
            v-model="m.level"
            @change="levelChange"
            min="1"
            max="100" /></label
        ><label>Experiência<input type="number" v-model="m.xp" /></label
        ><button @click="tab = 'Memórias'">Ajustar amizade</button
        ><label
          >Sexo<select v-model="m.sex">
            <option>Macho</option>
            <option>Fêmea</option>
            <option>Sem gênero</option>
          </select></label
        ><label class="check"
          ><input
            type="checkbox"
            v-model="m.shiny"
            @change="registerVariant(s, m)"
          />Shiny</label
        >
        <label
          >Natureza<select v-model="m.nature">
            <option v-for="n in db.natures" :key="n.id" :value="n.id">
              {{ nature(n) }}
            </option>
          </select></label
        ><a v-if="m.ability" :href="'#ability/' + m.ability"
          >Consultar habilidade</a
        ><label
          >Habilidade<select
            :disabled="!canAbility()"
            :value="m.ability"
            @change.stop="changeAbility"
          >
            <option v-for="[id, h] in f.abilities" :key="id" :value="id">
              {{ db.abilities[id].name }} {{ h ? "(oculta)" : "" }}
            </option>
          </select></label
        >
        <label v-for="(v, k) in labels" :key="k"
          >{{ v
          }}<input v-model="m[k]" :type="k === 'capture' ? 'date' : 'text'"
        /></label>
      </div>
      <template v-if="tab === 'Atributos'"
        ><p>
          Base da versão da mesa · IV de 0 a 31 · até 510 EVs. Fórmula moderna
          de seis atributos. Para regras antigas, use o valor manual.
        </p>
        <details v-for="(t, i) in stats" :key="t">
          <summary>
            {{ t }} · Base {{ baseStats(f)[i] }} → {{ values(m)[i] }} ({{
              m.manual[i] === "" ? "automático" : "manual"
            }})
          </summary>
          <div class="fields" @change="statChange">
            <label v-for="k in ['iv', 'ev', 'mod', 'manual']" :key="k"
              >{{ k.toUpperCase()
              }}<input type="number" v-model="m[k][i]" /></label
            ><button
              @click="
                m.manual[i] = '';
                statChange();
              "
            >
              Voltar ao automático
            </button>
          </div>
        </details></template
      >
      <template v-if="tab === 'Golpes'"
        ><Learn :m="m" @pick="move = $event" />
        <div v-for="a in m.moves" :key="a.id" class="line">
          <a :href="'#move/' + a.id">{{ db.moves[a.id].name }}</a>{{ a.pp }} /
          {{ a.max }} PP<button
            :disabled="!a.pp"
            @click="
              a.pp--;
              save();
            "
          >
            Usar</button
          ><button
            @click="
              a.pp = a.max;
              save();
            "
          >
            Recuperar PP
          </button>
        </div>
        <label
          >Espaço<select v-model="slot">
            <option
              v-for="i in Math.min(m.moves.length + 1, 4)"
              :key="i"
              :value="i - 1"
            >
              {{ i }} · {{ db.moves[m.moves[i - 1]?.id]?.name || "Livre" }}
            </option>
          </select></label
        >
        <h3>Outros golpes</h3>
        <Picker v-model="move" kind="moves" hint="Buscar golpe" /><button
          @click="teach"
          :disabled="!move"
        >
          Aprender {{ db.moves[move]?.name }}
        </button></template
      >
      <template v-if="tab === 'Evolução e formas'"
        ><h2>Evoluções</h2>
        <p v-if="!evolutions.length">Sem evolução posterior registrada.</p>
        <button
          class="line"
          v-for="x in evolutions"
          :key="x.id"
          @click="
            evolution = x;
            req = 0;
          "
        >
          <Art :f="x.forms[0]" />Prévia de {{ x.name }}
        </button>
        <template v-if="preview"
          ><p>{{ current(preview).name }}</p>
          <p>{{ values(m).join(" / ") }} → {{ values(preview).join(" / ") }}</p>
          <label
            >Conferir com o mestre<select v-model="req">
              <option v-for="(r, i) in evolution.evo" :key="i" :value="i">
                {{ requirements(r) }}
              </option>
            </select></label
          ><button class="primary" @click="evolve">
            Confirmar evolução
          </button></template
        >
        <Powers :id="m.id"
      /></template>
      <details>
        <summary>Histórico</summary>
        <p v-for="(h, i) in m.history" :key="i">{{ h }}</p>
      </details>
    </div>
  </template>
</template>
