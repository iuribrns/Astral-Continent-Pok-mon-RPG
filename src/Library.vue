<script setup>
import AreaEditor from "./AreaEditor.vue";
import { ref, computed } from "vue";
import { app, db, clone, notify, fail, stats, types } from "./state";
import { uid } from "./model";
import { places } from "./world";
import { act, working } from "./session";
import { prepare } from "./partners";
import Picker from "./Picker.vue";
import ImageInput from "./ImageInput.vue";
const { section } = defineProps(["section"]);
const targets = defineModel("targets");
const kinds = {
  mundo: ["Local", "Loja", "Tabela de encontro"],
  personagens: ["NPC"],
  narrativa: ["Missão", "Pista", "Diário", "Plano secreto", "Carta", "Evento"],
  laboratorio: ["Laboratório"],
}[section] || ["Diário"];
const clock = ref(
  clone(
    app.world.clock || {
      day: 1,
      hour: "08:00",
      period: "Manhã",
      region: places[0],
    },
  ),
);
const periods = ["Manhã", "Tarde", "Noite", "Madrugada"];
function blank(kind) {
  return {
    id: uid(),
    title: "",
    kind,
    text: "",
    phase:
      kind === "Missão" ? "Rascunho" : kind === "Local" ? "Desconhecido" : "",
    price: 100,
    sell: 50,
    stock: 1,
    sku: 17,
    objectives: [],
    team: [],
    pool: [],
    base: Array(6).fill(1),
    region: clock.value.region,
  };
}
const links = computed(() =>
  [
    ["placeId", "Local"],
    ["npcId", "NPC"],
    ["missionId", "Missão"],
  ]
    .filter(([, kind]) => kind !== draft.value.kind)
    .map(([key, kind]) => ({
      key,
      kind,
      options: (app.world.entries || []).filter(
        (x) => x.kind === kind && !x.archived,
      ),
    }))
    .filter((l) => l.options.length),
);
const draft = ref(blank(kinds[0])),
  q = ref(""),
  sid = ref(767),
  level = ref(5),
  newGoal = ref("");
const list = computed(() =>
  (app.world.entries || []).filter(
    (a) =>
      kinds.includes(a.kind) &&
      a.title.toLowerCase().includes(q.value.toLowerCase()),
  ),
);
function open(a, duplicate) {
  const d = clone(a);
  if (duplicate) {
    d.title += " · cópia";
    d.id = uid();
    delete d.rev;
    d.areas?.forEach((a) => (a.id = uid()));
    d.team?.forEach((m) => (m.id = uid()));
    targets.value = [];
  } else targets.value = [...a.targets];
  draft.value = d;
  window.scrollTo(0, 0);
}
async function include() {
  try {
    draft.value.team.push(await prepare(sid.value, 0, "", level.value, "NPC"));
  } catch (e) {
    fail(e);
  }
}
async function submit(announce) {
  if (!draft.value.title.trim()) return notify("Dê um nome ao registro.");
  if (
    announce &&
    (!targets.value.length ||
      !confirm("Revelar a prévia para os destinatários selecionados?"))
  )
    return;
  const entry = clone(draft.value);
  entry.hidden = !announce;
  if (await act("entry", { entry, targets: targets.value, announce }))
    draft.value = blank(entry.kind);
}
function place(e) {
  draft.value.x = (100 * e.offsetX) / e.target.width;
  draft.value.y = (100 * e.offsetY) / e.target.height;
}
</script>
<template>
  <div class="card stack" v-if="section === 'mundo'">
    <h2>Relógio da campanha</h2>
    <div class="fields">
      <label>Dia<input type="number" min="1" v-model="clock.day" /></label
      ><label>Hora<input type="time" v-model="clock.hour" /></label
      ><label
        >Período<select v-model="clock.period">
          <option v-for="p in periods" :key="p">{{ p }}</option>
        </select></label
      >
      <label>Estação<input v-model="clock.season" /></label
      ><label>Clima<input v-model="clock.weather" /></label
      ><label
        >Região<select v-model="clock.region">
          <option v-for="r in places" :key="r">{{ r }}</option>
        </select></label
      ><label>Local público<input v-model="clock.place" /></label>
    </div>
    <button @click="act('clock', { clock })">Atualizar mundo</button
    ><a href="#campanha/mapa">Enviar mapa da campanha</a>
  </div>
  <div class="card stack">
    <div class="tabs">
      <button
        v-for="k in kinds"
        :key="k"
        :class="{ selected: draft.kind === k }"
        @click="draft = blank(k)"
      >
        {{ k }}
      </button>
    </div>
    <small class="eyebrow"
      >{{ draft.rev ? "Editar" : "Criar" }} · {{ draft.kind }}</small
    >
    <label>Nome do registro<input v-model="draft.title" /></label>
    <label>Texto para os jogadores<textarea v-model="draft.text" /></label>
    <details>
      <summary>Imagem pública</summary>
      <ImageInput @image="draft.image = $event" /><img
        class="whole"
        v-if="draft.image"
        :src="draft.image"
        alt="Prévia"
      />
    </details>
    <template
      v-if="['Local', 'Tabela de encontro', 'Loja'].includes(draft.kind)"
    >
      <div class="fields">
        <label
          >Região<select v-model="draft.region">
            <option v-for="r in places" :key="r">{{ r }}</option>
          </select></label
        ><label>Bioma<input v-model="draft.biome" /></label>
        <label
          >Período<select v-model="draft.period">
            <option value="">Qualquer</option>
            <option v-for="p in periods" :key="p">{{ p }}</option>
          </select></label
        ><label v-if="draft.kind === 'Tabela de encontro'"
          >Raridade<input v-model="draft.rarity" /></label
        ><label v-if="draft.kind === 'Tabela de encontro'"
          >Clima<input v-model="draft.weather"
        /></label></div
    ></template>
    <template v-if="draft.kind === 'Local'"
      ><AreaEditor v-model="draft.areas" />
      <label
        >Descoberta<select v-model="draft.phase">
          <option>Desconhecido</option>
          <option>Rumor</option>
          <option>Descoberto</option>
          <option>Explorado</option>
        </select></label
      ><label>Pista para o rumor<input v-model="draft.clue" /></label>
      <div v-if="app.config.map" class="map">
        <img
          :src="app.config.map"
          @click="place"
          alt="Toque para posicionar o local"
        /><span
          v-if="draft.x != null"
          :style="{ top: draft.y + '%', left: draft.x + '%' }"
          >★</span
        >
      </div>
      <div class="fields">
        <label
          >Horizontal (%)<input
            type="number"
            min="0"
            max="100"
            v-model="draft.x" /></label
        ><label
          >Vertical (%)<input type="number" min="0" max="100" v-model="draft.y"
        /></label></div
    ></template>
    <template v-if="draft.kind === 'Loja'"
      ><Picker kind="items" v-model="draft.sku" /><b>{{
        db.items[draft.sku].name
      }}</b>
      <div class="fields">
        <label
          >Compra ₽<input type="number" min="1" v-model="draft.price" /></label
        ><label
          >Venda ₽<input type="number" min="0" v-model="draft.sell" /></label
        ><label
          >Estoque (−1 ilimitado)<input
            type="number"
            min="-1"
            v-model="draft.stock" /></label
        ><label
          >Insígnia necessária<input v-model="draft.requires"
        /></label></div
    ></template>
    <template v-if="draft.kind === 'NPC'">
      <details>
        <summary>Ficha secreta e equipe</summary>
        <div class="fields">
          <label
            v-for="k in [
              'Função',
              'Idade fictícia',
              'Especialidade',
              'Local',
              'Dificuldade',
              'Biografia',
              'Frases',
              'Personalidade',
              'Objetivos',
              'Relações',
              'Itens',
              'Recompensas',
            ]"
            :key="k"
            >{{ k }}<input v-model="draft[k]"
          /></label>
        </div>
        <ImageInput @image="draft.body = $event" /><img
          v-if="draft.body"
          class="whole"
          :src="draft.body"
          alt="Aparência completa"
        /></details
    ></template>
    <template v-if="['NPC', 'Tabela de encontro'].includes(draft.kind)">
      <Picker v-model="sid" />
      <template v-if="draft.kind === 'NPC'"
        ><label
          >Nível<input type="number" v-model="level" min="1" max="100"
        /></label>
        <button :disabled="draft.team.length >= 6" @click="include">
          Incluir na equipe secreta
        </button>
        <div class="line" v-for="(m, i) in draft.team" :key="m.id">
          {{ db.dex[m.sid].name }} · Nv. {{ m.level
          }}<button @click="draft.team.splice(i, 1)">Retirar</button>
        </div></template
      >
      <template v-else
        ><button @click="draft.pool.push(sid)">Incluir na tabela</button>
        <div class="row">
          <button
            v-for="(n, i) in draft.pool"
            :key="i"
            @click="draft.pool.splice(i, 1)"
          >
            {{ db.dex[n].name }} ×
          </button>
        </div></template
      ></template
    >
    <template v-if="draft.kind === 'Missão'">
      <label
        >Tipo de missão<select v-model="draft.category">
          <option>Principal</option>
          <option>Secundária</option>
          <option>Individual</option>
          <option>Secreta</option>
        </select></label
      >
      <p v-if="draft.category === 'Secreta'">
        Salvar em segredo mantém a missão só com o mestre. Revele apenas aos
        destinatários escolhidos.
      </p>
      <div class="fields">
        <label
          >Estado<select v-model="draft.phase">
            <option>Rascunho</option>
            <option>Disponível</option>
            <option>Em andamento</option>
            <option>Concluída</option>
            <option>Arquivada</option>
          </select></label
        >
        <label
          >Moedas na conclusão por jogador<input
            type="number"
            min="0"
            v-model="draft.bonus" /></label
        ><label>Responsável<input v-model="draft.lead" /></label
        ><label>Pré-requisitos<input v-model="draft.requires" /></label>
      </div>
      <div class="row">
        <input v-model="newGoal" aria-label="Objetivo" /><button
          :disabled="!newGoal.trim()"
          @click="
            draft.objectives.push({ text: newGoal, done: false });
            newGoal = '';
          "
        >
          Incluir objetivo
        </button>
      </div>
      <div v-for="(g, i) in draft.objectives" :key="i" class="row">
        <label class="check"
          ><input type="checkbox" v-model="g.done" />{{ g.text }}</label
        >
        <label class="check"
          ><input type="checkbox" v-model="g.hidden" />Somente mestre</label
        >
      </div></template
    >
    <template v-if="draft.kind === 'Laboratório'">
      <div class="fields">
        <label
          >Tipo de criação<select v-model="draft.custom">
            <option
              v-for="k in [
                'Espécie',
                'Forma de Astral',
                'Mega',
                'Corrompido',
                'Chefe',
                'Golpe',
                'Habilidade',
                'Item',
                'Pedra',
                'Condição',
              ]"
              :key="k"
            >
              {{ k }}
            </option>
          </select></label
        ><label
          >Tipo elemental<select v-model="draft.element">
            <option v-for="t in types.slice(1, 19)" :key="t">{{ t }}</option>
          </select></label
        ><label v-for="(k, i) in stats" :key="k"
          >{{ k }}<input type="number" min="1" v-model="draft.base[i]" /></label
        ><label>Golpes<input v-model="draft.moves" /></label
        ><label
          >Evolução e requisitos<input v-model="draft.evolution"
        /></label></div
    ></template>
    <details
      v-if="
        links.length &&
        !['Tabela de encontro', 'Plano secreto'].includes(draft.kind)
      "
    >
      <summary>Vínculos no mapa e na história</summary>
      <p>O mural só mostra o vínculo a quem já pode ver os dois títulos.</p>
      <div class="fields">
        <label v-for="link in links" :key="link.key"
          >{{ link.kind }} relacionado<select v-model="draft[link.key]">
            <option value="">Sem vínculo</option>
            <option v-for="o in link.options" :key="o.id" :value="o.id">
              {{ o.title }}
            </option>
          </select></label
        >
      </div>
    </details>
    <label>Planejamento secreto<textarea v-model="draft.secret" /></label>
    <label class="check"
      ><input type="checkbox" v-model="draft.archived" />Arquivar</label
    >
    <article
      v-if="!['Plano secreto', 'Tabela de encontro'].includes(draft.kind)"
      class="forecast"
    >
      <small>Prévia da revelação</small>
      <template v-if="draft.phase === 'Rumor'">{{ draft.clue }}</template>
      <template
        v-else-if="
          ['Desconhecido', 'Rascunho', 'Arquivada'].includes(draft.phase) ||
          draft.archived
        "
        >Oculto</template
      >
      <template v-else
        ><h3>{{ draft.title }}</h3>
        <p v-if="draft.phase !== 'Descoberto'">{{ draft.text }}</p>
        <p
          v-for="(g, i) in (draft.objectives || []).filter((g) => !g.hidden)"
          :key="i"
        >
          {{ g.done ? "✓" : "○" }} {{ g.text }}
        </p></template
      >
    </article>
    <div class="row">
      <button :disabled="working" @click="submit(false)">
        Salvar em segredo</button
      ><button
        class="primary"
        v-if="!['Plano secreto', 'Tabela de encontro'].includes(draft.kind)"
        :disabled="
          working ||
          draft.archived ||
          ['Desconhecido', 'Rascunho', 'Arquivada'].includes(draft.phase)
        "
        @click="submit(true)"
      >
        Revelar aos jogadores
      </button>
    </div>
  </div>
  <div class="card stack">
    <h2>Biblioteca</h2>
    <label>Buscar registro<input type="search" v-model="q" /></label>
    <div class="line" v-for="a in list" :key="a.id">
      <b>{{ a.title }}</b>{{ a.kind }} ·
      {{ a.archived ? "Arquivo" : a.hidden ? "Secreto" : "Revelado"
      }}<button @click="open(a, false)">Editar</button
      ><button @click="open(a, true)">Duplicar</button>
    </div>
  </div>
</template>
