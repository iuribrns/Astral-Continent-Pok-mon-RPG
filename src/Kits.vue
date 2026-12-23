<script setup>
import { itemName, pocket } from "./dex";
import { ref, watch } from "vue";
import { app, db, clone, detail } from "./state";
import { defaults, samples, kits, terms } from "./admission";
import { summary } from "./requests";
import Picker from "./Picker.vue";
const descriptions = ref({});
const { admin } = defineProps(["admin"]);
const s = defineModel("s");
function preview() {
  try {
    return summary(terms(app.config, s.value.kit));
  } catch {
    return "Confira as regras e selecione um kit liberado.";
  }
}
if (admin) {
  app.config.entry ??= { ...defaults };
  app.config.kits ??= clone(samples);
  watch(
    () => app.config.kits.map((k) => k.selected),
    async (list) => {
      for (const id of list)
        if (id && !descriptions.value[id]) {
          try {
            const d = await detail("item", id);
            descriptions.value[id] =
              d.summary ||
              Object.values(d.flavor || {}).at(-1) ||
              "Sem descrição na fonte.";
          } catch {
            descriptions.value[id] = "Descrição indisponível.";
          }
        }
    },
    { immediate: true },
  );
}
</script>
<template>
  <template v-if="admin"
    ><h3>Entrada de treinadores</h3>
    <div class="fields">
      <label
        >Nível de entrada<input
          type="number"
          min="1"
          max="100"
          v-model="app.config.entry.level"
      /></label>
      <label
        >Saldo inicial sem bônus<input
          type="number"
          min="0"
          max="999999999"
          v-model="app.config.entry.balance"
      /></label>
      <label
        >Insígnias iniciais separadas por vírgula<input
          v-model="app.config.entry.badges"
      /></label>
      <label
        >Chance de Shiny (%)<input
          type="number"
          min="0"
          max="100"
          step="any"
          v-model="app.config.entry.chance"
      /></label>
    </div>
    <small
      >0 desativa Shiny. 100 garante Shiny. Os demais valores usam um sorteio
      por ficha.</small
    >
    <details v-if="admin">
      <summary>Kits de início</summary>
      <label class="check"
        ><input type="checkbox" v-model="app.config.requireKit" />Exigir um kit
        liberado</label
      >
      <button
        type="button"
        @click="
          app.config.kits.push({
            name: 'Novo kit',
            enabled: false,
            balance: 0,
            bag: {},
          })
        "
      >
        Criar kit
      </button>
      <div v-for="(k, i) in app.config.kits" :key="i" class="card stack">
        <label>Nome<input v-model="k.name" /></label
        ><label
          >Bônus de saldo<input type="number" min="0" v-model="k.balance"
        /></label>
        <label class="check"
          ><input type="checkbox" v-model="k.enabled" />Disponível</label
        >
        <Picker
          kind="items"
          v-model="k.selected"
          hint="Buscar item ou categoria"
        />
        <p v-if="k.selected">
          {{ itemName(db.items[k.selected]) }} ·
          {{ pocket(db.items[k.selected]) }} · {{ descriptions[k.selected] }}
        </p>
        <button
          type="button"
          :disabled="!k.selected"
          @click="k.bag[k.selected] ??= 1"
        >
          Incluir
        </button>
        <div v-for="(_, id) in k.bag" :key="id" class="row">
          <label
            >{{ itemName(db.items[id])
            }}<input type="number" min="1" v-model="k.bag[id]" /></label
          ><button type="button" @click="delete k.bag[id]">Excluir</button>
        </div>
      </div>
    </details>
  </template>
  <template v-else
    ><h3>Recursos de entrada</h3>
    <div class="row">
      <button
        v-for="k in kits(app.config)"
        type="button"
        :key="k.name"
        :aria-pressed="k.name === s.kit"
        @click="s.kit = k.name"
      >
        {{ k.name }}
      </button>
      <button
        v-if="!app.config.requireKit || !app.config.allowStart"
        type="button"
        :aria-pressed="!s.kit"
        @click="s.kit = ''"
      >
        Sem kit
      </button>
    </div>
    <p>{{ preview() }}</p></template
  >
</template>
