<script setup>
import { persist, retrieve } from "./archive";
import PartnerPicker from "./PartnerPicker.vue";
import { mine, request, preference, prefKey, summary } from "./requests";
import { terms, correct } from "./admission";
import { decision, formName } from "./eligibility";
import { go } from "./state";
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
  scope,
  clone,
  select,
  page,
  param,
  sub,
  form,
  current,
  nameOf,
  roster,
  maxHP,
  save,
  fail,
  cloud,
  notify,
} from "./state";
import { blank } from "./model";

const edit = page.value === "editar" && !!sheet.value,
  show = page.value === "ficha" && !!sheet.value;
const review =
  page.value === "revisar"
    ? mine.value.find((a) => a.status === correct && a.id === param.value)
    : null;
const choosing = ref(false);
let scroll = 0;
function browse() {
  scroll = scrollY;
  choosing.value = true;
  window.scrollTo(0, 0);
}
function finish(d) {
  if (d) Object.assign(draft.value, d);
  choosing.value = false;
  requestAnimationFrame(() => window.scrollTo(0, scroll));
}
function defer() {
  Object.assign(draft.value, { sid: 0, initialForm: 0, nick: "" });
}
const key =
  "astral:draft:" +
  scope() +
  ":" +
  (edit ? sheet.value.id : review?.id || "new");
const storage = cloud.value ? sessionStorage : localStorage;
const base = edit
  ? clone(sheet.value)
  : review
    ? { ...blank(), ...clone(review.draft) }
    : { ...blank(), sid: 0, nick: "", ...preference() };
const draft = ref(base),
  step = ref(1),
  done = ref(false);
function normalize(v) {
  if (edit || show) return;
  if (!review && param.value && page.value === "criar") {
    v.sid = Number(param.value);
    v.initialForm = sub.value ? Number(sub.value) : undefined;
  }
  if (v.sid || Number.isNaN(v.sid)) {
    const r = decision(
      db.value.dex,
      v.sid,
      v.initialForm === 0 ? undefined : v.initialForm,
    );
    if (!r.allowed) {
      notify(r.reason + " · Escolha outro parceiro.");
      v.sid = 0;
      v.initialForm = 0;
    } else v.initialForm = form(v.sid, v.initialForm).id;
  }
}
normalize(base);
if (!storage[key] && !edit && !show && !review)
  sessionStorage.removeItem(prefKey() + ":new");
const entry = computed(() => {
  try {
    return terms(app.config, draft.value.kit);
  } catch {
    return null;
  }
});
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
  furthest = ref(edit || review ? 4 : 1),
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
      if (!review && !edit && sessionStorage[prefKey() + ":new"]) {
        Object.assign(v, { sid: 0, initialForm: 0, nick: "" }, preference());
        sessionStorage.removeItem(prefKey() + ":new");
      }
      normalize(v);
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
async function saveDraft() {
  if (show || done.value || loading.value) return;
  const r = ++revision;
  try {
    const raw = await persist(draft.value);
    if (r !== revision || done.value) return;
    storage[key] = raw;
    draftState.value = "Rascunho salvo";
  } catch {
    draftState.value = "Falha ao salvar rascunho";
  }
}
watch(draft, saveDraft, { deep: true });
function print() {
  const details = document.querySelector(".profile .biography");
  const opened = details.open;
  details.open = true;
  window.print();
  details.open = opened;
}
async function submit() {
  if (!draft.value.name.trim()) return notify("Informe o nome do personagem.");
  if (step.value === 3 && !edit && !entry.value)
    return notify("Confira o kit de entrada.");
  if (step.value < 4) {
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

        "extra",
        ...Object.keys(identity),
        ...Object.keys(history),
      ])
        sheet.value[k] = s[k];
    } else {
      if (!entry.value) throw Error("Confira o kit e as regras da mesa.");
      await request({
        action: "submit",
        id: s.id,
        rev: review?.rev || 0,
        draft: s,
        entry: entry.value,
      });
      done.value = true;
      storage.removeItem(key);
      localStorage.removeItem(prefKey());
      sessionStorage.removeItem(prefKey() + ":new");
      go("jornadas");
      return;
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
    <a v-if="sheet.deferred" class="btn" href="#adicionar"
      >Escolher primeiro parceiro</a
    >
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
  <PartnerPicker v-else-if="choosing" @close="finish()" @pick="finish" />
  <template v-else>
    <p v-if="review" class="warning">
      Alterações solicitadas · {{ review.history.at(-1).reason }}
    </p>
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
        <template v-else-if="step === 3">
          <template v-if="!edit"
            ><h2>Parceiro inicial</h2>
            <div v-if="draft.sid" class="row">
              <Art :f="form(draft.sid, draft.initialForm)" /><b>{{
                formName(form(draft.sid, draft.initialForm))
              }}</b>
              <label
                >Apelido de {{ db.dex[draft.sid].name
                }}<input v-model="draft.nick"
              /></label>
            </div>
            <div class="row">
              <button type="button" @click="browse">
                {{ draft.sid ? "Trocar" : "Explorar parceiros" }}
              </button>
              <button type="button" @click="defer">Escolher depois</button>
            </div>
            <Preview
              v-if="draft.sid"
              :sid="draft.sid"
              :fid="draft.initialForm"
              :level="entry?.level || 5" />
            <Kits v-model:s="draft"
          /></template>
          <p v-else>
            Insígnias · {{ draft.badges || "Nenhuma" }}. As conquistas são
            concedidas pelo mestre.
          </p>
        </template>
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
          <p v-for="(n, k) in edit ? draft.bag : {}" :key="k">
            {{ db.items[k].name }} × {{ n }}
          </p>
          <div
            v-for="(label, k) in { ...identity, ...more, ...history }"
            :key="k"
          >
            <span v-if="draft[k]">{{ label }} · {{ draft[k] }}</span>
          </div>
          <p v-for="(v, k) in draft.extra" :key="k">{{ k }} · {{ v }}</p>
          <p v-if="edit">
            Saldo · ₽ {{ draft.balance }} · Insígnias ·
            {{ draft.badges || "Nenhuma" }}
          </p>
          <template v-else>
            <p>{{ entry ? summary(entry) : "Escolha outro kit em Jornada" }}</p>
            <div class="row">
              <template v-if="draft.sid"
                ><Art :f="form(draft.sid, draft.initialForm)" />{{
                  formName(form(draft.sid, draft.initialForm))
                }}
                {{ draft.nick }}</template
              ><span v-else>Sem parceiro inicial</span>
              <button type="button" @click="browse">
                {{
                  draft.sid ? "Trocar" : "Explorar parceiros"
                }}</button><button type="button" @click="defer">
                Escolher depois
              </button>
            </div>
            <small
              >O mestre recebe seu retrato, nome, idade, biografia,
              personalidade, objetivos, parceiro e recursos previstos. Segredos
              e anotações ficam privados.</small
            >
          </template>
        </template>
        <div class="heading">
          <button v-if="step > 1" type="button" @click="step--">Voltar</button
          ><small role="status"
            >{{ draftState
            }}<button
              v-if="draftState.startsWith('Falha')"
              type="button"
              @click="saveDraft"
            >
              Tentar novamente
            </button></small
          ><button class="primary" :disabled="locked">
            {{
              step === 4
                ? edit
                  ? "Salvar ficha"
                  : "Enviar para aprovação"
                : step === 3
                  ? "Revisar"
                  : "Continuar"
            }}
            <ArrowRight />
          </button>
        </div>
      </form>
      <div v-if="!edit && step === 1" class="card suggestion stack">
        <div>
          <small class="eyebrow">Primeiro encontro</small>
          <h2>Parceiro inicial</h2>
        </div>
        <template v-if="draft.sid"
          ><div class="spotlight">
            <Art :f="form(draft.sid, draft.initialForm)" />
          </div>
          <h3>{{ formName(form(draft.sid, draft.initialForm)) }}</h3>
          <label
            >Apelido de {{ db.dex[draft.sid].name
            }}<input v-model="draft.nick" /></label
        ></template>
        <p v-else>
          Explore todos os parceiros ou deixe o primeiro encontro para a
          aventura.
        </p>
        <button @click="browse">
          {{ draft.sid ? "Trocar" : "Explorar parceiros" }}
        </button>
        <button v-if="draft.sid" @click="defer">Escolher depois</button>
      </div>
    </div></template
  >
</template>
