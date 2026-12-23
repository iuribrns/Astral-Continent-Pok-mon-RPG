<script setup>
import ReviewQueue from "./ReviewQueue.vue";
import { ref, computed } from "vue";
import {
  app,
  db,
  param,
  clone,
  notify,
  nameOf,
  conditions,
  powers,
} from "./state";
import { act, cards, working } from "./session";
import { uid } from "./model";
import { project, prizes } from "./world";
import { prepare } from "./partners";
import Picker from "./Picker.vue";
import Bulletin from "./Bulletin.vue";
import Encounter from "./Encounter.vue";
import Library from "./Library.vue";
const faces = ref(20),
  mod = ref(0);
const section = computed(() => param.value || "painel");
const labels = {
  painel: "Painel",
  laboratorio: "Laboratório",
  mundo: "Mundo",
  encontros: "Encontros",
  personagens: "Personagens",
  narrativa: "Narrativa",
  admin: "Administração",
};
const targets = ref([]),
  guest = ref(""),
  notes = ref({}),
  adjustment = ref(null);
const selected = computed(() =>
  cards.value.filter((s) => targets.value.includes(s.id)),
);
const prize = ref({
  id: uid(),
  kind: "Item",
  sku: 4,
  qty: 1,
  why: "",
  label: "",
  sender: "",
  sid: 767,
  level: 5,
  picks: {},
});
async function grant() {
  const r = clone(prize.value);
  if (!r.why.trim() || !selected.value.length)
    return notify("Escolha os destinatários e informe o motivo.");
  if (r.kind === "Pokémon") {
    r.mon = await prepare(r.sid, 0, "", r.level, "Presente");
    r.mon.id = r.id;
  }
  if (!["Moedas", "Item", "XP"].includes(r.kind)) r.qty = 1;
  if (
    !confirm(
      "Entregar " +
        r.qty +
        " × " +
        (r.kind === "Item"
          ? db.value.items[r.sku].name
          : r.kind === "Pokémon"
            ? db.value.dex[r.sid].name
            : r.label || r.kind) +
        " por pessoa a " +
        selected.value.map((s) => s.name).join(", ") +
        "?",
    )
  )
    return;
  if (await act("reward", { ...r, targets: targets.value })) {
    prize.value.id = uid();
    prize.value.why = "";
  }
}
async function undo(original) {
  const why = prompt("Motivo da correção");
  if (why) await act("undo", { original, why, id: uid() });
}
</script>
<template>
  <div class="heading">
    <div>
      <small class="eyebrow">Visão do mestre</small>
      <h1>{{ labels[section] }}</h1>
    </div>
    <a class="btn" href="#ficha">Voltar à ficha</a>
  </div>
  <label
    >Ver como jogador<select v-model="guest">
      <option value="">Ferramentas do mestre</option>
      <option v-for="s in cards" :key="s.id" :value="s.id">
        {{ s.name }} · somente leitura
      </option>
    </select></label
  >
  <Bulletin
    v-if="guest"
    :key="guest"
    :feed="project(app.world, guest)"
    :preview="true"
  />
  <template v-else>
    <div v-if="section !== 'admin'" class="card stack">
      <div class="heading">
        <b>Destinatários · {{ selected.length }} de {{ cards.length }}</b
        ><button
          @click="
            targets =
              targets.length === cards.length ? [] : cards.map((s) => s.id)
          "
        >
          {{ targets.length === cards.length ? "Limpar" : "Todos" }}
        </button>
      </div>
      <div class="row">
        <label class="check" v-for="s in cards" :key="s.id"
          ><input type="checkbox" :value="s.id" v-model="targets" />{{
            s.name
          }}</label
        >
      </div>
      <a v-if="!cards.length" href="#criar">Criar a primeira ficha</a>
    </div>
    <details class="card" v-if="section === 'narrativa'">
      <summary>Rolagem do mestre</summary>
      <div class="fields">
        <label
          >Dado<select v-model="faces">
            <option
              v-for="n in [4, 6, 8, 10, 12, 20, 30, 100]"
              :key="n"
              :value="n"
            >
              D{{ n }}
            </option>
          </select></label
        ><label>Modificador<input type="number" v-model="mod" /></label>
      </div>
      <button @click="act('dice', { faces, mod, targets })">
        {{
          targets.length
            ? "Rolar e enviar aos selecionados"
            : "Rolar em segredo"
        }}
      </button>
      <p v-for="(r, i) in app.world.rolls" :key="i">
        {{ r.day }} · {{ r.text }} · {{ r.count }} destinatários
      </p>
    </details>
    <template v-if="section === 'painel'">
      <ReviewQueue master />
      <div class="fields">
        <details class="card" v-for="s in cards" :key="s.id">
          <summary>
            <img v-if="s.photo" class="mini" :src="s.photo" alt="" />{{
              s.name
            }}
            · {{ s.team.filter((m) => !m.box).length }} / 6 · ₽ {{ s.balance }}
          </summary>
          <p>
            Insígnias ·
            {{ s.honors?.Insígnia?.join(", ") || s.badges || "Nenhuma" }}
          </p>
          <div class="line" v-for="m in s.team" :key="m.id">
            {{ s.partner === m.id ? "★ " : "" }}{{ nameOf(m) }} ·
            {{ m.box || "Equipe" }} · {{ m.hp }} HP<button
              @click="
                adjustment = {
                  person: s.id,
                  mon: m.id,
                  hp: m.hp,
                  condition: m.condition,
                  friend: m.friend || 0,
                  why: '',
                }
              "
            >
              Ajustar
            </button>
          </div>
          <p v-for="(n, k) in s.bag" :key="k">
            {{ db.items[k].name }} × {{ n }}
          </p>
          <label
            >Nota do mestre<textarea
              :value="notes[s.id] ?? app.world.notes?.[s.id]"
              @input="notes[s.id] = $event.target.value"
            /></label
          ><button
            :disabled="notes[s.id] === undefined"
            @click="act('note', { id: s.id, text: notes[s.id] })"
          >
            Guardar nota
          </button>
        </details>
      </div>
      <form
        v-if="adjustment"
        class="card stack"
        @submit.prevent="
          act('adjust', adjustment).then((ok) => {
            if (ok) adjustment = null;
          })
        "
      >
        <h2>Ajuste de companheiro</h2>
        <div class="fields">
          <label
            >HP<input type="number" min="0" v-model="adjustment.hp" /></label
          ><label
            >Amizade<input
              type="number"
              min="0"
              max="255"
              v-model="adjustment.friend" /></label
          ><label
            >Condição<select v-model="adjustment.condition">
              <option v-for="c in conditions" :key="c">{{ c }}</option>
            </select></label
          ><label>Motivo<input required v-model="adjustment.why" /></label>
        </div>
        <button>Confirmar ajuste</button>
      </form>
      <form class="card stack" @submit.prevent="grant">
        <h2>Entregar recompensa</h2>
        <div class="fields">
          <label
            >Categoria<select v-model="prize.kind">
              <option v-for="k in prizes" :key="k">{{ k }}</option>
            </select></label
          >
          <label v-if="['Item', 'XP', 'Moedas'].includes(prize.kind)"
            >Quantidade por pessoa<input
              required
              type="number"
              min="1"
              v-model="prize.qty"
          /></label>
          <label v-else-if="prize.kind === 'Desbloqueio'"
            >Poder<select required v-model="prize.label">
              <option v-for="p in powers" :key="p">{{ p }}</option>
            </select></label
          >
          <label v-else-if="prize.kind !== 'Pokémon'"
            >Nome da recompensa<input required v-model="prize.label"
          /></label>
          <label
            >Remetente<input
              v-model="prize.sender"
              placeholder="Mestre" /></label
          ><label
            >Motivo da entrega<input required v-model.trim="prize.why"
          /></label>
        </div>
        <template v-if="prize.kind === 'Item'"
          ><Picker v-model="prize.sku" kind="items" hint="Procurar item" /><b>{{
            db.items[prize.sku].name
          }}</b></template
        >
        <template v-if="prize.kind === 'Pokémon'"
          ><Picker v-model="prize.sid" /><label
            >Nível<input
              type="number"
              v-model="prize.level"
              min="1"
              max="100" /></label
          ><label class="check"
            ><input type="checkbox" v-model="prize.unique" />Exemplar
            único</label
          ></template
        >
        <template v-if="prize.kind === 'XP'"
          ><label v-for="s in selected" :key="s.id"
            >{{ s.name
            }}<select required v-model="prize.picks[s.id]">
              <option v-for="m in s.team" :key="m.id" :value="m.id">
                {{ nameOf(m) }} · Nv. {{ m.level }}
              </option>
            </select></label
          ></template
        >
        <div class="row">
          <b v-for="s in selected" :key="s.id"
            >{{ s.name }}
            {{
              prize.kind === "Pokémon"
                ? s.team.filter((a) => !a.box).length === 6
                  ? " · PC"
                  : " · Equipe"
                : ""
            }}</b
          >
        </div>
        <button class="primary" :disabled="working || !selected.length">
          Confirmar entrega
        </button>
      </form>
      <details class="card">
        <summary>Histórico de entregas</summary>
        <div class="line" v-for="l in app.world.ledger" :key="l.id">
          {{ l.day }} · {{ l.author }} · {{ l.kind }} × {{ l.qty }} · {{ l.why
          }}<button v-if="!l.original && !l.undone" @click="undo(l.id)">
            Corrigir
          </button>
        </div>
      </details>
    </template>
    <Encounter v-else-if="section === 'encontros'" :targets="targets" />
    <div v-else-if="section === 'admin'" class="card stack">
      <h2>Configurar campanha</h2>
      <a class="btn" href="#campanha/mestre"
        >Contas, convites, permissões, kits e regras</a
      ><a class="btn" href="#campanha/backup">Importar ou exportar fichas</a
      ><a class="btn" href="#campanha/cofre">Depósito da mesa</a
      ><a class="btn" href="#mestre/laboratorio">Laboratório de Astral</a>
    </div>
    <Library
      v-else
      :key="section"
      :section="section"
      v-model:targets="targets"
    />
  </template>
</template>
