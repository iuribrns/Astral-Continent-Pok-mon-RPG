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
const fact = computed(() => {
  const id = m.value.sid;
  const next = species.value.filter((x) => x.prev === id);
  if (db.value.dex[id].baby)
    return "É um bebê e ocupa o início da família evolutiva.";
  if (next.length > 1)
    return (
      "Tem " +
      next.length +
      " evoluções diretas possíveis, entre elas " +
      next
        .slice(0, 2)
        .map((s) => s.name)
        .join(" e ") +
      "."
    );
  if (next.length)
    return (
      "Pode evoluir para " +
      next[0].name +
      ". Consulte as condições na árvore de evolução."
    );
  return "Não possui evolução posterior documentada.";
});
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
    <p v-if="!mon"><b>Curiosidade</b> · {{ fact }}</p>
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
      <p v-for="[i, hidden] in f.abilities" :key="i">
        <b>{{ db.abilities[i]?.name }} {{ hidden ? "(oculta)" : "" }}</b> ·
        {{ db.abilities[i]?.summary || "Efeito indisponível" }}
      </p>
      <b>Árvore de evolução</b>
      <p
        v-for="x in species.filter(
          (x) => x.chain === db.dex[m.sid].chain && x.prev,
        )"
        :key="x.id"
      >
        {{ db.dex[x.prev].name }} → {{ x.name }}
      </p>
      <p v-if="!species.some((x) => x.prev === m.sid)">
        Sem evolução posterior.
      </p>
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
