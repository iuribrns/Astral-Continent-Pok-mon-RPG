<script setup>
import { computed, ref } from "vue";
import { app } from "./state";
import { act, working } from "./session";
import { uid } from "./model";
import AreaPreview from "./AreaPreview.vue";
const props = defineProps(["targets"]);
const list = computed(() =>
  (app.world.entries || [])
    .filter((p) => p.kind === "Local" && !p.archived)
    .flatMap((place) =>
      (place.areas || [])
        .filter((a) => a.enabled)
        .map((area) => ({ place, area })),
    ),
);
const selected = ref(""),
  limit = ref(6);
const row = computed(
  () => list.value.find((r) => r.area.id === selected.value) || list.value[0],
);
function prepare() {
  const { place, area } = row.value;
  return act("expedition", {
    id: uid(),
    place: place.id,
    revision: place.rev,
    area: area.id,
    targets: props.targets,
    limit: limit.value,
  });
}
</script>
<template>
  <section class="card stack">
    <small>Exploração em grupo · 1d30</small>
    <h2>Preparar expedição</h2>
    <p v-if="!row">
      Em <a href="#mestre/mundo">Mundo</a>, abra um Local e habilite uma subárea
      em Encontros.
    </p>
    <template v-else>
      <div class="fields">
        <label
          >Área pública<select v-model="selected">
            <option value="">Primeira disponível</option>
            <option v-for="r in list" :key="r.area.id" :value="r.area.id">
              {{ r.place.title }} · {{ r.area.name }}
            </option>
          </select></label
        >
        <label
          >Vagas por treinador<input
            v-model.number="limit"
            type="number"
            min="1"
            max="6"
        /></label>
      </div>
      <p>
        {{ row.place.region }} · {{ row.place.title }} · {{ row.area.name }} ·
        {{ row.area.biome }} · {{ row.area.period }} · {{ row.area.weather }} ·
        Progressão {{ row.area.progress }} · Brilho {{ row.area.chance }}%
      </p>
      <AreaPreview :area="row.area" />
      <button
        class="primary"
        @click="prepare"
        :disabled="working || !targets.length"
      >
        Fixar tabela e chamar grupo · {{ targets.length }}
      </button>
    </template>
  </section>
</template>
