<script setup>
import { computed, ref } from "vue";
import { db, form } from "./state";
import { act, working } from "./session";
import { nature } from "./partners";
import Preview from "./Preview.vue";
import Picker from "./Picker.vue";
const props = defineProps(["e"]);
const m = computed(() => props.e.mon);
const draft = ref();
function edit() {
  const { nick, ability, item, behavior } = m.value;
  draft.value = {
    id: props.e.id,
    nick: nick || "",
    ability,
    item,
    behavior: behavior || "",
    clue: props.e.clue || "",
    reason: "",
    revision: props.e.corrections?.length || 0,
  };
}
async function apply() {
  if (await act("amendWild", draft.value)) draft.value = null;
}
</script>
<template>
  <details>
    <summary>Ver exemplar e histórico de correções</summary>
    <div class="row">
      <Art :f="form(m.sid, m.fid)" :shiny="m.shiny" />
      <div>
        <b>{{ m.nick || form(m.sid, m.fid).name }} · {{ m.sex }}</b>
        <p>{{ nature(db.natures[m.nature]) }} · {{ m.behavior }}</p>
        <p>
          {{ db.abilities[m.ability]?.name }} ·
          {{ db.items[m.item]?.name || "Sem item" }}
        </p>
        <p>IVs · {{ m.iv.join(" / ") }}</p>
        <p>
          {{
            m.moves.map((a) => db.moves[a.id].name).join(" · ") ||
            "Sem golpes de nível registrados nesta versão"
          }}
        </p>
      </div>
    </div>
    <Preview :mon="m" />
    <p v-for="c in e.corrections" :key="c.time">
      {{ c.time }} · {{ c.author }} · {{ c.reason }}
    </p>
    <template v-if="!e.revealed">
      <button v-if="!draft" @click="edit">Corrigir detalhes</button>
      <form v-else @submit.prevent="apply" class="stack">
        <div class="fields">
          <label>Apelido<input v-model.trim="draft.nick" /></label>
          <label>Comportamento<input v-model.trim="draft.behavior" /></label>
          <label
            >Pista pública da silhueta<input v-model.trim="draft.clue"
          /></label>
          <label
            >Habilidade<select v-model="draft.ability">
              <option
                v-for="[id, h] in form(m.sid, m.fid).abilities"
                :key="id"
                :value="id"
              >
                {{ db.abilities[id].name }} {{ h ? " · oculta" : "" }}
              </option>
            </select></label
          >
        </div>
        <details>
          <summary>
            Item · {{ db.items[draft.item]?.name || "Sem item" }}
          </summary>
          <Picker kind="items" v-model="draft.item" /><button
            type="button"
            @click="draft.item = 0"
          >
            Retirar item
          </button>
        </details>
        <label
          >Motivo da correção<input
            v-model.trim="draft.reason"
            maxlength="500"
            required
        /></label>
        <div class="row">
          <button class="primary" :disabled="working">Registrar correção</button
          ><button type="button" @click="draft = null">Cancelar</button>
        </div>
      </form></template
    >
  </details>
</template>
