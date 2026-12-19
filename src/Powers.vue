<script setup>
import { ref, computed } from "vue";
import {
  sheet,
  app,
  db,
  form,
  norm,
  powers,
  types,
  save,
  maxHP,
  bound,
} from "./state";
import { info } from "./dex";
const props = defineProps(["id"]);
const m = sheet.value.team.find((x) => x.id === props.id);
const s = sheet.value,
  base = computed(() => form(m.sid, m.fid)),
  forms = computed(() => db.value.dex[m.sid].forms),
  fid = ref(0),
  power = ref(""),
  index = computed(() => powers.indexOf(power.value)),
  held = computed(() => db.value.items[m.item]),
  z = computed(() => held.value?.z);
const options = computed(() =>
  forms.value.filter((a) =>
    index.value === 0
      ? a.mega
      : index.value === 3
        ? a.slug.endsWith("gmax")
        : index.value === 5 &&
          a.id !== m.fid &&
          !a.mega &&
          !a.slug.endsWith("gmax"),
  ),
);
const next = computed(
  () =>
    options.value.find((a) => a.id === fid.value) ||
    options.value[0] ||
    base.value,
);
const scale = computed(() =>
  [2, 3].includes(index.value) && m.sid !== 292 ? 1.5 + m.dmax * 0.05 : 1,
);
const origin = ref(0);
const block = computed(() => {
  const n = index.value,
    a = next.value;
  if (n < 0) return "Escolha uma mecânica.";
  if (!app.config.powers.includes(power.value))
    return "Desativada na campanha.";
  if (!s.unlocked.includes(power.value))
    return "Recurso do treinador não desbloqueado.";
  if (
    s.spent.includes(power.value) ||
    ([2, 3].includes(n) && s.spent.some((t) => powers.slice(2, 4).includes(t)))
  )
    return "Uso esgotado neste encontro.";
  if ([0, 3, 5].includes(n) && !options.value.length)
    return "Sem variante compatível documentada.";
  if (
    n === 5 &&
    a.req.some((r) => r.trigger_item_id && r.trigger_item_id !== m.item)
  )
    return "Confira o item necessário na Pokédex.";
  if (n === 0) {
    if (!a.stone && !a.move) return "Requisito não verificado.";
    if (a.stone && norm(held.value?.name) !== norm(a.stone))
      return "Equipar " + a.stone;
    if (a.move && !m.moves.some((x) => db.value.moves[x.id].name === a.move))
      return "Aprender " + a.move;
  }
  if (n === 1) {
    if (!z.value) return "Equipar cristal Z.";
    const move = db.value.moves[origin.value];
    if (
      z.value.users &&
      !z.value.users.some((x) => norm(x) === norm(base.value.name))
    )
      return "Espécie incompatível.";
    if (
      !move ||
      !m.moves.some((x) => x.id === move.id && x.pp > 0) ||
      (z.value.origin && move.name !== z.value.origin)
    )
      return "Escolha o golpe de origem com PP. " + (z.value.origin || "");
    if (
      z.value.type &&
      z.value.type !==
        [
          "",
          "Normal",
          "Fighting",
          "Flying",
          "Poison",
          "Ground",
          "Rock",
          "Bug",
          "Ghost",
          "Steel",
          "Fire",
          "Water",
          "Grass",
          "Electric",
          "Psychic",
          "Ice",
          "Dragon",
          "Dark",
          "Fairy",
        ][move.type]
    )
      return "Tipo incompatível.";
  }
  if ([2, 3].includes(n) && base.value.block) return "Espécie incompatível.";
  if (n === 3 && !m.gmax) return "Sem fator Gigantamax.";
  return "";
});
function revert() {
  const old = m.temp.scale;
  delete m.temp;
  m.hp = Math.min(maxHP(m), Math.ceil(m.hp / old));
  save();
}
function activate() {
  if (
    block.value ||
    !confirm("Aplicar " + power.value + " e gastar o uso do encontro?")
  )
    return;
  s.spent.push(power.value);
  if (index.value === 1) m.moves.find((a) => a.id === origin.value).pp--;
  else {
    m.temp = {
      name: power.value,
      scale: scale.value,
      fid: next.value.id,
      turns: [2, 3].includes(index.value) ? 3 : 0,
      tera: index.value === 4 ? m.tera : 0,
    };
    m.hp = Math.min(maxHP(m), Math.floor(m.hp * scale.value));
  }
  m.history.unshift(power.value + " · ativação de mesa");
  save();
}
</script>
<template>
  <h2>Mecânicas especiais</h2>
  <template v-if="m.temp"
    ><h3>{{ m.temp.name }} {{ m.temp.turns || "" }}</h3>
    <button v-if="m.temp.turns" @click="--m.temp.turns ? save() : revert()">
      Próximo turno</button
    ><button @click="revert">Reverter</button></template
  >
  <template v-else>
    <label
      >Mecânica<select v-model="power" @change="fid = 0">
        <option value="">Escolher</option>
        <option v-for="p in powers" :key="p">{{ p }}</option>
      </select></label
    >
    <template v-if="power"
      ><p>{{ info[index] }}</p>
      <label v-if="options.length"
        >Variante<select v-model="fid">
          <option disabled :value="0">{{ next.name }}</option>
          <option v-for="a in options" :key="a.id" :value="a.id">
            {{ a.name }}
          </option>
        </select></label
      >
      <div v-if="index === 1">
        <p>{{ z?.text }}</p>
        <select aria-label="Golpe de origem" v-model="origin">
          <option disabled :value="0">Escolha o golpe</option>
          <option v-for="a in m.moves" :key="a.id" :value="a.id">
            {{ db.moves[a.id].name }}
          </option>
        </select>
        <p>
          {{ z?.result === true ? z.type : z?.result }} ·
          {{ db.moves[origin]?.z?.basePower || "Conferir efeito" }}
        </p>
      </div>
      <template v-if="[2, 3].includes(index)"
        ><label
          >Nível Dynamax<input
            type="number"
            v-model="m.dmax"
            @change="
              m.dmax = bound(m.dmax, 0, 10);
              save();
            " /></label
        ><label v-if="index === 3" class="check"
          ><input type="checkbox" v-model="m.gmax" @change="save()" />Fator
          Gigantamax · {{ base.gmax }}</label
        >
        <p v-for="a in m.moves" :key="a.id">
          {{ db.moves[a.id].name }} · Max
          {{ db.moves[a.id].max?.basePower || "Manual" }}
        </p></template
      >
      <p v-if="index === 4">
        Na regra padrão, ataques do tipo Tera coincidente com um tipo original
        recebem ×2. Para um novo tipo, o bônus é ×1,5. Estelar e habilidades
        especiais exigem conferência manual.
      </p>
      <label v-if="index === 4"
        >Tipo Tera<select v-model="m.tera" @change="save()">
          <option v-for="i in 19" :key="i" :value="i">{{ types[i] }}</option>
        </select></label
      >
      <div class="fields">
        <div v-for="(a, i) in [base, next]" :key="i">
          <Art :f="a" />
          <h3>{{ a.name }}</h3>
          <Tags
            :list="i && index === 4 && m.tera !== 19 ? [m.tera] : a.types"
          /><small
            >{{ a.stats.join(" / ") }} ·
            {{ db.abilities[a.abilities[0]?.[0]]?.name }}</small
          >
        </div>
      </div>
      <p>
        HP {{ m.hp }} → {{ Math.floor(m.hp * scale) }} ·
        {{ block || "1 uso · confirmação manual do mestre" }}
      </p>
      <button :disabled="!!block" @click="activate">Ativar</button></template
    ></template
  >
</template>
