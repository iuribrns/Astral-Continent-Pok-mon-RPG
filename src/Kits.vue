<script setup>
import { ref, watch } from "vue";
import { app, db, clone, pretty, detail, notify } from "./state";
import Picker from "./Picker.vue";
import { item } from "./model";
const { admin } = defineProps(["admin"]);
const s = defineModel("s");
const samples = ["Treinador", "Pesquisador", "Explorador"].map((name, i) => ({
  name,
  enabled: true,
  balance: 3000,
  bag: {
    4: [5, 3, 5][i],
    17: [3, 2, 4][i],
    18: [1, 2, 2][i],
    132: [2, 5, 3][i],
  },
}));
const desc = ref("");
watch(
  () => s.value?.initial,
  async (id) => {
    if (id) {
      try {
        const d = await detail("item", id);
        if (s.value.initial === id)
          desc.value = d.summary || Object.values(d.flavor).at(-1);
      } catch {
        desc.value = "";
      }
    }
  },
  { immediate: true },
);
function select(k) {
  if (
    (s.value.qty || s.value.manualKit) &&
    !confirm("Substituir sua seleção manual?")
  )
    return;
  s.value.bag = clone(k.bag);
  s.value.balance = k.balance;
  s.value.kit = k.name;
  s.value.manualKit = false;
  s.value.qty = 0;
}
function add() {
  if (!s.value.initial || !Number.isInteger(s.value.qty) || s.value.qty < 1)
    return notify("Escolha item e quantidade.");
  item(s.value, s.value.initial, s.value.qty, "Inventário inicial");
  s.value.manualKit = true;
  s.value.qty = 0;
}
</script>
<template>
  <details v-if="admin">
    <summary>Kits de início</summary>
    <button
      type="button"
      @click="
        app.config.kits ??= clone(samples);
        app.config.kits.push({
          name: 'Novo kit',
          enabled: false,
          balance: 0,
          bag: {},
        });
      "
    >
      Criar kit
    </button>
    <div v-for="(k, i) in app.config.kits" :key="i" class="card stack">
      <label>Nome<input v-model="k.name" /></label
      ><label>Saldo<input type="number" min="0" v-model="k.balance" /></label>
      <label class="check"
        ><input type="checkbox" v-model="k.enabled" />Disponível</label
      >
      <Picker kind="items" v-model="k.selected" hint="Incluir item" /><button
        type="button"
        :disabled="!k.selected"
        @click="k.bag[k.selected] = 1"
      >
        Incluir
      </button>
      <div v-for="(_, id) in k.bag" :key="id" class="row">
        <label
          >{{ db.items[id].name
          }}<input type="number" min="1" v-model="k.bag[id]" /></label
        ><button type="button" @click="delete k.bag[id]">Excluir</button>
      </div>
    </div>
  </details>
  <template v-else>
    <h3>Inventário inicial</h3>
    <div class="row">
      <button
        type="button"
        v-for="k in (app.config.kits || samples).filter((k) => k.enabled)"
        :key="k.name"
        :class="{ selected: k.name === s.kit }"
        @click="select(k)"
      >
        {{ k.name }}</button><button
        type="button"
        @click="select({ balance: 0, bag: {} })"
      >
        Sem kit
      </button>
    </div>
    <div class="row" v-for="(qty, id) in s.bag" :key="id">
      {{ db.items[id].name }} × {{ qty }}
      <button
        type="button"
        @click="
          delete s.bag[id];
          s.manualKit = true;
        "
      >
        Retirar
      </button>
    </div>
    <Picker kind="items" v-model="s.initial" hint="Buscar item inicial" />
    <p v-if="s.initial">
      {{ db.items[s.initial].name }} ·
      {{ pretty(db.cats[db.items[s.initial].category]?.identifier) }} ·
      {{ desc }}
    </p>
    <div class="fields">
      <label
        >Quantidade<input
          type="number"
          min="0"
          max="999999"
          v-model="s.qty" /></label
      ><label
        >Saldo inicial<input
          type="number"
          min="0"
          max="999999999"
          required
          v-model="s.balance"
          @input="s.manualKit = true"
      /></label>
    </div>
    <button type="button" @click="add">Incluir e escolher mais</button>
  </template>
</template>
