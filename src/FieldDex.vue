<script setup>
import { computed, ref, watch, onMounted, nextTick } from "vue";
import { Search, Star, Sparkles } from "@lucide/vue";
import {
  db,
  load,
  norm,
  match,
  num,
  types,
  sheet,
  permitted,
  save,
  pretty,
  restorePosition,
  nameOf,
} from "./state";
import { record } from "./model";
import { fieldState, quantities, uses, effect } from "./field";
import { itemName, pocket } from "./dex";
const props = defineProps({ guest: Boolean, kind: String });
const items = props.kind === "itens",
  abilities = props.kind === "habilidades";
const s = computed(() => (props.guest ? undefined : sheet.value));
const defaults = () => ({
  q: "",
  pocket: "",
  use: 0,
  v: 0,
  mine: false,
  mode: "Dupla",
  gen: 0,
  type: 0,
  forms: "",
  fav: false,
  state: "",
  limit: 30,
});
const f = fieldState(props.kind, props.guest, defaults);
const versions = ref(),
  error = ref(false);
async function start() {
  try {
    error.value = false;
    if (items) versions.value = await load("itemVersions");
    await nextTick();
    restorePosition();
  } catch {
    error.value = true;
  }
}
onMounted(start);
watch(
  () => JSON.stringify({ ...f, limit: 0 }),
  () => (f.limit = 30),
);
const all = Object.values(
  db.value[items ? "items" : abilities ? "abilities" : "dex"],
);
const bag = (id) => quantities(s.value, id);
const active = (id) => s.value?.team.filter((m) => m.ability === id) || [];
const shiny = (id) => s.value?.dex[id]?.brilliant;
const owned = (id) =>
  s.value?.team.filter((m) => m.sid === id && m.shiny) || [];
const counts = computed(() => {
  const rows = Object.values(s.value?.dex || {}).filter((d) => d.brilliant);
  return {
    seen: rows.length,
    caught: rows.filter((d) => d.brilliant.state === 2).length,
    now: s.value?.team.filter((m) => m.shiny).length || 0,
  };
});
const compatible = (x) =>
  x.forms.filter(
    (a) =>
      (!f.type || a.types.includes(f.type)) &&
      (!f.forms || norm(a.name + a.slug).includes(norm(f.forms))) &&
      (!f.q ||
        norm(x.name).includes(norm(f.q)) ||
        +norm(f.q) === x.id ||
        match(a, f.q)),
  );
const results = computed(() =>
  all.filter((x) => {
    if (items)
      return (
        (match(x, f.q) ||
          norm(itemName(x) + " " + pocket(x)).includes(norm(f.q))) &&
        (!f.pocket || pocket(x) === f.pocket) &&
        (!f.use || x.flags.includes(f.use)) &&
        (!f.v || versions.value?.[x.id].includes(f.v)) &&
        (!f.mine || bag(x.id).total)
      );
    if (abilities)
      return (
        (match(x, f.q) || norm(effect(x.id)).includes(norm(f.q))) &&
        (!f.gen || x.gen === f.gen) &&
        (!f.mine || active(x.id).length)
      );
    const state = shiny(x.id)?.state || 0;
    return (
      (props.guest || permitted(x)) &&
      (!f.gen || x.gen === f.gen) &&
      (!f.mine || state) &&
      (!f.fav || s.value?.dex[x.id]?.favorite) &&
      (!f.state ||
        (f.state === "atuais"
          ? owned(x.id).length
          : f.state === "vistos"
            ? state >= 1
            : state === +f.state)) &&
      compatible(x).length
    );
  }),
);
const panel = fieldState("panel" + props.kind, props.guest, () => ({
  filters: !matchMedia("(max-width: 680px)").matches,
}));
const choice = fieldState("variant", props.guest, () => ({}));
function variant(x) {
  const options = compatible(x);
  return options.find((a) => a.id === choice[x.id]) || options[0];
}
function favorite(id) {
  const d = record(s.value, id);
  d.favorite = !d.favorite;
  save();
}
</script>
<template>
  <div class="heading">
    <div>
      <small class="eyebrow">{{ s?.name || "Catálogo nacional" }}</small>
      <h1>
        Dex de {{ items ? "Itens" : abilities ? "Habilidades" : "Brilhantes" }}
      </h1>
    </div>
    <a v-if="s" class="btn" :href="items ? '#bolsa/itens' : '#bolsa'"
      >Abrir Bolsa</a
    >
  </div>
  <div class="card stack">
    <div class="row">
      <label class="search" style="flex: 1 1 140px; min-width: 0"
        ><Search /><input
          type="search"
          aria-label="Buscar na Dex"
          placeholder="Nome ou número"
          v-model="f.q"
      /></label>
      <button
        :aria-expanded="panel.filters"
        @click="panel.filters = !panel.filters"
      >
        Filtros
      </button>
    </div>
    <div class="row" v-show="panel.filters">
      <template v-if="items">
        <label
          >Bolso<select v-model="f.pocket">
            <option value="">Todos</option>
            <option v-for="v in [...new Set(all.map(pocket))].sort()" :key="v">
              {{ v }}
            </option>
          </select></label
        >
        <label
          >Uso<select v-model="f.use">
            <option :value="0">Todos</option>
            <option v-for="(v, i) in uses.slice(1)" :key="v" :value="i + 1">
              {{ v }}
            </option>
          </select></label
        >
        <label
          >Versão documentada<select v-model="f.v">
            <option :value="0">Todas</option>
            <option v-for="(v, id) in db.groups" :key="id" :value="+id">
              {{ pretty(v) }}
            </option>
          </select></label
        ></template
      >
      <label v-else
        >Geração<select v-model="f.gen">
          <option :value="0">Todas</option>
          <option v-for="i in 9" :key="i" :value="i">{{ i }}</option>
        </select></label
      >
      <template v-if="!items && !abilities">
        <label
          >Tipo<select v-model="f.type">
            <option :value="0">Todos</option>
            <option
              v-for="(t, i) in types.slice(1, 19)"
              :value="i + 1"
              :key="t"
            >
              {{ t }}
            </option>
          </select></label
        >
        <label
          >Forma<input v-model="f.forms" placeholder="Ex. Hisui" size="12"
        /></label>
        <label
          >Imagens<select v-model="f.mode">
            <option>Dupla</option>
            <option>Normal</option>
            <option>Brilhante</option>
          </select></label
        >
        <label v-if="s"
          >Descoberta<select v-model="f.state">
            <option value="">Todas</option>
            <option value="0">Não vistos</option>
            <option value="vistos">Vistos</option>
            <option value="2">Capturados</option>
            <option value="atuais">Exemplares atuais</option>
          </select></label
        >
        <label v-if="s" class="check"
          ><input type="checkbox" v-model="f.fav" />Favoritos</label
        ></template
      >
      <label v-if="s" class="check"
        ><input type="checkbox" v-model="f.mine" />{{
          items
            ? "Na minha Bolsa"
            : abilities
              ? "Ativas na Bolsa"
              : "Minha coleção"
        }}</label
      >
      <button @click="Object.assign(f, defaults())">Limpar filtros</button>
    </div>
  </div>
  <div v-if="!items && !abilities && s" class="row">
    <Sparkles /><b>{{ f.mine ? "Minha coleção" : "Galeria de referência" }}</b>
    <span
      >{{ counts.seen }}
      {{ counts.seen === 1 ? "espécie vista" : "espécies vistas" }} ·
      {{ counts.caught }}
      {{ counts.caught === 1 ? "capturada" : "capturadas" }} · {{ counts.now }}
      {{ counts.now === 1 ? "exemplar atual" : "exemplares atuais" }}</span
    >
  </div>
  <button v-if="error" @click="start">Tentar carregar novamente</button>
  <p v-else-if="items && !versions">Carregando versões…</p>
  <template v-else>
    <small role="status"
      >{{ Math.min(results.length, f.limit) }} de {{ results.length }}
      {{ results.length === 1 ? "resultado" : "resultados" }}</small
    >
    <p v-if="!results.length">Nenhum resultado. Tente limpar os filtros.</p>
    <div class="fieldIndex" :class="{ inventory: items }">
      <article
        class="card stack"
        v-for="x in results.slice(0, f.limit)"
        :key="x.id"
      >
        <template v-if="items"
          ><a class="itemIcon" :href="'#item/' + x.id"
            ><Art :f="x" /><b>{{ itemName(x) }}</b></a
          ><small>{{ x.name }} · {{ pocket(x) }}</small
          ><span v-if="s"
            >{{ bag(x.id).total }} na Bolsa ·
            {{ bag(x.id).equipped.length }} equipados</span
          ></template
        >
        <template v-else-if="abilities"
          ><small>{{ num(x.id) }} · Geração {{ x.gen }}</small>
          <h2>
            <a :href="'#ability/' + x.id">{{ x.name }}</a>
          </h2>
          <p>{{ effect(x.id) }}</p>
          <a
            v-for="m in active(x.id)"
            :key="m.id"
            :href="'#companheiro/' + m.id"
            >{{ nameOf(m) }} · ativa</a
          ></template
        >
        <template v-else>
          <div class="heading">
            <small>{{ num(x.id) }}</small><button
              v-if="s"
              class="icon"
              :aria-label="'Favoritar ' + x.name"
              @click="favorite(x.id)"
              :aria-pressed="!!s.dex[x.id]?.favorite"
            >
              <Star :fill="s.dex[x.id]?.favorite ? 'currentColor' : 'none'" />
            </button>
          </div>
          <div class="pair">
            <div
              v-for="mode in f.mode === 'Dupla'
                ? ['Normal', 'Brilhante']
                : [f.mode]"
              :key="mode"
            >
              <Art
                v-if="mode === 'Normal' ? variant(x).art : variant(x).shiny"
                :f="variant(x)"
                :shiny="mode === 'Brilhante'"
              /><small v-else>Arte indisponível</small><small>{{ mode }}</small>
            </div>
          </div>
          <h2>
            <a :href="'#especie/' + x.id + '/' + variant(x).id">{{ x.name }}</a>
          </h2>
          <select
            v-if="compatible(x).length > 1"
            :aria-label="'Forma de ' + x.name"
            :value="variant(x).id"
            @change="choice[x.id] = +$event.target.value"
          >
            <option v-for="a in compatible(x)" :key="a.id" :value="a.id">
              {{ a.name }} · {{ a.slug }}
            </option>
          </select>
          <Tags :list="variant(x).types" />
          <small v-if="s && shiny(x.id)">{{
            shiny(x.id).captured?.includes(variant(x).id)
              ? "Forma capturada"
              : shiny(x.id).forms.includes(variant(x).id)
                ? "Forma vista"
                : "Forma não vista"
          }}</small>
          <small v-if="s"
            >{{
              shiny(x.id)?.state === 2
                ? "Capturado · primeira captura " + shiny(x.id).firstCapture
                : shiny(x.id)
                  ? "Visto"
                  : "Ainda não visto"
            }}
            · {{ shiny(x.id)?.forms.length || 0 }}
            {{
              shiny(x.id)?.forms.length === 1 ? "forma vista" : "formas vistas"
            }}</small
          >
          <a v-for="m in owned(x.id)" :key="m.id" :href="'#companheiro/' + m.id"
            >{{ nameOf(m) }} · Nv. {{ m.level }}</a
          >
        </template>
      </article>
    </div>
    <button v-if="results.length > f.limit" @click="f.limit += 30">
      Carregar mais
    </button>
  </template>
</template>
<style scoped>
.fieldIndex {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr));
}
.inventory {
  grid-template-columns: repeat(auto-fill, minmax(min(44%, 182px), 1fr));
}
.fieldIndex article {
  gap: 9px;
  padding: 16px;
}
.fieldIndex article:focus-within {
  border-color: var(--blue);
}
.pair {
  display: flex;
  text-align: center;
  gap: 6px;
}
.pair > div {
  flex: 1;
  background: var(--bg);
  border-radius: 12px;
  padding: 8px;
}
.pair .art {
  width: 100%;
  height: 118px;
  object-fit: contain;
}
.itemIcon {
  display: grid;
  justify-items: center;
  background: var(--tint);
  border-radius: 10px;
  padding: 8px;
}
.itemIcon .art {
  width: 56px;
  height: 56px;
  image-rendering: pixelated;
}
</style>
