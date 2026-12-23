<script setup>
import FieldDex from "./FieldDex.vue";
import { effect, quantities, uses } from "./field";
import { view } from "./session";
import { nameOf } from "./state";
import { registerVariant } from "./model";
function mark() {
  if (!shiny.value || !sheet.value) return seen(s.value.id, 1, chosen.value.id);
  registerVariant(
    sheet.value,
    { sid: s.value.id, fid: chosen.value.id, shiny: true },
    1,
  );
  save();
}
import { computed, ref, watch } from "vue";
import {
  Search,
  SlidersHorizontal,
  ArrowLeft,
  Star,
  Plus,
  ChevronRight,
} from "@lucide/vue";
import {
  db,
  app,
  go,
  page,
  param,
  sub,
  species,
  allForms,
  sheet as activeSheet,
  form,
  match,
  num,
  types,
  regions,
  states,
  pretty,
  load,
  detail,
  stats,
  cats,
  version,
  back,
  permitted as allowed,
  norm,
  seen,
  save,
  powers,
} from "./state";
import {
  filters as f,
  defaults,
  methods,
  requirements,
  itemName,
  pocket,
  info,
} from "./dex";
import { factor } from "./stats";
import { record } from "./model";
const props = defineProps({ guest: Boolean });
const sheet = computed(() => (props.guest ? null : activeSheet.value));
const permitted = (x) => props.guest || allowed(x);
const listing = page.value === "pokedex",
  personal = computed(() => f.personal && !!sheet.value);
const entries = computed(() => sheet.value?.dex || {});
const progress = computed(() =>
  Object.values(entries.value).filter((x) => x.state),
);
const tabs = {
  dex: "Pokémon",
  moves: "Golpes",
  abilities: "Habilidades",
  items: "Itens",
};
const dict = {
  move: "moves",
  item: "items",
  ability: "abilities",
  especie: "dex",
};
const table = computed(() => db.value[dict[page.value]] || {});
const s = computed(() => table.value[param.value]),
  selected = ref(+sub.value || s.value?.forms?.[0]?.id);
const speciesPage = page.value === "especie";
const chosen = computed(() =>
  speciesPage && s.value ? form(s.value.id, selected.value) : null,
);
const data = ref(),
  learn = ref([]),
  failure = ref(false),
  compat = ref(),
  shiny = ref(false),
  description = ref(),
  section = ref("Visão geral"),
  ver = ref(version.value),
  method = ref(0),
  category = ref(0),
  type = ref(0),
  query = ref(""),
  note = ref(entries.value[param.value]?.note || "");
const basicTypes = types.slice(1, 19);
const sections = [
  "Visão geral",
  "Dados",
  "Tipos",
  "Golpes",
  "Evoluções e formas",
];
const activeFilters = computed(
  () =>
    Object.keys(defaults()).filter(
      (k) => !["limit", "q"].includes(k) && defaults()[k] !== f[k],
    ).length,
);
async function fetchPage() {
  if (page.value === "dex") return;
  failure.value = false;
  try {
    if (listing) {
      if (f.move) compat.value = await load("compat");
      return;
    }
    if (!s.value) return;
    const d = await detail(
      speciesPage ? "species" : page.value,
      s.value.id,
      speciesPage ? 25 : 60,
    );
    data.value = d;
    description.value = Object.keys(d.flavor).at(-1);
    if (chosen.value) await getMoves();
  } catch {
    failure.value = true;
  }
}
async function getMoves() {
  const pid = chosen.value.pid;
  learn.value = [];
  try {
    const set = await detail("learn", pid, 12);
    if (chosen.value.pid !== pid) return;
    learn.value = set || [];
    const versions = [...new Set(learn.value.map((x) => x[0]))];
    ver.value = versions.includes(version.value)
      ? version.value
      : versions.at(-1) || 0;
  } catch {
    failure.value = true;
  }
}
fetchPage();
watch(() => f.move, fetchPage);
watch(
  () => [f.q, f.kind, f.personal, activeFilters.value],
  () => (f.limit = 30),
);
const results = computed(() => {
  const q = f.q;
  return species.value.filter((x) => {
    const d = entries.value[x.id];
    if (!permitted(x) || (personal.value && !d?.state && !d?.favorite))
      return false;
    if (
      !match(x, q) &&
      !sheet.value?.team.some(
        (m) => m.sid === x.id && norm(m.nick).includes(norm(q)),
      )
    )
      return false;
    if (
      (f.gen && x.gen !== f.gen) ||
      (f.fav && !d?.favorite) ||
      (f.special && !x[f.special]) ||
      (f.state >= 0 && (d?.state || 0) !== f.state) ||
      (f.evo && !x.evo.some((r) => r.evolution_trigger_id === f.evo))
    )
      return false;
    return x.forms.some(
      (a) =>
        (!f.type || a.types.includes(f.type)) &&
        (!f.second || a.types.includes(f.second)) &&
        (!f.ability || a.abilities.some((b) => b[0] === f.ability)) &&
        (!f.move || compat.value?.[f.move]?.includes(a.pid)) &&
        (!f.form || norm(a.slug).includes(norm(f.form))),
    );
  });
});
function other(kind) {
  return Object.values(db.value[kind]).filter(
    (x) =>
      match(x, f.q) ||
      (kind === "items" && norm(itemName(x)).includes(norm(f.q))),
  );
}
const list = computed(() => (f.kind === "dex" ? results.value : other(f.kind)));
const activeLabels = computed(() =>
  [
    f.gen && regions[f.gen],
    types[f.type],
    types[f.second],
    f.form,
    db.value.abilities[f.ability]?.name,
    db.value.moves[f.move]?.name,
    f.evo && pretty(db.value.triggers[f.evo]),
    f.special === "myth" ? "Mítico" : f.special === "legend" ? "Lendário" : "",
    states[f.state],
    f.fav && "Favoritos",
  ].filter(Boolean),
);
const extraItems = computed(() =>
  page.value === "item"
    ? species.value.filter(
        (x) =>
          permitted(x) &&
          x.evo.some(
            (r) =>
              r.trigger_item_id === s.value.id || r.held_item_id === s.value.id,
          ),
      )
    : [],
);
const link = (k, id) =>
  "#" + Object.keys(dict).find((key) => dict[key] === k) + "/" + id;
const matchedForm = (x) =>
  x.forms.find((a) => norm(a.slug).includes(norm(f.form || f.q))) || x.forms[0];
const moveRows = computed(() =>
  learn.value
    .filter(([v, i, h]) => {
      const m = db.value.moves[i];
      return (
        (!ver.value || v === ver.value) &&
        (!method.value || h === method.value) &&
        (!category.value || m.cat === category.value) &&
        (!type.value || type.value === m.type) &&
        match(m, query.value)
      );
    })
    .sort((a, b) => a[2] - b[2] || a[3] - b[3]),
);
const compatible = computed(() =>
  allForms.value.filter(
    (a) =>
      permitted(db.value.dex[a.sid]) &&
      (page.value === "move"
        ? data.value.compatible.includes(a.pid)
        : page.value === "ability"
          ? a.abilities.some((b) => b[0] === s.value.id)
          : a.req.some((r) => r.trigger_item_id === s.value.id) ||
            norm(a.stone) === norm(s.value.name)),
  ),
);
const family = computed(() =>
  species.value.filter((x) => x.chain === s.value.chain && permitted(x)),
);
function favorite(id) {
  if (!sheet.value) return go("criar");
  const d = record(sheet.value, id);
  d.favorite = !d.favorite;
  save();
}
function setNote() {
  record(sheet.value, s.value.id).note = note.value;
  save();
}
function findMove(id) {
  Object.assign(f, defaults(), {
    kind: "dex",
    personal: false,
    open: true,
    move: id,
  });
  go("pokedex");
}
function openForm(id) {
  location.replace("#especie/" + s.value.id + "/" + id);
}
</script>
<template>
  <div v-if="listing || page === 'dex'" class="row">
    <a
      v-for="(label, path) in {
        pokedex: 'Pokédex',
        'dex/itens': 'Dex de Itens',
        'dex/habilidades': 'Dex de Habilidades',
        'dex/brilhantes': 'Dex de Brilhantes',
      }"
      :key="path"
      :href="'#' + path"
      class="btn"
      :class="{ primary: path === (listing ? 'pokedex' : 'dex/' + param) }"
      @click="path === 'pokedex' && (f.kind = 'dex')"
      >{{ label }}</a
    >
  </div>
  <FieldDex
    v-if="
      page === 'dex' && ['itens', 'habilidades', 'brilhantes'].includes(param)
    "
    :kind="param"
    :guest="guest"
  />
  <template v-else-if="listing">
    <div class="heading">
      <div>
        <small class="eyebrow">Enciclopédia</small>
        <h1>Pokédex</h1>
      </div>
      <div v-if="!guest" class="tabs">
        <button :class="{ selected: !personal }" @click="f.personal = false">
          Nacional</button
        ><button
          :class="{ selected: personal }"
          @click="sheet ? ((f.personal = true), (f.kind = 'dex')) : go('criar')"
        >
          Minha Pokédex
        </button>
      </div>
    </div>
    <div class="card stack filters">
      <div class="row spread">
        <label class="search"
          ><Search /><input
            v-model="f.q"
            type="search"
            aria-label="Buscar na Pokédex"
            placeholder="Nome, número, golpe, habilidade ou item" /></label
        ><button
          v-if="f.kind === 'dex'"
          @click="f.open = !f.open"
          :aria-expanded="f.open"
        >
          <SlidersHorizontal />Filtros {{ activeFilters || "" }}
        </button>
      </div>
      <div class="row" v-if="!personal">
        <button
          v-for="(label, k) in tabs"
          :key="k"
          class="chip"
          :class="{ selected: f.kind === k }"
          @click="f.kind = k"
        >
          {{ label }}</button><a href="#pokedex/mecanicas" v-if="!param"
          >Mecânicas especiais</a
        ><a href="#pokedex" v-else>Voltar</a>
      </div>
      <div class="fields" v-if="f.open && f.kind === 'dex'">
        <label
          >Geração e região<select v-model="f.gen">
            <option :value="0">Todas</option>
            <option v-for="i in 9" :key="i" :value="i">
              {{ i }} · {{ regions[i] }}
            </option>
          </select></label
        >
        <label v-for="(k, i) in ['type', 'second']" :key="k"
          >Tipo {{ i + 1
          }}<select v-model="f[k]">
            <option :value="0">Qualquer</option>
            <option v-for="(n, t) in basicTypes" :key="t" :value="t + 1">
              {{ n }}
            </option>
          </select></label
        >
        <label
          >Forma<input v-model="f.form" placeholder="Alola, Mega, Galar…"
        /></label>
        <label v-for="(k, i) in ['ability', 'move']" :key="k"
          >{{ i ? "Golpe" : "Habilidade"
          }}<select v-model="f[k]">
            <option :value="0">Qualquer</option>
            <option
              v-for="a in db[i ? 'moves' : 'abilities']"
              :key="a.id"
              :value="a.id"
            >
              {{ a.name }}
            </option>
          </select></label
        >
        <label
          >Evolução<select v-model="f.evo">
            <option :value="0">Qualquer</option>
            <option v-for="(t, id) in db.triggers" :key="id" :value="+id">
              {{ pretty(t) }}
            </option>
          </select></label
        >
        <label
          >Categoria<select v-model="f.special">
            <option value="">Todas</option>
            <option value="legend">Lendário</option>
            <option value="myth">Mítico</option>
          </select></label
        >
        <label
          >Situação<select v-model="f.state">
            <option :value="-1">Todas</option>
            <option v-for="(t, i) in states" :key="i" :value="i">
              {{ t }}
            </option>
          </select></label
        ><label class="check"
          ><input type="checkbox" v-model="f.fav" />Favoritos</label
        >
      </div>
      <div v-if="activeLabels.length && f.kind === 'dex'" class="row">
        <span class="tag" v-for="(a, i) in activeLabels" :key="i">{{ a }}</span>
      </div>
      <div class="row" v-if="sheet">
        <span>{{ progress.length }} vistas / 1.025</span><span>·</span
        ><span
          >{{ progress.filter((d) => d.state === 2).length }} capturadas /
          1.025</span
        >
      </div>
    </div>
    <div v-if="param === 'mecanicas'" class="card stack">
      <h2>Mecânicas especiais</h2>
      <div v-for="(p, i) in powers" :key="p">
        <b
          >{{ p }} ·
          {{
            guest
              ? "Consulta"
              : app.config.powers.includes(p)
                ? "Permitida"
                : "Desativada na mesa"
          }}</b
        >
        <p>{{ info[i] }}</p>
      </div>
    </div>
    <div class="row" v-if="f.q && f.kind === 'dex' && !personal">
      <template v-for="k in ['moves', 'abilities', 'items']" :key="k"
        ><a
          class="btn"
          v-for="x in other(k).slice(0, 2)"
          :key="x.id"
          :href="link(k, x.id)"
          >{{ tabs[k] }} · {{ x.name }}</a
        ></template
      >
    </div>
    <div class="heading">
      <h2>{{ list.length.toLocaleString("pt-BR") }} {{ tabs[f.kind] }}</h2>
      <button v-if="activeFilters || f.q" @click="Object.assign(f, defaults())">
        Limpar
      </button>
    </div>
    <button v-if="failure" @click="fetchPage">
      Falha na consulta · Tentar novamente
    </button>
    <p v-if="!list.length">
      {{
        personal
          ? "Nenhum registro encontrado nesta ficha."
          : "Nenhum resultado. Tente outro nome ou limpe os filtros."
      }}
    </p>
    <div v-if="f.kind === 'dex'" class="dexgrid">
      <a
        class="card tile"
        v-for="x in list.slice(0, f.limit)"
        :key="x.id"
        :href="'#especie/' + x.id + '/' + matchedForm(x).id"
      >
        <small>{{ num(x.id) }} <Star v-if="entries[x.id]?.favorite" /></small
        ><Art :f="matchedForm(x)" />
        <h3>{{ x.name }}</h3>
        <Tags :list="matchedForm(x).types" /><small
          :class="{ good: entries[x.id]?.state }"
          >{{ states[entries[x.id]?.state || 0] }}</small
        ></a
      >
    </div>
    <div v-else class="card">
      <a
        class="line"
        v-for="x in list.slice(0, f.limit)"
        :key="x.id"
        :href="link(f.kind, x.id)"
        ><Art v-if="f.kind === 'items'" :f="x" />{{ x.name }}
        <Tags v-if="x.type" :list="[x.type]" /><ChevronRight
      /></a>
    </div>
    <button v-if="list.length > f.limit" @click="f.limit += 30">
      Mostrar mais 30
    </button>
    <small
      >Referência independente · Pokémon © The Pokémon Company · Dados e
      ilustrações via PokéAPI, complemento Pokémon Showdown.
      <a href="./data/report.md">Cobertura</a> ·
      <a href="./data/POKEAPI-LICENSE.md">Créditos e licença</a></small
    >
  </template>
  <template v-else>
    <div class="heading">
      <button @click="back('pokedex')"><ArrowLeft /> Voltar</button
      ><small>Referência · textos originais em inglês</small>
    </div>
    <p v-if="!s || (speciesPage && !permitted(s))">Registro indisponível.</p>
    <button v-else-if="failure" @click="fetchPage">
      Falha ao carregar · Tentar novamente
    </button>
    <p v-else-if="!data">Carregando dados…</p>
    <template v-else>
      <div v-if="speciesPage" class="card overview">
        <Art :f="chosen" :shiny="shiny" />
        <div class="stack">
          <small
            >{{ num(s.id) }} · Geração {{ s.gen }} · {{ regions[s.gen] }} ·
            {{ data.genus }}</small
          >
          <div class="row">
            <h1>{{ s.name }}</h1>
            <button
              v-if="sheet"
              @click="favorite(s.id)"
              aria-label="Favorito"
              :aria-pressed="!!entries[s.id]?.favorite"
            >
              <Star :fill="entries[s.id]?.favorite ? 'currentColor' : 'none'" />
            </button>
          </div>
          <Tags :list="chosen.types" />
          <div class="row">
            <select
              v-if="s.forms.length > 1"
              aria-label="Forma"
              :value="chosen.id"
              @change="openForm($event.target.value)"
            >
              <option v-for="a in s.forms" :key="a.id" :value="a.id">
                {{ a.name }} · {{ a.slug }}
              </option></select
            ><label v-if="chosen.shiny" class="check"
              ><input type="checkbox" v-model="shiny" />Shiny</label
            >
          </div>
          <small v-if="!(shiny ? chosen.shiny : chosen.art)"
            >Arte indisponível para esta forma</small
          >
          <div class="row" v-if="!guest">
            <a
              class="btn primary"
              :href="
                sheet
                  ? '#adicionar/' + s.id + '/' + chosen.id
                  : '#criar/' + s.id + '/' + chosen.id
              "
              ><Plus />Adicionar à ficha</a
            ><button
              v-if="
                shiny && !entries[s.id]?.brilliant?.forms.includes(chosen.id)
              "
              @click="mark"
            >
              Registrar brilhante</button
            ><button
              v-else-if="!entries[s.id]?.state"
              @click="seen(s.id, 1, chosen.id)"
            >
              Registrar avistamento</button
            ><button
              v-else-if="!entries[s.id].forms.includes(chosen.id)"
              @click="seen(s.id, 1, chosen.id)"
            >
              Registrar forma</button
            ><span v-else>{{ states[entries[s.id].state] }}</span>
          </div>
        </div>
      </div>
      <div v-else class="card stack">
        <div class="row">
          <Art v-if="page === 'item'" :f="s" />
          <h1>{{ page === "item" ? itemName(s) : s.name }}</h1>
          <small>{{ s.slug }}</small>
        </div>
        <template v-if="page === 'move'"
          ><Tags :list="[s.type]" />
          <p>
            {{ cats[s.cat] }} · Geração {{ s.gen }} ·
            {{ pretty(db.targets[s.target]) }}
          </p>
          <p>
            Poder
            {{
              s.power !== ""
                ? s.power
                : s.cat === 1
                  ? "—"
                  : "variável / sem dado"
            }}
            · Precisão {{ s.acc !== "" ? s.acc + "%" : "—" }} · PP
            {{ s.pp !== "" ? s.pp : "—" }} · Prioridade {{ s.priority }} ·
            Contato {{ s.contact ? "Sim" : "Não" }} · Chance
            {{ s.chance !== "" ? s.chance + "%" : "—" }}
          </p>
          <p v-if="s.z">
            Z · {{ s.z.basePower || s.z.effect || s.z.boost || "Status" }}
          </p>
          <p v-if="s.max">Max · {{ s.max.basePower || "—" }}</p>
          <button @click="findMove(s.id)">
            Filtrar espécies por este golpe
          </button></template
        >
        <template v-if="page === 'item'"
          ><p>
            {{ pocket(s) }} · {{ pretty(db.cats[s.category]?.identifier) }} ·
            {{ s.price ? "₽ " + s.price : "Preço não informado" }} ·
            <span v-if="sheet"
              >{{ quantities(sheet, s.id).total }} na Bolsa ·
              {{ quantities(sheet, s.id).equipped.length }} equipados</span
            >
          </p>
          <p>
            {{ s.flags.map((k) => uses[k] || pretty(db.flags[k])).join(" · ") }}
            {{ s.flags.includes(2) ? "" : " · Consumo não indicado" }}
          </p>
          <template v-if="sheet">
            <a
              v-for="m in quantities(sheet, s.id).equipped"
              :key="m.id"
              :href="'#companheiro/' + m.id"
              >Equipado em {{ nameOf(m) }}</a
            >
            <p
              v-for="x in view?.entries.filter(
                (x) => x.kind === 'Loja' && x.sku === s.id,
              )"
              :key="x.id"
            >
              Loja · {{ x.title }} · ₽ {{ x.price }}
            </p></template
          >
          <p v-if="data.machines.length">Máquinas compatíveis</p>
          <p v-if="s.z">{{ s.z.text }}</p>
          <a v-for="[v, m] in data.machines" :key="v" :href="'#move/' + m"
            >{{ pretty(db.groups[v]) }} · {{ db.moves[m]?.name }}</a
          ><a v-if="sheet" class="btn primary" :href="'#bolsa/itens/' + s.id"
            >Abrir na Bolsa</a
          ></template
        >
        <template v-if="page === 'ability'"
          ><p>Geração {{ s.gen }} · {{ effect(s.id) }}</p>
          <template v-if="sheet"
            ><h3>Meus Pokémon com esta habilidade</h3>
            <a
              v-for="m in sheet.team.filter((m) => m.ability === s.id)"
              :key="m.id"
              :href="'#companheiro/' + m.id"
              >{{ nameOf(m) }}</a
            >
            <p v-if="!sheet.team.some((m) => m.ability === s.id)">
              Nenhum exemplar com esta habilidade ativa.
            </p></template
          ></template
        >
        <details v-if="data.prices?.length">
          <summary>Preços por versão</summary>
          <p v-for="([v, k, b, sell], i) in data.prices" :key="i">
            {{ pretty(db.groups[v]) }} · {{ pretty(db.currencies[k]) }} · Compra
            {{ b === "" ? "—" : b }} · Venda {{ sell === "" ? "—" : sell }}
          </p>
        </details>
        <details v-if="data.changes?.length">
          <summary>Alterações por versão · valores anteriores</summary>
          <p v-for="([v, h], i) in data.changes" :key="i">
            Antes de {{ pretty(db.groups[v]) }} ·
            {{
              typeof h === "string"
                ? h
                : Object.entries(h)
                    .map(([k, n]) => k + " " + n)
                    .join(" · ")
            }}
          </p>
        </details>
        <p v-if="data.flags?.length">
          Propriedades ·
          {{ data.flags.map((i) => pretty(db.moveFlags[i])).join(" · ") }}
        </p>
        <a v-for="x in extraItems" :key="x.id" :href="'#especie/' + x.id"
          >Evolução · {{ x.name }}</a
        >
        <p class="wrap">
          {{
            (data.effect || data.summary || "").replaceAll(
              "$effect_chance",
              s.chance || "—",
            )
          }}
        </p>
      </div>
      <div class="tabs" v-if="speciesPage">
        <button
          v-for="t in sections"
          :class="{ selected: section === t }"
          :key="t"
          @click="section = t"
        >
          {{ t }}
        </button>
      </div>
      <div class="card stack" v-if="section === sections[0]">
        <template v-if="chosen"
          ><h2>Visão geral</h2>
          <p v-for="(r, i) in chosen.req" :key="i">
            Condição ·
            {{
              db.items[r.trigger_item_id]?.name ||
              db.abilities[r.trigger_ability_id]?.name ||
              db.moves[r.trigger_move_id]?.name ||
              (r.form_trigger_id === 5
                ? "Fator Gigantamax"
                : "Verificar com o mestre")
            }}
          </p>
          <p>
            {{ chosen.height / 10 }} m · {{ chosen.weight / 10 }} kg · Habitat
            {{ pretty(db.habitats[data.habitat]) }}
          </p></template
        >
        <label v-if="description"
          >Descrição por versão · EN<select v-model="description">
            <option v-for="(_, v) in data.flavor" :key="v" :value="v">
              {{ pretty((speciesPage ? db.versions : db.groups)[v]) }}
            </option>
          </select></label
        >
        <p>
          {{ data.flavor[description] || "Descrição por versão indisponível." }}
        </p>
        <template v-if="chosen">
          <details>
            <summary>Locais de encontro</summary>
            <p v-if="!data.places[chosen.pid]?.length">
              Sem locais documentados.
            </p>
            <p v-for="[v, l] in data.places[chosen.pid]" :key="v + '-' + l">
              {{ pretty(db.versions[v]) }} · {{ pretty(db.locations[l]) }}
            </p>
          </details>
          <details v-if="sheet">
            <summary>Minha Pokédex</summary>
            <p>
              Primeiro encontro · {{ entries[s.id]?.date || "—" }} ·
              {{ entries[s.id]?.forms.length || 0 }} formas
            </p>
            <a
              class="line"
              v-for="m in sheet.team.filter((x) => x.sid === s.id)"
              :key="m.id"
              :href="'#companheiro/' + m.id"
              >{{ m.nick || s.name }} · Nv. {{ m.level }} ·
              {{ m.box || "Equipe" }}</a
            ><textarea v-model="note" aria-label="Notas da espécie" /><button
              @click="setNote"
            >
              Salvar notas
            </button>
          </details>
        </template>
        <details v-else>
          <summary>
            Compatibilidades registradas · {{ compatible.length }}
          </summary>
          <a
            class="line"
            v-for="a in compatible"
            :key="a.id"
            :href="'#especie/' + a.sid + '/' + a.id"
            >{{ a.name }}
            {{
              page === "ability" && a.abilities.find((b) => b[0] === s.id)?.[1]
                ? "· Oculta"
                : page === "ability"
                  ? "· Comum"
                  : ""
            }}</a
          >
        </details>
      </div>
      <div v-if="section === sections[1]" class="card stack">
        <h2>Atributos base · {{ chosen.stats.reduce((a, b) => a + b, 0) }}</h2>
        <div class="bar" v-for="(b, i) in chosen.stats" :key="i">
          {{ stats[i] }}<progress :value="b" max="255" />{{ b }}
          <small>+{{ chosen.ev[i] }} EV</small>
        </div>
        <h3>Habilidades</h3>
        <p v-if="!chosen.abilities.length">
          Sem habilidade documentada para esta forma.
        </p>
        <div v-for="[id, h] in chosen.abilities" :key="id">
          <a :href="'#ability/' + id"
            >{{ db.abilities[id]?.name }} {{ h ? "· Oculta" : "" }}</a
          >
          <p>{{ db.abilities[id]?.summary }}</p>
        </div>
        <p>
          Captura {{ data.rate }} · EXP base {{ chosen.xp || "—" }} ·
          {{ pretty(db.growth[data.growth]) }} · Amizade {{ data.friend }}
        </p>
        <p>
          {{
            data.gender === -1
              ? "Sem gênero"
              : data.gender * 12.5 +
                "% fêmea · " +
                (100 - data.gender * 12.5) +
                "% macho"
          }}
          · Ovos {{ data.eggs.map((i) => pretty(db.eggs[i])).join(", ") }} ·
          {{ data.hatch }} ciclos
        </p>
        <details>
          <summary>Itens carregados</summary>
          <p v-if="!data.held[chosen.pid]?.length">Sem registros.</p>
          <a
            class="line"
            v-for="[v, i, n] in data.held[chosen.pid]"
            :key="v + '-' + i"
            :href="'#item/' + i"
            >{{ db.items[i]?.name }} · {{ pretty(db.versions[v]) }} ·
            {{ n }}%</a
          >
        </details>
      </div>
      <div v-if="section === sections[2]" class="card stack">
        <h2>Dano recebido</h2>
        <p>Tabela moderna, sem efeitos de habilidades, clima ou itens.</p>
        <div class="row">
          <span v-for="(t, i) in basicTypes" :key="i"
            ><Tags :list="[i + 1]" /> ×{{
              factor(db.chart, i + 1, chosen.types)
            }}</span
          >
        </div>
        <details>
          <summary>Tabela de tipos · ataque → defesa</summary>
          <div v-for="(t, i) in basicTypes" :key="t">
            <b>{{ t }}</b>
            <p>
              {{
                basicTypes
                  .map((n, j) => [n, factor(db.chart, i + 1, [j + 1])])
                  .filter((a) => a[1] !== 1)
                  .map((a) => a.join(" ×"))
                  .join(" · ")
              }}
            </p>
          </div>
        </details>
      </div>
      <div v-if="section === sections[3]" class="card stack">
        <div class="fields">
          <label
            >Versão<select v-model="ver" aria-label="Versão">
              <option :value="0">Todas</option>
              <option
                v-for="v in [...new Set(learn.map((x) => x[0]))]"
                :key="v"
                :value="v"
              >
                {{ pretty(db.groups[v]) }}
              </option>
            </select></label
          ><label
            >Método<select v-model="method">
              <option :value="0">Todos</option>
              <option
                v-for="(t, i) in methods.slice(1)"
                :key="t"
                :value="i + 1"
              >
                {{ t }}
              </option>
            </select></label
          ><label
            >Tipo<select v-model="type">
              <option :value="0">Todos</option>
              <option v-for="(t, i) in basicTypes" :key="t" :value="i + 1">
                {{ t }}
              </option>
            </select></label
          ><label
            >Categoria<select v-model="category">
              <option :value="0">Todas</option>
              <option v-for="(t, i) in cats.slice(1)" :key="t" :value="i + 1">
                {{ t }}
              </option>
            </select></label
          >
        </div>
        <input
          placeholder="Buscar golpe"
          aria-label="Buscar golpe"
          v-model="query"
        />
        <p v-if="!learn.length">
          Sem aprendizado próprio documentado para esta forma. Consulte a forma
          base.
        </p>
        <small v-else-if="ver !== version"
          >Mostrando {{ pretty(db.groups[ver]) }}. A versão da mesa é
          {{ pretty(db.groups[version]) }}.</small
        ><small>{{ moveRows.length }} registros de aprendizado</small
        ><a
          class="line"
          v-for="([v, i, h, l, tm], j) in moveRows"
          :key="j"
          :href="'#move/' + i"
          ><span
            >{{ db.moves[i]?.name
            }}<small
              >{{ h === 1 && !l && s.prev ? "Evolução / nível 0" : methods[h] }}
              {{ l ? "Nv. " + l : "" }} {{ db.items[tm]?.name }} ·
              {{ pretty(db.groups[v]) }}</small
            ></span
          ><Tags :list="[db.moves[i]?.type]" /> {{ cats[db.moves[i]?.cat] }}</a
        >
      </div>
      <div v-if="section === sections[4]" class="card stack">
        <h2>Linha evolutiva</h2>
        <div v-for="x in family" :key="x.id">
          <a class="row" :href="'#especie/' + x.id"
            ><Art :f="x.forms[0]" />{{
              x.prev ? db.dex[x.prev].name + " → " : ""
            }}{{ x.name }}</a
          ><small v-for="(r, i) in x.evo" :key="i"
            >{{ requirements(r) }} ·
            {{ pretty(db.groups[r.version_group_id]) }}</small
          >
        </div>
        <h2>Formas</h2>
        <button
          class="line"
          v-for="a in s.forms"
          :key="a.id"
          @click="openForm(a.id)"
        >
          <Art :f="a" />{{ a.name }} {{ a.stone || a.move || ""
          }}<Tags :list="a.types" /><small>{{ a.stats.join(" / ") }}</small>
        </button>
      </div>
    </template></template
  >
</template>
