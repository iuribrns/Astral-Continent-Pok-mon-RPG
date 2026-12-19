<script setup>
import { ref } from "vue";
import ImageInput from "./ImageInput.vue";
import { photo, fail } from "./state";
import { uid } from "./model";
const { edit } = defineProps(["edit"]);
const s = defineModel("s");
const enlarged = ref(""),
  dialog = ref(),
  zoom = ref(1),
  x = ref(50),
  y = ref(50);
let draw = 0;
function add(src) {
  const a = {
    id: uid(),
    src,
    title: "Casual",
    caption: "",
    credit: "",
    origin: "",
  };
  (s.value.gallery ??= []).push(a);
  if (!s.value.main) s.value.main = a.id;
  if (!s.value.photo) use(src);
}
function use(src) {
  s.value.source = src;
  zoom.value = 1;
  x.value = y.value = 50;
  crop();
}
async function crop() {
  const ticket = ++draw;
  try {
    const f = await (await fetch(s.value.source)).blob();
    const img = await photo(f, true, +zoom.value, +x.value, +y.value);
    if (ticket === draw) s.value.photo = img;
  } catch (e) {
    fail(e);
  }
}
</script>
<template>
  <details v-if="edit || s.gallery?.length" class="stack">
    <summary>Aparência e galeria · {{ s.gallery?.length || 0 }}</summary>
    <template v-if="edit">
      <h3>Aparência completa</h3>
      <ImageInput @image="add" />
      <details>
        <summary>Retrato separado</summary>
        <ImageInput @image="use" />
      </details>
      <div v-if="s.source" class="fields" @input="crop">
        <label
          >Zoom<input
            type="range"
            min="1"
            max="4"
            step=".05"
            v-model="zoom" /></label
        ><label>Horizontal<input type="range" v-model="x" /></label
        ><label>Vertical<input type="range" v-model="y" /></label
        ><label
          >Formato<select v-model="s.square">
            <option :value="false">Circular</option>
            <option :value="true">Quadrado</option>
          </select></label
        >
      </div>
      <button
        type="button"
        v-if="s.photo"
        @click="
          draw++;
          s.photo = s.source = '';
        "
      >
        Remover retrato
      </button>
    </template>
    <article v-for="(a, i) in s.gallery" :key="a.id" class="card stack">
      <button
        type="button"
        @click="
          enlarged = a.src;
          dialog.showModal();
        "
      >
        <img :src="a.src" class="whole" :alt="a.title || 'Ampliar'" />
      </button>
      <b>{{ a.id === s.main ? "★ " : "" }}{{ a.title }}</b
      ><small>{{
        [a.caption, a.credit, a.origin].filter(Boolean).join(" · ")
      }}</small>
      <template v-if="edit">
        <div class="fields">
          <label>Estilo<input list="styles" v-model="a.title" /></label
          ><label>Legenda<input v-model="a.caption" /></label
          ><label>Crédito<input v-model="a.credit" /></label
          ><label>Origem<input v-model="a.origin" /></label>
        </div>
        <div class="row">
          <button type="button" @click="s.main = a.id">Principal</button
          ><button type="button" @click="use(a.src)">Usar no retrato</button
          ><button
            v-if="i"
            type="button"
            @click="s.gallery.unshift(...s.gallery.splice(i, 1))"
          >
            Mover ao início</button
          ><button
            type="button"
            @click="
              s.gallery.splice(i, 1);
              if (s.main === a.id) s.main = '';
            "
          >
            Remover imagem
          </button>
        </div>
      </template>
    </article>
    <datalist id="styles">
      <option
        v-for="n in [
          'Casual',
          'Batalha',
          'Inverno',
          'Evento',
          'Passagem de tempo',
        ]"
        :key="n"
      >
        {{ n }}
      </option>
    </datalist>
    <dialog ref="dialog">
      <button type="button" @click="dialog.close()">Fechar</button
      ><img
        style="
          display: block;
          max-height: 78vh;
          max-width: 85vw;
          touch-action: pinch-zoom;
        "
        :src="enlarged"
        alt="Aparência ampliada"
      />
    </dialog>
  </details>
</template>
