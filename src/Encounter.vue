<script setup>
import { computed, ref } from "vue";
import { app, db, form, clone, conditions, maxHP, fail, notify } from "./state";
import { act, cards, working } from "./session";

import { prepare, nature } from "./partners";
import Picker from "./Picker.vue";
import Preview from "./Preview.vue";
const { targets } = defineProps(["targets"]);
const sid = ref(767),
  fid = ref(0),
  level = ref(5),
  high = ref(5),
  chance = ref(0),
  preview = ref(),
  clue = ref(""),
  person = ref(""),
  consume = ref(false),
  ball = ref(4),
  turns = ref({}),
  table = ref("");
const filters = ref({}),
  attributes = {
    region: "Região",
    title: "Local",
    biome: "Bioma",
    period: "Período",
    weather: "Clima",
    rarity: "Raridade",
  };
const tables = computed(() =>
  (app.world.entries || []).filter(
    (a) => a.kind === "Tabela de encontro" && !a.archived,
  ),
);
const available = computed(() =>
  tables.value.filter((a) =>
    Object.entries(filters.value).every(([k, v]) => !v || a[k] === v),
  ),
);
const encounters = computed(() => app.world.encounters || []);
async function generate() {
  try {
    let id = sid.value;
    if (table.value) {
      const pool = app.world.entries
        .find((a) => a.id === table.value)
        .pool?.filter((i) => db.value.dex[i]);
      if (!pool?.length)
        return notify(
          "Inclua espécies na tabela ou escolha uma espécie manualmente.",
        );
      id = pool[Math.floor(Math.random() * pool.length)];
    }
    const m = await prepare(
      id,
      table.value ? 0 : fid.value,
      "",
      level.value +
        Math.floor(
          Math.random() * (Math.max(level.value, high.value) - level.value + 1),
        ),
      "Encontro",
    );
    m.iv = m.iv.map(() => Math.floor(Math.random() * 32));
    m.nature = 1 + Math.floor(Math.random() * 25);
    m.hp = maxHP(m);
    m.shiny = Math.random() * 100 < chance.value;
    m.behavior = "Curioso";
    preview.value = m;
  } catch (e) {
    fail(e);
  }
}
async function store() {
  const mon = clone(preview.value);
  mon.hp = maxHP(mon);
  if (await act("prepare", { id: mon.id, mon, clue: clue.value }))
    preview.value = null;
}
function participants(e) {
  return cards.value
    .filter((s) => e.targets.includes(s.id))
    .flatMap((s) => s.team.filter((m) => !m.box).map((m) => ({ s, m })));
}
function choose(e, id) {
  const found = participants(e).find((a) => a.m.id === id);
  const t = turns.value[e.id];
  if (!found) {
    delete t.ally;
    return;
  }
  const { s, m } = found;
  t.ally = {
    person: s.id,
    rev: s.rev,
    mon: id,
    previous: m.hp,
    hp: m.hp,
    condition: m.condition,
    move: 0,
  };
}
function capture(e) {
  if (
    confirm(
      "Confirmar captura para " +
        cards.value.find((s) => s.id === person.value)?.name +
        "?",
    )
  )
    act("capture", {
      id: e.id,
      person: person.value,
      consume: consume.value,
      ball: ball.value,
    });
}
function reveal(e, full) {
  if (!targets.length) return notify("Selecione os participantes.");
  const seen =
    full && confirm("Marcar como visto na Pokédex dos participantes?");
  act("reveal", { id: e.id, targets, full, seen });
}
</script>
<template>
  <form class="card stack" @submit.prevent="generate">
    <h2>Preparar encontro</h2>
    <details v-if="tables.length">
      <summary>Filtrar tabelas de Astral</summary>
      <div class="fields">
        <label v-for="(label, k) in attributes" :key="k"
          >{{ label
          }}<select v-model="filters[k]" @change="table = ''">
            <option value="">Todos</option>
            <option
              v-for="v in [...new Set(tables.map((a) => a[k]).filter(Boolean))]"
              :key="v"
            >
              {{ v }}
            </option>
          </select></label
        >
      </div>
      <p v-if="!available.length">
        Sem candidatos. Revise a região, o período ou o clima.
      </p>
    </details>
    <label
      >Tabela local<select v-model="table">
        <option value="">Escolha manual</option>
        <option v-for="a in available" :key="a.id" :value="a.id">
          {{ a.title }} · {{ a.region }} · {{ a.biome }} · {{ a.period }} ·
          {{ a.rarity }}
        </option>
      </select></label
    >
    <template v-if="!table"
      ><Picker v-model="sid" @update:model-value="fid = 0" /><label
        >Forma<select
          :value="form(sid, fid).id"
          @change="fid = +$event.target.value"
        >
          <option v-for="f in db.dex[sid].forms" :key="f.id" :value="f.id">
            {{ f.name }}
          </option>
        </select></label
      ></template
    >
    <div class="fields">
      <label
        >Nível mínimo<input
          type="number"
          min="1"
          max="100"
          v-model="level"
          required /></label
      ><label
        >Nível máximo<input
          type="number"
          min="1"
          max="100"
          v-model="high"
          required /></label
      ><label
        >Chance de Shiny (%)<input
          type="number"
          min="0"
          max="100"
          step="any"
          v-model="chance" /></label
      ><label>Pista visível<input v-model="clue" /></label>
    </div>
    <button>Gerar prévia secreta</button>
  </form>
  <div v-if="preview" class="card stack">
    <small class="eyebrow">Apenas o mestre</small>
    <h2>{{ form(preview.sid, preview.fid).name }} · Nv. {{ preview.level }}</h2>
    <Art :f="form(preview.sid, preview.fid)" :shiny="preview.shiny" /><Preview
      :mon="preview"
    />
    <p>
      IVs · {{ preview.iv.join(" / ") }} ·
      {{ nature(db.natures[preview.nature]) }}
    </p>
    <p>
      {{
        preview.moves.map((a) => db.moves[a.id].name).join(" · ") ||
        "Conferir golpes manualmente"
      }}
    </p>
    <div class="fields">
      <label
        >Sexo<select v-model="preview.sex">
          <option>Macho</option>
          <option>Fêmea</option>
          <option>Sem gênero</option>
        </select></label
      >
      <label
        >Natureza<select v-model="preview.nature">
          <option v-for="n in db.natures" :key="n.id" :value="n.id">
            {{ nature(n) }}
          </option>
        </select></label
      >
      <label>Apelido<input v-model="preview.nick" /></label
      ><label>Comportamento<input v-model="preview.behavior" /></label
      ><label
        >Habilidade<select v-model="preview.ability">
          <option
            v-for="[id] in form(preview.sid, preview.fid).abilities"
            :key="id"
            :value="id"
          >
            {{ db.abilities[id].name }}
          </option>
        </select></label
      ><label class="check"
        ><input type="checkbox" v-model="preview.shiny" />Shiny</label
      >
    </div>
    <details>
      <summary>Ajustar IVs e item</summary>
      <div class="fields">
        <label
          v-for="(k, i) in [
            'HP',
            'Ataque',
            'Defesa',
            'At. esp.',
            'Def. esp.',
            'Velocidade',
          ]"
          :key="k"
          >{{ k }}<input type="number" min="0" max="31" v-model="preview.iv[i]"
        /></label>
      </div>
      <Picker kind="items" v-model="preview.item" /><button
        @click="preview.item = 0"
      >
        Sem item
      </button>
    </details>
    <button class="primary" :disabled="working" @click="store">
      Guardar encontro
    </button>
  </div>
  <article
    v-for="e in encounters.filter((e) => !e.closed)"
    :key="e.id"
    class="card stack"
  >
    <h2>{{ db.dex[e.mon.sid].name }} · Rodada {{ e.turn }}</h2>
    <p>
      {{ e.clue }} · {{ e.mon.hp }} HP · {{ e.mon.condition }} ·
      {{ e.targets.length }} participantes
    </p>
    <div class="row">
      <button @click="reveal(e, false)">Enviar silhueta</button
      ><button @click="reveal(e, true)">Revelar identidade</button
      ><button
        @click="
          turns[e.id] = {
            id: e.id,
            turn: e.turn,
            hp: e.mon.hp,
            condition: e.mon.condition,
            move: 0,
            arena: {
              weather: app.world.clock?.weather,
              ...e.arena,
              remaining: Math.max(0, (e.arena?.remaining || 0) - 1),
            },
            text: '',
          }
        "
      >
        Conduzir rodada
      </button>
    </div>
    <form
      v-if="turns[e.id]"
      class="stack"
      @submit.prevent="
        act('turn', turns[e.id]).then((ok) => {
          if (ok) delete turns[e.id];
        })
      "
    >
      <label>Relato público<input v-model="turns[e.id].text" /></label>
      <div class="fields">
        <label>HP<input type="number" min="0" v-model="turns[e.id].hp" /></label
        ><label
          >Condição<select v-model="turns[e.id].condition">
            <option v-for="c in conditions" :key="c">{{ c }}</option>
          </select></label
        ><label
          >Golpe<select v-model="turns[e.id].move">
            <option :value="0">Sem desconto</option>
            <option v-for="a in e.mon.moves" :key="a.id" :value="a.id">
              {{ db.moves[a.id].name }} · {{ a.pp }} PP
            </option>
          </select></label
        >
      </div>
      <details>
        <summary>Participante ativo e campo</summary>
        <label
          >Companheiro<select
            :value="turns[e.id].ally?.mon || ''"
            @change="choose(e, $event.target.value)"
          >
            <option value="">Sem ajustes de ficha</option>
            <option
              v-for="{ s, m } in participants(e)"
              :key="m.id"
              :value="m.id"
            >
              {{ s.name }} · {{ m.nick || db.dex[m.sid].name }} · {{ m.hp }} HP
            </option>
          </select></label
        >
        <div v-if="turns[e.id].ally" class="fields">
          <label
            >HP do parceiro<input
              type="number"
              min="0"
              v-model="turns[e.id].ally.hp"
          /></label>
          <label
            >Condição do parceiro<select v-model="turns[e.id].ally.condition">
              <option v-for="c in conditions" :key="c">{{ c }}</option>
            </select></label
          >
          <label
            >Consumir 1 PP<select v-model="turns[e.id].ally.move">
              <option :value="0">Sem desconto</option>
              <option
                v-for="a in participants(e).find(
                  (a) => a.m.id === turns[e.id].ally.mon,
                )?.m.moves"
                :key="a.id"
                :value="a.id"
              >
                {{ db.moves[a.id].name }} · {{ a.pp }} PP
              </option>
            </select></label
          >
        </div>
        <div class="fields">
          <label>Ordem de ação<input v-model="turns[e.id].arena.order" /></label
          ><label>Clima<input v-model="turns[e.id].arena.weather" /></label
          ><label>Terreno<input v-model="turns[e.id].arena.terrain" /></label
          ><label
            >Efeito e estágios<input
              v-model="turns[e.id].arena.effect" /></label
          ><label
            >Rodadas restantes<input
              type="number"
              min="0"
              max="999"
              v-model="turns[e.id].arena.remaining"
          /></label>
        </div>
      </details>
      <button>Registrar rodada</button>
    </form>
    <div class="fields">
      <label
        >Treinador<select v-model="person">
          <option value="">Escolher participante</option>
          <option
            v-for="s in cards.filter((s) => e.targets.includes(s.id))"
            :key="s.id"
            :value="s.id"
          >
            {{ s.name }} ·
            {{ s.team.filter((m) => !m.box).length === 6 ? "PC" : "Equipe" }}
          </option>
        </select></label
      ><label
        >Poké Bola<select v-model="ball">
          <option
            v-for="i in Object.values(db.items).filter(
              (i) => db.cats[i.category]?.pocket_id === 3,
            )"
            :key="i.id"
            :value="i.id"
          >
            {{ i.name }}
          </option>
        </select></label
      >
    </div>
    <label class="check"
      ><input type="checkbox" v-model="consume" />Descontar da mochila</label
    >
    <div class="row">
      <button
        class="primary"
        :disabled="working || !e.targets.includes(person)"
        @click="capture(e)"
      >
        Confirmar captura</button
      ><button @click="act('close', { id: e.id })">Encerrar encontro</button>
    </div>
  </article>
  <details class="card">
    <summary>Arquivo de encontros</summary>
    <p v-for="e in encounters.filter((e) => e.closed)" :key="e.id">
      {{ e.day }} · {{ e.session }} · {{ db.dex[e.mon.sid].name }} ·
      {{ cards.find((s) => s.id === e.winner)?.name || "Encerrado" }} ·
      {{ e.log.join(" / ") }}
    </p>
  </details>
</template>
