<script setup>
import { computed, ref, watchEffect } from "vue";
import {
  db,
  version,
  types,
  values,
  current,
  pretty,
  stats,
  detail,
  species,
  app,
} from "./state";
import { prepare, bonds } from "./partners";
import { factor } from "./stats";
import { requirements } from "./dex";
const props = defineProps(["sid", "fid", "level", "mon"]);
const m = ref(),
  growth = ref(),
  error = ref("");
watchEffect(async (clear) => {
  let alive = true;
  clear(() => (alive = false));
  const id = props.mon?.sid || props.sid;
  void version.value;
  m.value = null;
  error.value = "";
  if (!id) return;
  try {
    const a = props.mon || (await prepare(id, props.fid, "", props.level));
    const d = await detail("species", id, 25);
    if (alive) {
      growth.value = d.growth;
      m.value = a;
    }
  } catch {
    if (alive) error.value = "Prévia indisponível. Verifique a conexão.";
  }
});
const f = computed(() => current(m.value)),
  curve = computed(() => db.value.experience[growth.value] || []);
const defenses = computed(() =>
  types
    .slice(1, 19)
    .map((t, i) => [t, factor(db.value.chart, i + 1, f.value.types)])
    .filter((a) => a[1] !== 1)
    .sort((a, b) => b[1] - a[1])
    .map((a) => a.join(" ×"))
    .join(" · "),
);
</script>
<template>
  <p v-if="error">{{ error }}</p>
  <section v-if="m" class="forecast stack">
    <div class="heading">
      <Tags :list="f.types" /><small>{{ pretty(db.groups[version]) }}</small>
    </div>
    <p>
      <a :href="'#especie/' + m.sid">{{ db.dex[m.sid].name }}</a> pertence à
      geração {{ db.dex[m.sid].gen }} e se destaca em
      {{ stats[f.stats.indexOf(Math.max(...f.stats))].toLowerCase() }}. Mede
      {{ f.height / 10 }} m e pesa {{ f.weight / 10 }} kg nesta forma.
      <a
        :href="'https://pokeapi.co/api/v2/pokemon/' + f.pid + '/'"
        target="_blank"
        rel="noopener"
        >Fonte</a
      >
    </p>
    <div class="fields">
      <div>
        XP · {{ m.xp || 0 }} / {{ curve[m.level + 1] ?? "máximo"
        }}<progress
          :max="curve[m.level + 1] - curve[m.level] || 1"
          :value="
            m.level === 100 ? 1 : Math.max(0, (m.xp || 0) - curve[m.level])
          "
        />
      </div>
      <div>
        {{
          (app.config.bonds || bonds)[
            m.friend === 255 ? 5 : Math.min(4, Math.floor((m.friend || 0) / 50))
          ]
        }}
        · {{ m.friend || 0 }} / 255<progress max="255" :value="m.friend || 0" />
      </div>
    </div>
    <small>{{
      values(m)
        .map((n, i) => stats[i] + " " + n)
        .join(" · ")
    }}</small>
    <p v-if="m.ability">
      <b>{{ db.abilities[m.ability]?.name }}</b> ·
      {{ db.abilities[m.ability]?.summary || "Sem descrição na fonte" }}
    </p>
    <template v-if="!mon"
      ><b>{{
        m.moves
          .map((a) => db.moves[a.id].name + " · " + a.pp + " PP")
          .join(" / ") ||
        "Sem golpes por nível documentados. Confirme com o mestre e adicione manualmente."
      }}</b></template
    >
    <details>
      <summary>Defesas, habilidades e evolução</summary>
      <p>{{ defenses }}</p>
      <p>{{ f.abilities.map(([i]) => db.abilities[i]?.name).join(" · ") }}</p>
      <div v-for="e in species.filter((a) => a.prev === m.sid)" :key="e.id">
        <b>{{ e.name }}</b>
        <p v-for="(r, i) in e.evo" :key="i">
          {{ requirements(r) }} ·
          {{
            r.minimum_level > m.level
              ? "Faltam " + (r.minimum_level - m.level) + " níveis"
              : r.minimum_happiness > m.friend
                ? "Amizade insuficiente"
                : "Conferir condições com o mestre"
          }}
        </p>
      </div>
    </details>
  </section>
</template>
