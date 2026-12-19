<script setup>
import { persist, retrieve } from "./archive";
import { prepare } from "./partners";
import Gallery from "./Gallery.vue";
import Kits from "./Kits.vue";
import Preview from "./Preview.vue";
import { regions } from "./state";
import { ref, watch, computed } from "vue";
import {
  Contact,
  Plus,
  Pencil,
  Printer,
  ArrowRight,
  MapPin,
} from "@lucide/vue";
import {
  app,
  db,
  sheet,
  gm,
  scope,
  clone,
  select,
  page,
  param,
  sub,
  permitted,
  national,
  form,
  current,
  nameOf,
  roster,
  maxHP,
  save,
  fail,
  cloud,
  notify,
  active,
} from "./state";
import { blank, receive, item } from "./model";
import Picker from "./Picker.vue";
const edit = page.value === "editar" && !!sheet.value,
  show = page.value === "ficha" && !!sheet.value;
const key = "astral:draft:" + scope() + ":" + (edit ? sheet.value.id : "new");
const storage = cloud.value ? sessionStorage : localStorage;
const base = edit
  ? clone(sheet.value)
  : { ...blank(), sid: 0, nick: "", level: 5, initial: 17, qty: 0 };
const draft = ref(base),
  step = ref(1),
  done = ref(false);
if (
  !edit &&
  page.value === "criar" &&
  db.value.dex[param.value] &&
  permitted(db.value.dex[param.value])
) {
  draft.value.sid = Number(param.value);
  draft.value.initialForm = Number(sub.value) || 0;
}
const labels = ["Identidade", "História", "Jornada", "Revisão"];
const more = {
  last: "Sobrenome",
  alias: "Apelido",
  birthday: "Aniversário",
  height: "Altura",
  weight: "Peso",
  gender: "Gênero",
  outfit: "Vestuário",
  hometown: "Cidade natal",
};
const idea = ref(""),
  furthest = ref(edit ? 4 : 1),
  reselect = ref(!draft.value.sid),
  topic = ref("bio");
const questions = {
  bio: "Como começou a jornada?",
  goals: "O que deseja encontrar em Astral?",
  links: "Quem ficou para trás?",
  secret: "Visível apenas na sua ficha privada",
  fears: "O que faria você voltar para casa?",
};
function inspire() {
  const list = {
    personality: [
      "Prefiro escutar antes de agir.",
      "Sempre tento aliviar a tensão com uma piada.",
    ],
    goals: [
      "Quero catalogar as trilhas entre as três regiões.",
      "Sonho disputar a Liga Star ao lado de meu parceiro.",
    ],
    fears: [
      "Temo abandonar quem confiou em mim.",
      "Tempestades me fazem perder o rumo.",
    ],
  }[topic.value] || [
    "Uma carta sem remetente trouxe meu personagem a Eylinni.",
    "Meu primeiro parceiro encontrou uma pista entre as ruínas de Kredade.",
    "Uma luz estranha apareceu sobre Sindakura na noite da partida.",
  ];
  idea.value = list[Math.floor(Math.random() * list.length)];
}
const identity = {
  age: "Idade",
  pronouns: "Pronomes",
  region: "Região",
  city: "Cidade",
  job: "Profissão",
  appearance: "Aparência",
};
const history = {
  bio: "Biografia",
  personality: "Personalidade",
  goals: "Objetivos",
  fears: "Medos",
  links: "Relações",
  skills: "Atributos e perícias",
  notes: "Anotações privadas",
  secret: "Segredos do personagem",
};
const custom = computed(() =>
  app.config.fields
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x && !["__proto__", "constructor", "prototype"].includes(x)),
);
const partner = computed(() =>
  sheet.value?.team.find((m) => m.id === sheet.value.partner),
);
const locked = ref(false),
  draftState = ref(""),
  loading = ref(false);
let revision = 0;
if (!show && storage[key]) {
  loading.value = true;
  retrieve(storage[key])
    .then((v) => {
      if (page.value === "criar" && param.value && draft.value.sid) {
        v.sid = draft.value.sid;
        v.initialForm = draft.value.initialForm;
      }
      draft.value = v;
      step.value = furthest.value = v.draftStep || 1;
      loading.value = false;
    })
    .catch(fail);
}
watch(step, (n) => {
  furthest.value = Math.max(furthest.value, n);
  draft.value.draftStep = n;
});
watch(
  draft,
  async () => {
    if (show || done.value) return;
    const r = ++revision;
    try {
      const raw = await persist(draft.value);
      if (r !== revision || done.value) return;
      storage[key] = raw;
      draftState.value = "Rascunho salvo";
    } catch {
      draftState.value = "Falha ao salvar rascunho";
    }
  },
  { deep: true },
);
function print() {
  const details = document.querySelector(".profile .biography");
  const opened = details.open;
  details.open = true;
  window.print();
  details.open = opened;
}
async function submit() {
  if (!draft.value.name.trim()) return notify("Informe o nome do personagem.");
  if (step.value < 4) {
    if (step.value === 2) reselect.value = !draft.value.sid;
    step.value++;
    window.scrollTo(0, 0);
    return;
  }
  if (locked.value) return;
  locked.value = true;
  try {
    const s = clone(draft.value);
    delete s.draftStep;
    if (edit) {
      if (sheet.value.rev !== s.rev)
        throw Error("A ficha mudou. Confira o rascunho antes de salvar.");
      for (const k of [
        "name",
        "gallery",
        "source",
        "main",
        "square",
        ...Object.keys(more),
        "photo",
        "badges",
        "extra",
        ...Object.keys(identity),
        ...Object.keys(history),
      ])
        sheet.value[k] = s[k];
    } else {
      if (s.sid)
        receive(
          s,
          await prepare(s.sid, s.initialForm, s.nick, s.level),
          "Parceiro inicial",
        );
      if (s.qty > 0 && (gm.value || app.config.allowStart))
        item(s, s.initial, +s.qty, "Inventário inicial");
      if (app.sheets.some((t) => t.id === s.id))
        throw Error("A ficha já existe.");
      app.sheets.push(s);
      active.value = s.id;
    }
    done.value = true;
    if (await save()) storage.removeItem(key);
    else {
      done.value = false;
      return;
    }
    select(s.id);
  } catch (e) {
    fail(e);
  } finally {
    locked.value = false;
  }
}
</script>
<template>
  <template v-if="show">
    <div class="heading sheetTitle">
      <div>
        <small class="eyebrow">{{ app.config.title }}</small>
        <h1>Ficha do treinador</h1>
      </div>
      <div class="row">
        <button aria-label="Imprimir ficha" @click="print"><Printer /></button
        ><a class="btn primary" href="#editar"><Pencil />Editar ficha</a>
      </div>
    </div>
    <div class="summary">
      <div class="card profile">
        <div class="portrait" :class="{ square: sheet.square }">
          <img v-if="sheet.photo" :src="sheet.photo" alt="Retrato" /><Contact
            v-else
          />
        </div>
        <h2>{{ sheet.name }} {{ sheet.last }}</h2>
        <img
          v-if="sheet.gallery?.find((a) => a.id === sheet.main)"
          class="whole"
          :src="sheet.gallery.find((a) => a.id === sheet.main).src"
          alt="Aparência principal"
        />
        <Gallery :s="sheet" />
        <p v-if="sheet.age || sheet.pronouns || sheet.job">
          {{
            [sheet.age, sheet.pronouns, sheet.job].filter(Boolean).join(" · ")
          }}
        </p>
        <p v-if="sheet.city || sheet.region">
          <MapPin /> {{ [sheet.city, sheet.region].filter(Boolean).join(", ") }}
        </p>
        <dl>
          <dt>Parceiro</dt>
          <dd>
            <a v-if="partner" :href="'#companheiro/' + partner.id">{{
              nameOf(partner)
            }}</a><span v-else>A escolher</span>
          </dd>
          <dt>Saldo</dt>
          <dd>₽ {{ sheet.balance }}</dd>
          <dt>Insígnias</dt>
          <dd>
            {{
              sheet.honors?.Insígnia?.join(", ") || sheet.badges || "Nenhuma"
            }}
          </dd>
        </dl>
        <details class="biography">
          <summary>História e detalhes</summary>
          <div
            v-for="(label, k) in { ...identity, ...more, ...history }"
            :key="k"
            :class="{ private: ['notes', 'secret'].includes(k) }"
          >
            <template v-if="sheet[k]"
              ><b>{{ label }}</b>
              <p class="wrap">{{ sheet[k] }}</p></template
            >
          </div>
          <p v-for="(v, k) in sheet.extra" :key="k">{{ k }} · {{ v }}</p>
        </details>
        <a class="btn" href="#campanha/passaporte">Passaporte Astral</a
        ><a class="btn" href="#criar"><Plus />Criar ficha</a>
      </div>
      <div>
        <div class="heading">
          <h2>
            Minha equipe <small>{{ roster.length }} / 6</small>
          </h2>
          <a href="#equipe">Gerenciar <ArrowRight /></a>
        </div>
        <div class="slots">
          <template v-for="n in 6" :key="n"
            ><template v-if="roster[n - 1]"
              ><a
                :href="'#companheiro/' + roster[n - 1].id"
                class="card mon"
                v-for="m in [roster[n - 1]]"
                :key="m.id"
                ><Art :custom="m.art" :f="current(m)" :shiny="m.shiny" />
                <div>
                  <small
                    >Nv. {{ m.level }} ·
                    {{ m.hp ? m.condition : "Desmaio" }}</small
                  >
                  <h3>{{ nameOf(m) }}</h3>
                  <progress :max="maxHP(m)" :value="m.hp"></progress
                  ><small>{{ m.hp }} / {{ maxHP(m) }} HP</small>
                </div></a
              ></template
            ><a v-else class="empty" href="#adicionar"
              ><Plus /> Espaço {{ n }}</a
            ></template
          >
        </div>
        <div class="print">
          <h2>Mochila</h2>
          <p v-for="(n, i) in sheet.bag" :key="i">
            {{ db.items[i]?.name }} × {{ n }}
          </p>
        </div>
      </div>
    </div></template
  >
  <template v-else>
    <div class="heading">
      <div>
        <small class="eyebrow">{{ app.config.title }}</small>
        <h1>{{ edit ? "Editar ficha" : "Criar ficha" }}</h1>
      </div>
      <a v-if="sheet" href="#ficha">Cancelar</a
      ><a v-else href="#pokedex">Ver Pokédex <ArrowRight /></a>
    </div>
    <div :class="{ setup: !edit && step === 1 }">
      <form :inert="loading" class="card wizard stack" @submit.prevent="submit">
        <div class="steps">
          <button
            type="button"
            :disabled="i >= furthest"
            @click="step = i + 1"
            v-for="(l, i) in labels"
            :key="l"
            :class="{ on: step >= i + 1 }"
          >
            {{ i + 1 }} · {{ l }}
          </button>
        </div>
        <template v-if="step === 1">
          <h2>Quem é seu treinador?</h2>
          <p>Use dados do personagem. Só o nome é obrigatório.</p>
          <div class="row">
            <div class="portrait" :class="{ square: draft.square }">
              <img
                v-if="draft.photo"
                :src="draft.photo"
                alt="Retrato"
              /><Contact v-else />
            </div>
            <b>{{ draft.name || "Novo treinador" }}</b>
          </div>
          <Gallery v-model:s="draft" :edit="true" />
          <label
            >Nome do personagem *<input
              required
              v-model.trim="draft.name"
              placeholder="Ex. Yuri"
              maxlength="64"
          /></label>
          <button
            type="button"
            v-if="!edit"
            :disabled="!draft.name.trim()"
            @click="step = 4"
          >
            Criação rápida · revisar agora
          </button>
          <div class="fields">
            <label v-for="(label, k) in identity" :key="k"
              >{{ label
              }}<input
                :list="k === 'region' ? 'regions' : null"
                v-model="draft[k]"
            /></label>
          </div>
          <datalist id="regions">
            <option
              v-for="r in [
                'Astral',
                'Eylinni',
                'Sindakura',
                'Kredade',
                ...regions.slice(1),
                'Outra',
              ]"
              :key="r"
            >
              {{ r }}
            </option>
          </datalist>
          <details>
            <summary>Mais detalhes da identidade</summary>
            <div class="fields">
              <label v-for="(n, k) in more" :key="k"
                >{{ n }}<input v-model="draft[k]"
              /></label>
            </div></details
        ></template>
        <template v-else-if="step === 2"
          ><h2>História</h2>
          <div class="row">
            <label
              >Inspiração<select v-model="topic" @change="idea = ''">
                <option
                  v-for="k in ['bio', 'goals', 'fears', 'personality']"
                  :key="k"
                  :value="k"
                >
                  {{ history[k] }}
                </option>
              </select></label
            ><button type="button" @click="inspire">Inspirar personagem</button>
          </div>
          <div v-if="idea" class="stack">
            <label>Sugestão editável<textarea v-model="idea" /></label>
            <div class="row">
              <button
                type="button"
                @click="
                  draft[topic] = [draft[topic], idea]
                    .filter(Boolean)
                    .join('\n');
                  idea = '';
                "
              >
                Acrescentar sugestão</button
              ><button type="button" @click="idea = ''">Descartar</button>
            </div>
          </div>
          <div class="fields">
            <label v-for="(label, k) in history" :key="k"
              >{{ label
              }}<textarea
                :placeholder="questions[k]"
                v-model="draft[k]"
              /></label
            ><label v-for="k in custom" :key="k"
              >{{ k }}<input v-model="draft.extra[k]"
            /></label></div
        ></template>
        <template v-else-if="step === 3"
          ><template v-if="!edit"
            ><h2>Parceiro inicial</h2>
            <div class="row" v-if="draft.sid">
              <Art :f="form(draft.sid, draft.initialForm)" /><b>{{
                db.dex[draft.sid].name
              }}</b
              ><button type="button" @click="reselect = !reselect">
                Trocar
              </button>
            </div>
            <Picker
              v-if="!draft.sid || reselect"
              @update:model-value="
                draft.initialForm = 0;
                reselect = false;
              "
              v-model="draft.sid"
              hint="Buscar parceiro por nome ou número" />
            <button
              type="button"
              :class="{ selected: !draft.sid }"
              @click="draft.sid = 0"
            >
              Vou encontrar meu parceiro durante a aventura
            </button>
            <div v-if="draft.sid" class="fields">
              <label
                >Apelido de {{ db.dex[draft.sid].name
                }}<input v-model="draft.nick" /></label
              ><label
                >Nível<input
                  type="number"
                  min="1"
                  max="100"
                  required
                  v-model="draft.level"
              /></label>
            </div>
            <template v-if="draft.sid"
              ><label
                >Forma<select
                  :value="form(draft.sid, draft.initialForm).id"
                  @change="draft.initialForm = +$event.target.value"
                >
                  <option
                    v-for="a in db.dex[draft.sid].forms"
                    :key="a.id"
                    :value="a.id"
                  >
                    {{ a.name }}
                  </option>
                </select></label
              ><Preview
                :sid="draft.sid"
                :fid="draft.initialForm"
                :level="draft.level"
            /></template>
            <Kits v-if="gm || app.config.allowStart" v-model:s="draft"
          /></template>
          <label>Insígnias<input v-model="draft.badges" /></label
        ></template>
        <template v-else
          ><h2>Revisar ficha</h2>
          <div class="row">
            <button
              type="button"
              v-for="(n, i) in labels.slice(0, 3)"
              :key="i"
              @click="step = i + 1"
            >
              Editar {{ n.toLowerCase() }}
            </button>
          </div>
          <h3>{{ draft.name }}</h3>
          <img
            v-if="draft.photo"
            class="portrait"
            alt="Retrato"
            :src="draft.photo"
          /><Gallery :s="draft" />
          <p v-for="(n, k) in draft.bag" :key="k">
            {{ db.items[k].name }} × {{ n }}
          </p>
          <div
            v-for="(label, k) in { ...identity, ...more, ...history }"
            :key="k"
          >
            <span v-if="draft[k]">{{ label }} · {{ draft[k] }}</span>
          </div>
          <p v-for="(v, k) in draft.extra" :key="k">{{ k }} · {{ v }}</p>
          <p>
            Saldo · ₽ {{ draft.balance }} · Insígnias ·
            {{ draft.badges || "Nenhuma" }}
          </p>
          <template v-if="!edit"
            ><div class="row" v-if="draft.sid">
              <Art :f="form(draft.sid, draft.initialForm)" />{{
                db.dex[draft.sid].name
              }}
              {{ draft.nick }} · Nv. {{ draft.level }}
            </div>
            <p v-else>Sem parceiro inicial</p>
            <p v-if="draft.qty">
              {{ db.items[draft.initial].name }} × {{ draft.qty }}
            </p></template
          ></template
        >
        <div class="heading">
          <button v-if="step > 1" type="button" @click="step--">Voltar</button
          ><small>{{ draftState }}</small
          ><button class="primary" :disabled="locked">
            {{
              step === 4
                ? edit
                  ? "Salvar ficha"
                  : "Criar e abrir ficha"
                : step === 3
                  ? "Revisar"
                  : "Continuar"
            }}
            <ArrowRight />
          </button>
        </div>
      </form>
      <div v-if="!edit && step === 1 && national" class="card suggestion stack">
        <div>
          <small class="eyebrow">Primeiro encontro</small>
          <h2>Parceiro inicial</h2>
        </div>
        <div class="spotlight"><Art :f="form(draft.sid || 767)" /></div>
        <div class="heading">
          <h2>{{ db.dex[draft.sid || 767].name }}</h2>
          <Tags :list="form(draft.sid || 767).types" />
        </div>
        <div class="starters">
          <button
            v-for="i in [767, 1, 4, 7, 25, 133]"
            :key="i"
            :title="db.dex[i].name"
            :aria-pressed="i === draft.sid"
            @click="draft.sid = i"
          >
            <Art :f="form(i)" />
          </button>
        </div>
        <button @click="draft.sid = draft.sid ? 0 : 767">
          {{ draft.sid ? "Remover escolha" : "Escolher Wimpod" }}
        </button>
        <small
          >Na etapa Jornada você pode buscar qualquer uma das 1.025 espécies ou
          começar sem parceiro.</small
        >
      </div>
    </div></template
  >
</template>
