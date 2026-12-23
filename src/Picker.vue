<script setup>
import { pocket, itemName } from "./dex";
import { ref, computed } from "vue";
import { db, species, form, num, norm, match, permitted } from "./state";
import { Search, Check } from "@lucide/vue";
const props = defineProps({ kind: { default: "dex" }, hint: String });
const model = defineModel();
const query = ref("");
const list = computed(() =>
  (props.kind === "dex"
    ? query.value
      ? species.value
      : [1, 4, 7, 25, 133, 767].map((i) => db.value.dex[i])
    : Object.values(db.value[props.kind])
  )
    .filter(
      (x) =>
        (match(x, query.value) ||
          (props.kind === "items" &&
            norm(itemName(x) + " " + pocket(x)).includes(norm(query.value)))) &&
        (props.kind !== "dex" || permitted(x)),
    )
    .slice(0, query.value ? 12 : 6),
);
</script>
<template>
  <div class="stack">
    <label class="search"
      ><Search /><input
        type="search"
        :placeholder="hint || 'Nome ou número'"
        :aria-label="hint || 'Nome ou número'"
        v-model="query"
    /></label>
    <div class="choices" v-if="list.length">
      <button
        type="button"
        v-for="x in list"
        :key="x.id"
        :class="{ selected: model === x.id }"
        @click="model = x.id"
      >
        <Art
          v-if="kind === 'dex' || kind === 'items'"
          :f="kind === 'dex' ? form(x.id) : x"
        /><span
          ><small>{{ num(x.id) }}</small
          >{{ kind === "items" ? itemName(x) : x.name
          }}<small v-if="kind === 'items'">{{ pocket(x) }}</small></span
        ><Check v-if="model === x.id" />
      </button>
    </div>
    <p v-else>Nenhum resultado.</p>
  </div>
</template>
