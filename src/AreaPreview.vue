<script setup>
import { computed } from "vue";
import { effective, tiers } from "./expedition";
import { db, form } from "./state";
const props = defineProps(["area"]);
const table = computed(() => {
  try {
    const rows = effective(props.area, db.value),
      pseudo = rows.some((r) => r.tier === 4);
    const [c, u, rare] = props.area.bands || [15, 23, 27];
    return rows.map((r) => {
      const sum = rows
        .filter((a) => a.tier === r.tier)
        .reduce((s, a) => s + a.weight, 0);
      const chance =
        (([c, u - c, rare - u, 30 - rare - (pseudo ? 0.5 : 0), 0.5][r.tier] /
          30) *
          r.weight) /
        sum;
      return (
        tiers[r.tier] +
        " · " +
        form(r.sid, r.fid).name +
        " · Nv. " +
        r.min +
        "–" +
        r.max +
        " · " +
        r.weight +
        "/" +
        sum +
        " · " +
        (chance * 100).toLocaleString("pt-BR", { maximumFractionDigits: 3 }) +
        "%"
      );
    });
  } catch (e) {
    return e.message;
  }
});
</script>
<template>
  <div>
    <b>Chances por tentativa · sem pista</b
    ><template v-if="Array.isArray(table)"
      ><p v-for="(r, i) in table" :key="i">{{ r }}</p></template
    >
    <p v-else role="alert">{{ table }}</p>
  </div>
</template>
