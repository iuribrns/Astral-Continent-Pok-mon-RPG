<script setup>
function stages(list) {
  return list
    .map((n, i) =>
      n
        ? ["Atq", "Def", "At. esp.", "Def. esp.", "Vel", "Precisão", "Evasão"][
            i
          ] +
          " " +
          (n > 0 ? "+" : "") +
          n
        : "",
    )
    .filter(Boolean)
    .join(" · ");
}
import { ref, computed, nextTick } from "vue";
async function focusEntry(id) {
  query.value = "";
  await nextTick();
  document.getElementById("registro-" + id)?.focus();
}
import { app, sheet, db, form, notify } from "./state";
import { act, working } from "./session";
const props = defineProps(["feed", "preview"]);
const query = ref(""),
  post = ref(""),
  kind = ref("journal"),
  faces = ref(20),
  mod = ref(0),
  qty = ref({}),
  zoom = ref(1);
const list = computed(() =>
  props.feed.entries.filter((a) =>
    [a.kind, a.title, a.text]
      .join(" ")
      .toLowerCase()
      .includes(query.value.toLowerCase()),
  ),
);
async function buy(a, sell) {
  const price = sell ? a.sell : a.price,
    n = qty.value[a.id] || 1,
    total = price * n;
  if (!price || !Number.isInteger(n) || n < 1)
    return notify("Confira a quantidade.");
  if (
    confirm(
      (sell ? "Vender " : "Comprar ") +
        n +
        " × " +
        db.value.items[a.sku].name +
        " por ₽ " +
        total +
        "? Saldo final ₽ " +
        (sheet.value.balance + (sell ? total : -total)),
    )
  )
    await act(sell ? "sell" : "buy", { id: a.id, qty: n, price });
}
async function publish() {
  if (
    await act(kind.value, {
      text: post.value,
      faces: faces.value,
      mod: mod.value,
    })
  )
    post.value = "";
}
</script>
<template>
  <template v-if="feed">
    <div class="card stack">
      <h2>Notificações</h2>
      <p v-if="!feed.messages.length">Nenhum aviso para este personagem.</p>
      <details v-for="m in feed.messages" :key="m.id">
        <summary>
          {{ m.read ? "" : "● " }}{{ m.title }} · {{ m.day }} {{ m.session }}
        </summary>
        <p>{{ m.text }}</p>
        <img
          v-if="m.image"
          class="whole"
          :src="m.image"
          :alt="m.title"
        /><button v-if="!preview && !m.read" @click="act('read', { id: m.id })">
          Marcar como lida
        </button>
      </details>
    </div>
    <article v-for="e in feed.encounters" :key="e.id" class="card stack">
      <div v-if="e.plan">
        <h2>{{ e.area }}</h2>
        <p v-if="e.marks != null">
          Rastros · {{ e.marks }}/3 · {{ e.indication }}
          {{ e.hints.join(" ou ") }}
        </p>
        <a class="btn primary" :href="'#formacao/' + e.id">{{
          e.plan.locked
            ? "Ver equipe"
            : e.plan.team
              ? "Alterar equipe"
              : "Montar equipe"
        }}</a>
      </div>
      <template v-if="e.sid"
        ><Art :f="form(e.sid, e.fid)" :shiny="e.shiny" />
        <h2>{{ db.dex[e.sid].name }} · Rodada {{ e.turn }}</h2>
        <p>{{ e.hp }} HP · {{ e.condition }}</p>
        <p v-for="(u, i) in e.fighters" :key="i">
          {{ u.name }} · {{ u.partner }} · {{ u.hp }} HP · {{ u.condition }}
          {{ u.power }} {{ stages(u.stages) }}
        </p>
        <p v-if="e.stages">{{ stages(e.stages) }}</p>
        <p v-if="e.active && !e.fighters">
          {{ e.active.name }} · {{ e.active.partner }} · {{ e.active.hp }} HP ·
          {{ e.active.condition }}
        </p>
        <p v-if="e.arena">
          {{
            [
              e.arena.order,
              e.arena.weather,
              e.arena.terrain,
              e.arena.effect &&
                e.arena.effect + " · " + e.arena.remaining + " rodadas",
            ]
              .filter(Boolean)
              .join(" · ")
          }}
        </p>
        <p v-for="(l, i) in e.log" :key="i">{{ l }}</p></template
      >
      <template v-else
        ><div class="shadowMon" aria-hidden="true">?</div>
        <h2>Silhueta desconhecida</h2>
        <p>{{ e.clue }}</p></template
      >
    </article>
    <div class="card stack">
      <h2>Mural da campanha</h2>
      <form v-if="!preview" class="stack" @submit.prevent="publish">
        <label
          >Compartilhar com a mesa<select v-model="kind">
            <option value="journal">Diário coletivo</option>
            <option value="hypothesis">Hipótese sobre um mistério</option>
            <option value="roll">Rolagem pública</option>
          </select></label
        >
        <div v-if="kind === 'roll'" class="fields">
          <label
            >Dado<select v-model="faces">
              <option
                v-for="f in [4, 6, 8, 10, 12, 20, 30, 100]"
                :key="f"
                :value="f"
              >
                D{{ f }}
              </option>
            </select></label
          ><label>Modificador<input type="number" v-model="mod" /></label>
        </div>
        <label v-else
          >Registro público<textarea required v-model.trim="post" /></label
        ><button :disabled="working">Compartilhar com todos</button>
      </form>
      <label
        >Buscar no mural<input
          type="search"
          v-model="query"
          placeholder="Locais, missões, personagens…"
      /></label>
      <details v-if="app.config.map">
        <summary>Mapa das descobertas</summary>
        <label
          >Zoom<input type="range" min="1" max="4" step=".1" v-model="zoom"
        /></label>
        <div style="overflow: auto; max-height: 55vh">
          <div class="map" :style="{ width: zoom * 100 + '%' }">
            <img :src="app.config.map" alt="Mapa da mesa" /><span
              v-for="a in list.filter((x) => x.kind === 'Local' && x.x != null)"
              :key="a.id"
              :style="{ left: a.x + '%', top: a.y + '%' }"
              >{{ a.title }}</span
            >
          </div>
        </div>
      </details>
    </div>
    <div class="fields">
      <article
        class="card stack"
        v-for="a in list"
        :key="a.id"
        :id="'registro-' + a.id"
        tabindex="-1"
      >
        <small class="eyebrow"
          >{{
            ["Hipótese", "Pista"].includes(a.kind)
              ? "Mistérios de Astral · "
              : ""
          }}{{ a.kind }} · {{ a.session }} {{ a.phase }} {{ a.region }}</small
        >
        <h3>{{ a.title }}</h3>
        <small v-if="a.category">{{ a.category }}</small>
        <div v-if="a.related?.length" class="row">
          <button
            v-for="link in a.related"
            :key="link.id"
            @click="focusEntry(link.id)"
          >
            {{ link.kind }} · {{ link.title }}
          </button>
        </div>
        <img v-if="a.image" class="whole" :src="a.image" :alt="a.title" />
        <p class="wrap">{{ a.text }}</p>
        <p v-if="a.kind === 'Laboratório'">
          Da campanha · {{ a.custom }} · {{ a.element }} ·
          {{ a.base.join(" / ") }} · {{ a.moves }} · {{ a.evolution }}
        </p>
        <p v-for="(g, i) in a.objectives" :key="i">
          {{ g.done ? "✓" : "○" }} {{ g.text }}
        </p>
        <template v-if="a.kind === 'Loja'">
          <b
            >{{ db.items[a.sku].name }} ·
            {{ a.stock === -1 ? "Estoque livre" : a.stock + " em estoque" }}</b
          >
          <small
            >{{ a.period || "Qualquer horário" }} ·
            {{ a.requires || "Sem requisito" }}</small
          >
          <template v-if="!preview"
            ><label
              >Quantidade<input
                type="number"
                min="1"
                placeholder="1"
                v-model="qty[a.id]"
            /></label>
            <div class="row">
              <button :disabled="working || !a.stock" @click="buy(a, false)">
                Comprar · ₽ {{ a.price }}</button
              ><button :disabled="working || !a.sell" @click="buy(a, true)">
                Vender · ₽ {{ a.sell }}
              </button>
            </div></template
          >
        </template>
      </article>
    </div></template
  >
</template>
