<script setup>
import WildPreview from "./WildPreview.vue";
import { ref, computed } from "vue";
import { cards, act, working } from "./session";
import { sheet, app, form, db, pretty } from "./state";
import { tiers } from "./expedition";
import { Footprints } from "@lucide/vue";
const props = defineProps(["e", "targets"]);
const face = ref(1),
  hint = ref(""),
  limit = ref(6),
  area = ref("");
const a = computed(() => props.e.expedition),
  result = computed(() => props.e.result);
const traces = computed(() => a.value?.tracks && app.world.traces[a.value.key]);
const players = computed(() =>
  cards.value.filter((s) => props.e.targets.includes(s.id)),
);
function roll(physical) {
  if (physical && !confirm("Confirmar a face natural " + face.value + "?"))
    return;
  act("exploreRoll", {
    id: props.e.id,
    face: physical ? face.value : undefined,
    hint: traces.value?.count === 3 ? hint.value : "",
  });
}
</script>
<template>
  <div v-if="!e.plan && !e.full && e.turn === 1" class="row">
    <label>Área pública<input v-model="area" /></label
    ><label>Vagas<input type="number" min="1" max="6" v-model="limit" /></label
    ><button @click="act('plan', { id: e.id, targets, area, limit })">
      Abrir formação
    </button>
  </div>
  <template v-if="e.plan">
    <small
      >{{
        a
          ? "Expedição · " +
            pretty(db.groups[a.version]) +
            " · tabela " +
            a.revision
          : "Narrativo"
      }}
      · {{ e.plan.limit }} vagas</small
    >
    <h2>{{ e.area }}</h2>
    <p v-for="s in players" :key="s.id">
      {{ s.name }} · {{ e.plan.teams[s.id] ? "Pronto" : "Escolhendo" }}
      <a v-if="sheet?.id === s.id" :href="'#formacao/' + e.id">Formações</a>
    </p>
    <button
      :disabled="working"
      @click="act(e.plan.locked ? 'reopen' : 'lock', { id: e.id })"
    >
      {{ e.plan.locked ? "Reabrir escalações" : "Iniciar e bloquear equipes" }}
    </button>
    <div v-if="traces" class="row">
      <Footprints
        v-for="i in 3"
        :key="i"
        :style="{ opacity: i <= traces.count ? 1 : 0.25 }"
      />Rastros · {{ traces.count }}/3 · {{ traces.last }}
    </div>
    <template v-if="a && !result">
      <label v-if="traces?.count === 3"
        >Seguir uma pista<select v-model="hint">
          <option value="">Guardar rastros</option>
          <option v-for="v in a.hints" :key="v">{{ v }}</option>
        </select></label
      >
      <div class="row">
        <button class="primary" :disabled="working" @click="roll(false)">
          Rolar 1d30</button
        ><label
          >Face natural<input
            type="number"
            v-model="face"
            min="1"
            max="30" /></label
        ><button :disabled="working" @click="roll(true)">
          Registrar dado físico
        </button>
      </div></template
    >
    <template v-if="result">
      <WildPreview :e="e" />
      <h3>
        Prévia do mestre · {{ result.face }}
        {{ result.face === 30 ? "crítico" : "" }} · {{ tiers[result.tier] }}
      </h3>
      <p>
        {{ result.source }} · {{ result.author }} ·
        {{ result.hint || "Sem pista" }} ·
        {{ result.spent ? "3 rastros usados" : "Sem consumo" }}
      </p>
      <p>
        {{ form(e.mon.sid, e.mon.fid).name }} · Nv. {{ e.mon.level }} ·
        {{ db.abilities[e.mon.ability]?.name }} ·
        {{ e.mon.shiny ? "Brilhante" : "Normal" }}
      </p>
      <details>
        <summary>Candidatos da faixa e pesos finais</summary>
        <p
          v-for="(r, i) in a.rows.filter((x) => x.tier === result.tier)"
          :key="i"
        >
          {{ form(r.sid, r.fid).name }} · {{ result.weights[i] }}
        </p>
      </details>
    </template></template
  >
</template>
