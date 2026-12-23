<script setup>
import ExpeditionDesk from "./ExpeditionDesk.vue";
import RollPanel from "./RollPanel.vue";
const indication = ref({}),
  reserve = ref({});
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
  count = ref(1),
  batch = ref([]),
  index = ref(0),
  preview = computed(() => batch.value[index.value]),
  stageNames = [
    "Ataque",
    "Defesa",
    "At. esp.",
    "Def. esp.",
    "Velocidade",
    "Precisão",
    "Evasão",
  ],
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
async function generate(single = false) {
  if (
    !table.value &&
    Object.values(filters.value).some(Boolean) &&
    !available.value.length
  )
    return notify("Revise os filtros da tabela.");
  try {
    if (single) batch.value[index.value] = await roll();
    else {
      batch.value = await Promise.all(
        Array.from({ length: count.value }, roll),
      );
      index.value = 0;
    }
  } catch (e) {
    fail(e);
  }
}
async function roll() {
  let id = sid.value;
  if (table.value) {
    const pool = app.world.entries
      .find((a) => a.id === table.value)
      .pool?.filter((i) => db.value.dex[i]);
    if (!pool?.length)
      throw Error(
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
  return m;
}
async function store() {
  const list = clone(batch.value);
  for (const m of list) m.hp = maxHP(m);
  if (await act("batch", { list, clue: clue.value })) batch.value = [];
}
function participants(e) {
  const users = cards.value
    .filter((s) => e.targets.includes(s.id))
    .flatMap((s) =>
      (e.plan
        ? (e.plan.teams[s.id]?.ids || [])
            .map((id) => s.team.find((m) => m.id === id))
            .filter(Boolean)
        : s.team.filter((m) => !m.box)
      ).map((m) => ({ s, m })),
    );
  const npcs = (app.world.entries || [])
    .filter((x) => x.kind === "NPC" && !x.archived)
    .flatMap((s) =>
      (s.team || []).map((m) => ({
        s,
        m: e.guests?.find((g) => g.id === m.id) || m,
        npc: true,
      })),
    );
  return [...users, ...npcs];
}
function fighter({ s, m, npc }, stages) {
  return {
    person: s.id,
    mon: m.id,
    npc: !!npc,
    rev: s.rev,
    previous: m.hp,
    hp: m.hp,
    condition: m.condition,
    move: 0,
    stages: stages ? [...stages] : Array(7).fill(0),
  };
}
function start(e) {
  const all = participants(e);
  turns.value[e.id] = {
    id: e.id,
    turn: e.turn,
    hp: e.mon.hp,
    condition: e.mon.condition,
    move: 0,
    text: "",
    stages: [...(e.stages || Array(7).fill(0))],
    arena: {
      weather: app.world.clock?.weather,
      ...e.arena,
      remaining: Math.max(0, (e.arena?.remaining || 0) - 1),
    },
    units: (
      e.lineup ||
      (e.plan
        ? e.targets.map((person) => ({ mon: e.plan.teams[person].ids[0] }))
        : [])
    ).flatMap((a) => {
      const v = all.find((v) => v.m.id === a.mon);
      return v ? [fighter(v, a.stages)] : [];
    }),
  };
}
function choose(e, el) {
  const v = participants(e).find((a) => a.m.id === el.value);
  const list = turns.value[e.id].units;
  if (v && !list.some((a) => a.mon === el.value)) list.push(fighter(v));
  el.value = "";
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
      reserve: reserve.value[e.id],
      indication: indication.value[e.id],
    });
}
function reveal(e, full) {
  if (!e.plan && !targets.length) return notify("Selecione os participantes.");
  const seen =
    full && confirm("Marcar como visto na Pokédex dos participantes?");
  act("reveal", { id: e.id, targets, full, seen });
}
</script>
<template>
  <ExpeditionDesk :targets="targets" />
  <form class="card stack" @submit.prevent="generate()">
    <h2>Preparar encontro · narrativo</h2>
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
      ><label
        >Quantidade de selvagens<input
          type="number"
          required
          min="1"
          max="12"
          v-model="count" /></label
      ><label>Pista visível<input v-model="clue" /></label>
    </div>
    <button>Gerar prévia secreta</button>
  </form>
  <div v-if="preview" class="card stack">
    <small class="eyebrow">Apenas o mestre</small>
    <div class="row">
      <button
        v-for="(m, i) in batch"
        :key="m.id"
        @click="index = i"
        :aria-pressed="index === i"
      >
        {{ i + 1 }} · {{ db.dex[m.sid].name }}</button
      ><button @click="generate(true)">Sortear novamente este exemplar</button>
    </div>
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
    <RollPanel :e="e" :targets="targets" />
    <template v-if="e.mon">
      <h2>{{ db.dex[e.mon.sid].name }} · Rodada {{ e.turn }}</h2>
      <p>
        {{ e.clue }} · {{ e.mon.hp }} HP · {{ e.mon.condition }} ·
        {{ e.targets.length }} participantes
      </p>
      <div class="row">
        <button v-if="!e.plan || !e.full" @click="reveal(e, false)">
          Enviar silhueta</button
        ><button @click="reveal(e, true)">Revelar identidade</button
        ><button
          :disabled="!!e.plan && (!e.plan.locked || !e.revealed)"
          @click="start(e)"
        >
          Conduzir rodada
        </button>
      </div>
      <details v-if="e.costs?.length">
        <summary>Consumo e alterações</summary>
        <p v-for="(l, i) in e.costs" :key="i">{{ l }}</p>
      </details>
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
          <label
            >HP<input type="number" min="0" v-model="turns[e.id].hp" /></label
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
          <details>
            <summary>Estágios do selvagem</summary>
            <div class="fields">
              <label v-for="(k, i) in stageNames" :key="k"
                >{{ k
                }}<input
                  type="number"
                  min="-6"
                  max="6"
                  v-model="turns[e.id].stages[i]"
                  required
              /></label>
            </div>
          </details>
          <label
            >Adicionar combatente<select @change="choose(e, $event.target)">
              <option value="">Treinadores e NPCs</option>
              <option
                v-for="{ s, m, npc } in participants(e)"
                :key="m.id"
                :value="m.id"
              >
                {{ npc ? "NPC · " + s.title : s.name }} ·
                {{ m.nick || db.dex[m.sid].name }} · {{ m.hp }} HP
                {{ m.temp?.name }}
              </option>
            </select></label
          >
          <div
            v-for="(u, i) in turns[e.id].units"
            :key="u.mon"
            class="card stack"
          >
            <template
              v-for="{ s, m, npc } in participants(e).filter(
                (a) => a.m.id === u.mon,
              )"
              :key="m.id"
            >
              <div class="heading">
                <b
                  >{{ npc ? s.title : s.name }} ·
                  {{ m.nick || db.dex[m.sid].name }} ·
                  {{ m.temp?.name || "Forma atual" }}</b
                ><button type="button" @click="turns[e.id].units.splice(i, 1)">
                  Retirar da rodada
                </button>
              </div>
              <div class="fields">
                <label
                  >HP do parceiro<input
                    type="number"
                    min="0"
                    required
                    v-model="u.hp" /></label
                ><label
                  >Condição do parceiro<select v-model="u.condition">
                    <option v-for="c in conditions" :key="c">{{ c }}</option>
                  </select></label
                >
                <label
                  >Consumir 1 PP<select v-model="u.move">
                    <option :value="0">Sem desconto</option>
                    <option
                      v-for="a in m.moves"
                      :key="a.id"
                      :value="a.id"
                      :disabled="!a.pp"
                    >
                      {{ db.moves[a.id].name }} · {{ a.pp }} PP
                    </option>
                  </select></label
                >
              </div>
              <details>
                <summary>Estágios</summary>
                <div class="fields">
                  <label v-for="(k, j) in stageNames" :key="k"
                    >{{ k
                    }}<input
                      type="number"
                      min="-6"
                      max="6"
                      required
                      v-model="u.stages[j]"
                  /></label>
                </div>
              </details>
            </template>
            <p v-if="!participants(e).some((a) => a.m.id === u.mon)">
              Participante indisponível. Reabra a rodada.
            </p>
          </div>
          <div class="fields">
            <label
              >Ordem de ação<input v-model="turns[e.id].arena.order" /></label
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
      ><label class="check"
        ><input type="checkbox" v-model="reserve[e.id]" />Enviar diretamente à
        reserva</label
      >
      <div class="row">
        <button
          class="primary"
          :disabled="
            working ||
            !e.targets.includes(person) ||
            (!!e.plan && (!e.plan.locked || !e.full))
          "
          @click="capture(e)"
        >
          Confirmar captura
        </button>
      </div></template
    >
    <label v-if="e.result?.tier === 0 && e.expedition.tracks"
      >Indício do rastro<input v-model="indication[e.id]"
    /></label>
    <div class="row">
      <button
        v-if="e.full || !e.plan"
        @click="act('close', { id: e.id, indication: indication[e.id] })"
      >
        Encerrar encontro
      </button>
      <button v-if="e.plan" @click="act('close', { id: e.id, dismiss: true })">
        Dispensar sem rastro
      </button>
    </div>
  </article>
  <details class="card">
    <summary>Arquivo de encontros</summary>
    <p v-for="e in encounters.filter((e) => e.closed)" :key="e.id">
      {{ e.day }} · {{ e.session }} ·
      {{ e.mon ? db.dex[e.mon.sid].name : "Sem rolagem" }} · {{ e.area }} ·
      {{
        e.result
          ? e.result.source + " · 1d30 = " + e.result.face
          : e.expedition
            ? "Exploração"
            : "Narrativo"
      }}
      · {{ e.outcome }}
      <span v-if="e.result"
        >{{ e.result.author }} · {{ e.result.hint || "Sem pista" }} ·
        {{ e.result.spent ? 3 : 0 }} rastros usados</span
      >
      <span v-for="c in e.corrections" :key="c.time">
        · Correção de {{ c.author }} · {{ c.reason }}</span
      >
      <span v-for="(t, id) in e.plan?.teams" :key="id"
        >{{ cards.find((s) => s.id === id)?.name }} · {{ t.ids.length }} em
        campo · {{ t.reserves.length }} reservas
      </span>
      {{ cards.find((s) => s.id === e.winner)?.name || "Encerrado" }} ·
      {{ e.log.join(" / ") }} · {{ e.costs?.join(" / ") }}
    </p>
  </details>
</template>
