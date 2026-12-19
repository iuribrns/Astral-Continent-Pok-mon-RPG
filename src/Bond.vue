<script setup>
import { ref } from "vue";
import { app, gm, sheet, save, clone, bound } from "./state";
import { date, uid } from "./model";
import ImageInput from "./ImageInput.vue";
const { id, tab } = defineProps(["id", "tab"]);
const m = sheet.value.team.find((a) => a.id === id);
const traits = {
  story: "Meu companheiro",
  personality: "Temperamento",
  food: "Comida favorita",
  habit: "Mania",
  fear: "Medo",
  haven: "Lugar preferido",
  style: "Estilo de batalha",
  marks: "Marcas físicas",
  trust: "Relação com o treinador",
  friends: "Relação com a equipe",
};
const fresh = () => ({
  id: uid(),
  day: date(),
  session: app.config.session,
  title: "",
  text: "",
  visibility: "Privada",
});
const memory = ref(fresh()),
  friend = ref(m.friend || 0),
  reason = ref("");
function remember() {
  (m.memories ??= []).unshift(clone(memory.value));
  memory.value = fresh();
  save();
}
function bond(to, why) {
  const from = m.friend || 0;
  m.friend = friend.value = bound(to, 0, 255);
  (m.bonds ??= []).unshift({
    from,
    to: m.friend,
    day: date(),
    author: app.user?.name || sheet.value.name,
    session: app.config.session,
    why,
  });
  reason.value = "";
  save();
}
</script>
<template>
  <template v-if="tab === 'Personalidade'">
    <div class="fields">
      <label v-for="(v, k) in traits" :key="k"
        >{{ v }}<textarea v-model="m[k]" @change="save()" />
      </label>
    </div>
    <button
      @click="
        m.story = [m.story, 'Costuma observar de longe antes de se aproximar.']
          .filter(Boolean)
          .join(' ');
        save();
      "
    >
      Adicionar sugestão editável
    </button>
    <h3>Arte deste exemplar</h3>
    <ImageInput
      @image="
        m.art = $event;
        save();
      "
    /><button
      v-if="m.art"
      @click="
        delete m.art;
        save();
      "
    >
      Restaurar arte da Pokédex
    </button>
  </template>
  <template v-else>
    <h3>Amizade · {{ m.friend || 0 }} de 255</h3>
    <form class="row" @submit.prevent="bond(friend, reason)">
      <label
        >Novo valor<input
          required
          type="number"
          min="0"
          max="255"
          v-model="friend" /></label
      ><label>Motivo<input required v-model.trim="reason" /></label
      ><button :disabled="!reason || friend === m.friend">
        Registrar vínculo
      </button>
    </form>
    <div v-for="(b, i) in m.bonds" :key="i">
      {{ b.day }} · {{ b.session }} · {{ b.author }} · {{ b.from }} →
      {{ b.to }} · {{ b.why }}
      <button v-if="gm && !i" @click="bond(b.from, 'Reversão de ' + b.why)">
        Desfazer com registro
      </button>
    </div>
    <h3>Linha do tempo</h3>
    <form class="stack" @submit.prevent="remember">
      <div class="fields">
        <label
          >Título da memória<input
            required
            v-model.trim="memory.title"
            placeholder="Primeira batalha" /></label
        ><label>Data<input type="date" v-model="memory.day" /></label
        ><label>Sessão<input v-model="memory.session" /></label
        ><label
          >Visibilidade<select v-model="memory.visibility">
            <option>Privada</option>
            <option>Grupo</option>
          </select></label
        >
      </div>
      <label>Descrição<textarea v-model="memory.text" /></label>
      <ImageInput @image="memory.image = $event" /><img
        v-if="memory.image"
        :src="memory.image"
        class="whole"
        alt="Prévia"
      />
      <button class="primary" :disabled="!memory.title">Salvar memória</button>
    </form>
    <article v-for="a in m.memories" :key="a.id" class="forecast">
      <small>{{ a.day }} · {{ a.session }} · {{ a.visibility }}</small>
      <h3>{{ a.title }}</h3>
      <p>{{ a.text }}</p>
      <img class="whole" v-if="a.image" :src="a.image" :alt="a.title" />
    </article>
    <p v-for="(h, i) in m.history" :key="i">{{ h }}</p>
  </template>
</template>
