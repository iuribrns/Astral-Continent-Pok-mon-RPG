<script setup>
import { ref, computed, onMounted } from "vue";
import {
  sheet,
  page,
  param,
  save,
  notify,
  db,
  types,
  form,
  nameOf,
  norm,
  maxHP,
  restorePosition,
} from "./state";
import { view, act, working } from "./session";
import { fieldState, effect } from "./field";
import { nature } from "./partners";
import { factor } from "./stats";
import { itemName } from "./dex";
import { ArrowUp, ArrowDown, Star, Plus, X, Footprints } from "@lucide/vue";
import Bag from "./Bag.vue";
import Team from "./Team.vue";
const s = sheet.value,
  building = page.value === "formacao",
  id = param.value;
const events = computed(
  () => view.value?.encounters.filter((e) => e.plan) || [],
);
const event = computed(() => events.value.find((e) => e.id === id));
const plan = computed(() => event.value?.plan);
const mon = (id) => s.team.find((m) => m.id === id);
const state = fieldState("formation" + id, false, () => ({
  ids: [],
  reserves: [],
  rev: 0,
}));
function use(t) {
  state.ids = t?.order
    ? [...t.order]
    : [...(t?.ids || []), ...(t?.reserves || [])];
  state.reserves = [...(t?.reserves || [])];
  state.rev = plan.value?.team?.rev || 0;
}
if (plan.value?.locked || (!state.rev && plan.value?.team))
  use(plan.value?.team);
const full = computed(() => state.ids.length >= (plan.value?.limit || 6));
const team = computed(() =>
  state.ids.filter((id) => !state.reserves.includes(id)),
);
const orderedReserves = computed(() =>
  state.ids.filter((id) => state.reserves.includes(id)),
);
const lineup = computed(() => team.value.map(mon).filter(Boolean));
const valid = computed(
  () =>
    team.value.length > 0 &&
    state.ids.every(mon) &&
    state.ids.length <= (plan.value?.limit || 6),
);
const title = ref("");
const defaults = () => ({
  q: "",
  mode: "Todos",
  type: 0,
  condition: "",
  level: 0,
  box: "",
  ability: 0,
  place: "",
});
const f = fieldState("bag", false, defaults);
const species = (m) => form(m.sid, m.fid);
const options = (key) => [
  ...new Set(s.team.map((m) => m[key]).filter(Boolean)),
];
const visible = computed(() =>
  s.team.filter(
    (m) =>
      norm([m.nick, species(m).name, m.sid].join(" ")).includes(norm(f.q)) &&
      {
        Todos: true,
        "Na equipe": !m.box,
        Reserva: !!m.box,
        Brilhantes: m.shiny,
        Favoritos: m.favorite,
      }[f.mode] &&
      (!f.type || species(m).types.includes(f.type)) &&
      (!f.level || m.level === f.level) &&
      ["condition", "box", "ability", "place"].every(
        (k) => !f[k] || m[k] === f[k],
      ),
  ),
);
function remove(id) {
  state.ids = state.ids.filter((k) => k !== id);
  state.reserves = state.reserves.filter((k) => k !== id);
}
function move(i, j) {
  state.ids.splice(j, 0, state.ids.splice(i, 1)[0]);
}
function first(i) {
  state.reserves = state.reserves.filter((k) => k !== state.ids[i]);
  move(i, 0);
}
async function remember() {
  if (!title.value.trim() || !valid.value) return;
  const name = title.value.trim();
  if (
    s.formations?.some((t) => t.name === name) &&
    !confirm("Atualizar " + name + "?")
  )
    return;
  s.formations = [
    ...(s.formations || []).filter((t) => t.name !== name),
    {
      name,
      ids: [...team.value],
      reserves: orderedReserves.value,
      order: [...state.ids],
    },
  ];
  if (await save()) notify("Formação salva");
}
async function primary() {
  if (!valid.value || !confirm("Substituir a equipe principal?")) return;
  const rest = s.team.filter((m) => !team.value.includes(m.id));
  for (const m of rest) m.box ||= s.boxes[0];
  for (const m of lineup.value) m.box = "";
  s.team = [...lineup.value, ...rest];
  if (await save()) notify("Equipe principal atualizada");
}
async function submit() {
  if (
    await act("formation", {
      id,
      ids: team.value,
      reserves: orderedReserves.value,
      order: state.ids,
      rev: state.rev,
    })
  )
    use(plan.value?.team);
}
const report = computed(() =>
  types.slice(1, 19).flatMap((name, i) => {
    const impact = (m) => factor(db.value.chart, i + 1, species(m).types);
    return [
      ["Fraqueza repetida", (m) => impact(m) > 1],
      ["Resistência", (m) => impact(m) > 0 && impact(m) < 1],
      ["Imunidade", (m) => impact(m) === 0],
      [
        "Golpe",
        (m) => m.moves.some((a) => db.value.moves[a.id]?.type === i + 1),
      ],
    ].flatMap(([label, fn], j) => {
      const names = lineup.value.filter(fn).map(nameOf);
      return names.length > (j === 0 ? 1 : 0)
        ? [name + " · " + label + " · " + names.join(", ")]
        : [];
    });
  }),
);
onMounted(restorePosition);
</script>
<template>
  <div class="row">
    <a class="btn" href="#bolsa">Pokémon</a
    ><a class="btn" href="#bolsa/itens">Itens</a
    ><a class="btn" href="#bolsa/saldo">Saldo · ₽ {{ s.balance }}</a
    ><a class="btn" href="#pc">PC</a
    ><a class="btn" href="#formacao">Montar equipe</a>
  </div>
  <Team v-if="page === 'pc'" />
  <Bag v-else-if="page === 'mochila' || (!building && id === 'itens')" />
  <div class="card stack" v-else-if="!building && id === 'saldo'">
    <h1>Saldo · ₽ {{ s.balance }}</h1>
    <a href="#bolsa/itens">Gerenciar saldo</a>
    <p v-for="(line, i) in s.log" :key="i">{{ line }}</p>
  </div>
  <template v-else>
    <div class="heading">
      <div>
        <small class="eyebrow"
          >{{ s.name }} · {{ s.team.length }} exemplares</small
        >
        <h1>{{ building ? "Construtor de Equipe" : "Bolsa" }}</h1>
      </div>
      <a v-if="!building" class="btn" href="#adicionar">Adicionar Pokémon</a>
    </div>
    <div v-if="!event && events.length" class="card stack">
      <h2>Encontros disponíveis</h2>
      <a v-for="e in events" :key="e.id" :href="'#formacao/' + e.id"
        >{{ e.area }} ·
        {{
          e.plan.locked
            ? "Em batalha"
            : e.plan.team
              ? "Pronto"
              : "Montar equipe"
        }}</a
      >
    </div>
    <p v-else-if="building && !event">
      Sem encontro selecionado. Prepare uma formação para usar depois.
    </p>
    <div v-if="event" class="card">
      <h2>{{ event.area }}</h2>
      <p>
        {{
          plan.locked
            ? "Equipe bloqueada"
            : plan.team
              ? "Equipe confirmada · alterações exigem nova confirmação"
              : "Preparação aberta"
        }}
      </p>
      <p v-if="event.marks != null">
        <Footprints
          v-for="i in 3"
          :key="i"
          :style="{ opacity: i <= event.marks ? 1 : 0.25 }"
        />
        Rastros · {{ event.marks }}/3 {{ event.indication }}
        {{ event.hints.join(" ou ") }}
      </p>
    </div>
    <div class="layout" :class="{ building }">
      <div class="stack">
        <div class="card stack">
          <div class="fields">
            <label
              >Buscar na Bolsa<input
                type="search"
                placeholder="Apelido ou espécie"
                v-model="f.q"
            /></label>
            <label
              >Exibir<select v-model="f.mode">
                <option
                  v-for="o in [
                    'Todos',
                    'Na equipe',
                    'Reserva',
                    'Brilhantes',
                    'Favoritos',
                  ]"
                  :key="o"
                >
                  {{ o }}
                </option>
              </select></label
            >
          </div>
          <details>
            <summary>Mais filtros · {{ visible.length }} encontrados</summary>
            <div class="fields">
              <label
                >Tipo<select v-model="f.type">
                  <option :value="0">Todos</option>
                  <option
                    v-for="(t, i) in types.slice(1, 19)"
                    :key="t"
                    :value="i + 1"
                  >
                    {{ t }}
                  </option>
                </select></label
              >
              <label
                >Nível<input type="number" v-model="f.level" min="0" max="100"
              /></label>
              <label
                v-for="(label, k) in {
                  ability: 'Habilidade',
                  condition: 'Condição',
                  box: 'Caixa',
                  place: 'Local de captura',
                }"
                :key="k"
                >{{ label
                }}<select v-model="f[k]">
                  <option value="">Todos</option>
                  <option v-for="o in options(k)" :key="o" :value="o">
                    {{ k === "ability" ? db.abilities[o]?.name : o }}
                  </option>
                </select></label
              >
            </div>
          </details>
          <button @click="Object.assign(f, defaults())">Limpar filtros</button>
        </div>
        <p v-if="!visible.length">Nenhum exemplar com estes filtros.</p>
        <div class="monGrid">
          <article
            v-for="m in visible"
            :key="m.id"
            class="card stack"
            :class="{ picked: building && state.ids.includes(m.id) }"
          >
            <div class="row">
              <Art :f="species(m)" :shiny="m.shiny" :custom="m.art" />
              <div class="grow">
                <small
                  >{{ m.box || "Equipe" }} · Nv. {{ m.level }}
                  {{ m.shiny ? "✦" : "" }}</small
                >
                <h2>
                  <a :href="'#companheiro/' + m.id">{{ nameOf(m) }}</a>
                </h2>
                <a :href="'#especie/' + m.sid + '/' + m.fid">{{
                  species(m).name
                }}</a>
              </div>
              <button
                class="icon"
                :aria-label="'Favoritar ' + nameOf(m)"
                :aria-pressed="!!m.favorite"
                @click="
                  m.favorite = !m.favorite;
                  save();
                "
              >
                <Star :fill="m.favorite ? 'currentColor' : 'none'" />
              </button>
            </div>
            <div>
              HP {{ m.hp }}/{{ maxHP(m) }} · {{ m.condition
              }}<progress :value="m.hp" :max="maxHP(m)" />
            </div>
            <small
              >{{ nature(db.natures[m.nature]) }} ·
              <a v-if="m.item" :href="'#item/' + m.item">{{
                itemName(db.items[m.item])
              }}</a><span v-else>Sem item</span></small
            >
            <div v-if="m.ability">
              <a :href="'#ability/' + m.ability">{{
                db.abilities[m.ability]?.name
              }}</a>
              · {{ effect(m.ability) }}
            </div>
            <details>
              <summary>Habilidades possíveis</summary>
              <p
                v-for="[ability, hidden] in species(m).abilities"
                :key="ability"
              >
                <a :href="'#ability/' + ability">{{
                  db.abilities[ability]?.name
                }}</a>
                · {{ hidden ? "Oculta" : "Comum" }}
                {{ m.ability === ability ? " · ativa" : "" }}
              </p>
              <a :href="'#companheiro/' + m.id">Abrir ficha</a>
            </details>
            <div>
              <div class="line" v-for="n in 4" :key="n">
                <template v-if="m.moves[n - 1]"
                  ><a :href="'#move/' + m.moves[n - 1].id">{{
                    db.moves[m.moves[n - 1].id]?.name
                  }}</a
                  ><small
                    >{{ m.moves[n - 1].pp }}/{{ m.moves[n - 1].max }} PP</small
                  ></template
                ><small v-else>Espaço livre</small>
              </div>
            </div>
            <small v-if="m.place"
              >{{ m.place }} · {{ m.session }}
              {{ m.face ? " · 1d30 = " + m.face : "" }}</small
            >
            <template v-if="building && !plan?.locked"
              ><button v-if="state.ids.includes(m.id)" @click="remove(m.id)">
                Retirar {{ nameOf(m) }}
              </button>
              <button v-else :disabled="full" @click="state.ids.push(m.id)">
                <Plus />Escalar {{ nameOf(m) }}
              </button></template
            >
          </article>
        </div>
      </div>
      <aside v-if="building" class="card stack formation">
        <h2>Formação · {{ state.ids.length }}/{{ plan?.limit || 6 }}</h2>
        <div v-if="!plan?.locked" class="row">
          <button v-if="plan?.team" @click="use(plan.team)">
            Recarregar confirmada</button
          ><button @click="use()">Começar vazia</button
          ><button v-if="s.lastFormation" @click="use(s.lastFormation)">
            Última equipe</button
          ><button v-for="t in s.formations" :key="t.name" @click="use(t)">
            {{ t.name }}
          </button>
        </div>
        <div
          class="slot"
          v-for="n in Math.max(state.ids.length, plan?.limit || 6)"
          :key="n"
        >
          <template v-if="state.ids[n - 1]"
            ><div class="row">
              <Art
                v-if="mon(state.ids[n - 1])"
                :f="species(mon(state.ids[n - 1]))"
                :custom="mon(state.ids[n - 1]).art"
                :shiny="mon(state.ids[n - 1]).shiny"
              /><b
                >{{ n }} ·
                {{
                  mon(state.ids[n - 1])
                    ? nameOf(mon(state.ids[n - 1]))
                    : "Substituir exemplar ausente"
                }}</b
              >
              {{ state.ids[n - 1] === team[0] ? " · Líder" : "" }}
            </div>
            <div v-if="!plan?.locked" class="row">
              <button
                aria-label="Subir"
                :disabled="n === 1"
                @click="move(n - 1, n - 2)"
              >
                <ArrowUp /></button
              ><button
                aria-label="Descer"
                :disabled="n === state.ids.length"
                @click="move(n - 1, n)"
              >
                <ArrowDown />
              </button>
              <button @click="first(n - 1)">Líder</button
              ><label class="check"
                ><input
                  type="checkbox"
                  :value="state.ids[n - 1]"
                  v-model="state.reserves"
                />Reserva</label
              ><button
                aria-label="Retirar da vaga"
                @click="remove(state.ids[n - 1])"
              >
                <X />
              </button>
            </div>
            <span v-else-if="state.reserves.includes(state.ids[n - 1])">
              · Reserva</span
            ></template
          >
          <small v-else>{{ n }} · Vaga livre</small>
        </div>
        <details>
          <summary>Cobertura de tipos</summary>
          <p>
            Considera tipos base e golpes da formação titular. Confira os
            efeitos condicionais de cada habilidade nos cartões.
          </p>
          <p v-for="line in report" :key="line">{{ line }}</p>
        </details>
        <template v-if="!plan?.locked">
          <label
            >Nome da formação<input
              v-model="title"
              placeholder="Cavernas"
              maxlength="60"
          /></label>
          <button :disabled="!valid || !title.trim()" @click="remember">
            Salvar formação
          </button>
          <button :disabled="!valid" @click="primary">
            Usar como equipe principal
          </button>
          <div v-if="event" class="confirmTeam">
            <button
              class="primary"
              @click="submit"
              :disabled="!valid || working"
            >
              Confirmar equipe · {{ state.ids.length }}/{{ plan.limit }}
            </button>
          </div>
        </template>
      </aside>
    </div>
  </template>
</template>
<style scoped>
.layout,
.monGrid {
  display: grid;
  gap: 18px;
  align-items: start;
  min-width: 0;
}
.layout.building {
  grid-template-columns: minmax(0, 1fr) minmax(320px, 40%);
}
.monGrid {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 310px), 1fr));
}
.monGrid article {
  gap: 9px;
}
.monGrid .art {
  width: 72px;
  height: 76px;
  object-fit: contain;
}
.monGrid progress,
.confirmTeam button {
  width: 100%;
}
.picked {
  border-color: var(--blue);
  box-shadow: 0 0 0 1px var(--blue);
}
.confirmTeam {
  position: sticky;
  bottom: 0;
  padding: 6px 0;
  background: var(--paper);
}
.formation {
  position: sticky;
  top: 12px;
  max-height: calc(100vh - 24px);
  overflow: auto;
  gap: 10px;
}
.slot {
  background: var(--bg);
  border-radius: 12px;
  padding: 10px;
}
.slot .art {
  width: 46px;
  height: 42px;
  object-fit: contain;
}
.slot button {
  padding: 6px;
  min-width: 40px;
}
.slot .row {
  gap: 5px;
  margin-top: 5px;
}
@media (max-width: 900px) {
  .layout.building {
    display: flex;
    flex-direction: column;
    padding-bottom: 72px;
  }
  .layout > * {
    width: 100%;
    min-width: 0;
  }
  .formation {
    order: -1;
    position: static;
    max-height: none;
  }
  .confirmTeam {
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(69px + env(safe-area-inset-bottom));
    padding: 8px 14px;
    background: var(--paper);
    z-index: 8;
    border-top: 1px solid var(--line);
  }
  .layout.building button {
    scroll-margin-bottom: 160px;
  }
}
</style>
