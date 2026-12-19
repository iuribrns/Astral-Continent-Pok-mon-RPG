<script setup>
import { ref } from "vue";
import { app, api, sync, fail, notify, powers } from "./state";
import { actions } from "./policy";
const c = app.config,
  target = ref("all");
c.permissions ??= {};
function edit() {
  c.permissions[target.value] ??= {};
}
edit();
async function act(action, params) {
  try {
    await api(action, params);
    await sync();
    notify("Atualizado");
  } catch (e) {
    fail(e);
  }
}
function review(row, accept) {
  const reason = prompt("Motivo da decisão");
  if (reason?.trim()) act("review", { id: row.id, accept, reason });
}
</script>
<template>
  <label
    >Limite de participantes<input
      type="number"
      min="1"
      placeholder="6"
      v-model="c.limit"
  /></label>
  <details>
    <summary>Contas e papéis</summary>
    <div class="line" v-for="a in app.accounts" :key="a.id">
      {{ a.name }} · {{ a.gm ? "Mestre" : "Jogador" }}
      <template v-if="a.id !== app.user.id"
        ><button
          @click="act('access', { id: a.id, mode: a.gm ? 'player' : 'gm' })"
        >
          Alterar papel</button
        ><button
          @click="
            act('access', { id: a.id, mode: a.blocked ? 'restore' : 'block' })
          "
        >
          {{ a.blocked ? "Restabelecer" : "Bloquear" }}
        </button></template
      >
    </div>
  </details>
  <details>
    <summary>Permissões</summary>
    <label
      >Aplicar a<select v-model="target" @change="edit">
        <option value="all">Mesa inteira</option>
        <option v-for="a in app.accounts" :key="a.id" :value="a.id">
          {{ a.name }}
        </option>
      </select></label
    >
    <div class="fields" v-if="c.permissions[target]">
      <label v-for="k in [...actions, ...powers]" :key="k"
        >{{ k
        }}<select v-model="c.permissions[target][k]">
          <option :value="undefined">
            {{
              target === "all"
                ? k === "Ver fichas compartilhadas"
                  ? "Bloqueado por padrão"
                  : "Livre por padrão"
                : "Herdar da mesa"
            }}
          </option>
          <option>Livre</option>
          <option
            v-if="
              ![
                'Trocas',
                'Consultar Nacional',
                'Ver fichas compartilhadas',
              ].includes(k)
            "
          >
            Exige aprovação
          </option>
          <option>Bloqueado</option>
        </select></label
      >
    </div>
  </details>
  <details>
    <summary>Solicitações de alteração</summary>
    <div v-for="r in app.requests" :key="r.id" class="row">
      {{ r.summary }} · {{ r.status }} {{ r.reason
      }}<template v-if="r.status === 'Pendente'"
        ><button @click="review(r, true)">Aprovar</button
        ><button @click="review(r, false)">Recusar</button></template
      >
    </div>
  </details>
</template>
