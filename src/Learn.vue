<script setup>
import { ref, watchEffect } from "vue";
import { db, detail, version, types, fail } from "./state";
import { methods } from "./dex";
import { learnset } from "./partners";
const { m } = defineProps(["m"]);
const emit = defineEmits(["pick"]);
const groups = ref({}),
  texts = ref({});
watchEffect(async (clear) => {
  let valid = true;
  clear(() => (valid = false));
  void version.value;
  void m.level;
  try {
    const ids = m.moves.map((a) => a.id);
    const rows = await learnset(m);
    const data = await Promise.all(ids.map((i) => detail("move", i)));
    if (valid) {
      groups.value = Object.groupBy(rows, (a) => a[2]);
      texts.value = Object.fromEntries(
        ids.map((id, i) => [
          id,
          data[i]?.summary || data[i]?.effect || "Ver na enciclopédia",
        ]),
      );
    }
  } catch (e) {
    fail(e);
  }
});
</script>
<template>
  <h3>Aprendizado por nível</h3>
  <p v-if="!groups[1]">
    Nenhum registro para esta forma e versão. Confira manualmente.
  </p>
  <details v-for="(rows, h) in groups" :key="h" :open="+h === 1">
    <summary>{{ methods[h] || "Outros" }} · {{ rows.length }}</summary>
    <div class="row">
      <button
        type="button"
        v-for="([, id, , l], i) in rows"
        :key="i"
        @click="emit('pick', id)"
      >
        {{ l ? "Nv. " + l + " · " : "" }}{{ db.moves[id].name }}
      </button>
    </div>
  </details>
  <details v-for="(t, id) in texts" :key="id">
    <summary>{{ db.moves[id].name }} · Mecânica e interpretação</summary>
    <p>{{ t }}</p>
    <p>
      Sugestão ao mestre ·
      {{
        db.moves[id].slug === "aqua-jet"
          ? "Uma arrancada na água pode ajudar em um resgate."
          : "Descreva como o tipo " +
            types[db.moves[id].type] +
            " se manifesta em " +
            db.moves[id].name +
            ". A demonstração poderia servir de sinal à distância?"
      }}
    </p>
  </details>
</template>
