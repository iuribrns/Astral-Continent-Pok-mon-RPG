<script setup>
import { ref } from "vue";
import { photo, notify, fail } from "./state";
const emit = defineEmits(["image"]);
const url = ref(""),
  loading = ref(false);
async function take(file) {
  if (!file || loading.value) return;
  loading.value = true;
  try {
    emit("image", await photo(file));
    url.value = "";
  } catch (e) {
    fail(e);
  } finally {
    loading.value = false;
  }
}
function paste(e) {
  const f = e.clipboardData.files[0];
  if (f && !e.clipboardData.getData("text/plain")) {
    e.preventDefault();
    take(f);
  }
}
async function remote() {
  try {
    if (new URL(url.value).protocol !== "https:") throw Error();
    const r = await fetch(url.value, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) throw Error();
    await take(await r.blob());
  } catch {
    notify(
      "Não foi possível importar o endereço. Envie o arquivo manualmente.",
    );
  }
}
</script>
<template>
  <div class="stack" @paste="paste">
    <label
      >Enviar imagem ou colar aqui<input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        :disabled="loading"
        @change="
          take($event.target.files[0]);
          $event.target.value = '';
        "
    /></label>
    <small>JPG, PNG ou WebP · até 5 MB · use imagens autorizadas.</small>
    <details>
      <summary>Importar de HTTPS</summary>
      <div class="row">
        <input
          aria-label="Endereço da imagem"
          placeholder="https://"
          v-model.trim="url"
          @keydown.enter.prevent="remote"
        /><button type="button" :disabled="!url || loading" @click="remote">
          Copiar imagem
        </button>
      </div>
    </details>
  </div>
</template>
