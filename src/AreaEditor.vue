<script setup>
import { ref } from "vue";
import { examples, sample, tiers } from "./expedition";
import { db } from "./state";
import Picker from "./Picker.vue";
import AreaPreview from "./AreaPreview.vue";
const areas = defineModel();
const name = ref(Object.keys(examples)[0]);
function add() {
  areas.value = [...(areas.value || []), sample(name.value)];
}
</script>
<template>
  <details class="card">
    <summary>Encontros · {{ areas?.length || 0 }} subáreas</summary>
    <div class="row">
      <label
        >Modelo editável<select v-model="name">
          <option v-for="(_, k) in examples" :key="k">{{ k }}</option>
        </select></label
      ><button type="button" @click="add">Adicionar subárea</button>
    </div>
    <details v-for="(a, i) in areas" :key="a.id" open>
      <summary>{{ a.name }} · {{ a.enabled ? "Ativa" : "Rascunho" }}</summary>
      <div class="fields">
        <label
          v-for="(v, k) in {
            name: 'Subárea',
            biome: 'Bioma',
            weather: 'Clima',
            period: 'Horário',
          }"
          :key="k"
          >{{ v }}<input v-model.trim="a[k]"
        /></label>
        <label
          v-for="(v, k) in {
            min: 'Nível mínimo',
            max: 'Nível máximo',
            progress: 'Progressão',
            chance: 'Brilho (%)',
          }"
          :key="k"
          >{{ v
          }}<input
            type="number"
            min="0"
            :step="k === 'chance' ? 0.0001 : 1"
            v-model.number="a[k]"
        /></label>
      </div>
      <details v-if="a.bands">
        <summary>Faixas do dado · 30 natural reservado ao crítico</summary>
        <div class="fields">
          <label v-for="(label, j) in tiers.slice(0, 3)" :key="label"
            >{{ label }} até<input
              type="number"
              min="1"
              max="28"
              v-model.number="a.bands[j]"
          /></label>
        </div>
        <p>
          Muito raro até 29. No 30, havendo pseudolendários, cada grupo recebe
          metade da chance.
        </p>
      </details>
      <label class="check"
        ><input type="checkbox" v-model="a.tracks" />Rastros de Astral</label
      >
      <p>
        Deixe as condições em branco para aceitar qualquer valor. Use os mesmos
        nomes de clima e horário acima.
      </p>
      <details v-for="(r, j) in a.rows" :key="j">
        <summary>
          {{ tiers[r.tier] }} · {{ db.dex[r.sid]?.name }} · peso {{ r.weight }}
        </summary>
        <Picker v-model="r.sid" @update:model-value="r.fid = 0" />
        <div class="fields">
          <label
            >Forma<select
              :value="r.fid || 0"
              @change="r.fid = +$event.target.value"
            >
              <option :value="0">Padrão</option>
              <option
                v-for="f in db.dex[r.sid].forms"
                :key="f.id"
                :value="f.id"
              >
                {{ f.name }}
              </option>
            </select></label
          >
          <label
            >Raridade<select v-model="r.tier">
              <option v-for="(v, k) in tiers" :key="k" :value="k">
                {{ v }}
              </option>
            </select></label
          >
          <label
            v-for="(v, k) in {
              weight: 'Peso',
              min: 'Nível de',
              max: 'Nível até',
              progress: 'Progressão mínima',
            }"
            :key="k"
            >{{ v }}<input type="number" min="0" v-model.number="r[k]"
          /></label>
          <label
            v-for="(v, k) in {
              weather: 'Clima exigido',
              period: 'Horário exigido',
              trait: 'Pista',
            }"
            :key="k"
            >{{ v }}<input v-model.trim="r[k]"
          /></label>
        </div>
        <button type="button" @click="a.rows.splice(j, 1)">
          Retirar candidato
        </button>
      </details>
      <button
        type="button"
        @click="a.rows.push({ sid: 1, tier: 0, weight: 1 })"
      >
        Adicionar candidato
      </button>
      <AreaPreview :area="a" />
      <label class="check"
        ><input type="checkbox" v-model="a.enabled" />Habilitar subárea</label
      >
      <button type="button" @click="areas.splice(i, 1)">Retirar subárea</button>
    </details>
  </details>
</template>
