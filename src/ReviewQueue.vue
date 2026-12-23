<script setup>
import { ref, computed } from "vue";
import { app, form, fail, select, cloud } from "./state";
import {
  publicReview,
  waiting,
  approved,
  rejected,
  correct,
  changed,
  terms,
} from "./admission";
import { summary, mine, request, pendingRequest } from "./requests";
const { master } = defineProps({ master: Boolean });
const rows = computed(() =>
  master
    ? app.submissions.map(publicReview)
    : mine.value.filter((a) => a.status !== approved),
);
const reason = ref({});
function current(a) {
  try {
    return summary(terms(app.config, a.draft.kit));
  } catch {
    return "Kit indisponível";
  }
}
async function decide(a, status) {
  try {
    await request({
      action: "decide",
      id: a.id,
      rev: a.rev,
      status,
      reason: reason.value[a.id],
    });
    delete reason.value[a.id];
  } catch (e) {
    fail(e);
  }
}
</script>
<template>
  <section class="stack" v-if="master || rows.length">
    <div class="heading">
      <h2>{{ master ? "Fila de fichas" : "Pedidos enviados" }}</h2>
      <small
        >{{ rows.filter((a) => a.status === waiting).length }} aguardando</small
      >
    </div>
    <p v-if="!rows.length">Nenhum pedido enviado.</p>
    <article v-for="a in rows" :key="a.id" class="card stack">
      <div class="heading">
        <div class="row">
          <img
            v-if="a.draft.photo"
            class="mini"
            :src="a.draft.photo"
            alt="Retrato"
          />
          <h3>
            {{ a.draft.name }}
            {{ a.draft.age ? "· " + a.draft.age + " anos" : "" }}
          </h3>
        </div>
        <b>{{ a.status }}</b>
      </div>
      <div v-if="a.draft.sid" class="row">
        <Art :f="form(a.draft.sid, a.draft.initialForm)" />
        {{ form(a.draft.sid, a.draft.initialForm).name }} {{ a.draft.nick }}
      </div>
      <p v-else>Escolher depois</p>
      <p
        v-for="(label, k) in {
          bio: 'História',
          personality: 'Personalidade',
          goals: 'Objetivos',
        }"
        :key="k"
      >
        <b>{{ label }}</b> · {{ a.draft[k] || "—" }}
      </p>
      <p>{{ summary(a.entry) }}</p>
      <details v-if="!master">
        <summary>Minha versão enviada</summary>
        <p
          v-for="(label, k) in {
            pronouns: 'Pronomes',
            city: 'Cidade',
            region: 'Região',
            job: 'Profissão',
            appearance: 'Aparência',
            skills: 'Perícias',
            links: 'Relações',
            fears: 'Medos',
            secret: 'Segredos',
            notes: 'Notas',
          }"
          :key="k"
        >
          {{ label }} · {{ a.draft[k] || "—" }}
        </p>
        <img
          v-for="g in a.draft.gallery"
          :key="g.id"
          :src="g.src"
          :alt="g.title || 'Aparência'"
        />
      </details>
      <p class="warning" v-if="a.status === waiting && changed(a, app.config)">
        Regras alteradas. Solicite revisão. Agora · {{ current(a) }}
      </p>
      <small v-for="h in a.history" :key="h.rev"
        >{{ h.author }} · {{ new Date(h.at).toLocaleString("pt-BR") }} · Revisão
        {{ h.rev }} · {{ h.status }} {{ h.reason }}</small
      >
      <template v-if="master && a.status === waiting">
        <label
          >Comentário e campos a corrigir<textarea
            v-model="reason[a.id]"
            maxlength="1000"
          />
        </label>
        <div class="row">
          <button
            class="primary"
            :disabled="pendingRequest || changed(a, app.config)"
            @click="decide(a, approved)"
          >
            Aprovar ficha</button
          ><button :disabled="pendingRequest" @click="decide(a, correct)">
            Solicitar alterações</button
          ><button :disabled="pendingRequest" @click="decide(a, rejected)">
            Recusar ficha
          </button>
        </div></template
      >
      <a
        v-if="
          master && a.status === approved && (!cloud || a.owner === app.user.id)
        "
        href="#ficha"
        @click="select(a.id)"
        >Abrir ficha de {{ a.draft.name }}</a
      >
      <a v-if="!master && a.status === correct" :href="'#revisar/' + a.id"
        >Revisar ficha</a
      >
    </article>
  </section>
</template>
