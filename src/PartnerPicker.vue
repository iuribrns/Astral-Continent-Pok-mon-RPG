<script setup>
import { computed, ref, watch, nextTick } from "vue";
import { Star, Dices, ArrowLeft, Search, SlidersHorizontal } from "@lucide/vue";
import {
  db,
  regions,
  num,
  norm,
  types,
  form,
  scope,
  app,
  permitted,
  notify,
} from "./state";
import { decision, regional, formName, indexOfPartners } from "./eligibility";
import Preview from "./Preview.vue";
import { prefKey, preference } from "./requests";
import { defaults } from "./admission";
const props = defineProps({ portal: Boolean, level: Number });
const emit = defineEmits(["pick", "close"]);
const choices = indexOfPartners(db.value.dex);
const eligible = choices.filter((x) => x.allowed);
const empty = () => ({
  q: "",
  type: 0,
  gen: 0,
  origin: 0,
  regional: false,
  baby: false,
  single: false,
  traditional: false,
  favorites: false,
  sort: "number",
});
const key = "astral:filter:" + scope(),
  favKey = "astral:favorites:" + scope();
function read(storage, key, fallback) {
  try {
    return JSON.parse(storage[key]) ?? fallback;
  } catch {
    return fallback;
  }
}
const f = ref({ ...empty(), ...read(sessionStorage, key, {}) }),
  favorites = ref(read(localStorage, favKey, [])),
  limit = ref(Number(sessionStorage[key + ":limit"]) || 24);
const saved = ref(preference());
const preview = ref(0),
  fid = ref(0),
  nick = ref(""),
  panel = ref(),
  grid = ref();
const selected = computed(() => db.value.dex[preview.value]);
const forms = (id) => choices[id - 1].forms.map((a) => form(id, a.id));
const search = computed(() => norm(f.value.q));
function matches(x, k) {
  return [x.name, x.slug, formName(x)].some((t) => norm(t).includes(k));
}
const exact = computed(
  () =>
    search.value &&
    choices.find(
      (x) =>
        x.id === Number(search.value) ||
        [
          x.name,
          ...db.value.dex[x.id].forms.flatMap((f) => [
            f.name,
            f.slug,
            formName(f).split(" · ")[0],
          ]),
        ].some((t) => norm(t) === search.value),
    ),
);
const results = computed(() => {
  const a = f.value,
    k = search.value;
  const list = eligible.filter((x) => {
    const s = db.value.dex[x.id];
    if (
      (a.gen && s.gen !== a.gen) ||
      (a.origin && a.origin !== s.gen) ||
      (a.favorites && !favorites.value.includes(x.id)) ||
      ["single", "traditional", "baby"].some((t) => a[t] && !x[t])
    )
      return false;
    return forms(x.id).some(
      (b) =>
        (!a.type || b.types.includes(a.type)) &&
        (!a.regional || regional(b)) &&
        (!k || +k === x.id || norm(s.name).includes(k) || matches(b, k)),
    );
  });
  return a.sort === "name"
    ? list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
    : list;
});
watch(
  f,
  () => {
    limit.value = 24;
    sessionStorage[key] = JSON.stringify(f.value);
  },
  { deep: true },
);
watch(limit, (n) => (sessionStorage[key + ":limit"] = n));
function toggle(id) {
  favorites.value = favorites.value.includes(id)
    ? favorites.value.filter((i) => i !== id)
    : [...favorites.value, id];
  localStorage[favKey] = JSON.stringify(favorites.value);
}
let pos = 0,
  previous;
function best(id) {
  const all = forms(id);
  return (
    all.find(
      (b) =>
        (!f.value.regional || regional(b)) &&
        (!f.value.type || b.types.includes(f.value.type)) &&
        matches(b, search.value),
    ) ||
    all.find(
      (b) =>
        (!f.value.regional || regional(b)) &&
        (!f.value.type || b.types.includes(f.value.type)),
    ) ||
    all[0]
  );
}
async function open(id) {
  if (!decision(db.value.dex, id).allowed) return;
  if (!preview.value) {
    pos = scrollY;
    previous = document.activeElement;
  }
  preview.value = id;
  fid.value = best(id).id;
  nick.value = "";
  await nextTick();
  panel.value.focus({ preventScroll: true });
  if (
    matchMedia("(max-width: 800px)").matches ||
    panel.value.getBoundingClientRect().top > innerHeight - 160
  )
    panel.value.scrollIntoView();
}
async function close() {
  preview.value = 0;
  await nextTick();
  previous?.focus({ preventScroll: true });
  window.scrollTo(0, pos);
}
function choose(defer = false) {
  const d = defer
    ? { sid: 0, nick: "", initialForm: 0 }
    : { sid: preview.value, initialForm: fid.value, nick: nick.value };
  if (!defer && !decision(db.value.dex, d.sid, d.initialForm).allowed) return;
  if (props.portal) {
    saved.value = d;
    localStorage[prefKey()] = JSON.stringify(d);
    sessionStorage[prefKey() + ":new"] = "1";
    notify(
      defer ? "Preferência removida" : "Preferência salva neste navegador.",
    );
    close();
  } else emit("pick", d);
}
const labels = {
  regional: "Formas regionais",
  baby: "Bebês",
  single: "Estágio único",
  traditional: "Iniciais tradicionais",
  favorites: "Favoritos",
};
</script>
<template>
  <div class="partnerBrowser stack" :class="{ inspecting: preview }">
    <div class="stack browseHead">
      <div class="heading">
        <div>
          <small class="eyebrow">Primeiro encontro</small>
          <h1>Parceiros</h1>
        </div>
        <button v-if="!portal" type="button" @click="emit('close')">
          <ArrowLeft />Voltar à ficha
        </button>
        <a v-else class="btn" href="#criar">Começar jornada</a>
      </div>
      <p>
        Escolha um Pokémon no primeiro estágio da sua família, inclusive um bebê
        ou uma espécie sem evolução. Famílias de pseudolendários, lendários,
        míticos, Pokémon Paradoxo e Ultra Beasts ficam fora da escolha inicial.
      </p>
      <div v-if="portal && saved.sid" class="card row">
        <Art :f="form(saved.sid, saved.initialForm)" /><b
          >{{ saved.nick || db.dex[saved.sid].name }} ·
          {{ formName(form(saved.sid, saved.initialForm)) }}</b
        ><button @click="open(saved.sid)">Trocar</button
        ><button @click="choose(true)">Escolher depois</button>
      </div>
      <div class="row">
        <label class="search" style="flex: 1 1 260px"
          ><Search /><input
            type="search"
            aria-label="Buscar parceiro"
            placeholder="Nome, forma ou número"
            v-model="f.q"
        /></label>
        <button
          type="button"
          :disabled="!results.length"
          @click="open(results[Math.floor(Math.random() * results.length)].id)"
        >
          <Dices />Sortear parceiro
        </button>
        <button type="button" @click="f = empty()">Limpar filtros</button>
      </div>
      <details>
        <summary><SlidersHorizontal /> Filtros e ordenação</summary>
        <div class="row">
          <label
            >Tipo<select v-model="f.type">
              <option :value="0">Todos</option>
              <option
                v-for="(t, i) in types.slice(1, 19)"
                :key="t"
                :value="i + 1"
              >
                {{ t }}
              </option>
            </select></label
          >
          <label
            >Geração<select v-model="f.gen">
              <option :value="0">Todas</option>
              <option v-for="n in 9" :key="n" :value="n">{{ n }}</option>
            </select></label
          >
          <label
            >Região de origem<select v-model="f.origin">
              <option :value="0">Todas</option>
              <option
                v-for="(r, i) in regions.slice(1)"
                :key="r"
                :value="i + 1"
              >
                {{ r }}
              </option>
            </select></label
          >
          <label
            >Ordenar por<select v-model="f.sort">
              <option value="number">Número</option>
              <option value="name">Nome</option>
            </select></label
          >
        </div>
        <div class="row">
          <label class="check" v-for="(name, k) in labels" :key="k"
            ><input type="checkbox" v-model="f[k]" />{{ name }}</label
          >
        </div>
      </details>
      <div v-if="exact && !exact.allowed" class="card row">
        {{ exact.name }} · {{ exact.reason }}
        <button
          type="button"
          v-if="choices[exact.root - 1]?.allowed"
          @click="open(exact.root)"
        >
          Conhecer {{ db.dex[exact.root].name }}
        </button>
        <a v-if="permitted(db.dex[exact.id])" :href="'#especie/' + exact.id"
          >Consultar Pokédex</a
        >
      </div>
      <div class="heading">
        <h2>
          {{
            results.length === eligible.length
              ? "Todos os disponíveis"
              : "Resultados"
          }}
        </h2>
        <small role="status"
          >{{ Math.min(limit, results.length) }} de {{ results.length }} ·
          {{ eligible.length }} espécies elegíveis</small
        >
      </div>
    </div>
    <div class="selection" :class="{ split: preview }">
      <div class="stack results" ref="grid">
        <p v-if="!results.length">
          Nenhum parceiro encontrado. Experimente limpar os filtros.
        </p>
        <div class="candidates">
          <div
            v-for="x in results.slice(0, limit)"
            :key="x.id"
            class="candidate"
          >
            <button
              type="button"
              class="choose"
              :aria-label="'Conhecer ' + x.name"
              :aria-pressed="preview === x.id"
              @click="open(x.id)"
            >
              <small>{{ num(x.id) }}</small><Art :f="best(x.id)" /><b>{{
                x.name
              }}</b
              ><Tags :list="best(x.id).types" />
            </button>
            <button
              type="button"
              class="star icon"
              :aria-label="'Favoritar ' + x.name"
              :aria-pressed="favorites.includes(x.id)"
              @click="toggle(x.id)"
            >
              <Star
                :fill="favorites.includes(x.id) ? 'currentColor' : 'none'"
              />
            </button>
          </div>
        </div>
        <button
          v-if="limit < results.length"
          type="button"
          @click="limit += 24"
        >
          Carregar mais
        </button>
      </div>
      <section
        v-if="preview"
        class="card stack inspection"
        ref="panel"
        tabindex="-1"
      >
        <button type="button" @click="close">
          <ArrowLeft /> Voltar à seleção
        </button>
        <div class="heading">
          <h2>{{ selected.name }}</h2>
          <small>{{ num(preview) }} · {{ regions[selected.gen] }}</small>
        </div>
        <Art :f="form(preview, fid)" />
        <label
          >Forma<select v-model="fid">
            <option v-for="b in forms(preview)" :key="b.id" :value="b.id">
              {{ formName(b) }}
            </option>
          </select></label
        >
        <label
          >Apelido de {{ selected.name
          }}<input v-model.trim="nick" maxlength="50"
        /></label>
        <button class="primary" type="button" @click="choose()">
          Escolher como parceiro
        </button>
        <b
          >Nível inicial ·
          {{ level || app.config.entry?.level || defaults.level }}</b
        >
        <Preview
          :sid="preview"
          :fid="fid"
          :level="level || app.config.entry?.level || defaults.level"
        />
      </section>
    </div>
  </div>
</template>
<style scoped>
.selection.split {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 20px;
  align-items: start;
}
.inspection {
  position: sticky;
  top: 12px;
  max-height: calc(100dvh - 24px);
  overflow: auto;
  scroll-margin: 12px;
}
.inspection > .art {
  width: 156px;
  height: 156px;
  align-self: center;
}
.candidates {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(148px, 46%), 1fr));
  gap: 12px;
}
.candidate {
  position: relative;
}
.choose {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 5px;
  align-items: center;
  min-height: 100%;
  padding: 12px 6px;
  border-radius: 16px;
}
.choose small {
  align-self: start;
  margin-left: 5px;
}
.choose .art,
.choose .missing {
  width: 100%;
  height: auto;
  aspect-ratio: 1;
  object-fit: contain;
}
.star {
  position: absolute;
  right: 0;
  top: 0;
  border: 0;
  background: none;
  color: var(--muted);
}
.star[aria-pressed="true"] {
  color: var(--blue);
}
.choose[aria-pressed="true"] {
  border-color: var(--blue);
  background: var(--tint);
}
@media (max-width: 800px) {
  .selection.split {
    display: block;
  }
  .inspecting .browseHead,
  .inspecting .results {
    display: none;
  }
  .inspection {
    position: static;
    max-height: none;
    overflow: visible;
  }
}
</style>
