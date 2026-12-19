<script setup>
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
  form,
  current,
  nameOf,
  roster,
  maxHP,
  makeMon,
  photo,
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
const draft = ref(!show && storage[key] ? JSON.parse(storage[key]) : base),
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
  file = ref(),
  zoom = ref(1),
  x = ref(50),
  y = ref(50),
  draftState = ref("");
watch(
  draft,
  () => {
    if (!show && !done.value)
      try {
        storage[key] = JSON.stringify(draft.value);
        draftState.value = "Rascunho salvo";
      } catch {
        draftState.value = "Falha ao salvar rascunho";
      }
  },
  { deep: true },
);
async function crop() {
  try {
    draft.value.photo = await photo(
      file.value,
      true,
      zoom.value,
      x.value,
      y.value,
    );
  } catch (e) {
    fail(e);
  }
}
function print() {
  const details = document.querySelector(".profile details");
  const opened = details.open;
  details.open = true;
  window.print();
  details.open = opened;
}
async function submit() {
  if (!draft.value.name.trim()) return notify("Informe o nome do personagem.");
  if (step.value < 4) {
    step.value++;
    window.scrollTo(0, 0);
    return;
  }
  if (locked.value) return;
  locked.value = true;
  try {
    const s = clone(draft.value);
    if (edit) {
      if (sheet.value.rev !== s.rev)
        throw Error("A ficha mudou. Confira o rascunho antes de salvar.");
      for (const k of [
        "name",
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
          makeMon(s.sid, s.initialForm, s.nick, s.level),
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
    <div class="heading">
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
        <div class="portrait">
          <img v-if="sheet.photo" :src="sheet.photo" alt="Retrato" /><Contact
            v-else
          />
        </div>
        <h2>{{ sheet.name }}</h2>
        <p>
          {{
            [sheet.age, sheet.pronouns, sheet.job].filter(Boolean).join(" · ")
          }}
        </p>
        <p v-if="sheet.city || sheet.region">
          <MapPin /> {{ [sheet.city, sheet.region].filter(Boolean).join(", ") }}
        </p>
        <dl>
          <dt>Parceiro</dt>
          <dd>{{ partner ? nameOf(partner) : "A escolher" }}</dd>
          <dt>Saldo</dt>
          <dd>₽ {{ sheet.balance }}</dd>
          <dt>Insígnias</dt>
          <dd>{{ sheet.badges || "Nenhuma" }}</dd>
        </dl>
        <details>
          <summary>História e detalhes</summary>
          <div
            v-for="(label, k) in { ...identity, ...history }"
            :key="k"
            :class="{ private: k === 'notes' }"
          >
            <template v-if="sheet[k]"
              ><b>{{ label }}</b>
              <p class="wrap">{{ sheet[k] }}</p></template
            >
          </div>
          <p v-for="(v, k) in sheet.extra" :key="k">{{ k }} · {{ v }}</p>
        </details>
        <a class="btn" href="#criar"><Plus />Criar ficha</a>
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
                ><Art :f="current(m)" :shiny="m.shiny" />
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
      <form class="card wizard stack" @submit.prevent="submit">
        <div class="steps">
          <span v-for="(l, i) in labels" :key="l" :class="{ on: step >= i + 1 }"
            >{{ i + 1 }} · {{ l }}</span
          >
        </div>
        <template v-if="step === 1">
          <h2>Quem é seu treinador?</h2>
          <p>Use dados do personagem. Só o nome é obrigatório.</p>
          <div class="row">
            <div class="portrait">
              <img
                v-if="draft.photo"
                :src="draft.photo"
                alt="Recorte"
              /><Contact v-else />
            </div>
            <div>
              <label class="btn"
                >Escolher retrato<input
                  type="file"
                  class="sr"
                  accept="image/jpeg,image/png,image/webp"
                  @change="
                    file = $event.target.files[0];
                    crop();
                  " /></label
              ><button
                v-if="draft.photo"
                type="button"
                @click="
                  draft.photo = '';
                  file = null;
                "
              >
                Remover</button
              ><small>JPG, PNG ou WebP · até 5 MB</small>
            </div>
          </div>
          <div v-if="file" class="fields">
            <label
              >Zoom<input
                type="range"
                min="1"
                max="3"
                step=".1"
                v-model="zoom"
                @input="crop" /></label
            ><label
              >Horizontal<input type="range" v-model="x" @input="crop" /></label
            ><label
              >Vertical<input type="range" v-model="y" @input="crop"
            /></label>
          </div>
          <label
            >Nome do personagem *<input
              required
              v-model.trim="draft.name"
              placeholder="Ex. Yuri"
              maxlength="64"
          /></label>
          <div class="fields">
            <label v-for="(label, k) in identity" :key="k"
              >{{ label }}<input v-model="draft[k]"
            /></label></div
        ></template>
        <template v-else-if="step === 2"
          ><h2>História</h2>
          <div class="fields">
            <label v-for="(label, k) in history" :key="k"
              >{{ label }}<textarea v-model="draft[k]" /></label
            ><label v-for="k in custom" :key="k"
              >{{ k }}<input v-model="draft.extra[k]"
            /></label></div
        ></template>
        <template v-else-if="step === 3"
          ><template v-if="!edit"
            ><h2>Parceiro inicial</h2>
            <Picker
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
            <template v-if="gm || app.config.allowStart"
              ><h3>Inventário inicial</h3>
              <div class="fields">
                <label
                  >Item<select v-model="draft.initial">
                    <option v-for="i in db.items" :key="i.id" :value="i.id">
                      {{ i.name }}
                    </option>
                  </select></label
                ><label
                  >Quantidade<input
                    type="number"
                    min="0"
                    max="999999"
                    v-model="draft.qty" /></label
                ><label
                  >Saldo inicial<input
                    type="number"
                    min="0"
                    max="999999999"
                    required
                    v-model="draft.balance"
                /></label></div></template
          ></template>
          <label>Insígnias<input v-model="draft.badges" /></label
        ></template>
        <template v-else
          ><h2>Revisar ficha</h2>
          <h3>{{ draft.name }}</h3>
          <div v-for="(label, k) in { ...identity, ...history }" :key="k">
            <span v-if="draft[k]">{{ label }} · {{ draft[k] }}</span>
          </div>
          <p v-for="(v, k) in draft.extra" :key="k">{{ k }} · {{ v }}</p>
          <p>
            Saldo · ₽ {{ draft.balance }} · Insígnias ·
            {{ draft.badges || "Nenhuma" }}
          </p>
          <template v-if="!edit"
            ><div class="row" v-if="draft.sid">
              <Art :f="form(draft.sid)" />{{ db.dex[draft.sid].name }}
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
                  : "Abrir ficha"
                : step === 3
                  ? "Revisar"
                  : "Continuar"
            }}
            <ArrowRight />
          </button>
        </div>
      </form>
      <div
        v-if="!edit && step === 1 && (gm || !app.config.fog)"
        class="card suggestion stack"
      >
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
